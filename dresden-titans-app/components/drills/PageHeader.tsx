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
  const content = (
    <>
      <div className="flex items-center gap-3 mb-2">
        <div className="w-12 h-12 rounded-2xl bg-[#1E5AA8]/10 flex items-center justify-center text-[#1E5AA8] shadow-sm">
          <Icon size={24} strokeWidth={2.5} />
        </div>
        <h1 className="font-montserrat font-bold text-3xl text-[#0B1F3A] uppercase tracking-tight">{title}</h1>
      </div>
      <p className="text-slate-500 text-[15px] ml-16 max-w-2xl leading-relaxed">{text}</p>
    </>
  );
  if (!action) return <div className="mb-8 mt-2">{content}</div>;
  return (
    <div className="mb-8 mt-2 flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
      <div className="min-w-0">{content}</div>
      {action}
    </div>
  );
}
