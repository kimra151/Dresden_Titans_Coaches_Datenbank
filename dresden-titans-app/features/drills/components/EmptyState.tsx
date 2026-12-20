import Link from "next/link";

interface EmptyStateProps {
  title: string;
  text: string;
  action?: { href: string; label: string };
}

export function EmptyState({ title, text, action }: EmptyStateProps) {
  return (
    <div className="-mx-4 flex flex-col items-start bg-white px-4 py-6 md:mx-0 md:rounded-2xl md:border md:border-neutral/60 md:p-8">
      <h2 className="mb-1 text-base font-bold text-navy">{title}</h2>
      <p className="max-w-md text-sm text-slate">{text}</p>
      {action && (
        <Link
          href={action.href}
          scroll={false}
          className="mt-4 inline-flex min-h-11 items-center px-5 border border-neutral/80 bg-white text-navy font-semibold rounded-xl hover:bg-ice transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40"
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}
