// app/submit/page.tsx
"use client";

import SubmitContentModal from "@/components/SubmitContentModal"; // Pfad ggf. anpassen
import { useRouter } from "next/navigation";

export default function SubmitPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-[#EEF3F8]">
      {/* 
        Wir zwingen das Modal hier mit isOpen={true} auf "offen".
        Als onClose nutzen wir den Router, um zurück zur vorherigen Seite zu gehen.
      */}
      <SubmitContentModal 
        isOpen={true} 
        onClose={() => router.back()} 
      />
    </div>
  );
}