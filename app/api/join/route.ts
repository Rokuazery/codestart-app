import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  createRejoinCode,
  eventCodeMatches,
  hashRejoinCode,
  nameKey,
  normalizeName,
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

  const { name: rawName, eventCode } = body as { name?: unknown; eventCode?: unknown };
  if (typeof eventCode !== "string" || !eventCodeMatches(eventCode)) {
    return Response.json({ error: "Wrong event code." }, { status: 401 });
  }

  const name = typeof rawName === "string" ? normalizeName(rawName) : null;
  if (!name) {
    return Response.json({ error: "Use 2–24 letters, numbers, or spaces." }, { status: 400 });
  }

  const rejoinCode = createRejoinCode();
  try {
    const supabase = supabaseAdmin();
    const { data, error } = await supabase
      .from("contestants")
      .insert({
        display_name: name,
        display_name_key: nameKey(name),
        rejoin_code_hash: hashRejoinCode(rejoinCode),
      })
      .select("id")
      .single();

    if (error?.code === "23505") {
      return Response.json({ error: "That name is taken." }, { status: 409 });
    }
    if (error || !data) {
      return Response.json({ error: "Could not join." }, { status: 502 });
    }

    await setSession({ id: data.id, name });
    return Response.json({ name, rejoinCode });
  } catch {
    return Response.json({ error: "Contest storage is not configured." }, { status: 500 });
  }
}
