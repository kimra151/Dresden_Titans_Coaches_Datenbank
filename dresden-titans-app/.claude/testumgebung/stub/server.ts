// Ersetzt @clerk/nextjs/server in der Testumgebung. Angemeldet ist, wer im Cookie „as“ steht.
import { existsSync } from "node:fs";
import { cookies } from "next/headers";
import { clerkUser } from "./users";

export type { WebhookEvent } from "../../node_modules/@clerk/nextjs/dist/types/server";

interface Invitation { id: string; emailAddress: string; publicMetadata?: Record<string, unknown>; createdAt: number }

// Übersteht das Neuladen von Modulen, aber keinen Neustart
const store = globalThis as unknown as { invitations?: Invitation[] };
store.invitations ??= [];

export const auth = async () => ({ userId: (await cookies()).get("as")?.value ?? "admin" });

/** Schreibt jeden Aufruf ins Server-Log. Gibt es die Datei „clerk-down“, schlägt er fehl. */
function call(name: string, ...args: unknown[]) {
  console.log("[clerk]", name, JSON.stringify(args));
  if (existsSync("clerk-down")) throw new Error("Clerk nicht erreichbar (clerk-down)");
}

export const clerkClient = async () => ({
  users: {
    async getUser(id: string) { call("getUser", id); return clerkUser(id); },
    async updateUser(id: string, data: unknown) { call("updateUser", id, data); },
    async updateUserMetadata(id: string, data: unknown) { call("updateUserMetadata", id, data); },
    async updateUserProfileImage(id: string, { file }: { file: File }) {
      call("updateUserProfileImage", id, file.name, file.size);
      return { imageUrl: "data:image/gif;base64,R0lGODlhAQABAAAAACw=" /* wie Clerk nie leer */ };
    },
    async banUser(id: string) { call("banUser", id); },
    async unbanUser(id: string) { call("unbanUser", id); },
  },
  invitations: {
    async getInvitationList(params: unknown) { call("getInvitationList", params); return { data: store.invitations! }; },
    async createInvitation(params: Pick<Invitation, "emailAddress" | "publicMetadata"> & Record<string, unknown>) {
      call("createInvitation", params);
      const { emailAddress, publicMetadata } = params;
      if (store.invitations!.some((i) => i.emailAddress === emailAddress)) {
        throw Object.assign(new Error("duplicate"), { errors: [{ code: "duplicate_record" }] });
      }
      store.invitations!.unshift({ id: `inv${Date.now()}`, emailAddress, publicMetadata, createdAt: Date.now() });
    },
    async revokeInvitation(id: string) {
      call("revokeInvitation", id);
      const index = store.invitations!.findIndex((i) => i.id === id);
      if (index < 0) throw new Error("not found");
      store.invitations!.splice(index, 1);
    },
  },
});
