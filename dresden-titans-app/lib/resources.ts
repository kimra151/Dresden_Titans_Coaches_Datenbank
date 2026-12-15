import { z } from "zod";
import type { ResourceCategory, ResourceKind } from "@prisma/client"; // type-only → nichts im Bundle

// Resources (/resources) und Fortbildungen (/masterclasses, Art CLINIC). Läuft auch im Browser.

export const KINDS = [
  "TOOL",
  "VIDEO",
  "PAPER",
  "BOOK",
  "CLINIC",
] as const satisfies readonly ResourceKind[];
export const CATEGORIES = [
  "CLUB",
  "TACTICS",
  "LEARNING",
  "ATHLETICS",
  "MENTAL",
] as const satisfies readonly ResourceCategory[];
/** Arten von /resources, CLINIC gehört zu /masterclasses */
export const RESOURCE_KINDS = KINDS.filter((kind) => kind !== "CLINIC");

export const KIND_LABELS: Record<ResourceKind, string> = {
  TOOL: "Tool",
  VIDEO: "Video",
  PAPER: "Studie",
  BOOK: "Buch",
  CLINIC: "Fortbildung",
};

export const CATEGORY_LABELS: Record<ResourceCategory, string> = {
  CLUB: "Vereinskonzept",
  TACTICS: "Taktik & Coaching",
  LEARNING: "Lernen & Methodik",
  ATHLETICS: "Athletik",
  MENTAL: "Mental",
};

export type Scope = "resources" | "masterclasses";
export const SCOPE_PATHS: Record<Scope, string> = {
  resources: "/resources",
  masterclasses: "/masterclasses",
};

/** Zu welcher Seite gehört diese Art? */
export const scopeOf = (kind: ResourceKind): Scope =>
  kind === "CLINIC" ? "masterclasses" : "resources";

/** Obergrenzen für Schema und Eingabefelder */
export const RESOURCE_LIMITS = {
  title: 120,
  description: 1000,
  source: 120,
  duration: 600,
  url: 2000,
} as const;
/** Mehr Einträge zeigt eine Seite nicht (siehe getResources) */
export const MAX_RESOURCES = 200;

export const PDF_MAX_BYTES = 20 * 1024 * 1024;

/** Fehlertext, wenn die PDF-Datei nicht hochgeladen werden darf, sonst null */
export function pdfFileError({
  type,
  size,
}: {
  type: string;
  size: number;
}): string | null {
  if (type !== "application/pdf") return "Es sind nur PDF-Dateien erlaubt.";
  if (!Number.isInteger(size) || size < 1) return "Die Datei ist leer.";
  if (size > PDF_MAX_BYTES)
    return `Die Datei ist zu groß (max. ${PDF_MAX_BYTES / 1024 / 1024} MB).`;
  return null;
}

// ═══════════════════════════════════════════════════════════
// Formular
// ═══════════════════════════════════════════════════════════

/** Leeres Feld wird zu null */
const text = (max: number, error: string) =>
  z
    .string({ error: "Ungültige Eingabe." })
    .trim()
    .max(max, error)
    .nullish()
    .transform((value) => value || null);

const DURATION_ERROR = `Bitte gib die Dauer in ganzen Minuten an (1 bis ${RESOURCE_LIMITS.duration}) oder lass das Feld leer.`;
const URL_ERROR = "Bitte gib eine Adresse an, die mit https:// beginnt.";

