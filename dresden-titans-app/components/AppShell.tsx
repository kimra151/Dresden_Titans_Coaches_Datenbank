// components/AppShell.tsx
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useClerk } from "@clerk/nextjs";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import Sidebar from "./Sidebar";
import Header from "./Header";
import { AppSettingsProvider } from "./AppSettingsContext";

// Eigenes Bundle: Die meisten Seitenaufrufe brauchen das Formular nicht
const SubmitContentModal = dynamic(() => import("./SubmitContentModal"), { ssr: false });

interface AppShellProps {
  children: React.ReactNode;
  /** Coach, und der Wartungsmodus ist an */
  isLockedOut: boolean;
  /** Admin, und der Wartungsmodus ist an */
  isMaintenanceForAdmin: boolean;
  announcement: string | null;
  maxVideoMB: number;
  inactiveCategories: string[];
}

export default function AppShell({ children, isLockedOut, isMaintenanceForAdmin, announcement, maxVideoMB, inactiveCategories }: AppShellProps) {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false); // NEU: Desktop Collapse State
  const [isSubmitOpen, setIsSubmitOpen] = useState(false);
  const pathname = usePathname();
  const { signOut } = useClerk();
  const settings = useMemo(() => ({ maxVideoMB, inactiveCategories }), [maxVideoMB, inactiveCategories]);

  // Login und Registrierung ohne Menü und Kopfzeile
  if (/^\/sign-(in|up)(\/|$)/.test(pathname)) return <>{children}</>;

  if (isLockedOut) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 p-8 text-center">
        <h1 className="text-2xl font-bold text-navy">Wartungsarbeiten</h1>
        <p className="text-slate">Der Coaches Vault ist gerade in Wartung. Bitte versuche es später noch einmal.</p>
        {announcement && <p className="font-semibold text-navy [overflow-wrap:anywhere]">{announcement}</p>}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => location.reload()}
            className="rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white hover:bg-navy outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40"
          >
            Erneut versuchen
          </button>
          <button
            type="button"
            onClick={() => signOut()}
            className="rounded-xl px-5 py-2.5 text-sm font-semibold text-slate hover:bg-ice hover:text-navy outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40"
          >
            Abmelden
          </button>
        </div>
      </main>
    );
  }

  return (
    <AppSettingsProvider value={settings}>
      <Sidebar 
        isMobileOpen={isMobileSidebarOpen} 
        setIsMobileOpen={setIsMobileSidebarOpen} 
        isCollapsed={isCollapsed}
        setIsCollapsed={setIsCollapsed}
        onSubmitClick={() => setIsSubmitOpen(true)}
      />

      {/* 
        WICHTIG: Das padding-left ändert sich je nach Collapse-Status!
        260px wenn ausgeklappt, 80px wenn eingeklappt.
      */}
      <div className={`flex flex-col min-h-screen transition-all duration-300 ${isCollapsed ? "lg:pl-[80px]" : "lg:pl-[260px]"}`}>
        {isMaintenanceForAdmin && (
          <div className="bg-red-50 px-4 py-2 text-center text-sm font-semibold text-red-700">
            Der Wartungsmodus ist an, Coaches sind ausgesperrt.{" "}
            <Link href="/admin/settings" className="underline">Zu den Einstellungen</Link>
          </div>
        )}
        <Header onMenuClick={() => setIsMobileSidebarOpen(true)} onSubmitClick={() => setIsSubmitOpen(true)} />
        {announcement && (
          <aside aria-label="Ankündigung" className="break-words bg-cyan/20 px-4 py-2 text-center text-sm font-semibold text-navy [overflow-wrap:anywhere]">
            {announcement}
          </aside>
        )}
        
        <main className="p-4 md:p-8 flex-1 bg-ice">
          {children}
        </main>
      </div>

      {/* Bleibt im Baum, damit Eingaben das Schließen überstehen */}
      <SubmitContentModal isOpen={isSubmitOpen} onClose={() => setIsSubmitOpen(false)} />
    </AppSettingsProvider>
  );
}