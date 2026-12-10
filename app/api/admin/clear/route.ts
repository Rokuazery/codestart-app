import { clearLeaderboardCache } from "@/app/api/leaderboard/route";
import { isAdmin } from "@/lib/contest/admin";
import { clearSession } from "@/lib/contest/session";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function POST() {
  if (!(await isAdmin())) return Response.json({ error: "Admin only." }, { status: 401 });

  try {
    const supabase = supabaseAdmin();
    const { error: submissionError } = await supabase.from("submissions").delete().not("id", "is", null);
    if (submissionError) return Response.json({ error: "Could not clear submissions." }, { status: 502 });
    const { error: contestantError } = await supabase.from("contestants").delete().not("id", "is", null);
    if (contestantError) return Response.json({ error: "Could not clear contestants." }, { status: 502 });
    clearLeaderboardCache();
    await clearSession();
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Contest storage is not configured." }, { status: 500 });
  }
}
