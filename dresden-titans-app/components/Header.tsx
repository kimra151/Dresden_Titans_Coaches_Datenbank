"use client";

import { useState, useEffect, useRef, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { UserButton, useUser } from "@clerk/nextjs";
import { useRole } from "@/app/hooks/useRole";
import { addRecentSearch } from "@/lib/recent-searches";
import { Search, Bell, Menu, Command, ChevronRight, PlusCircle, CircleUser } from "lucide-react";

// Hilfsfunktion für Breadcrumbs (macht den Pfad lesbar)
function formatBreadcrumbSegment(segment: string) {
  const decoded = decodeURIComponent(segment);
  if (decoded === "") return "Dashboard";
  return decoded
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export default function Header({ onMenuClick, onSubmitClick }: { onMenuClick: () => void; onSubmitClick: () => void }) {
  const pathname = usePathname();
  const { user } = useUser();
  const { can } = useRole();
  const [isScrolled, setIsScrolled] = useState(false);
  const router = useRouter();
  const searchRef = useRef<HTMLInputElement>(null);

  // ⌘K oder Strg+K springt ins Suchfeld
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      searchRef.current?.select();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const search = searchRef.current?.value.trim();
    if (!search) return;
    addRecentSearch(search);
    router.push(`/drills?${new URLSearchParams({ search })}`);
    // In der Bibliothek steht der Begriff im Suchfeld der Filterleiste
    event.currentTarget.reset();
    searchRef.current?.blur();
  }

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

      {/* Drill-Suche, führt in die Bibliothek */}
      <div className="flex-1 flex justify-center min-w-0">
        <form role="search" aria-label="Drill-Suche" onSubmit={handleSearch} className="relative w-full max-w-md group">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted group-focus-within:text-primary transition-colors"
            aria-hidden
          />
          <input
            ref={searchRef}
            name="search"
            type="search"
            enterKeyHint="search"
            maxLength={100}
            aria-label="Drills suchen"
            aria-keyshortcuts="Meta+K Control+K"
            placeholder="Drills suchen…"
            className="w-full pl-10 pr-2 md:pr-16 py-2 rounded-xl bg-ice/60 border border-neutral/60 text-base md:text-sm font-medium
            text-navy placeholder:text-muted outline-none hover:border-primary/50 hover:bg-white focus:border-primary/50 focus:bg-white
            focus:ring-[3px] focus:ring-primary/20 transition-all duration-200 [&::-webkit-search-cancel-button]:hidden"
          />
          <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 hidden md:flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-bold text-muted bg-white border border-neutral rounded-md shadow-sm">
            <Command size={10} /> K
          </kbd>
        </form>
      </div>

      {/* Action Buttons (Rechts) */}
      <div className="flex items-center gap-2 md:gap-3">
        {/* Quick Add Button (Mobile) */}
        {can("CAN_UPLOAD") && (
          <button
            type="button"
            onClick={onSubmitClick}
            className="lg:hidden p-2 rounded-lg bg-primary text-white shadow-sm hover:bg-navy transition-colors"
            aria-label="Drill einreichen"
          >
            <PlusCircle size={20} />
          </button>
        )}

        {/* Notifications */}
        <button
          className="relative p-2 rounded-lg hover:bg-ice text-muted hover:text-navy transition-colors group"
          aria-label="Benachrichtigungen"
        >
          <Bell size={20} className="group-hover:text-primary transition-colors" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-cyan rounded-full border-2 border-white animate-pulse"></span>
        </button>

        {/* User Avatar */}
        <div className="flex items-center gap-2 p-1 pr-2">
          <UserButton>
            <UserButton.MenuItems>
              <UserButton.Link label="Mein Profil" labelIcon={<CircleUser size={16} />} href="/profile" />
            </UserButton.MenuItems>
          </UserButton>
          <span className="hidden md:block text-sm font-bold text-navy">{user?.firstName || user?.username}</span>
        </div>
      </div>
    </header>
  );
}