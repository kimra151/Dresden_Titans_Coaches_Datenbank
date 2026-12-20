import type { Drill } from "@/features/drills/types";
import { createDrillSchema, SUBCATEGORIES, type CreateDrillInput, type Subcategory } from "@/features/drills/validation";

/** Eingaben im Formular „Drill einreichen“. Alles Text, so wie es in den Feldern steht. */
export interface DrillForm {
  title: string;
  category: string;
  level: string;
  subcategories: Subcategory[];
  duration: string;
  players: string;
  objective: string;
  execution: string[];
  keyPoints: string[];
  mistakes: { error: string; fix: string }[];
  constraints: string;
}

export type DrillFormErrors = Partial<Record<keyof DrillForm, string>>;

/** Listen beginnen mit einer leeren Zeile */
export const EMPTY_DRILL_FORM: DrillForm = {
  title: "",
  category: "",
  level: "",
  subcategories: [],
  duration: "",
  players: "",
  objective: "",
  execution: [""],
  keyPoints: [""],
  mistakes: [{ error: "", fix: "" }],
  constraints: "",
};

/** Gespeicherten Drill zum Überarbeiten in die Felder bringen. Gegenstück zu checkDrillForm. */
export function drillToForm(drill: Drill): DrillForm {
  const { execution, keyPoints, mistakes } = EMPTY_DRILL_FORM;
  return {
    title: drill.title,
    category: drill.category,
    level: drill.level,
    subcategories: SUBCATEGORIES.filter((value) => drill.subcategories.includes(value)),
    duration: String(drill.duration),
    players: drill.players,
    objective: drill.objective,
    execution: drill.execution.length ? drill.execution : execution,
    keyPoints: drill.keyPoints.length ? drill.keyPoints : keyPoints,
    mistakes: drill.mistakes.length ? drill.mistakes.map(({ error, fix }) => ({ error, fix: fix ?? "" })) : mistakes,
    constraints: drill.constraints ?? "",
  };
}

/** Alles außer den Dateien, deren Adressen erst nach dem Hochladen feststehen */
export type DrillFormData = Omit<CreateDrillInput, "videoUrl" | "posterImage">;

const formSchema = createDrillSchema.omit({ videoUrl: true, posterImage: true });

const isFilled = (text: string) => text.trim() !== "";

/** Prüft mit demselben Schema wie der Server. Leere Zeilen fallen weg. */
export function checkDrillForm(form: DrillForm): {
  data: DrillFormData | null;
  errors: DrillFormErrors;
} {
  const result = formSchema.safeParse({
    ...form,
    duration: Number(form.duration),
    execution: form.execution.filter(isFilled),
    keyPoints: form.keyPoints.filter(isFilled),
    mistakes: form.mistakes
      .filter(({ error, fix }) => isFilled(error) || isFilled(fix))
      .map(({ error, fix }) => ({ error, fix: fix.trim() || null })),
    constraints: form.constraints.trim() || null,
  });
  if (result.success) return { data: result.data, errors: {} };

  const errors: DrillFormErrors = {};
  for (const { path, message } of result.error.issues) errors[path[0] as keyof DrillForm] ??= message;
  return { data: null, errors };
}
