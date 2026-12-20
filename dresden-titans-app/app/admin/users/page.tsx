import { getAdminUsers, getInvitations } from "@/features/admin/actions/admin-users";
import { usersHref, usersUrlSchema } from "@/features/admin/admin-users";
import { AdminInvitations } from "@/features/admin/components/AdminInvitations";
import { AdminUserFilters } from "@/features/admin/components/AdminUserFilters";
import { AdminUserTable } from "@/features/admin/components/AdminUserTable";
import { ErrorState } from "@/features/drills/components/ErrorState";
import { Pagination } from "@/features/drills/components/Pagination";

export const metadata = { title: "Coaches & Rollen | Coaches Vault" };

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  const query = await searchParams;
  const filters = usersUrlSchema.parse(query);
  const [result, invitations] = await Promise.all([getAdminUsers(query), getInvitations()]);

  return (
    <div className="page-container">
      <h1 className="mb-1 text-3xl font-bold text-navy">Coaches & Rollen</h1>
      <p className="mb-6 text-slate">Coaches einladen, Rolle und Team vergeben, Zugänge deaktivieren.</p>

      <AdminInvitations result={invitations} />

      {!result.success ? (
        <ErrorState message={result.error} />
      ) : (
        <>
          <AdminUserFilters active={filters} total={result.total} />
          {/* key: Eine Meldung gehört zu genau dieser Ansicht */}
          <AdminUserTable key={usersHref(filters)} users={result.users} filters={filters} />
          {result.totalPages > 1 && (
            <Pagination
              current={result.page}
              totalPages={result.totalPages}
              href={(page) => usersHref({ ...filters, page })}
            />
          )}
        </>
      )}
    </div>
  );
}
