// app/admin/users/page.tsx
import { AdminUserTable } from "@/components/admin/AdminUserTable";

export default function AdminUsersPage() {
  return (
    <div className="min-h-screen bg-ice p-4 md:p-8">
      <div className="mx-auto max-w-[1400px]">
        <h1 className="mb-6 text-3xl font-bold text-navy">User Verwaltung</h1>
        <AdminUserTable />
      </div>
    </div>
  );
}