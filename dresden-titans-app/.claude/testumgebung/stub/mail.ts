// Ersetzt shared/lib/mail.ts in der Testumgebung: Mails stehen nur im Server-Log.
import type { Mail } from "../../shared/lib/mail";

export type { Mail };

export async function sendMails(mails: Mail[]): Promise<void> {
  for (const mail of mails) console.log("[mail]", JSON.stringify(mail));
}
