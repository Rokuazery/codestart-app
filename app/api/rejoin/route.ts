import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  eventCodeMatches,
  nameKey,
  normalizeName,
  rejoinCodeMatches,
  setSession,
} from "@/lib/contest/session";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const { name: rawName, eventCode, rejoinCode } = body as {
    name?: unknown;
    eventCode?: unknown;
    rejoinCode?: unknown;
  };
  if (typeof eventCode !== "string" || !eventCodeMatches(eventCode)) {
    return Response.json({ error: "Wrong event code." }, { status: 401 });
  }
  const name = typeof rawName === "string" ? normalizeName(rawName) : null;
  if (!name || typeof rejoinCode !== "string" || rejoinCode.trim().length === 0) {
    return Response.json({ error: "Name and rejoin code are required." }, { status: 400 });
  }

  try {
    const supabase = supabaseAdmin();
    const { data, error } = await supabase
      .from("contestants")
      .select("id, display_name, rejoin_code_hash")
      .eq("display_name_key", nameKey(name))
      .maybeSingle();

    if (error || !data || !rejoinCodeMatches(rejoinCode, data.rejoin_code_hash)) {
      return Response.json({ error: "Name or rejoin code is wrong." }, { status: 401 });
    }

    await setSession({ id: data.id, name: data.display_name });
    return Response.json({ name: data.display_name });
  } catch {
    return Response.json({ error: "Contest storage is not configured." }, { status: 500 });
  }
}
