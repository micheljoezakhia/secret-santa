import { adminSessionSchema } from "@/lib/schemas";
import { clientIp, HttpError, limit, readJson, route } from "@/lib/server/http";
import { parseCode, requireRoom, setAdminCookie } from "@/lib/server/rooms";
import { safeEqual, sha256 } from "@/lib/server/secure";

/** Exchange the organizer key from the private link for an httpOnly cookie. */
export async function POST(req: Request, ctx: RouteContext<"/api/rooms/[code]/admin/session">) {
  return route(async () => {
    const code = parseCode((await ctx.params).code);
    await limit(`admin-key:${clientIp(req)}`, 15, 15 * 60);
    const { key } = await readJson(req, adminSessionSchema);
    const room = await requireRoom(code);
    if (!safeEqual(sha256(key), room.adminKeyHash)) {
      throw new HttpError(403, "That organizer link isn't valid for this room.");
    }
    await setAdminCookie(code, key);
    return Response.json({ ok: true });
  });
}
