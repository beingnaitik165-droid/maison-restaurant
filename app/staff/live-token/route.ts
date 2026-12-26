import { accessToken, getMe } from "@/lib/server/staff";
import { liveSettings } from "@/lib/server/supabase";

/**
 * Lets a signed-in staff screen join the live-update channel. The session token is normally hidden from
 * page scripts, so it is given only to active staff, only from this site, and it runs out within the hour.
 */
export async function GET(request: Request) {
  const noStore = { headers: { "Cache-Control": "no-store" } };
  const site = request.headers.get("sec-fetch-site");
  const who = await getMe();
  if (!("me" in who) || (site && site !== "same-origin")) return Response.json(null, { status: 403, ...noStore });
  return Response.json(liveSettings && { ...liveSettings, token: await accessToken() }, noStore);
}
