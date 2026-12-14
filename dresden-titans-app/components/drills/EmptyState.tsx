import Link from "next/link";

interface EmptyStateProps {
  title: string;
  text: string;
  action?: { href: string; label: string };
}

export function EmptyState({ title, text, action }: EmptyStateProps) {
  return (
    <div className="py-20 px-6 flex flex-col items-center justify-center text-center bg-white rounded-3xl border border-neutral/60">
      <h2 className="text-lg font-bold text-navy mb-2">{title}</h2>
      <p className="text-slate text-sm">{text}</p>
      {action && (
        <Link
          href={action.href}
          scroll={false}
          className="mt-6 px-6 py-2.5 bg-ice text-navy font-bold rounded-xl hover:bg-navy hover:text-white transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40"
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}
