"use client";

import { useState, useEffect, useRef, type FormEvent, type RefObject } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { UserButton, useUser } from "@clerk/nextjs";
import { useRole } from "@/app/hooks/useRole";
import { addRecentSearch } from "@/lib/recent-searches";
import { breadcrumbs } from "@/lib/breadcrumbs";
import { Search, Menu, Command, ChevronRight, PlusCircle, CircleUser } from "lucide-react";

const FOCUS_RING = "outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40";

export default function Header({
  onMenuClick,
  isMenuOpen,
  menuButtonRef,
  onSubmitClick,
}: {
  onMenuClick: () => void;
  isMenuOpen: boolean;
  menuButtonRef: RefObject<HTMLButtonElement | null>;
  onSubmitClick: () => void;
}) {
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

  const crumbs = breadcrumbs(pathname);

  return (
    <header
      className={`sticky top-0 z-30 h-[72px] flex items-center gap-4 px-4 md:px-8 
      bg-white border-b transition-all duration-300
      ${isScrolled ? "border-neutral/60 shadow-sm" : "border-neutral/40"}`}
    >
      {/* Mobile Menu Trigger */}
      <button
        ref={menuButtonRef}
        type="button"
        onClick={onMenuClick}
        aria-expanded={isMenuOpen}
        aria-controls="hauptmenue"
        className={`lg:hidden flex size-11 shrink-0 items-center justify-center -ml-2 rounded-lg hover:bg-ice text-slate transition-colors ${FOCUS_RING}`}
        aria-label="Menü öffnen"
      >
        <Menu size={22} />
      </button>

      {/* Breadcrumbs (Orientierung) */}
      <nav aria-label="Brotkrumen" className="hidden lg:block">
        <ol className="flex items-center gap-1.5 whitespace-nowrap text-sm">
          {[{ label: "Dashboard", href: "/" }, ...crumbs].map((crumb, index) => (
            <li key={index} className="flex items-center gap-1.5">
              {index > 0 && <ChevronRight size={14} className="text-neutral" aria-hidden />}
              {index === crumbs.length ? (
                <span aria-current="page" className="font-bold text-navy">{crumb.label}</span>
              ) : crumb.href ? (
                <Link href={crumb.href} className={`rounded font-semibold text-muted hover:text-navy transition-colors ${FOCUS_RING}`}>
                  {crumb.label}
                </Link>
              ) : (
                <span className="font-semibold text-muted">{crumb.label}</span>
              )}
            </li>
          ))}
        </ol>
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
            className="w-full min-h-11 pl-10 pr-2 md:pr-16 py-2 rounded-xl bg-ice/60 border border-neutral/60 text-base md:text-sm font-medium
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
            className={`lg:hidden flex size-11 items-center justify-center rounded-lg bg-primary text-white shadow-sm hover:bg-navy transition-colors ${FOCUS_RING}`}
            aria-label="Drill einreichen"
          >
            <PlusCircle size={20} />
          </button>
        )}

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