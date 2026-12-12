"use client";

import { useState, useEffect, useTransition } from "react";
import { UserPlus, Ban, ShieldCheck, Loader2, X, Mail } from "lucide-react";
import { getAdminUsers, updateUserMetadata, toggleUserBanStatus, inviteUser } from "@/lib/actions/admin-users";

const TEAMS = ["U6", "U8", "U10", "U12", "U14", "U16", "U19", "NBBL", "Herren"];
const ROLES = ["ADMIN", "HEADCOACH", "COACH", "JUGENDCOACH"];

export function AdminUserTable() {
  const [users, setUsers] = useState<any[]>([]);
  const [isPending, startTransition] = useTransition();
  const [showInviteModal, setShowInviteModal] = useState(false);

  useEffect(() => {
    getAdminUsers().then(res => {
      if (res.success && res.data) setUsers(res.data);
    });
  }, []);

  return (
    <div className="bg-white rounded-2xl border border-neutral/60 shadow-sm overflow-hidden">
      
      {/* Header mit Einladen Button */}
      <div className="p-4 border-b border-neutral/60 flex justify-between items-center bg-ice/30">
        <h2 className="font-bold text-navy">Alle Coaches ({users.length})</h2>
        <button 
          onClick={() => setShowInviteModal(true)}
          className="px-4 py-2 bg-primary text-white text-sm font-bold rounded-lg hover:bg-navy flex items-center gap-2"
        >
          <UserPlus size={16} /> Einladen
        </button>
      </div>

      {/* Tabelle */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-ice/50 border-b border-neutral/60 text-muted">
            <tr>
              <th className="p-3 text-left">Name</th>
              <th className="p-3 text-left">Email</th>
              <th className="p-3 text-left">Rolle</th>
              <th className="p-3 text-left">Team</th>
              <th className="p-3 text-left hidden md:table-cell">Drills</th>
              <th className="p-3 text-left">Status</th>
              <th className="p-3 text-right">Aktion</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-b border-neutral/40 hover:bg-ice/20">
                <td className="p-3 font-bold text-navy">{user.name}</td>
                <td className="p-3 text-slate">{user.email}</td>
                
                {/* Rolle Dropdown */}
                <td className="p-3">
                  <select 
                    defaultValue={user.role} 
                    onChange={(e) => startTransition(() => updateUserMetadata(user.id, user.clerkId, "role", e.target.value))}
                    className="bg-white border border-neutral rounded-md px-2 py-1 text-xs outline-none focus:border-primary"
                  >
                    {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </td>

                {/* Team Dropdown */}
                <td className="p-3">
                  <select 
                    defaultValue={user.team || ""} 
                    onChange={(e) => startTransition(() => updateUserMetadata(user.id, user.clerkId, "team", e.target.value))}
                    className="bg-white border border-neutral rounded-md px-2 py-1 text-xs outline-none focus:border-primary"
                  >
                    <option value="">Kein Team</option>
                    {TEAMS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </td>

                <td className="p-3 text-muted hidden md:table-cell">{user._count.drills}</td>
                
                {/* Status Badge */}
                <td className="p-3">
                  {user.status === "ACTIVE" ? (
                    <span className="px-2 py-1 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-md">Aktiv</span>
                  ) : (
                    <span className="px-2 py-1 bg-red-50 text-red-700 text-[10px] font-bold rounded-md">Gesperrt</span>
                  )}
                </td>

                {/* Ban / Unban Button */}
                <td className="p-3 text-right">
                  <button 
                    onClick={() => startTransition(() => toggleUserBanStatus(user.id, user.clerkId, user.status === "BANNED"))}
                    disabled={isPending}
                    className={`p-2 rounded-md ${user.status === "ACTIVE" ? "text-red-500 hover:bg-red-50" : "text-emerald-500 hover:bg-emerald-50"}`}
                  >
                    {user.status === "ACTIVE" ? <Ban size={16} /> : <ShieldCheck size={16} />}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Invite Modal */}
      {showInviteModal && <InviteModal onClose={() => setShowInviteModal(false)} />}
    </div>
  );
}

// Kleines Modal für die Einladung
function InviteModal({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("COACH");
  const [team, setTeam] = useState("U14");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    startTransition(async () => {
      const res = await inviteUser(email, role, team);
      if (res.success) {
        setSuccess(true);
        setTimeout(onClose, 2000);
      } else {
        setError(res.error || "Fehler");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="font-bold text-navy">Coach einladen</h3>
          <button onClick={onClose} className="text-muted hover:text-navy"><X size={18} /></button>
        </div>

        {success ? (
          <div className="text-center py-8">
            <div className="w-12 h-12 bg-emerald-100 rounded-full mx-auto flex items-center justify-center mb-4">
              <Mail size={24} className="text-emerald-600" />
            </div>
            <p className="font-bold text-navy">Einladung verschickt!</p>
            <p className="text-sm text-muted">Der Link ist 7 Tage gültig.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold text-slate uppercase mb-2">Email Adresse</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-4 py-2.5 bg-ice/50 border border-neutral rounded-xl outline-none focus:border-primary" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate uppercase mb-2">Rolle</label>
                <select value={role} onChange={(e) => setRole(e.target.value)} className="w-full px-4 py-2.5 bg-ice/50 border border-neutral rounded-xl outline-none focus:border-primary">
                  {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate uppercase mb-2">Team</label>
                <select value={team} onChange={(e) => setTeam(e.target.value)} className="w-full px-4 py-2.5 bg-ice/50 border border-neutral rounded-xl outline-none focus:border-primary">
                  {TEAMS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>
            
            {error && <p className="text-red-500 text-sm">{error}</p>}

            <button type="submit" disabled={isPending} className="w-full py-2.5 bg-primary text-white font-bold rounded-xl hover:bg-navy flex items-center justify-center gap-2">
              {isPending ? <Loader2 size={16} className="animate-spin" /> : <Mail size={16} />} Einladung senden
            </button>
          </form>
        )}
      </div>
    </div>
  );
}