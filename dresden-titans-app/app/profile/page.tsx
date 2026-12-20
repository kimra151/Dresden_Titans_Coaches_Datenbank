import { notFound } from "next/navigation";
import { clerkClient } from "@clerk/nextjs/server";
import { getCurrentUser, isLockedOut } from "@/features/auth/auth";
import { parseNotifications } from "@/features/profile/profile";
import { parseRole, ROLE_LABELS } from "@/features/auth/roles";
import { MySubmissions } from "@/features/profile/components/MySubmissions";
import { NotificationSettings } from "@/features/profile/components/NotificationSettings";
import { ProfileForm } from "@/features/profile/components/ProfileForm";

export const metadata = { title: "Mein Profil | Coaches Vault" };

export default async function ProfilePage() {
  const user = await getCurrentUser();
  // Im Wartungsmodus sind auch die Profildaten gesperrt (die Seite wird trotzdem auf dem Server gebaut)
  if (!user || (await isLockedOut(user))) return notFound();

  const client = await clerkClient();
  const clerkUser = await client.users.getUser(user.clerkId);
  const { team } = clerkUser.publicMetadata;

  return (
    <div className="max-w-[1000px] mx-auto pb-16 space-y-4 md:space-y-6">
      <h1 className="text-3xl font-bold text-navy max-md:sr-only">Mein Profil</h1>
      <ProfileForm
        firstName={clerkUser.firstName ?? ""}
        lastName={clerkUser.lastName ?? ""}
        email={user.email ?? "Keine E-Mail hinterlegt"}
        imageUrl={clerkUser.imageUrl}
        roleLabel={ROLE_LABELS[parseRole(user.role)]}
        team={typeof team === "string" ? team : ""}
      />
      <NotificationSettings
        settings={parseNotifications(clerkUser.privateMetadata.notifications)}
        isAdmin={parseRole(user.role) === "ADMIN"}
      />
      <MySubmissions />
    </div>
  );
}
