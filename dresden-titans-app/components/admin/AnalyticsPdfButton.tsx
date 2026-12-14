"use client";

import { useState, useTransition } from "react";
import { FileText } from "lucide-react";
import type { AnalyticsReport } from "./AnalyticsPdf";
import { FOCUS } from "./styles";

export function AnalyticsPdfButton({ report, className }: { report: AnalyticsReport; className: string }) {
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function exportPdf() {
    setError("");
    startTransition(async () => {
      try {
        // Erst beim Klick laden, die PDF-Bibliothek ist groß
        const { downloadAnalyticsPdf } = await import("./AnalyticsPdf");
        await downloadAnalyticsPdf(report);
      } catch (cause) {
        console.error("PDF-Bericht:", cause);
        setError("Das PDF konnte nicht erstellt werden. Bitte versuche es erneut.");
      }
    });
  }

  return (
    <>
      <button type="button" onClick={exportPdf} disabled={isPending} className={`${className} ${FOCUS} disabled:opacity-60`}>
        <FileText size={16} aria-hidden /> {isPending ? "PDF wird erstellt …" : "PDF-Bericht"}
      </button>
      {error && <p role="alert" className="w-full text-sm font-medium text-red-600">{error}</p>}
    </>
  );
}
