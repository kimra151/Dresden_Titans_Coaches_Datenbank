import { z } from "zod";
import { CATEGORIES } from "@/features/drills/validation";

export const MAX_ANNOUNCEMENT = 300;
export const MAX_TEMPLATE = 2000;
export const MIN_UPLOAD_MB = 1;
export const MAX_UPLOAD_MB = 500;

/** Platzhalter der Mailvorlagen, eingesetzt in lib/review-mails.ts */
export const TEMPLATE_PLACEHOLDERS = ["name", "title", "comment", "link"] as const;

/** Erster Platzhalter, den die Mail nicht kennt. Er käme sonst wörtlich beim Coach an. */
const unknownPlaceholder = (text: string) =>
  [...text.matchAll(/\{\{([^]*?)\}\}/g)].find(([, key]) => !(TEMPLATE_PLACEHOLDERS as readonly string[]).includes(key.trim()))?.[0];

const template = z
  .string({ error: "Bitte gib eine Vorlage ein." })
  .trim()
  .min(1, "Die Vorlage darf nicht leer sein.")
  .max(MAX_TEMPLATE, `Höchstens ${MAX_TEMPLATE} Zeichen.`)
  .refine((text) => !unknownPlaceholder(text), {
    error: ({ input }) => `${unknownPlaceholder(String(input))} gibt es nicht. Erlaubt: ${TEMPLATE_PLACEHOLDERS.map((key) => `{{${key}}}`).join(", ")}.`,
  });

export const systemSettingsSchema = z
  .object({
    maintenanceMode: z.boolean(),
    announcementActive: z.boolean(),
    announcementText: z.string().trim().max(MAX_ANNOUNCEMENT, `Höchstens ${MAX_ANNOUNCEMENT} Zeichen.`),
    maxUploadSizeMB: z
      .number({ error: "Bitte gib eine Zahl ein." })
      .int("Bitte gib eine ganze Zahl ein.")
      .min(MIN_UPLOAD_MB, `Mindestens ${MIN_UPLOAD_MB} MB.`)
      .max(MAX_UPLOAD_MB, `Höchstens ${MAX_UPLOAD_MB} MB.`),
    emailTemplateApproved: template,
    emailTemplateRejected: template,
    emailTemplateRevision: template,
    activeCategories: z.array(z.enum(CATEGORIES)).min(1, "Mindestens eine Kategorie muss aktiv bleiben."),
  })
  .refine((v) => !v.announcementActive || v.announcementText.length > 0, {
    path: ["announcementText"],
    message: "Bitte gib einen Text für die Ankündigung ein.",
  });

export type SystemSettingsInput = z.infer<typeof systemSettingsSchema>;
