"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { useClerk, useUser } from "@clerk/nextjs";
import { useRole } from "@/app/hooks/useRole";
import { ROLE_LABELS } from "@/lib/roles";
import {
  LayoutDashboard, BookOpen, PlayCircle, GraduationCap,
  Calendar, PlusCircle, Settings, ChevronDown, ShieldCheck,
  LogOut, Trophy, PanelLeftClose, PanelLeftOpen, ListVideo, X
} from "lucide-react";

const FOCUS_RING = "outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40";

/** Auch auf Unterseiten aktiv, „Admin“ aber nicht unter dem eigenen Menüpunkt „Coaches & Rollen“ */
function isActive(href: string, pathname: string) {
  if (href === "/admin" && pathname.startsWith("/admin/users")) return false;
  return pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
}

function NavItem({ icon, label, href, badge, isCollapsed }: { icon: React.ReactNode; label: string; href: string; badge?: string; isCollapsed: boolean }) {
  const pathname = usePathname();
  const active = isActive(href, pathname);
  return (
    <Link href={href} title={isCollapsed ? label : undefined} aria-label={isCollapsed ? label : undefined}
      aria-current={pathname === href ? "page" : active ? "true" : undefined}
      className={`group relative flex min-h-11 items-center gap-3 px-3 rounded-xl transition-all duration-200 font-semibold text-sm active:scale-[0.98] ${FOCUS_RING} ${isCollapsed ? "justify-center" : ""} ${active ? "bg-ice text-navy shadow-sm border border-neutral/60" : "text-slate hover:text-navy hover:bg-ice/50 border border-transparent"}`}>
      {active && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-cyan rounded-r-full" />}
      <span className={`transition-colors duration-200 ${active ? "text-primary" : "text-muted group-hover:text-primary"}`}>{icon}</span>
      {!isCollapsed && <span className="truncate tracking-wide">{label}</span>}
      {!isCollapsed && badge && <span className="ml-auto text-[10px] font-bold bg-cyan/15 text-primary px-1.5 py-0.5 rounded-md border border-cyan/20">{badge}</span>}
    </Link>
  );
}

function Section({ title, children, isCollapsed }: { title: string; children: React.ReactNode; isCollapsed: boolean }) {
  const [isOpen, setIsOpen] = useState(true);
  const listId = useId();
  if (isCollapsed) return <div className="space-y-1 mb-4 pt-2 border-t border-neutral/40">{children}</div>;
  return (
    <div className="mb-2 pt-2 border-t border-neutral/40">
      <button type="button" onClick={() => setIsOpen(!isOpen)} aria-expanded={isOpen} aria-controls={listId} className={`w-full min-h-11 flex items-center justify-between rounded-lg px-3 text-[10px] font-bold text-muted uppercase tracking-[0.15em] hover:text-slate transition-colors group ${FOCUS_RING}`}>
        <span className="flex items-center gap-2"><span className={`w-1.5 h-1.5 rounded-full transition-colors ${isOpen ? "bg-primary" : "bg-neutral group-hover:bg-muted"}`} />{title}</span>
        <ChevronDown size={14} className={`transition-transform duration-200 text-muted ${isOpen ? "rotate-180" : ""}`} />
      </button>
      {/* invisible nimmt die Links zugeklappter Bereiche aus der Tab-Reihenfolge */}
      <div id={listId} className={`transition-all duration-300 ease-in-out motion-reduce:transition-none ${isOpen ? "max-h-[500px] opacity-100" : "invisible max-h-0 overflow-hidden opacity-0"}`}><div className="space-y-1 pl-2">{children}</div></div>
    </div>
  );
}

export default function Sidebar({ 
  isMobileOpen, 
  setIsMobileOpen,
  isCollapsed,
  setIsCollapsed,
  onSubmitClick
}: { 
  isMobileOpen: boolean; 
  setIsMobileOpen: (open: boolean) => void;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  onSubmitClick: () => void;
}) {
  const pathname = usePathname();
  const { user } = useUser();
  const { signOut } = useClerk();
  const { role, can } = useRole();
  const name = user?.fullName || user?.username || user?.primaryEmailAddress?.emailAddress || "";
  const initials = name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  
  const closeRef = useRef<HTMLButtonElement>(null);

  // Für die Zurück-Taste. Links schließen das Menü schon beim Klick, auch wenn die Seite gleich bleibt.
  useEffect(() => { setIsMobileOpen(false); }, [pathname, setIsMobileOpen]);
  useEffect(() => { if (isMobileOpen) closeRef.current?.focus(); }, [isMobileOpen]);

  return (
    <>
      {isMobileOpen && <div className="lg:hidden fixed inset-0 bg-navy/40 backdrop-blur-sm z-40 touch-none animate-fade motion-reduce:animate-none" onClick={() => setIsMobileOpen(false)} />}

      {/* Geschlossen unsichtbar, damit es am Handy niemand mit Tab oder Screenreader erreicht. Beim Öffnen sofort sichtbar, sonst nimmt es den Fokus nicht an. */}
      <aside id="hauptmenue" aria-label="Menü" onClick={(event) => { if ((event.target as Element).closest("a")) setIsMobileOpen(false); }} className={`fixed inset-y-0 left-0 bg-white flex flex-col z-50 pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] border-r border-neutral/60 shadow-lg duration-300 ease-in-out motion-reduce:transition-none ${isCollapsed ? "w-[80px]" : "w-[260px]"} ${isMobileOpen ? "transition-[width,translate]" : "transition-[width,translate,visibility] invisible -translate-x-full lg:visible lg:translate-x-0"}`}>
        
        <div className={`h-[72px] flex items-center border-b border-neutral/40 ${isCollapsed ? "justify-center" : "px-5"}`}>
          <Link href="/" aria-label="Coaches Vault, zum Dashboard" className={`flex min-h-11 items-center gap-3 rounded-lg group ${FOCUS_RING}`}>
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-navy to-primary flex items-center justify-center font-black text-sm text-white shadow-md border border-white/20 shrink-0"><Trophy size={18} /></div>
            {!isCollapsed && (<div className="flex flex-col"><span className="font-bold tracking-[0.1em] text-[13px] text-navy leading-none">COACHES VAULT</span><span className="text-[9px] font-bold text-primary tracking-[0.2em] uppercase mt-1">Dresden Titans</span></div>)}
          </Link>
          <button ref={closeRef} type="button" onClick={() => setIsMobileOpen(false)} aria-label="Menü schließen" className={`lg:hidden ml-auto -mr-2 flex size-11 items-center justify-center rounded-lg text-slate hover:bg-ice hover:text-navy ${FOCUS_RING}`}>
            <X size={20} />
          </button>
        </div>

        <button type="button" onClick={() => setIsCollapsed(!isCollapsed)} aria-label="Menü einklappen" aria-pressed={isCollapsed} className={`hidden lg:flex absolute top-[60px] -right-3 w-6 h-6 bg-white border border-neutral rounded-full items-center justify-center text-muted hover:text-primary hover:border-primary shadow-sm transition-colors z-50 after:absolute after:-inset-[11px] ${FOCUS_RING}`}>
          {isCollapsed ? <PanelLeftOpen size={14} /> : <PanelLeftClose size={14} />}
        </button>

        <nav aria-label="Hauptmenü" className="flex-1 overflow-y-auto overscroll-contain py-4 px-3 [scrollbar-width:thin]">
          <div className="space-y-1 mb-2">
            <NavItem isCollapsed={isCollapsed} href="/" icon={<LayoutDashboard size={18} />} label="Dashboard" />
            <NavItem isCollapsed={isCollapsed} href="/resources" icon={<BookOpen size={18} />} label="Resources" badge="Neu" />
          </div>
          <Section title="Player Development" isCollapsed={isCollapsed}>
            <NavItem isCollapsed={isCollapsed} href="/drills" icon={<PlayCircle size={18} />} label="Drills & Games" />
          </Section>
          <Section title="Toolbox" isCollapsed={isCollapsed}>
            <NavItem isCollapsed={isCollapsed} href="/playlists" icon={<ListVideo size={18} />} label="Meine Playlists" />
            <NavItem isCollapsed={isCollapsed} href="/practice-plans" icon={<Calendar size={18} />} label="Trainingspläne" />
          </Section>
          <Section title="Fortbildung" isCollapsed={isCollapsed}>
            <NavItem isCollapsed={isCollapsed} href="/masterclasses" icon={<GraduationCap size={18} />} label="Fortbildungen" />
          </Section>
          {can("CAN_ADMIN") && (
            <Section title="Verwaltung" isCollapsed={isCollapsed}>
              <NavItem isCollapsed={isCollapsed} href="/admin" icon={<ShieldCheck size={18} />} label="Admin" />
              <NavItem isCollapsed={isCollapsed} href="/admin/users" icon={<Settings size={18} />} label="Coaches & Rollen" />
            </Section>
          )}
        </nav>

        <div className="p-3 border-t border-neutral/40 bg-ice/30 space-y-2">
          {can("CAN_UPLOAD") && <button type="button" onClick={onSubmitClick} title={isCollapsed ? "Content einreichen" : undefined} aria-label="Content einreichen" className={`w-full relative overflow-hidden rounded-xl transition-all duration-200 active:scale-[0.98] group ${FOCUS_RING}`}>
            <div className="absolute inset-0 bg-primary group-hover:bg-navy transition-colors" />
            <div className="relative flex items-center justify-center gap-2 min-h-11 px-3 text-white font-bold text-sm"><PlusCircle size={16} className="group-hover:rotate-90 transition-transform duration-300" />{!isCollapsed && <span>Content einreichen</span>}</div>
          </button>}
          <Link href="/profile" title={isCollapsed ? "Mein Profil" : undefined} aria-label={isCollapsed ? "Mein Profil" : undefined} className={`w-full text-left group flex items-center gap-3 p-2 rounded-xl bg-white border border-neutral/60 hover:border-primary/30 hover:shadow-sm transition-all ${isCollapsed ? "justify-center" : ""} ${FOCUS_RING}`}>
            <div className="relative shrink-0">
              <div className="w-9 h-9 rounded-full overflow-hidden bg-gradient-to-br from-navy to-primary flex items-center justify-center text-xs font-bold text-white shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element -- kleines Bild, kommt fertig von Clerk */}
                {user?.hasImage ? <img src={user.imageUrl} alt="" className="w-full h-full object-cover" /> : initials}
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-400 rounded-full border-2 border-white" />
            </div>
            {!isCollapsed && <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-navy leading-none truncate group-hover:text-primary transition-colors">{name}</p>
              <p className="text-[11px] text-muted leading-none mt-1 truncate">{ROLE_LABELS[role]}</p>
            </div>}
            {!isCollapsed && <Settings size={16} className="m-2 text-muted opacity-0 group-hover:opacity-100 transition-opacity" />}
          </Link>
          <button type="button" onClick={() => signOut()} title={isCollapsed ? "Abmelden" : undefined} aria-label="Abmelden" className={`w-full min-h-11 flex items-center justify-center gap-2 rounded-lg text-[11px] font-semibold text-muted hover:text-slate hover:bg-ice transition-all ${FOCUS_RING}`}><LogOut size={isCollapsed ? 18 : 13} /> {!isCollapsed && "Abmelden"}</button>
        </div>
      </aside>
    </>
  );
}
