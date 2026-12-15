// Namen wie im Menü (components/Sidebar.tsx)
const LABELS = new Map([
  ["drills", "Drills & Games"],
  ["resources", "Resources"],
  ["masterclasses", "Fortbildungen"],
  ["playlists", "Playlists"],
  ["practice-plans", "Trainingspläne"],
  ["profile", "Mein Profil"],
  ["admin", "Verwaltung"],
  ["content", "Inhalte"],
  ["reviews", "Reviews"],
  ["users", "Coaches & Rollen"],
  ["analytics", "Auswertung"],
  ["settings", "Einstellungen"],
  ["new", "Neu"],
  ["toolbox", "Toolbox"],
  ["plans", "Trainingspläne"],
]);

/** Pfad der Seite als Liste. Unbekannte Teile sind IDs und heißen „Details“. Ohne `href` gibt es keine eigene Seite. */
export function breadcrumbs(pathname: string): { label: string; href?: string }[] {
  const segments = pathname.split("/").filter(Boolean);
  return segments.map((segment, index) => ({
    label: LABELS.get(segment) ?? "Details",
    href: segment === "toolbox" ? undefined : `/${segments.slice(0, index + 1).join("/")}`,
  }));
}

/** Titel der Top-Bar am Handy. Auf Unterseiten der Bereich davor samt Adresse für „Zurück“. */
export function topBar(pathname: string): { title: string; back?: string } {
  const crumbs = breadcrumbs(pathname);
  if (crumbs.length <= 1) return { title: crumbs[0]?.label ?? "Start" };
  const parent = crumbs.slice(0, -1).findLast((crumb) => crumb.href && crumb.label !== "Details");
  return parent ? { title: parent.label, back: parent.href } : { title: crumbs[crumbs.length - 1].label };
}
