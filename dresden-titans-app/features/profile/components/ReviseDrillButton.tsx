"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";
import type { Drill } from "@/features/drills/types";

const SubmitContentModal = dynamic(() => import("@/features/drills/components/SubmitContentModal"), { ssr: false });

/** Öffnet das Einreichformular mit den Angaben des Drills */
export function ReviseDrillButton({ drill, feedback }: { drill: Drill; feedback: string | null }) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [wasOpened, setWasOpened] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setWasOpened(true);
          setIsOpen(true);
        }}
        aria-label={`${drill.title} überarbeiten`}
        className="mt-2 flex min-h-11 items-center gap-1.5 rounded-lg bg-navy px-4 py-2 text-sm font-bold text-white outline-none transition-colors hover:bg-primary focus-visible:ring-[3px] focus-visible:ring-primary/40"
      >
        <RotateCcw size={14} aria-hidden /> Überarbeiten
      </button>
      {wasOpened && (
        <SubmitContentModal
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          revision={{ drill, feedback }}
          onResubmitted={() => router.refresh()}
        />
      )}
    </>
  );
}
