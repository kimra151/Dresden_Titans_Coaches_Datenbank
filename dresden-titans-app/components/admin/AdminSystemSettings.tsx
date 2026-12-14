"use client";

import { useTransition, useEffect, useState, type FormEvent } from "react";
import { Save, Loader2, Power, Megaphone, UploadCloud, Mail, Tags } from "lucide-react";
import { getAdminSettingsData, updateSystemSettings, toggleCategoryStatus } from "@/lib/actions/admin-settings";
import { CATEGORIES } from "@/lib/validations/drill";

export function AdminSystemSettings() {
  const [isPending, startTransition] = useTransition();
  const [data, setData] = useState<any>(null);
  const [message, setMessage] = useState("");
  const [activeTab, setActiveTab] = useState("general");

  useEffect(() => {
    getAdminSettingsData().then(res => {
      if (res.success) setData(res);
    });
  }, []);

  if (!data) return <div className="flex justify-center p-20"><Loader2 className="animate-spin text-primary" size={32} /></div>;

  // onSubmit statt action: React setzt ein Formular mit action danach auf die alten Werte zurück
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await updateSystemSettings(formData).catch(() => null);
      setMessage(result?.success ? "Gespeichert." : "Speichern fehlgeschlagen. Bitte versuche es noch einmal.");
    });
  }

  const tabs = [
    { id: "general", label: "Allgemein", icon: Power },
    { id: "uploads", label: "Upload Limits", icon: UploadCloud },
    { id: "categories", label: "Kategorien", icon: Tags },
    { id: "emails", label: "Email Templates", icon: Mail },
  ];

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex gap-2 border-b border-neutral/60 overflow-x-auto">
        {tabs.map(tab => (
          <button 
            key={tab.id} 
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-bold transition-all ${activeTab === tab.id ? "text-primary border-b-2 border-primary" : "text-muted hover:text-navy"}`}
          >
            <tab.icon size={16} /> {tab.label}
          </button>
        ))}
      </div>

      <form hidden={activeTab === "categories"} onSubmit={save} className="bg-white p-6 rounded-2xl border border-neutral/60 shadow-sm space-y-6">
        
        {/* ALLGEMEIN (Wartung & Announcements) */}
        <div hidden={activeTab !== "general"} className="space-y-6 animate-fade">
          <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Power size={18} className="text-red-600" />
              <div>
                <p className="font-bold text-red-700">Wartungs-Modus</p>
                <p className="text-xs text-red-600/80">Sperrt die App für alle Nicht-Admins.</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" name="maintenanceMode" defaultChecked={data.settings.maintenanceMode} className="sr-only peer" />
              <div className="w-11 h-6 bg-neutral peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-500"></div>
            </label>
          </div>

          <div className="p-4 bg-ice/50 border border-cyan/30 rounded-xl">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <Megaphone size={18} className="text-primary" />
                <div>
                  <p className="font-bold text-navy">Announcement Banner</p>
                  <p className="text-xs text-muted">Wird oben auf der Startseite angezeigt.</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" name="announcementActive" defaultChecked={data.settings.announcementActive} className="sr-only peer" />
                <div className="w-11 h-6 bg-neutral peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
              </label>
            </div>
            <input type="text" name="announcementText" defaultValue={data.settings.announcementText || ""} placeholder="z.B. Neue Masterclass 'Pick & Roll' verfügbar!" className="w-full px-4 py-2.5 bg-white border border-neutral rounded-xl text-sm outline-none focus:border-primary" />
          </div>
        </div>

        {/* UPLOAD LIMITS */}
        <div hidden={activeTab !== "uploads"} className="space-y-4 animate-fade">
          <div>
            <label className="block text-[11px] font-bold text-slate uppercase mb-2">Max Dateigröße (MB)</label>
            <input type="number" name="maxUploadSizeMB" defaultValue={data.settings.maxUploadSizeMB} className="w-full px-4 py-2.5 bg-ice/50 border border-neutral rounded-xl text-sm outline-none focus:border-primary" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate uppercase mb-2">Erlaubte Formate (Komma getrennt)</label>
            <input type="text" name="allowedUploadFormats" defaultValue={data.settings.allowedUploadFormats.join(", ")} className="w-full px-4 py-2.5 bg-ice/50 border border-neutral rounded-xl text-sm outline-none focus:border-primary font-mono" />
          </div>
        </div>

        {/* EMAIL TEMPLATES */}
        <div hidden={activeTab !== "emails"} className="space-y-4 animate-fade">
          <p className="text-xs text-muted bg-ice/30 p-3 rounded-lg border border-neutral/60">Variablen: <code className="text-primary">{`{{name}}, {{title}}, {{comment}}, {{link}}, {{role}}`}</code></p>
          
          <div>
            <label className="block text-[11px] font-bold text-slate uppercase mb-2">Freigabe Email</label>
            <textarea name="emailTemplateApproved" rows={3} defaultValue={data.settings.emailTemplateApproved} className="w-full px-4 py-2.5 bg-ice/50 border border-neutral rounded-xl text-sm outline-none focus:border-primary font-mono"></textarea>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate uppercase mb-2">Ablehnungs Email</label>
            <textarea name="emailTemplateRejected" rows={3} defaultValue={data.settings.emailTemplateRejected} className="w-full px-4 py-2.5 bg-ice/50 border border-neutral rounded-xl text-sm outline-none focus:border-primary font-mono"></textarea>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate uppercase mb-2">Überarbeitungs Email</label>
            <textarea name="emailTemplateRevision" rows={3} defaultValue={data.settings.emailTemplateRevision} className="w-full px-4 py-2.5 bg-ice/50 border border-neutral rounded-xl text-sm outline-none focus:border-primary font-mono"></textarea>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate uppercase mb-2">Einladungs Email</label>
            <textarea name="emailTemplateInvite" rows={3} defaultValue={data.settings.emailTemplateInvite} className="w-full px-4 py-2.5 bg-ice/50 border border-neutral rounded-xl text-sm outline-none focus:border-primary font-mono"></textarea>
          </div>
        </div>

        <div className="flex items-center justify-end gap-4 pt-4 border-t border-neutral/60">
          <p role="status" className="text-sm font-semibold text-navy">{message}</p>
          <button type="submit" disabled={isPending} className="px-5 py-2.5 bg-primary text-white text-sm font-bold rounded-xl hover:bg-navy flex items-center gap-2 disabled:opacity-50">
            {isPending ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Speichern
          </button>
        </div>
      </form>

      {/* KATEGORIEN (Außerhalb des Forms, da eigene Actions) */}
      {activeTab === "categories" && (
        <div className="space-y-3 animate-fade">
          {CATEGORIES.map(cat => {
            const config = data.categories.find((c: any) => c.key === cat);
            const isActive = config ? config.isActive : true;
            
            return (
              <div key={cat} className="flex items-center justify-between p-4 bg-white border border-neutral/60 rounded-xl">
                <span className="font-bold text-navy">{cat.replace(/_/g, " ")}</span>
                <button 
                  onClick={() => startTransition(async () => { await toggleCategoryStatus(cat, isActive); })} 
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg ${isActive ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}
                >
                  {isActive ? "Aktiv" : "Deaktiviert"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}