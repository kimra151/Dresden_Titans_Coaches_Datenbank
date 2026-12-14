export interface Mail {
  to: string;
  subject: string;
  text: string; // bewusst kein HTML: Titel und Kommentare kommen von Nutzern
}

/** Verschickt alle Mails mit einer Anfrage über Resend (höchstens 100). Einrichtung: docs/EMAIL.md */
export async function sendMails(mails: Mail[]): Promise<void> {
  if (mails.length === 0) return;
  const { RESEND_API_KEY: key, EMAIL_FROM: from } = process.env;
  if (!key || !from) {
    console.warn(`[sendMails] ${mails.length} E-Mail(s) nicht verschickt: RESEND_API_KEY oder EMAIL_FROM fehlt.`);
    return;
  }

  const response = await fetch("https://api.resend.com/emails/batch", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(mails.map(({ to, subject, text }) => ({ from, to: [to], subject, text }))),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Resend antwortet mit HTTP ${response.status}: ${await response.text()}`);
}
