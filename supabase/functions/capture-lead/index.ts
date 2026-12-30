import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.3";
import { bandMatchesScore, bandOfScore } from "../../_shared/bands.ts";
import {
  REPLY_TO_ADDRESS,
  renderResultsEmail,
} from "../../_shared/resultsEmail.ts";
import { readMailgunConfig, sendViaMailgun } from "../../_shared/mailgun.ts";
import {
  BUSY,
  MAX_BODY_BYTES,
  EMAIL_PATTERN,
  UNAVAILABLE,
  readJsonBody,
  takeMailQuota,
} from "../../_shared/publicForms.ts";
import { notifyLimitReached } from "../../_shared/limitNotice.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const KNOWN_SOURCES = ["readiness-assessment"];

interface LeadPayload {
  source: string;
  email: string;
  score: number;
  band: string;
}


const parsePayload = (body: unknown): LeadPayload | null => {
  if (typeof body !== "object" || body === null) return null;
  const candidate = body as Record<string, unknown>;
  const source = candidate.source;
  const email = candidate.email;
  const score = candidate.score;
  const band = candidate.band;
  if (typeof source !== "string" || !KNOWN_SOURCES.includes(source)) return null;
  if (typeof email !== "string" || email.length > 254 || !EMAIL_PATTERN.test(email)) return null;
  if (typeof score !== "number" || !Number.isInteger(score)) return null;
  if (typeof band !== "string" || band.length === 0) return null;
  return {
    source,
    email,
    score,
    band,
  };
};

const refuse = (reason: string) =>
  new Response(JSON.stringify({ error: reason }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
    status: 400,
  });

const sendResultsEmail = async (payload: LeadPayload): Promise<void> => {
  try {
    const config = readMailgunConfig((key) => Deno.env.get(key));
    if (!config) return;
    const band = bandOfScore(payload.score);
    if (!band) return;
    const email = renderResultsEmail(band, { score: payload.score });
    await sendViaMailgun(config, {
      to: payload.email,
      subject: email.subject,
      text: email.text,
      html: email.html,
      replyTo: REPLY_TO_ADDRESS,
    });
  } catch (error) {
    console.error("Results email send failed (lead still captured):", error);
  }
};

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
    const read = await readJsonBody(req, MAX_BODY_BYTES["capture-lead"]);
    const payload = read.ok ? parsePayload(read.body) : null;
    if (!payload) return refuse("Invalid lead payload");

    if (!bandMatchesScore(payload.score, payload.band)) {
      return refuse("Score and band do not match");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) {
      console.error("capture-lead: not configured");
      return respond(UNAVAILABLE, 503);
    }
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });

    // Before anything is stored or sent: see supabase/_shared/publicForms.ts.
    const quota = await takeMailQuota(supabase, "capture-lead", {
      email: payload.email,
      forwardedFor: req.headers.get("x-forwarded-for"),
      secret: serviceRoleKey,
      onLastUnit: () => notifyLimitReached("capture-lead", (key) => Deno.env.get(key)),
    });
    if (quota === "busy") return respond(BUSY, 429);
    if (quota === "error") {
      console.error("capture-lead: quota check failed");
      return respond(UNAVAILABLE, 503);
    }

    const { error } = await supabase.from("leads").insert({
      source: payload.source,
      email: payload.email,
      score: payload.score,
      band: payload.band,
      wants_trial: false,
    });
    if (error) throw new Error(`insert: ${error.code ?? "unknown"}`);

    await sendResultsEmail(payload);

    return respond({ recorded: true }, 200);
  } catch (error) {
    console.error("Error in capture-lead:", (error as Error).message);
    // Generic on purpose: an upstream message can carry details of the
    // database or of Mailgun.
    return respond(UNAVAILABLE, 500);
  }
});
