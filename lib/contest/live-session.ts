import { cache } from "react";
import { redirect } from "next/navigation";
import { clearSession, getSession, type Session } from "@/lib/contest/session";
import { supabaseAdmin } from "@/lib/supabase/admin";

async function contestantExists(id: string): Promise<boolean | null> {
  try {
    const supabase = supabaseAdmin();
    const { data, error } = await supabase.from("contestants").select("id").eq("id", id).maybeSingle();
    if (error) return null;
    return data !== null;
  } catch {
    return null;
  }
}

export const liveSession = cache(async (): Promise<Session | null | "stale"> => {
  const session = await getSession();
  if (!session) return null;
  const exists = await contestantExists(session.id);
  if (exists === false) return "stale";
  return session;
});

export async function openSession(): Promise<Session | null> {
  const session = await liveSession();
  if (session === "stale") redirect("/api/session/drop");
  return session;
}

export async function requireLiveSession(): Promise<Session | null> {
  const session = await liveSession();
  if (session === "stale") {
    await clearSession();
    return null;
  }
  return session;
}
