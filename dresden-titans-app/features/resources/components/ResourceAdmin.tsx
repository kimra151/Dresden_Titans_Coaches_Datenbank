"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { deleteResource, type ResourceItem } from "@/features/resources/actions/resources";
import type { Scope } from "@/features/resources/resources";
import { OFFLINE } from "@/features/admin/components/FormDialog";
import { FOCUS } from "@/features/admin/components/styles";
import { useReload } from "./fresh";
import { ResourceForm } from "./ResourceForm";

const TOUCH_BUTTON = `inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-slate transition-colors hover:bg-ice hover:text-navy ${FOCUS}`;

export function AddResourceButton({ scope }: { scope: Scope }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={`flex min-h-11 items-center gap-2 rounded-xl bg-navy px-4 text-sm font-bold text-white transition-colors hover:bg-primary ${FOCUS}`}
      >
        <Plus size={16} aria-hidden /> Hinzufügen
      </button>
      {isOpen && <ResourceForm scope={scope} onClosed={() => setIsOpen(false)} />}
    </>
  );
}

interface AdminActionsProps {
  resource: ResourceItem;
  scope: Scope;
  /** Nach dem Löschen dorthin, auf der Detailseite die Liste */
  redirectTo?: string;
  /** Auf der Karte: Knöpfe in die Ecke, die Fehlermeldung bleibt im Fluss unter dem Inhalt */
  overlay?: boolean;
}

/** Bearbeiten und Löschen, nur für Admins. Als eigene Knöpfe neben dem Link, nie darin. */
export function ResourceAdminActions({ resource, scope, redirectTo, overlay }: AdminActionsProps) {
  const router = useRouter();
  const reload = useReload();
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function remove() {
    if (isPending || !confirm(`„${resource.title}“ wirklich löschen?`)) return;
    startTransition(async () => {
      const result = await deleteResource(resource.id).catch(() => ({ success: false as const, error: OFFLINE }));
      if (!result.success) setError(result.error);
      else if (redirectTo) router.push(redirectTo);
      else await reload();
    });
  }

  return (
    <div className={overlay ? "contents" : "flex flex-wrap items-center gap-1"}>
      <div className={`flex items-center gap-1 ${overlay ? "absolute right-1 top-1 z-10 md:right-3 md:top-3" : ""}`}>
        <button type="button" onClick={() => setIsEditing(true)} aria-label={`${resource.title} bearbeiten`} className={TOUCH_BUTTON}>
          <Pencil size={18} aria-hidden />
        </button>
        <button type="button" onClick={remove} aria-disabled={isPending} aria-label={`${resource.title} löschen`} className={`${TOUCH_BUTTON} hover:!text-red-700 aria-disabled:opacity-60`}>
          <Trash2 size={18} aria-hidden />
        </button>
      </div>
      <p role="alert" className={`w-full ${overlay ? "md:px-5 md:pb-5" : ""} text-sm font-semibold text-red-700 empty:hidden`}>
        {error}
      </p>
      {isEditing && <ResourceForm scope={scope} resource={resource} onClosed={() => setIsEditing(false)} />}
    </div>
  );
}
