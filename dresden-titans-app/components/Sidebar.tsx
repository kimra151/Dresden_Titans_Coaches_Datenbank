"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { useClerk, useUser } from "@clerk/nextjs";
import { useRole } from "@/app/hooks/useRole";
import { ROLE_LABELS } from "@/lib/roles";
import {
  LayoutDashboard, BookOpen, PlayCircle, Activity, Dumbbell, GraduationCap,
  Calendar, PlusCircle, Settings, ChevronDown, ShieldCheck,
  LogOut, Trophy, PanelLeftClose, PanelLeftOpen, ListVideo
} from "lucide-react";


/* ===================================================================
   SIDEBAR COMPONENT (Light Theme & Props)
   =================================================================== */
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
  
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    playerDev: true, fortbildung: true, toolbox: false,
  });

  const toggleSection = (key: string) => setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  useEffect(() => { setIsMobileOpen(false); }, [pathname, setIsMobileOpen]);

  const NavItem = ({ icon, label, href, badge }: { icon: React.ReactNode; label: string; href: string; badge?: string }) => {
    const active = pathname === href;
    return (
      <Link href={href} title={isCollapsed ? label : undefined}
        className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 font-semibold text-sm active:scale-[0.98] outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${isCollapsed ? "justify-center" : ""} ${active ? "bg-ice text-navy shadow-sm border border-neutral/60" : "text-slate hover:text-navy hover:bg-ice/50 border border-transparent"}`}>
        {active && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-cyan rounded-r-full shadow-[0_0_8px_#4ec6f4]" />}
        <span className={`transition-colors duration-200 ${active ? "text-primary" : "text-muted group-hover:text-primary"}`}>{icon}</span>
        {!isCollapsed && <span className="truncate tracking-wide">{label}</span>}
        {!isCollapsed && badge && <span className="ml-auto text-[10px] font-bold bg-cyan/15 text-primary px-1.5 py-0.5 rounded-md border border-cyan/20">{badge}</span>}
      </Link>
    );
  };

  const Section = ({ title, children, sectionKey }: { title: string; children: React.ReactNode; sectionKey: string }) => {
    const isOpen = openSections[sectionKey] !== false;
    if (isCollapsed) return <div className="space-y-1 mb-4 pt-2 border-t border-neutral/40">{children}</div>;
    return (
      <div className="mb-2 pt-2 border-t border-neutral/40">
        <button onClick={() => toggleSection(sectionKey)} className="w-full flex items-center justify-between px-3 py-2 mb-1 text-[10px] font-bold text-muted uppercase tracking-[0.15em] hover:text-slate transition-colors group">
          <span className="flex items-center gap-2"><span className={`w-1.5 h-1.5 rounded-full transition-colors ${isOpen ? "bg-primary" : "bg-neutral group-hover:bg-muted"}`} />{title}</span>
          <ChevronDown size={14} className={`transition-transform duration-200 text-muted ${isOpen ? "rotate-180" : ""}`} />
        </button>
        <div className={`overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? "max-h-[500px] opacity-100" : "max-h-0 opacity-0"}`}><nav className="space-y-1 pl-2">{children}</nav></div>
      </div>
    );
  };

  return (
    <>
      {isMobileOpen && <div className="lg:hidden fixed inset-0 bg-navy/40 backdrop-blur-sm z-40 animate-fade" onClick={() => setIsMobileOpen(false)} />}

      <aside className={`fixed inset-y-0 left-0 bg-white flex flex-col z-50 border-r border-neutral/60 shadow-lg transition-all duration-300 ease-in-out ${isCollapsed ? "w-[80px]" : "w-[260px]"} lg:translate-x-0 ${isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>
        
        <div className={`h-[72px] flex items-center border-b border-neutral/40 ${isCollapsed ? "justify-center" : "px-5"}`}>
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-navy to-primary flex items-center justify-center font-black text-sm text-white shadow-md border border-white/20 shrink-0"><Trophy size={18} /></div>
            {!isCollapsed && (<div className="flex flex-col"><span className="font-bold tracking-[0.1em] text-[13px] text-navy leading-none">COACHES VAULT</span><span className="text-[9px] font-bold text-primary tracking-[0.2em] uppercase mt-1">Dresden Titans</span></div>)}
          </Link>
        </div>

        <button onClick={() => setIsCollapsed(!isCollapsed)} className="hidden lg:flex absolute top-[88px] -right-3 w-6 h-6 bg-white border border-neutral rounded-full items-center justify-center text-muted hover:text-primary hover:border-primary shadow-sm transition-colors z-50">
          {isCollapsed ? <PanelLeftOpen size={14} /> : <PanelLeftClose size={14} />}
        </button>

        <div className="flex-1 overflow-y-auto py-4 px-3 custom-scrollbar">
          <nav className="space-y-1 mb-2">
            <NavItem href="/" icon={<LayoutDashboard size={18} />} label="Dashboard" />
            <NavItem href="/resources" icon={<BookOpen size={18} />} label="Resources" badge="Neu" />
          </nav>
          <Section title="Player Development" sectionKey="playerDev">
            <NavItem href="/drills" icon={<PlayCircle size={18} />} label="Drills & Games" />
            <NavItem href="/movement" icon={<Activity size={18} />} label="Movement & Athletic" />
            <NavItem href="/workouts" icon={<Dumbbell size={18} />} label="Athletik-Workouts" />
          </Section>
          <Section title="Toolbox" sectionKey="toolbox">
            <NavItem href="/playlists" icon={<ListVideo size={18} />} label="Meine Playlists" />
            <NavItem href="/practice-plans" icon={<Calendar size={18} />} label="Trainingspläne" />
          </Section>
          <Section title="Fortbildung" sectionKey="fortbildung">
            <NavItem href="/masterclasses" icon={<GraduationCap size={18} />} label="Fortbildungen" />
          </Section>
          {can("CAN_ADMIN") && (
            <Section title="Verwaltung" sectionKey="admin">
              <NavItem href="/admin" icon={<ShieldCheck size={18} />} label="Admin" />
              <NavItem href="/admin/users" icon={<Settings size={18} />} label="Coaches & Rollen" />
            </Section>
          )}
        </div>

        <div className={`p-3 border-t border-neutral/40 bg-ice/30 space-y-2 ${isCollapsed ? "hidden" : "block"}`}>
          {can("CAN_UPLOAD") && <button type="button" onClick={onSubmitClick} className="w-full relative overflow-hidden rounded-xl transition-all duration-200 active:scale-[0.98] group">
            <div className="absolute inset-0 bg-primary group-hover:bg-navy transition-colors" />
            <div className="relative flex items-center justify-center gap-2 py-2.5 px-3 text-white font-bold text-sm"><PlusCircle size={16} className="group-hover:rotate-90 transition-transform duration-300" /><span>Content einreichen</span></div>
          </button>}
          <Link href="/profile" className="w-full text-left group flex items-center gap-3 p-2 rounded-xl bg-white border border-neutral/60 hover:border-primary/30 hover:shadow-sm transition-all">
            <div className="relative shrink-0">
              <div className="w-9 h-9 rounded-full overflow-hidden bg-gradient-to-br from-navy to-primary flex items-center justify-center text-xs font-bold text-white shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element -- kleines Bild, kommt fertig von Clerk */}
                {user?.hasImage ? <img src={user.imageUrl} alt="" className="w-full h-full object-cover" /> : initials}
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-400 rounded-full border-2 border-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-navy leading-none truncate group-hover:text-primary transition-colors">{name}</p>
              <p className="text-[11px] text-muted leading-none mt-1 truncate">{ROLE_LABELS[role]}</p>
            </div>
            <Settings size={16} className="m-2 text-muted opacity-0 group-hover:opacity-100 transition-opacity" />
          </Link>
          <button onClick={() => signOut()} className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-[11px] font-semibold text-muted hover:text-slate hover:bg-ice transition-all"><LogOut size={13} /> Abmelden</button>
        </div>
      </aside>
    </>
  );
}