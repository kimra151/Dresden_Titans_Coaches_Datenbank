import "server-only";
import { clerkClient } from "@clerk/nextjs/server";
import type { DrillStatus } from "@prisma/client";
import { sendMails } from "@/shared/lib/mail";
import { prisma } from "@/shared/lib/prisma";
import { parseNotifications, type NotificationKey } from "@/features/profile/profile";
import { decisionMailText } from "@/features/admin/review";

// Bewusst keine Server Actions: Sonst könnte jeder Login Mails auslösen.

// Der Drill ist da schon gespeichert: Ist Clerk nicht erreichbar, entfällt nur die Mail
async function wantsNotification(clerkId: string, key: NotificationKey): Promise<boolean> {
  try {
    const client = await clerkClient();
    const { privateMetadata } = await client.users.getUser(clerkId);
    return parseNotifications(privateMetadata.notifications)[key];
  } catch (error) {
    console.error("[wantsNotification] Fehler:", error);
    return false;
  }
}

/** Wer von diesen Nutzern die Mail nicht abgeschaltet hat */
async function whoWants(clerkIds: string[], key: NotificationKey): Promise<Set<string>> {
  const unique = [...new Set(clerkIds)];
  const wanted = await Promise.all(unique.map((id) => wantsNotification(id, key)));
  return new Set(unique.filter((_, index) => wanted[index]));
}

/** Leer, solange NEXT_PUBLIC_URL fehlt */
const appLink = (path: string) => (process.env.NEXT_PUBLIC_URL ? new URL(path, process.env.NEXT_PUBLIC_URL).href : "");

const REVIEW_MAILS = {
  APPROVED: { setting: "drillApproved", template: "emailTemplateApproved", subject: "Freigegeben" },
  REVISION_REQUESTED: { setting: "drillFeedback", template: "emailTemplateRevision", subject: "Bitte überarbeiten" },
  REJECTED: { setting: "drillFeedback", template: "emailTemplateRejected", subject: "Abgelehnt" },
} as const;

/** Läuft nach der Antwort: Scheitert der Versand, steht es nur im Server-Log */
export async function notifyAuthors(drillIds: string[], status: DrillStatus, comment: string) {
  if (!(status in REVIEW_MAILS)) return;
  const { setting, template, subject } = REVIEW_MAILS[status as keyof typeof REVIEW_MAILS];
  try {
    const [settings, drills] = await Promise.all([
      prisma.systemSetting.upsert({ where: { id: "singleton" }, create: {}, update: {} }),
      prisma.drill.findMany({
        where: { id: { in: drillIds }, author: { email: { not: null }, status: "ACTIVE" } },
        select: { id: true, title: true, author: { select: { name: true, email: true, clerkId: true } } },
      }),
    ]);
    const wanted = await whoWants(drills.map(({ author }) => author.clerkId), setting);

    await sendMails(
      drills
        .filter(({ author }) => wanted.has(author.clerkId))
        .map(({ id, title, author }) => {
          // Überarbeitet wird im Profil
          const link = appLink(status === "APPROVED" ? `/drills/${id}` : "/profile");
          return {
            to: author.email!,
            subject: `${subject}: ${title}`,
            text: decisionMailText(settings[template], { name: author.name, title, comment, link }),
          };
        }),
    );
  } catch (error) {
    console.error("[notifyAuthors] Fehler:", error);
  }
}

/** Sagt den Admins, dass ein Drill in der Warteschlange steht. Läuft wie notifyAuthors nach der Antwort. */
export async function notifyAdmins(drillId: string, isRevision: boolean) {
  try {
    const drill = await prisma.drill.findUnique({
      where: { id: drillId },
      select: { title: true, authorId: true, author: { select: { name: true } } },
    });
    if (!drill) return;
    const admins = await prisma.user.findMany({
      // Wer selbst einreicht, braucht keine Mail darüber
      where: { role: "ADMIN", status: "ACTIVE", email: { not: null }, id: { not: drill.authorId } },
      select: { email: true, clerkId: true },
    });
    // ponytail: eine Mail je Admin, ungeprüft über 100 Admins. Dann in Blöcken senden.
    const wanted = await whoWants(admins.map(({ clerkId }) => clerkId), "drillSubmitted");

    const link = appLink(`/admin/reviews/${drillId}`);
    const text = `${drill.author.name} hat den Drill '${drill.title}' ${isRevision ? "überarbeitet und erneut" : "neu"} eingereicht.`;
    await sendMails(
      admins
        .filter(({ clerkId }) => wanted.has(clerkId))
        .map(({ email }) => ({
          to: email!,
          subject: `${isRevision ? "Überarbeitet" : "Neu eingereicht"}: ${drill.title}`,
          text: link ? `${text}\n\n${link}` : text,
        })),
    );
  } catch (error) {
    console.error("[notifyAdmins] Fehler:", error);
  }
}
