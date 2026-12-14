# E-Mails an Coaches einrichten (Resend)

Nach „Freigeben“, „Änderungen anfordern“ und „Ablehnen“ bekommt der Coach eine E-Mail (`notifyAuthors` in `lib/actions/admin.ts`, Versand in `lib/mail.ts`). Ohne Zugangsdaten läuft alles weiter, nur die Mail entfällt. Das steht dann im Server-Log.

1. Konto bei [Resend](https://resend.com) anlegen und unter „Domains“ die Domain des Vereins bestätigen (DNS-Einträge). Ohne bestätigte Domain gehen Mails nur an die eigene Adresse.
2. API-Key anlegen, Recht „Sending access“.
3. **Umgebungsvariablen** setzen (lokal in `.env`, niemals einchecken):

   | Name | Wert |
   | --- | --- |
   | `RESEND_API_KEY` | aus Schritt 2 |
   | `EMAIL_FROM` | Absender, z. B. `Coaches Vault <vault@example.com>`, mit der bestätigten Domain |
   | `NEXT_PUBLIC_URL` | Adresse der App, für den Link in der Mail |

Die Texte stehen unter `/admin/settings` („Email Templates“). Platzhalter: `{{name}}`, `{{title}}`, `{{comment}}`, `{{link}}`. Fehlt `{{link}}`, steht der Link am Ende. Coaches schalten die Mails im Profil ab.
