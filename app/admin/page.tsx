import { Suspense } from "react";
import { AdminStandings } from "@/components/contest/admin-standings";
import { AdminLogin } from "@/components/contest/admin-login";
import { isAdmin } from "@/lib/contest/admin";
import { loadTopContestantCode } from "@/lib/contest/admin-board";

export default function AdminPage() {
  return (
    <Suspense fallback={<main className="p-4 text-sm">Loading</main>}>
      <AdminBody />
    </Suspense>
  );
}

async function AdminBody() {
  if (!(await isAdmin())) return <AdminLogin />;
  try {
    const rows = await loadTopContestantCode();
    return <AdminStandings rows={rows} />;
  } catch {
    return <main className="p-4 text-sm">Could not load contestant code.</main>;
  }
}
