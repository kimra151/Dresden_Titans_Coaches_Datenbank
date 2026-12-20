import {
  BookOpen, Calendar, GraduationCap, House, LayoutDashboard, ListVideo,
  PlayCircle, Settings, ShieldCheck, User, type LucideIcon,
} from "lucide-react";
import type { Permission } from "@/features/auth/roles";

export interface NavItem {
  href: string;
  /** Name in der ausgeklappten Sidebar */
  label: string;
  /** Name in Leiste und Bottom Navigation */
  shortLabel: string;
  icon: LucideIcon;
  /** Abschnitt der Sidebar, ohne Wert steht der Punkt oben */
  section?: string;
  badge?: string;
  permission?: Extract<Permission, "CAN_ADMIN">;
}

/** Eine Liste für Sidebar, Leiste und Bottom Navigation */
export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Dashboard", shortLabel: "Start", icon: LayoutDashboard },
  { href: "/resources", label: "Resources", shortLabel: "Resources", icon: BookOpen, badge: "Neu" },
  { href: "/drills", label: "Drills & Games", shortLabel: "Drills", icon: PlayCircle, section: "Player Development" },
  { href: "/playlists", label: "Meine Playlists", shortLabel: "Playlists", icon: ListVideo, section: "Toolbox" },
  { href: "/practice-plans", label: "Trainingspläne", shortLabel: "Pläne", icon: Calendar, section: "Toolbox" },
  { href: "/masterclasses", label: "Fortbildungen", shortLabel: "Fortbildung", icon: GraduationCap, section: "Fortbildung" },
  { href: "/admin", label: "Admin", shortLabel: "Admin", icon: ShieldCheck, section: "Verwaltung", permission: "CAN_ADMIN" },
  { href: "/admin/users", label: "Coaches & Rollen", shortLabel: "Coaches", icon: Settings, section: "Verwaltung", permission: "CAN_ADMIN" },
];

export const PROFILE_ITEM: NavItem = { href: "/profile", label: "Mein Profil", shortLabel: "Profil", icon: User };

const byHref = (href: string) => NAV_ITEMS.find((item) => item.href === href)!;

/** Tabs der Bottom Navigation in dieser Reihenfolge, danach „Mehr“ */
export const TAB_ITEMS: NavItem[] = [
  { ...byHref("/"), icon: House },
  ...["/drills", "/practice-plans", "/playlists"].map(byHref),
];

/** Inhalt von „Mehr“, darunter kommt „Abmelden“ */
export const MORE_ITEMS: NavItem[] = [
  { ...PROFILE_ITEM, label: "Profil" },
  byHref("/resources"),
  byHref("/masterclasses"),
  { ...byHref("/admin"), label: "Verwaltung", icon: Settings },
];

/** Auch auf Unterseiten aktiv, „Admin“ aber nicht unter dem eigenen Menüpunkt „Coaches & Rollen“ */
export function isActive(href: string, pathname: string) {
  if (href === "/admin" && pathname.startsWith("/admin/users")) return false;
  return pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
}

/** Aktiver Tab zu einem Pfad: Adresse eines Tabs, "more" oder null (zum Beispiel /toolbox/plans) */
export function activeTab(pathname: string): string | null {
  const tab = TAB_ITEMS.find((item) => isActive(item.href, pathname));
  if (tab) return tab.href;
  const inMore = MORE_ITEMS.some(({ href }) => pathname === href || pathname.startsWith(`${href}/`));
  return inMore ? "more" : null;
}
