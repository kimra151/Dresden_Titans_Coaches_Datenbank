# Sicherheitsregeln für dieses Repo (wird vom Plugin security-guidance gelesen)
<!-- Projektspezifisch ergänzen. Nur Hinweise für den Reviewer, keine harte Sperre. -->
- Keine Geheimnisse im Code; alles aus Umgebungsvariablen (siehe .env.example).
- Nutzereingaben vor Datenbank-, Shell- oder HTML-Ausgabe validieren bzw. escapen.
- <z. B. alle Routen unter /admin prüfen die Rolle, bevor sie Daten lesen>
