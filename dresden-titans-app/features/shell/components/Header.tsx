"use client";

import { useState, useEffect, useRef, type FormEvent, type MouseEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { UserButton, useUser } from "@clerk/nextjs";
import { useRole } from "@/features/auth/useRole";
import { addRecentSearch } from "@/features/drills/recent-searches";
import { breadcrumbs, topBar } from "@/shared/lib/breadcrumbs";
import { Search, Command, ChevronRight, ChevronLeft, Plus, X, CircleUser } from "lucide-react";

const FOCUS_RING = "outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40";

export default function Header({ onSubmitClick }: { onSubmitClick: () => void }) {
  const pathname = usePathname();
  const { user } = useUser();
  const { can } = useRole();
  const [isScrolled, setIsScrolled] = useState(false);
  // Unter md klappt die Suche das Formular in der Top-Bar auf
  const [searchOpen, setSearchOpen] = useState(false);
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setSearchOpen(false);
  }
  const router = useRouter();
  const searchRef = useRef<HTMLInputElement>(null);
  const searchButtonRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  // Fokus ins Feld beim Öffnen, beim Schließen zurück aufs Symbol
  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
    else if (wasOpen.current) searchButtonRef.current?.focus();
    wasOpen.current = searchOpen;
  }, [searchOpen]);

  // ⌘K oder Strg+K springt ins Suchfeld
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      // Unter md ist das Feld ausgeblendet, bis die Suche offen ist. Die Bibliothek hat dort ihr eigenes.
      if (searchRef.current?.offsetParent) searchRef.current.select();
      else if (searchButtonRef.current) setSearchOpen(true);
      else document.querySelector<HTMLInputElement>('main input[type="search"]')?.select();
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
    setSearchOpen(false);
  }

  // Kam man von genau diesem Pfad, geht Zurück im Verlauf: Filter und Scrollposition bleiben
  function handleBack(event: MouseEvent, back: string) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const { navigation } = window as Window & { navigation?: { currentEntry: { index: number } | null; entries(): { url: string | null }[] } };
    const index = navigation?.currentEntry?.index ?? -1;
    const previous = index > 0 ? navigation?.entries()[index - 1]?.url : null;
    if (!previous) return;
    const url = new URL(previous);
    if (url.origin !== location.origin || url.pathname !== back) return;
    event.preventDefault();
    router.back();
  }

  // Erkennt, ob der User gescrollt hat (für subtilen Schatten)
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const crumbs = breadcrumbs(pathname);
  const { title, back } = topBar(pathname);

  return (
    <header
      className={`sticky top-0 z-30 h-topbar flex items-center gap-2 md:gap-4 pt-[env(safe-area-inset-top)] px-4 md:px-8
      bg-white border-b transition-all duration-300
      ${isScrolled ? "border-neutral/60 shadow-sm" : "border-neutral md:border-neutral/40"}`}
    >
      {/* Titel unter md, Zurück zum Bereich bis lg: erst dort gibt es die Brotkrumen */}
      <div className={`flex min-w-0 items-center max-md:flex-1 ${searchOpen ? "max-md:hidden" : ""} ${back ? "lg:hidden" : "md:hidden"}`}>
        {back && (
          <Link href={back} onClick={(event) => handleBack(event, back)} aria-label={`Zurück zu ${title}`} className={`-ml-3 flex size-11 shrink-0 items-center justify-center rounded-xl text-navy active:bg-ice ${FOCUS_RING}`}>
            <ChevronLeft size={22} aria-hidden />
          </Link>
        )}
        <span className="md:hidden truncate font-montserrat text-xl font-bold text-navy">{title}</span>
      </div>

      {/* Breadcrumbs (Orientierung) */}
      <nav aria-label="Brotkrumen" className="hidden lg:block">
        <ol className="flex items-center gap-1.5 whitespace-nowrap text-sm">
          {[{ label: "Dashboard", href: "/" }, ...crumbs].map((crumb, index) => (
            <li key={index} className="flex items-center gap-1.5">
              {index > 0 && <ChevronRight size={14} className="text-neutral" aria-hidden />}
              {index === crumbs.length ? (
                <span aria-current="page" className="font-bold text-navy">{crumb.label}</span>
              ) : crumb.href ? (
                <Link href={crumb.href} className={`rounded font-semibold text-slate hover:text-navy transition-colors ${FOCUS_RING}`}>
                  {crumb.label}
                </Link>
              ) : (
                <span className="font-semibold text-slate">{crumb.label}</span>
              )}
            </li>
          ))}
        </ol>
      </nav>

      {/* Drill-Suche, führt in die Bibliothek */}
      <div className={`flex-1 flex items-center justify-center min-w-0 ${searchOpen ? "" : "max-md:hidden"}`}>
        <form role="search" aria-label="Drill-Suche" onSubmit={handleSearch} onKeyDown={(event) => { if (event.key === "Escape" && searchOpen) setSearchOpen(false); }} className="relative w-full max-w-md group">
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
            text-navy placeholder:text-slate outline-none hover:border-primary/50 hover:bg-white focus:border-primary/50 focus:bg-white
            focus:ring-[3px] focus:ring-primary/20 transition-all duration-200 [&::-webkit-search-cancel-button]:hidden"
          />
          <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 hidden md:flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-bold text-slate bg-white border border-neutral rounded-md shadow-sm">
            <Command size={10} /> K
          </kbd>
        </form>
        <button type="button" onClick={() => setSearchOpen(false)} aria-label="Suche schließen" className={`md:hidden -mr-3 flex size-11 shrink-0 items-center justify-center rounded-xl text-navy active:bg-ice ${FOCUS_RING}`}>
          <X size={22} aria-hidden />
        </button>
      </div>

      {/* Symbole unter md */}
      <div className={`${searchOpen ? "hidden" : "flex"} md:hidden items-center`}>
        {pathname !== "/drills" && (
          <button ref={searchButtonRef} type="button" onClick={() => setSearchOpen(true)} aria-label="Suche öffnen" className={`flex size-11 items-center justify-center rounded-xl text-navy active:bg-ice ${FOCUS_RING}`}>
            <Search size={22} aria-hidden />
          </button>
        )}
        {can("CAN_UPLOAD") && (
          <button type="button" onClick={onSubmitClick} aria-label="Drill einreichen" className={`-mr-3 flex size-11 items-center justify-center rounded-xl text-navy active:bg-ice ${FOCUS_RING}`}>
            <Plus size={22} aria-hidden />
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 md:gap-3">
        {/* User Avatar */}
        <div className="max-md:hidden flex items-center gap-2 p-1 pr-2">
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