# E-Mails zum Review einrichten (Resend)

Nach „Freigeben“, „Änderungen anfordern“ und „Ablehnen“ bekommt der Coach eine E-Mail (`notifyAuthors`). Reicht ein Coach einen Drill ein oder erneut ein, bekommen alle aktiven Admins eine (`notifyAdmins`), außer sie haben ihn selbst eingereicht. Beides steht in `features/admin/review-mails.ts`, der Versand in `shared/lib/mail.ts`. Ohne Zugangsdaten läuft alles weiter, nur die Mail entfällt. Das steht dann im Server-Log.

1. Konto bei [Resend](https://resend.com) anlegen und unter „Domains“ die Domain des Vereins bestätigen (DNS-Einträge). Ohne bestätigte Domain gehen Mails nur an die eigene Adresse.
2. API-Key anlegen, Recht „Sending access“.
3. **Umgebungsvariablen** setzen (lokal in `.env`, niemals einchecken):

   | Name | Wert |
   | --- | --- |
   | `RESEND_API_KEY` | aus Schritt 2 |
   | `EMAIL_FROM` | Absender, z. B. `Coaches Vault <vault@example.com>`, mit der bestätigten Domain |
   | `NEXT_PUBLIC_URL` | Adresse der App, für den Link in der Mail |

Die Texte an Coaches stehen unter `/admin/settings` („E-Mail-Vorlagen“). Platzhalter: `{{name}}`, `{{title}}`, `{{comment}}`, `{{link}}`. Fehlt `{{comment}}` oder `{{link}}` in der Vorlage, stehen Rückmeldung und Link am Ende. Der Text an Admins steht fest im Code. Abschalten kann jeder seine Mails im Profil, „Neue Einreichung“ sehen dort nur Admins.
