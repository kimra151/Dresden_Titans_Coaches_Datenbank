import { splitHighlight } from "@/features/drills/highlight";

/** Text mit markierten Suchbegriffen. React setzt ihn als Text ein, HTML darin bleibt wirkungslos. */
export function Highlight({ text, terms }: { text?: string | null; terms?: string[] }) {
  if (!text || !terms) return text;
  return splitHighlight(text, terms).map((part, i) =>
    i % 2 ? (
      <mark key={i} className="rounded-sm bg-cyan/30 text-inherit">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}
