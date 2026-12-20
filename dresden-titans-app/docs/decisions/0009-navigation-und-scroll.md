# 0009 – Navigation und Scroll im mobilen Layout
Status: angenommen
Datum: 2026-12-17
## Kontext
Epic 7 sollte den Coaches Vault auf dem Handy wie eine App wirken lassen, auf dem Tablet sinnvoll nutzbar machen und den Desktop fluid halten. Vorher gab es nur eine Sidebar und eine Top-Bar, auf kleinen Bildschirmen war beides unhandlich.
## Entscheidung
- Unter 768 px (Mobile) gibt es eine Bottom Navigation (`features/shell/components/BottomNav.tsx`) mit den Hauptzielen und einem „Mehr“-Sheet als natives `<dialog>` (Klasse `sheet`). Ab 768 px (Tablet, `md`) und ab 1024 px (Desktop, `lg`) bleibt die Sidebar.
- Die Navigationsliste liegt einmal in `shared/lib/navigation.ts`. Rechte werden nur über `useRole().can` geprüft, nie doppelt in den Komponenten.
- Das Fenster scrollt, nicht ein innerer Bereich. Nur so funktionieren Adressleiste, Rückwärtsgeste und Scroll-Wiederherstellung in Safari und Chrome. Die Scrollposition je Tab merkt sich `sessionStorage`.
- Touch-Ziele sind mindestens 44 px hoch (`min-h-11`). Ab 1536 px hat `page-container` 1800 px Breite und Listen vier Spalten.
- Dialoge schließen auf dem Hintergrund nur, wenn Mousedown und Click beide dort lagen (`pressedBackdrop`), damit ein Herausziehen einer Textauswahl nichts schließt.
## Folgen (inkl. was wir dafür aufgeben)
- Zwei Navigationen müssen synchron bleiben, was `shared/lib/navigation.test.ts` absichert.
- Ein Fenster-Scroll heißt: kein fester innerer Container, Sticky-Elemente müssen mit `z-30` auskommen (`z-40` entfällt).
- Nicht am echten iPhone oder Android geprüft, nur mit Playwright (WebKit und Chromium emuliert).
## Wann neu bewerten
Nach dem Test am echten Handy oder wenn die Bottom Navigation mehr als fünf Ziele braucht.
