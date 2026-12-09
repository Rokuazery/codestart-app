import { adminCodeMatches, setAdminCookie } from "@/lib/contest/admin";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  if (!body || typeof body !== "object") return Response.json({ error: "Invalid request." }, { status: 400 });

  const { code } = body as { code?: unknown };
  if (typeof code !== "string" || !adminCodeMatches(code)) {
    return Response.json({ error: "Wrong admin code." }, { status: 401 });
  }

  try {
    await setAdminCookie();
  } catch {
    return Response.json({ error: "Admin access is not configured." }, { status: 500 });
  }
  return Response.json({ ok: true });
}
