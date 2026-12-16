// Anmeldbare User. Name, Rolle und Team wie in ../seed.sql. „neu“ fehlt dort bewusst: erster Login.
export const USERS: Record<string, { name: string; role: string; team?: string }> = {
  admin: { name: "Alex Admin", role: "ADMIN" },
  headcoach: { name: "Heike Head", role: "HEADCOACH", team: "NBBL" },
  coach: { name: "Kim Coach", role: "COACH", team: "U14" },
  jugend: { name: "Juri Jugend", role: "JUGENDCOACH", team: "U10" },
  gesperrt: { name: "Gero Gesperrt", role: "COACH" },
  neu: { name: "Nika Neu", role: "COACH", team: "U16" },
};

// Die Teile eines Clerk-Users, die die App liest
export function clerkUser(id: string) {
  const { name, role, team } = USERS[id] ?? { name: id, role: "JUGENDCOACH" };
  const [firstName, lastName = ""] = name.split(" ");
  const emailAddress = { emailAddress: `${id}@example.com` };
  return {
    id, firstName, lastName, fullName: name, username: null, imageUrl: "data:image/gif;base64,R0lGODlhAQABAAAAACw=" /* wie Clerk nie leer */, hasImage: false,
    primaryEmailAddress: emailAddress, emailAddresses: [emailAddress],
    publicMetadata: { role, team }, privateMetadata: {} as Record<string, unknown>,
  };
}
