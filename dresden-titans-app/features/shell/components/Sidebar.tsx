"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { useClerk, useUser } from "@clerk/nextjs";
import { useRole } from "@/features/auth/useRole";
import { ROLE_LABELS } from "@/features/auth/roles";
import { NAV_ITEMS, isActive, type NavItem } from "@/features/shell/navigation";
import { PlusCircle, Settings, ChevronDown, LogOut, Trophy, PanelLeftClose, PanelLeftOpen } from "lucide-react";

const FOCUS_RING = "outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40";

// Bis lg ist die Leiste immer schmal (Kurzname unter dem Icon), ab lg gilt isCollapsed. Nur CSS, kein matchMedia.
function Label({ long, short, isCollapsed, className = "" }: { long: React.ReactNode; short: string; isCollapsed: boolean; className?: string }) {
  return (
    <>
      <span className={`${className} ${isCollapsed ? "max-lg:hidden lg:sr-only" : "max-lg:hidden"}`}>{long}</span>
      <span className="max-w-full truncate text-xs lg:hidden">{short}</span>
    </>
  );
}

function NavItem({ item: { icon: Icon, label, shortLabel, href, badge }, isCollapsed }: { item: NavItem; isCollapsed: boolean }) {
  const pathname = usePathname();
  const active = isActive(href, pathname);
  return (
    <Link href={href} title={isCollapsed ? label : undefined}
      aria-current={pathname === href ? "page" : active ? "true" : undefined}
      className={`group relative flex min-h-11 flex-col items-center justify-center gap-0.5 px-0 py-1 lg:flex-row lg:gap-3 lg:px-3 lg:py-0 ${isCollapsed ? "" : "lg:justify-start"} rounded-xl transition-all duration-200 font-semibold text-sm active:scale-[0.98] ${FOCUS_RING} ${active ? "bg-ice text-navy shadow-sm border border-neutral/60" : "text-slate hover:text-navy hover:bg-ice/50 border border-transparent"}`}>
      {active && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-cyan rounded-r-full" />}
      <span className={`transition-colors duration-200 ${active ? "text-primary" : "text-muted group-hover:text-primary"}`}><Icon className="size-[22px] lg:size-[18px]" /></span>
      <Label long={label} short={shortLabel} isCollapsed={isCollapsed} className="truncate tracking-wide" />
      {!isCollapsed && badge && <span className="max-lg:hidden ml-auto text-[10px] font-bold bg-cyan/15 text-primary px-1.5 py-0.5 rounded-md border border-cyan/20">{badge}</span>}
    </Link>
  );
}

function Section({ title, children, isCollapsed }: { title: string; children: React.ReactNode; isCollapsed: boolean }) {
  const [isOpen, setIsOpen] = useState(true);
  const listId = useId();
  if (isCollapsed) return <div className="space-y-1 mb-4 pt-2 border-t border-neutral/40">{children}</div>;
  return (
    <div className="mb-2 pt-2 border-t border-neutral/40">
      <button type="button" onClick={() => setIsOpen(!isOpen)} aria-expanded={isOpen} aria-controls={listId} className={`max-lg:hidden w-full min-h-11 flex items-center justify-between rounded-lg px-3 text-[10px] font-bold text-slate uppercase tracking-[0.15em] hover:text-navy transition-colors group ${FOCUS_RING}`}>
        <span className="flex items-center gap-2"><span className={`w-1.5 h-1.5 rounded-full transition-colors ${isOpen ? "bg-primary" : "bg-neutral group-hover:bg-muted"}`} />{title}</span>
        <ChevronDown size={14} className={`transition-transform duration-200 text-muted ${isOpen ? "rotate-180" : ""}`} />
      </button>
      {/* invisible nimmt die Links zugeklappter Bereiche aus der Tab-Reihenfolge. In der Leiste (max-lg) ist alles offen. */}
      <div id={listId} className={`transition-all duration-300 ease-in-out motion-reduce:transition-none max-lg:visible max-lg:max-h-none max-lg:overflow-visible max-lg:opacity-100 ${isOpen ? "max-h-[500px] opacity-100" : "invisible max-h-0 overflow-hidden opacity-0"}`}><div className="space-y-1 lg:pl-2">{children}</div></div>
    </div>
  );
}

export default function Sidebar({
  isCollapsed,
  setIsCollapsed,
  animate,
  onSubmitClick
}: {
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  /** Erst nach eigener Wahl. Das Einklappen am Touchgerät beim Laden springt ohne Bewegung. */
  animate: boolean;
  onSubmitClick: () => void;
}) {
  const { user } = useUser();
  const { signOut } = useClerk();
  const { role, can } = useRole();
  const name = user?.fullName || user?.username || user?.primaryEmailAddress?.emailAddress || "";
  const initials = name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();

  const items = NAV_ITEMS.filter((item) => !item.permission || can(item.permission));
  const sections = [...new Set(items.map((item) => item.section))];

  // Im niedrigen Querformat passt die Leiste nicht ganz ins Bild: aktiven Punkt zeigen.
  // Die Admin-Punkte kommen erst dazu, wenn Clerk geladen ist.
  const pathname = usePathname();
  const asideRef = useRef<HTMLElement>(null);
  useEffect(() => {
    asideRef.current?.querySelector("nav [aria-current]")?.scrollIntoView({ block: "nearest" });
  }, [pathname, items.length]);

  return (
    <aside ref={asideRef} aria-label="Menü" className={`hidden md:flex fixed inset-y-0 left-0 bg-white flex-col z-30 lg:z-50 pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] border-r border-neutral/60 shadow-lg ${animate ? "duration-300 ease-in-out transition-[width] motion-reduce:transition-none" : ""} max-lg:[@media(max-height:500px)]:overflow-y-auto w-[calc(80px+env(safe-area-inset-left))] ${isCollapsed ? "lg:w-[80px]" : "lg:w-[260px]"}`}>

        <div className={`h-[72px] shrink-0 max-lg:[@media(max-height:500px)]:hidden flex items-center justify-center border-b border-neutral/40 ${isCollapsed ? "" : "lg:justify-start lg:px-5"}`}>
          <Link href="/" aria-label="Coaches Vault, zum Dashboard" className={`flex min-h-11 min-w-11 items-center justify-center gap-3 rounded-lg group ${FOCUS_RING}`}>
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-navy to-primary flex items-center justify-center font-black text-sm text-white shadow-md border border-white/20 shrink-0"><Trophy size={18} /></div>
            {!isCollapsed && (<div className="max-lg:hidden flex flex-col"><span className="font-bold tracking-[0.1em] text-[13px] text-navy leading-none">COACHES VAULT</span><span className="text-[9px] font-bold text-primary tracking-[0.2em] uppercase mt-1">Dresden Titans</span></div>)}
          </Link>
        </div>

        <button type="button" onClick={() => setIsCollapsed(!isCollapsed)} aria-label="Menü einklappen" aria-pressed={isCollapsed} className={`hidden lg:flex absolute top-[60px] -right-3 w-6 h-6 bg-white border border-neutral rounded-full items-center justify-center text-muted hover:text-primary hover:border-primary shadow-sm transition-colors z-50 after:absolute after:-inset-[11px] ${FOCUS_RING}`}>
          {isCollapsed ? <PanelLeftOpen size={14} /> : <PanelLeftClose size={14} />}
        </button>

        <nav aria-label="Hauptmenü" className="flex-1 overflow-y-auto max-lg:[@media(max-height:500px)]:overflow-visible overscroll-contain py-4 px-1 lg:px-3 [scrollbar-width:thin]">
          {sections.map((section) => {
            const group = items.filter((item) => item.section === section).map((item) => <NavItem key={item.href} item={item} isCollapsed={isCollapsed} />);
            return section
              ? <Section key={section} title={section} isCollapsed={isCollapsed}>{group}</Section>
              : <div key="top" className="space-y-1 mb-2">{group}</div>;
          })}
        </nav>

        <div className="px-1 py-2 lg:p-3 border-t border-neutral/40 bg-ice/30 space-y-2">
          {can("CAN_UPLOAD") && <button type="button" onClick={onSubmitClick} title={isCollapsed ? "Content einreichen" : undefined} className={`w-full relative overflow-hidden rounded-xl transition-all duration-200 active:scale-[0.98] group ${FOCUS_RING}`}>
            <div className="absolute inset-0 bg-primary group-hover:bg-navy transition-colors" />
            <div className="relative flex max-lg:flex-col items-center justify-center gap-0.5 lg:gap-2 min-h-11 lg:px-3 text-white font-bold text-xs lg:text-sm"><PlusCircle size={16} className="group-hover:rotate-90 transition-transform duration-300" /><Label long="Content einreichen" short="Einreichen" isCollapsed={isCollapsed} /></div>
          </button>}
          <Link href="/profile" title={isCollapsed ? "Mein Profil" : undefined} className={`w-full min-h-11 text-left group flex max-lg:flex-col items-center justify-center ${isCollapsed ? "" : "lg:justify-start"} gap-0.5 lg:gap-3 p-1 lg:p-2 rounded-xl bg-white border border-neutral/60 hover:border-primary/30 hover:shadow-sm transition-all ${FOCUS_RING}`}>
            <div className="relative shrink-0">
              <div className="w-9 h-9 rounded-full overflow-hidden bg-gradient-to-br from-navy to-primary flex items-center justify-center text-xs font-bold text-white shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element -- kleines Bild, kommt fertig von Clerk */}
                {user?.hasImage ? <img src={user.imageUrl} alt="" className="w-full h-full object-cover" /> : initials}
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-400 rounded-full border-2 border-white" />
            </div>
            {!isCollapsed && <div className="max-lg:hidden flex-1 min-w-0">
              <p className="text-sm font-bold text-navy leading-none truncate group-hover:text-primary transition-colors">{name}</p>
              <p className="text-[11px] text-slate leading-none mt-1 truncate">{ROLE_LABELS[role]}</p>
            </div>}
            {isCollapsed && <span className="max-lg:hidden lg:sr-only">Mein Profil</span>}
            <span className="text-xs font-semibold text-slate lg:hidden">Profil</span>
            {!isCollapsed && <Settings size={16} className="max-lg:hidden m-2 text-muted opacity-0 group-hover:opacity-100 transition-opacity" />}
          </Link>
          <button type="button" onClick={() => signOut()} title={isCollapsed ? "Abmelden" : undefined} className={`w-full min-h-11 flex max-lg:flex-col items-center justify-center gap-0.5 lg:gap-2 rounded-lg text-xs lg:text-[11px] font-semibold text-slate hover:text-navy hover:bg-ice transition-all ${FOCUS_RING}`}><LogOut size={isCollapsed ? 18 : 13} className="max-lg:size-[18px]" /><Label long="Abmelden" short="Abmelden" isCollapsed={isCollapsed} /></button>
        </div>
    </aside>
  );
}
