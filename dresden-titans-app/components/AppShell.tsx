// components/AppShell.tsx
"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useClerk } from "@clerk/nextjs";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import Sidebar from "./Sidebar";
import BottomNav from "./BottomNav";
import Header from "./Header";
import { AppSettingsProvider } from "./AppSettingsContext";

// Eigenes Bundle: Die meisten Seitenaufrufe brauchen das Formular nicht
const SubmitContentModal = dynamic(() => import("../features/drills/components/SubmitContentModal"), {
  ssr: false,
});

// Ohne eigene Wahl startet das Menü am Touchgerät eingeklappt. Auf dem Server und bei der Hydration false.
function subscribeCoarse(notify: () => void) {
  const query = window.matchMedia("(pointer: coarse)");
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}
const isCoarse = () => window.matchMedia("(pointer: coarse)").matches;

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

export default function AppShell({
  children,
  isLockedOut,
  isMaintenanceForAdmin,
  announcement,
  maxVideoMB,
  inactiveCategories,
}: AppShellProps) {
  const [collapsedChoice, setCollapsedChoice] = useState<boolean | null>(null);
  const coarse = useSyncExternalStore(subscribeCoarse, isCoarse, () => false);
  const isCollapsed = collapsedChoice ?? coarse;
  const [isSubmitOpen, setIsSubmitOpen] = useState(false);
  const pathname = usePathname();
  const { signOut } = useClerk();
  const settings = useMemo(
    () => ({ maxVideoMB, inactiveCategories }),
    [maxVideoMB, inactiveCategories],
  );

  // Login und Registrierung ohne Menü und Kopfzeile
  if (/^\/sign-(in|up)(\/|$)/.test(pathname)) return <>{children}</>;

  if (isLockedOut) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-8 text-center">
        <h1 className="text-2xl font-bold text-navy">Wartungsarbeiten</h1>
        <p className="text-slate">
          Der Coaches Vault ist gerade in Wartung. Bitte versuche es später noch
          einmal.
        </p>
        {announcement && (
          <p className="font-semibold text-navy [overflow-wrap:anywhere]">
            {announcement}
          </p>
        )}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => location.reload()}
            className="min-h-11 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white hover:bg-navy outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40"
          >
            Erneut versuchen
          </button>
          <button
            type="button"
            onClick={() => signOut()}
            className="min-h-11 rounded-xl px-5 py-2.5 text-sm font-semibold text-slate hover:bg-ice hover:text-navy outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40"
          >
            Abmelden
          </button>
        </div>
      </main>
    );
  }

  return (
    <AppSettingsProvider value={settings}>
      <a
        href="#inhalt"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[60] focus:rounded-xl focus:bg-navy focus:px-5 focus:py-3 focus:text-sm focus:font-bold focus:text-white"
      >
        Zum Inhalt springen
      </a>
      <Sidebar
        isCollapsed={isCollapsed}
        setIsCollapsed={setCollapsedChoice}
        animate={collapsedChoice !== null}
        onSubmitClick={() => setIsSubmitOpen(true)}
      />
      <BottomNav />

      {/* Ab md steht die Leiste links (80px), ab lg je nach Einklappen 80 oder 260px */}
      <div
        className={`flex flex-col min-h-dvh md:pl-[80px] ${collapsedChoice !== null ? "transition-[padding] duration-300 motion-reduce:transition-none" : ""} ${isCollapsed ? "lg:pl-[80px]" : "lg:pl-[260px]"}`}
      >
        <Header onSubmitClick={() => setIsSubmitOpen(true)} />
        {isMaintenanceForAdmin && (
          <div className="bg-red-50 px-4 py-2 text-center text-sm font-semibold text-red-700">
            Der Wartungsmodus ist an, Coaches sind ausgesperrt.{" "}
            <Link href="/admin/settings" className="underline">
              Zu den Einstellungen
            </Link>
          </div>
        )}
        {announcement && (
          <aside
            aria-label="Ankündigung"
            className="break-words bg-cyan/20 px-4 py-2 text-center text-sm font-semibold text-navy [overflow-wrap:anywhere]"
          >
            {announcement}
          </aside>
        )}

        <main
          id="inhalt"
          tabIndex={-1}
          className="p-4 pb-[calc(1rem+var(--spacing-bottomnav))] md:p-8 md:pb-[calc(2rem+var(--spacing-bottomnav))] flex-1 bg-ice outline-none"
        >
          {children}
        </main>
      </div>

      {/* Bleibt im Baum, damit Eingaben das Schließen überstehen */}
      <SubmitContentModal
        isOpen={isSubmitOpen}
        onClose={() => setIsSubmitOpen(false)}
      />
    </AppSettingsProvider>
  );
}
