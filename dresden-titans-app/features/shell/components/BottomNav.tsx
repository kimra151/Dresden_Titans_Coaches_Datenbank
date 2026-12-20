"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { useClerk } from "@clerk/nextjs";
import { Ellipsis, LogOut, X } from "lucide-react";
import { useRole } from "@/features/auth/useRole";
import { MORE_ITEMS, TAB_ITEMS, activeTab } from "@/features/shell/navigation";

const FOCUS_RING =
  "outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40";
const TAP =
  "select-none [-webkit-tap-highlight-color:transparent] active:bg-ice";
const MAX_WAIT_MS = 3000;

const storageKey = (path: string) => `scroll:${path}`;

function readScroll(path: string) {
  try {
    return Number(sessionStorage.getItem(storageKey(path))) || 0;
  } catch {
    return 0;
  }
}

export default function BottomNav() {
  const pathname = usePathname();
  const { signOut } = useClerk();
  const { can } = useRole();
  const current = activeTab(pathname);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedBackdrop = useRef(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  // Gemerkte Position des Ziels, gelesen beim Tipp, bevor der Sprung nach oben 0 überschreibt
  const pending = useRef<{ path: string; y: number } | null>(null);
  const cancelRestore = useRef<(() => void) | null>(null);

  // Scrollposition je Seite merken. Mit Filter nicht: Der Tab führt zur Seite ohne Filter, dort passt sie nicht.
  useEffect(() => {
    const save = () => {
      try {
        sessionStorage.setItem(
          storageKey(location.pathname),
          location.search ? "0" : String(window.scrollY),
        );
      } catch {}
    };
    window.addEventListener("scroll", save, { passive: true });
    return () => window.removeEventListener("scroll", save);
  }, []);

  // Nach dem Wechsel erst scrollen, wenn Platzhalter weg und die Seite hoch genug ist. Sonst oben bleiben.
  useEffect(() => {
    const target = pending.current;
    pending.current = null;
    if (target?.path !== pathname) return;
    if (!target.y) {
      // Next springt nicht nach oben, wenn der Inhalt nach dem Kürzen der Seite schon zu sehen ist
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    const start = performance.now();
    let frame = 0;
    const stop = () => {
      cancelAnimationFrame(frame);
      for (const type of ["wheel", "touchstart", "keydown"])
        window.removeEventListener(type, stop);
      cancelRestore.current = null;
    };
    const tick = () => {
      const loading = [
        ...document.querySelectorAll("main .animate-pulse"),
      ].some((el) => el.getClientRects().length > 0);
      if (
        !loading &&
        document.documentElement.scrollHeight - window.innerHeight >= target.y
      ) {
        window.scrollTo({ top: target.y, behavior: "instant" });
        stop();
      } else if (performance.now() - start < MAX_WAIT_MS)
        frame = requestAnimationFrame(tick);
      else stop();
    };
    for (const type of ["wheel", "touchstart", "keydown"])
      window.addEventListener(type, stop, { passive: true });
    cancelRestore.current = stop;
    frame = requestAnimationFrame(tick);
    return stop;
  }, [pathname]);

  // Zurück-Taste bei offenem Blatt
  useEffect(() => dialogRef.current?.close(), [pathname]);

  // Ab md ist die Leiste weg, ein offenes Sheet würde die Seite sperren
  useEffect(() => {
    const query = matchMedia("(min-width: 768px)");
    const close = () => query.matches && dialogRef.current?.close();
    query.addEventListener("change", close);
    return () => query.removeEventListener("change", close);
  }, []);

  function handleTab(event: MouseEvent, href: string) {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    cancelRestore.current?.();
    if (pathname === href) {
      event.preventDefault();
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
      return;
    }
    pending.current = { path: href, y: readScroll(href) };
  }

  return (
    <>
      <nav
        aria-label="Hauptnavigation"
        className="md:hidden fixed inset-x-0 bottom-0 z-30 h-bottomnav grid grid-cols-5 border-t border-neutral bg-white pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]"
      >
        {TAB_ITEMS.map(({ href, shortLabel, icon: Icon }) => {
          const active = current === href;
          return (
            <Link
              key={href}
              href={href}
              onClick={(event) => handleTab(event, href)}
              aria-current={
                pathname === href ? "page" : active ? "true" : undefined
              }
              className={`relative flex min-h-11 flex-col items-center justify-center gap-0.5 text-xs [@media(max-height:500px)]:flex-row [@media(max-height:500px)]:gap-2 ${TAP} ${FOCUS_RING} ${active ? "font-semibold text-primary before:absolute before:top-0 before:h-[3px] before:w-10 before:rounded-b-[3px] before:bg-primary" : "font-medium text-slate"}`}
            >
              <Icon size={22} aria-hidden />
              {shortLabel}
            </Link>
          );
        })}
        <button
          type="button"
          aria-haspopup="dialog"
          aria-current={current === "more" ? "true" : undefined}
          aria-expanded={isMoreOpen}
          onClick={() => {
            dialogRef.current?.showModal();
            setIsMoreOpen(true);
          }}
          className={`relative flex min-h-11 flex-col items-center justify-center gap-0.5 text-xs [@media(max-height:500px)]:flex-row [@media(max-height:500px)]:gap-2 ${TAP} ${FOCUS_RING} ${current === "more" ? "font-semibold text-primary before:absolute before:top-0 before:h-[3px] before:w-10 before:rounded-b-[3px] before:bg-primary" : "font-medium text-slate"}`}
        >
          <Ellipsis size={22} aria-hidden />
          Mehr
        </button>
      </nav>

      <dialog
        ref={dialogRef}
        aria-label="Mehr"
        onClose={() => setIsMoreOpen(false)}
        // Nur schließen, wenn Druck und Klick auf dem Hintergrund liegen
        onMouseDown={(event) => {
          pressedBackdrop.current = event.target === event.currentTarget;
        }}
        onClick={(event) => {
          if (pressedBackdrop.current && event.target === event.currentTarget)
            event.currentTarget.close();
        }}
        className="sheet px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-2"
      >
        <div className="flex items-center justify-between">
          <p className="font-montserrat text-xl font-bold text-navy">Mehr</p>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Schließen"
            className={`-mr-3 flex size-11 items-center justify-center rounded-xl text-navy ${TAP} ${FOCUS_RING}`}
          >
            <X size={22} aria-hidden />
          </button>
        </div>
        <ul className="divide-y divide-neutral">
          {MORE_ITEMS.filter(
            (item) => !item.permission || can(item.permission),
          ).map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                onClick={() => dialogRef.current?.close()}
                aria-current={
                  pathname === href
                    ? "page"
                    : pathname.startsWith(`${href}/`)
                      ? "true"
                      : undefined
                }
                className={`group flex min-h-14 items-center gap-3 text-base font-semibold text-navy aria-[current]:text-primary ${TAP} ${FOCUS_RING}`}
              >
                <Icon
                  size={22}
                  className="text-muted group-aria-[current]:text-primary"
                  aria-hidden
                />
                {label}
              </Link>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => signOut()}
              className={`flex min-h-14 w-full items-center gap-3 text-base font-semibold text-navy ${TAP} ${FOCUS_RING}`}
            >
              <LogOut size={22} className="text-muted" aria-hidden />
              Abmelden
            </button>
          </li>
        </ul>
      </dialog>
    </>
  );
}
