import { HeaderBar } from "@/components/contest/header-bar";
import { openSession } from "@/lib/contest/live-session";

export async function SiteHeader() {
  const session = await openSession();
  return <HeaderBar name={session?.name ?? null} />;
}
