"use client";
// Ersetzt @clerk/nextjs in der Testumgebung. Angemeldet ist, wer im Cookie „as“ steht.
import { useMemo, useSyncExternalStore, type ReactNode } from "react";
import { clerkUser, USERS } from "./users";

const readId = () => document.cookie.match(/(?:^|; )as=([^;]*)/)?.[1] ?? "admin";
const useId = () => useSyncExternalStore(() => () => {}, readId, () => null);

function signInAs(id: string) {
  document.cookie = `as=${id}; path=/`;
  location.href = id ? "/" : "/sign-in";
}

// Einstellungen für Aussehen und Adressen nehmen alle Bausteine an und ignorieren sie
type Props = { children?: ReactNode; [prop: string]: unknown };
export const ClerkProvider = ({ children }: Props) => children;

// Wie bei Clerk ist der User erst im Browser bekannt
export function useUser() {
  const id = useId();
  const user = useMemo(() => (id ? { ...clerkUser(id), reload: async () => {} } : null), [id]);
  return { isLoaded: id !== null, isSignedIn: !!user, user };
}

export const useClerk = () => ({
  signOut: () => signInAs(""),
  openUserProfile: (options: unknown) => console.log("[clerk] openUserProfile", options),
});

function UserSelect() {
  const id = useId();
  // Bis React übernommen hat, ginge eine Auswahl verloren. Gesperrt wartet auch Playwright.
  return (
    <select aria-label="Testuser" disabled={id === null} value={id ?? ""} onChange={(e) => signInAs(e.target.value)}>
      <option value="">abgemeldet</option>
      {Object.keys(USERS).map((id) => <option key={id}>{id}</option>)}
    </select>
  );
}

const Nothing = (_: Props) => null;
export const UserButton = Object.assign((_: Props) => <UserSelect />, { MenuItems: Nothing, Link: Nothing });
export const SignIn = (_: Props) => <UserSelect />;
export const SignUp = SignIn;
