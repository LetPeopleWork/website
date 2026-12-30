// Mails the team once when a public form's daily limit is used up (see
// supabase/_shared/publicForms.ts). It goes to the same inbox as the trial
// and survey notes, through the same Mailgun account. At most one mail per
// form per 23 hours: only the call that takes the last unit sends it.
import { readMailgunConfig, sendViaMailgun } from "./mailgun.ts";
import { type QuotaForm, renderLimitNotice } from "./publicForms.ts";
import { TEAM_NOTIFICATION_RECIPIENT } from "./surveyNotificationEmail.ts";

export const notifyLimitReached = async (
  form: QuotaForm,
  env: (key: string) => string | undefined,
): Promise<void> => {
  const config = readMailgunConfig(env);
  if (!config) {
    console.error(`${form}: limit notice not sent, mail not configured`);
    return;
  }
  await sendViaMailgun(config, { to: TEAM_NOTIFICATION_RECIPIENT, ...renderLimitNotice(form) });
};
