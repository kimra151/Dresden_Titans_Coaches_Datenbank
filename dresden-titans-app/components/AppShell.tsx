// components/AppShell.tsx
"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import Sidebar from "./Sidebar";
import Header from "./Header";

// Eigenes Bundle: Die meisten Seitenaufrufe brauchen das Formular nicht
const SubmitContentModal = dynamic(() => import("./SubmitContentModal"), { ssr: false });

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false); // NEU: Desktop Collapse State
  const [isSubmitOpen, setIsSubmitOpen] = useState(false);
  const pathname = usePathname();

  // Login und Registrierung ohne Menü und Kopfzeile
  if (/^\/sign-(in|up)(\/|$)/.test(pathname)) return <>{children}</>;

  return (
    <>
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
        
        <Header onMenuClick={() => setIsMobileSidebarOpen(true)} onSubmitClick={() => setIsSubmitOpen(true)} />
        
        <main className="p-4 md:p-8 flex-1 bg-ice">
          {children}
        </main>
      </div>

      {/* Bleibt im Baum, damit Eingaben das Schließen überstehen */}
      <SubmitContentModal isOpen={isSubmitOpen} onClose={() => setIsSubmitOpen(false)} />
    </>
  );
}