import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface PageHeaderProps {
  icon: LucideIcon;
  title: string;
  text: string;
  /** Rechts neben dem Titel, z. B. „Hinzufügen“ */
  action?: ReactNode;
}

export function PageHeader({ icon: Icon, title, text, action }: PageHeaderProps) {
  // Unter md steht der Titel schon in der Top-Bar: nur die h1 bleibt für Screenreader, der Rest entfällt
  const content = (
    <>
      <div className="flex items-center gap-3 mb-2 max-md:mb-0">
        <div className="max-md:hidden w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-sm">
          <Icon size={24} strokeWidth={2.5} />
        </div>
        <h1 className="font-montserrat font-bold text-3xl text-navy max-md:sr-only">{title}</h1>
      </div>
      <p className="max-md:hidden text-slate text-base ml-16 max-w-2xl leading-relaxed">{text}</p>
    </>
  );
  if (!action) return <div className="mb-8 mt-2 max-md:m-0">{content}</div>;
  return (
    <div className="mb-8 mt-2 flex flex-wrap items-start justify-between gap-x-4 gap-y-3 max-md:mb-4 max-md:mt-0 max-md:justify-end">
      <div className="min-w-0">{content}</div>
      {action}
    </div>
  );
}
