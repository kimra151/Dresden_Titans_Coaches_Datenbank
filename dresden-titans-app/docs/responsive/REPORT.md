# Bericht Epic 7: Mobile, Tablet, Desktop
Stand 2026-12-17, Branch `epic-7-mobile`, nicht gepusht.

## Änderungen
- **Mobile (unter 768 px):** Bottom Navigation mit „Mehr“-Sheet (`features/shell/components/BottomNav.tsx`), gemeinsame Menüliste in `features/shell/navigation.ts`, Touch-Ziele mindestens 44 px, PWA mit Manifest und PNG-Icons, Fenster scrollt, Scrollposition je Tab in `sessionStorage`.
- **Tablet (768 bis 1023 px):** Leiste links mit 80 px, Drills und Playlists zweispaltig.
- **Desktop (ab 1024 px):** Sidebar wie zuvor. Ab 1536 px ist `page-container` 1800 px breit und Listen haben vier Spalten (`2xl:grid-cols-4`). Grund: auf 2560 px blieb bisher mehr als ein Drittel der Breite leer.
- **Review (Phase 6):** drei kleine Korrekturen: `min-h-11` auf den Lockout-Knöpfen (`AppShell.tsx`), Mehr-Sheet schließt beim Verbreitern des Fensters (`BottomNav.tsx`), Playlist-Sheet schließt nicht mehr beim Herausziehen einer Textauswahl (`PlaylistDetailView.tsx`).

## Entscheidungen
ADR 0009 (Navigation und Scroll). Nachtrag in ADR 0008: `components/ui/` wird nur vom `DrillPickerModal` genutzt, Entfernen ist ein Vorschlag, keine Tat.

## Ergebnis (gegen `test-prod`, also `next build` und Start)
| Befehl | Ergebnis |
|---|---|
| `pnpm test:e2e` | 41/41 bestanden, 155 s |
| `pnpm test` | 103/103 bestanden |
| `bash .claude/scripts/check.sh --force` | Typen, Lint, Tests bestanden |
| `pnpm exec tsc --noEmit` | ohne Ausgabe |

Review (`reviewer`, Diff gegen `main`, 113 Dateien): keine schweren Befunde. Rechte, Wartungsmodus, Login, `proxy.ts`, Datenbank und Server Actions unverändert. Die E2E-Läufe decken 375, 768, 844×390, 1024 und 2560 px auf den Hauptseiten ab (`e2e/responsive.e2e.ts`).

## Leistung
Lighthouse (nur Leistung, Standard-Handyprofil, Rolle `coach`, gegen `test-prod`, je ein Lauf, per `pnpm dlx`):
| Seite | Punkte | FCP | LCP | TBT | CLS | Speed Index |
|---|---|---|---|---|---|---|
| `/drills` | 90 | 0,8 s | 3,6 s | 90 ms | 0 | 2,3 s |
| `/drills/d1` | 86 | 0,8 s | 3,9 s | 80 ms | 0,087 | 2,0 s |

Keine Vorher-Messung gegen `main`: dafür wäre ein eigener Build von `main` nötig, das habe ich nicht gemacht. Die Zahlen sind daher ein Ausgangswert, kein Vergleich. Ein Lauf schwankt, die LCP von rund 3,6 s auf Testdaten sollte bei Bedarf separat untersucht werden.

## Nicht geprüft
iPhone/Safari und Homescreen-Installation, Android/Chrome, echter Clerk-Login, echter Upload, echte Datenbank, 1536 bis 1900 px mit eingeklappter Sidebar, 1024×768 am echten Tablet.

## Offen
- Test am echten Handy (Nutzer).
- Lighthouse-Vorher-Wert von `main` (eigener Build nötig).
- `components/ui/`: ungenutzte Dateien und Pakete entfernen? (ADR 0008)
- Hydration-Abweichung auf `/drills`, Ursache unbekannt (`MESSUNG.md`).
