import Link from "next/link";

/** Für falsche Adressen und für Inhalte, die es nicht gibt oder die der Nutzer nicht sehen darf */
export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-16 md:py-24">
      <h1 className="font-montserrat text-3xl font-bold text-navy [overflow-wrap:anywhere]">Seite nicht gefunden</h1>
      <p className="mt-3 text-base text-slate">Die Adresse stimmt nicht, oder der Inhalt ist nicht mehr für dich verfügbar.</p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-white outline-none transition-colors hover:bg-navy focus-visible:ring-[3px] focus-visible:ring-primary/40 active:bg-navy"
      >
        Zur Startseite
      </Link>
    </div>
  );
}
