import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import {
  createClient,
  type SupabaseClient,
} from "https://esm.sh/@supabase/supabase-js@2.95.3";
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
import {
  TEAM_NOTIFICATION_RECIPIENT,
  notifyTeamDegradeOpen,
  renderSurveyNotificationEmail,
} from "../../_shared/surveyNotificationEmail.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const SURVEY_SOURCE = "user-survey";
const TRIAL_LEAD_SOURCE = "user-survey-trial";

interface TrialOptIn {
  readonly email: string;
  readonly organization: string;
}

type AnswerValue = string | readonly string[];

interface SurveyPayload {
  source: string;
  answers: Record<string, AnswerValue>;
  trial: TrialOptIn | null;
}

const isAnswerValue = (entry: unknown): entry is AnswerValue =>
  typeof entry === "string" ||
  (Array.isArray(entry) && entry.every((item) => typeof item === "string"));

const isAnswerMap = (value: unknown): value is Record<string, AnswerValue> => {
  if (typeof value !== "object" || value === null) return false;
  return Object.values(value).every(isAnswerValue);
};

const carriesScoreOrBand = (candidate: Record<string, unknown>): boolean =>
  "score" in candidate || "band" in candidate || "raw_sum" in candidate;

const parseTrial = (
  candidate: Record<string, unknown>,
): TrialOptIn | null | false => {
  if (candidate.wantsTrial !== true) return null;
  const email = candidate.email;
  const organization = candidate.organization;
  if (typeof email !== "string" || email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return false;
  }
  if (
    typeof organization !== "string" ||
    organization.trim().length === 0 ||
    organization.trim().length > 200
  ) {
    return false;
  }
  return { email, organization };
};

const parsePayload = (body: unknown): SurveyPayload | null => {
  if (typeof body !== "object" || body === null) return null;
  const candidate = body as Record<string, unknown>;
  if (candidate.source !== SURVEY_SOURCE) return null;
  if (carriesScoreOrBand(candidate)) return null;
  if (!isAnswerMap(candidate.answers)) return null;
  const trial = parseTrial(candidate);
  if (trial === false) return null;
  return { source: SURVEY_SOURCE, answers: candidate.answers, trial };
};

const refuse = (reason: string) =>
  new Response(JSON.stringify({ error: reason }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
    status: 400,
  });

const notifyTeam = (payload: SurveyPayload): Promise<void> =>
  notifyTeamDegradeOpen(async () => {
    const config = readMailgunConfig((key) => Deno.env.get(key));
    if (!config) return;
    const email = renderSurveyNotificationEmail({
      answers: payload.answers,
      trial: payload.trial,
    });
    await sendViaMailgun(config, {
      to: TEAM_NOTIFICATION_RECIPIENT,
      subject: email.subject,
      text: email.text,
      html: email.html,
    });
  });


const insertTrialLead = async (
  supabase: SupabaseClient,
  trial: TrialOptIn,
): Promise<boolean> => {
  const { error } = await supabase.from("leads").insert({
    source: TRIAL_LEAD_SOURCE,
    email: trial.email,
    organization: trial.organization,
    score: null,
    band: null,
    wants_trial: true,
  });
  if (error) {
    console.error("Trial lead insert failed (response still recorded):", error);
    return false;
  }
  return true;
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
    const read = await readJsonBody(req, MAX_BODY_BYTES["submit-survey"]);
    const payload = read.ok ? parsePayload(read.body) : null;
    if (!payload) return refuse("Invalid survey payload");

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) {
      console.error("submit-survey: not configured");
      return respond(UNAVAILABLE, 503);
    }
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });

    // Before anything is stored or sent: see supabase/_shared/publicForms.ts.
    // The survey promises anonymity, so it is counted overall only: no code
    // of the email or of the network address goes into the database.
    const quota = await takeMailQuota(supabase, "submit-survey", {
      email: null,
      forwardedFor: null,
      secret: serviceRoleKey,
      onLastUnit: () => notifyLimitReached("submit-survey", (key) => Deno.env.get(key)),
    });
    if (quota === "busy") return respond(BUSY, 429);
    if (quota === "error") {
      console.error("submit-survey: quota check failed");
      return respond(UNAVAILABLE, 503);
    }

    const { error } = await supabase.from("responses").insert({
      source: payload.source,
      kind: null,
      answers: payload.answers,
      raw_sum: null,
      score: null,
      band: null,
    });
    if (error) throw new Error(`insert: ${error.code ?? "unknown"}`);

    const trialRecorded = payload.trial
      ? await insertTrialLead(supabase, payload.trial)
      : null;

    await notifyTeam(payload);

    return respond({ recorded: true, trialRecorded }, 200);
  } catch (error) {
    console.error("Error in submit-survey:", (error as Error).message);
    // Generic on purpose: an upstream message can carry details of the
    // database or of Mailgun.
    return respond(UNAVAILABLE, 500);
  }
});
