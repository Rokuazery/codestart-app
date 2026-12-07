import { HeaderBar } from "@/components/contest/header-bar";
import { getSession } from "@/lib/contest/session";

export async function SiteHeader() {
  const session = await getSession();
  return <HeaderBar name={session?.name ?? null} />;
}
