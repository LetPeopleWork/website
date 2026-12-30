import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.3";
import { readMailgunConfig, sendViaMailgun } from "../../_shared/mailgun.ts";
import {
  BUSY,
  MAX_BODY_BYTES,
  EMAIL_PATTERN,
  UNAVAILABLE,
  escapeHtml,
  readJsonBody,
  takeMailQuota,
} from "../../_shared/publicForms.ts";
import { notifyLimitReached } from "../../_shared/limitNotice.ts";
import {
  TEAM_NOTIFICATION_RECIPIENT,
  notifyTeamDegradeOpen,
} from "../../_shared/surveyNotificationEmail.ts";

// 30-day Self-Service trial requests from the Lighthouse page.
//
// Deliberately its own function rather than a variant of submit-survey: that
// one couples a trial to survey answers, and a pricing-page visitor has no
// answers to give. Fulfilment stays manual - the request lands in the leads
// table and shows up in the admin dashboard's "Trial requests" card, where a
// human sends the license and marks it as sent.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const TRIAL_LEAD_SOURCE = "lighthouse-trial";

interface TrialRequest {
  readonly email: string;
  readonly organization: string;
}

const parsePayload = (body: unknown): TrialRequest | null => {
  if (typeof body !== "object" || body === null) return null;
  const candidate = body as Record<string, unknown>;

  const email = candidate.email;
  if (
    typeof email !== "string" ||
    email.trim().length > 254 ||
    !EMAIL_PATTERN.test(email.trim())
  ) {
    return null;
  }

  // Organization is required, same as the survey's trial opt-in: a trial
  // license is issued to an organization, and it is the one thing needed to
  // qualify the request.
  const organization = candidate.organization;
  if (
    typeof organization !== "string" ||
    organization.trim().length === 0 ||
    organization.trim().length > 200
  ) {
    return null;
  }

  return {
    email: email.trim(),
    organization: organization.trim(),
  };
};

const notifyTeam = (request: TrialRequest): Promise<void> =>
  notifyTeamDegradeOpen(async () => {
    const config = readMailgunConfig((key) => Deno.env.get(key));
    if (!config) return;
    const lines = [
      "New 30-day Self-Service trial request from the Lighthouse page.",
      "",
      `Email: ${request.email}`,
      `Organization: ${request.organization}`,
      "",
      "Send the license and mark it as sent in the admin dashboard:",
      "https://letpeople.work/admin/dashboard",
    ];
    await sendViaMailgun(config, {
      to: TEAM_NOTIFICATION_RECIPIENT,
      subject: "Lighthouse trial request",
      text: lines.join("\n"),
      // The visitor typed the email and the organization: escaped, so they
      // cannot add links or markup to the team mail.
      html: `<pre>${escapeHtml(lines.join("\n"))}</pre>`,
    });
  });

const respond = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
    status,
  });

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  if (req.method !== "POST") return respond({ error: "method" }, 405);

  try {
    const read = await readJsonBody(req, MAX_BODY_BYTES["request-trial"]);
    const request = read.ok ? parsePayload(read.body) : null;
    if (!request) return respond({ error: "Invalid trial request" }, 400);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) {
      console.error("request-trial: not configured");
      return respond(UNAVAILABLE, 503);
    }
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });

    // Before anything is stored or sent: see supabase/_shared/publicForms.ts.
    const quota = await takeMailQuota(supabase, "request-trial", {
      email: request.email,
      forwardedFor: req.headers.get("x-forwarded-for"),
      secret: serviceRoleKey,
      onLastUnit: () => notifyLimitReached("request-trial", (key) => Deno.env.get(key)),
    });
    if (quota === "busy") return respond(BUSY, 429);
    if (quota === "error") {
      console.error("request-trial: quota check failed");
      return respond(UNAVAILABLE, 503);
    }

    const { error } = await supabase.from("leads").insert({
      source: TRIAL_LEAD_SOURCE,
      email: request.email,
      organization: request.organization,
      score: null,
      band: null,
      wants_trial: true,
    });
    if (error) throw new Error(`insert: ${error.code ?? "unknown"}`);

    await notifyTeam(request);

    return respond({ recorded: true }, 200);
  } catch (error) {
    console.error("Error in request-trial:", (error as Error).message);
    // Generic on purpose: an upstream message can carry details of the
    // database or of Mailgun.
    return respond(UNAVAILABLE, 500);
  }
});
