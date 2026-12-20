import { planItemText } from "@/features/practice-plans/training-plan";
import { PRIMARY } from "./styles";

interface PlanReadViewProps {
  items: (Parameters<typeof planItemText>[0] & { id: string; duration: number; from: string })[];
  notes: string;
  onEdit: () => void;
}

const lines = (text: string) => text.split("\n").filter((line) => line.trim());

/** Der Ablauf zum Ablesen in der Halle: nichts zum Tippen, nichts zum Verschieben */
export function PlanReadView({ items, notes, onEdit }: PlanReadViewProps) {
  // Am Handy randlos: AppShell setzt dort p-4
  const surface = "-mx-4 border-y border-neutral/60 bg-white px-4 md:mx-0 md:rounded-2xl md:border";

  if (items.length === 0) {
    return (
      <div className={`${surface} space-y-4 py-6`}>
        <p className="text-base text-slate">Dieser Plan hat noch keine Übungen.</p>
        <button type="button" onClick={onEdit} className={PRIMARY}>
          Bearbeiten
        </button>
      </div>
    );
  }

  return (
    <>
      <ol className={`${surface} divide-y divide-neutral/60`}>
        {items.map((item) => {
          const { title, setup, cues } = planItemText(item);
          return (
            <li
              key={item.id}
              className="flex gap-4 py-4"
              // Längere Übungen nehmen mehr Platz, höchstens 10 rem
              style={{ minHeight: `${Math.min(10, Math.max(4.5, item.duration / 4))}rem` }}
            >
              <div className="w-16 shrink-0">
                <p className="text-3xl font-bold leading-none tabular-nums text-navy">
                  {item.duration}
                  <span className="sr-only"> Minuten</span>
                </p>
                <p className="mt-1 text-sm tabular-nums text-slate">{item.from}</p>
              </div>
              <div className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]">
                <h2 className="text-xl font-bold">{title || "Übung ohne Titel"}</h2>
                {setup && <p className="mt-2 whitespace-pre-line text-base">{setup}</p>}
                {cues.trim() && (
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-base text-slate">
                    {lines(cues).map((line, index) => (
                      <li key={index}>{line}</li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {notes.trim() && (
        <section className={`${surface} mt-4 py-4`}>
          <h2 className="text-xl font-bold">Notizen</h2>
          <p className="mt-2 whitespace-pre-line break-words text-base [overflow-wrap:anywhere]">{notes}</p>
        </section>
      )}
    </>
  );
}
