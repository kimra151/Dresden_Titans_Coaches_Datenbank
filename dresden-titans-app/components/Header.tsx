"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, Bell, Menu, Command, ChevronRight, PlusCircle } from "lucide-react";

// Hilfsfunktion für Breadcrumbs (macht den Pfad lesbar)
function formatBreadcrumbSegment(segment: string) {
  const decoded = decodeURIComponent(segment);
  if (decoded === "") return "Dashboard";
  return decoded
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export default function Header({ onMenuClick }: { onMenuClick: () => void }) {
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);

  // Erkennt, ob der User gescrollt hat (für subtilen Schatten)
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Breadcrumbs generieren
  const segments = pathname.split("/").filter(Boolean);
  const breadcrumbs = segments.map((segment, index) => {
    const href = `/${segments.slice(0, index + 1).join("/")}`;
    const label = formatBreadcrumbSegment(segment);
    const isLast = index === segments.length - 1;
    return { href, label, isLast };
  });

  return (
    <header
      className={`sticky top-0 z-50 h-[72px] flex items-center gap-4 px-4 md:px-8 
      bg-white border-b transition-all duration-300
      ${isScrolled ? "border-neutral/60 shadow-sm" : "border-neutral/40"}`}
    >
      {/* Mobile Menu Trigger */}
      <button
        onClick={onMenuClick}
        className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-ice text-slate transition-colors"
        aria-label="Menü öffnen"
      >
        <Menu size={22} />
      </button>

      {/* Breadcrumbs (Orientierung) */}
      <nav className="hidden md:flex items-center gap-1.5 text-sm">
        <Link
          href="/"
          className="font-semibold text-muted hover:text-navy transition-colors"
        >
          Home
        </Link>
        {breadcrumbs.map((crumb) => (
          <div key={crumb.href} className="flex items-center gap-1.5">
            <ChevronRight size={14} className="text-neutral" />
            {crumb.isLast ? (
              <span className="font-bold text-navy">{crumb.label}</span>
            ) : (
              <Link
                href={crumb.href}
                className="font-semibold text-muted hover:text-navy transition-colors"
              >
                {crumb.label}
              </Link>
            )}
          </div>
        ))}
      </nav>

      {/* Suchleiste (Spotlight Style) */}
      <div className="flex-1 flex justify-center">
        <button
          className="w-full max-w-md group flex items-center gap-3 px-4 py-2 rounded-xl 
          bg-ice/60 border border-neutral/60 hover:border-primary/50 hover:bg-white 
          text-muted hover:text-navy transition-all duration-200"
        >
          <Search size={16} className="group-hover:text-primary transition-colors" />
          <span className="text-sm font-medium flex-1 text-left">
            Drills, Coaches, Playlists suchen...
          </span>
          <kbd className="hidden md:flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-bold text-muted bg-white border border-neutral rounded-md shadow-sm">
            <Command size={10} /> K
          </kbd>
        </button>
      </div>

      {/* Action Buttons (Rechts) */}
      <div className="flex items-center gap-2 md:gap-3">
        {/* Quick Add Button (Mobile) */}
        <button
          className="lg:hidden p-2 rounded-lg bg-primary text-white shadow-sm hover:bg-navy transition-colors"
          aria-label="Content hinzufügen"
        >
          <PlusCircle size={20} />
        </button>

        {/* Notifications */}
        <button
          className="relative p-2 rounded-lg hover:bg-ice text-muted hover:text-navy transition-colors group"
          aria-label="Benachrichtigungen"
        >
          <Bell size={20} className="group-hover:text-primary transition-colors" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-cyan rounded-full border-2 border-white animate-pulse"></span>
        </button>

        {/* User Avatar */}
        <button className="flex items-center gap-2 p-1 pr-2 rounded-full hover:bg-ice transition-colors group">
          <div className="relative">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-navy to-primary flex items-center justify-center text-xs font-bold text-white shadow-sm">
              SL
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-green-400 rounded-full border-2 border-white"></div>
          </div>
          <span className="hidden md:block text-sm font-bold text-navy group-hover:text-primary transition-colors">
            Steve
          </span>
        </button>
      </div>
    </header>
  );
}