/** Eine Adresse, die nur https: zulässt (kein javascript:, data: oder http:) */
function isHttps(value: string): boolean {
  // new URL() nimmt auch „https:example.com“, im Browser führte das in die eigene App
  if (!/^https:\/\//i.test(value)) return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export const resourceSchema = z
  .object({
    kind: z.enum(KINDS, { error: "Bitte wähle eine Art aus." }),
    category: z.enum(CATEGORIES, { error: "Bitte wähle eine Kategorie aus." }),
    title: z
      .string({ error: "Bitte gib einen Titel ein." })
      .trim()
      .min(3, "Der Titel braucht mindestens 3 Zeichen.")
      .max(
        RESOURCE_LIMITS.title,
        `Der Titel ist zu lang (max. ${RESOURCE_LIMITS.title} Zeichen).`,
      ),
    description: text(
      RESOURCE_LIMITS.description,
      `Die Beschreibung ist zu lang (max. ${RESOURCE_LIMITS.description} Zeichen).`,
    ),
    source: text(
      RESOURCE_LIMITS.source,
      `Die Quelle ist zu lang (max. ${RESOURCE_LIMITS.source} Zeichen).`,
    ),
    // Aus dem Formular kommt Text, leer heißt: keine Angabe
    duration: z.preprocess(
      (value) =>
        value === "" || value == null
          ? null
          : typeof value === "string"
            ? Number(value.trim() || NaN)
            : value,
      z
        .number({ error: DURATION_ERROR })
        .int(DURATION_ERROR)
        .min(1, DURATION_ERROR)
        .max(RESOURCE_LIMITS.duration, DURATION_ERROR)
        .nullable(),
    ),
    url: z
      .string({ error: URL_ERROR })
      .trim()
      .max(
        RESOURCE_LIMITS.url,
        `Die Adresse ist zu lang (max. ${RESOURCE_LIMITS.url} Zeichen).`,
      )
      .nullish()
      .transform((value) => value || null),
  })
  .superRefine(({ kind, url }, context) => {
    if (url === null && kind !== "BOOK")
      context.addIssue({
        code: "custom",
        path: ["url"],
        message: "Bitte gib eine Adresse oder lade ein PDF hoch.",
      });
    else if (url !== null && !isHttps(url))
      context.addIssue({ code: "custom", path: ["url"], message: URL_ERROR });
  });

export type ResourceInput = z.input<typeof resourceSchema>;
export type ResourceData = z.output<typeof resourceSchema>;

// ═══════════════════════════════════════════════════════════
// Adresse
// ═══════════════════════════════════════════════════════════

/**
 * Filter aus der Adresse. Die Adresse kommt vom Nutzer: Kaputte Werte
 * fallen weg, statt die ganze Seite mit einem Fehler zu blockieren.
 */
export const resourceUrlSchema = z.object({
  search: z
    .string()
    .transform((value) => value.slice(0, 100).trim())
    .catch(""),
  kind: z
    .enum(
      RESOURCE_KINDS as [
        Exclude<ResourceKind, "CLINIC">,
        ...Exclude<ResourceKind, "CLINIC">[],
      ],
    )
    .optional()
    .catch(undefined),
  category: z.enum(CATEGORIES).optional().catch(undefined),
  unseen: z
    .literal("1")
    .transform(() => true)
    .catch(false),
});

export type ResourceFilters = z.output<typeof resourceUrlSchema>;

/** Link auf eine der beiden Seiten mit diesen Filtern, Standardwerte fehlen */
export function resourcesHref(
  scope: Scope,
  filters: Partial<ResourceFilters>,
): string {
  const params = new URLSearchParams();
  if (filters.search) params.set("search", filters.search);
  if (filters.kind) params.set("kind", filters.kind);
  if (filters.category) params.set("category", filters.category);
  if (filters.unseen) params.set("unseen", "1");
  const query = params.toString();
  return query ? `${SCOPE_PATHS[scope]}?${query}` : SCOPE_PATHS[scope];
}

// ═══════════════════════════════════════════════════════════
// Einbetten
// ═══════════════════════════════════════════════════════════

const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
]);
const VIDEO_ID = /^[\w-]{11}$/;

/** Adresse für ein <iframe> bei YouTube und Vimeo, sonst null. Der Host wird exakt verglichen. */
export function embedUrl(url: string | null): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url ?? "");
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:") return null;
  const { hostname, pathname, searchParams } = parsed;

  let youtubeId: string | undefined;
  if (hostname === "youtu.be")
    youtubeId = pathname.match(/^\/([\w-]+)\/?$/)?.[1];
  else if (YOUTUBE_HOSTS.has(hostname)) {
    youtubeId =
      pathname === "/watch"
        ? (searchParams.get("v") ?? undefined)
        : pathname.match(/^\/(?:shorts|live)\/([\w-]+)\/?$/)?.[1];
  }
  if (youtubeId && VIDEO_ID.test(youtubeId))
    return `https://www.youtube-nocookie.com/embed/${youtubeId}`;

  if (hostname === "vimeo.com" || hostname === "www.vimeo.com") {
    // Nicht gelistete Videos haben eine zweite Kennung im Pfad
    const match = pathname.match(/^\/(\d+)(?:\/([0-9a-f]+))?\/?$/);
    if (match)
      return `https://player.vimeo.com/video/${match[1]}${match[2] ? `?h=${match[2]}` : ""}`;
  }
  return null;
}

/** Wohin führt die Karte? Fortbildungen und einbettbare Videos zur Detailseite, sonst direkt zum Link. */
export function cardTarget(resource: {
  id: string;
  kind: ResourceKind;
  url: string | null;
}):
  { type: "detail"; href: string } | { type: "external"; href: string } | null {
  if (resource.kind === "CLINIC" || embedUrl(resource.url)) {
    return {
      type: "detail",
      href: `${SCOPE_PATHS[scopeOf(resource.kind)]}/${resource.id}`,
    };
  }
  return resource.url ? { type: "external", href: resource.url } : null;
}
