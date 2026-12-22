import { clientIp, HttpError, limit, overLimit, route } from "@/lib/server/http";
import { loadRoomFresh } from "@/lib/server/load";
import { parseCode, roomView } from "@/lib/server/rooms";

/**
 * Public room view for anyone holding the code. Wrong codes are counted per
 * visitor, so guessing codes gets blocked long before it could succeed.
 */
export async function GET(req: Request, ctx: RouteContext<"/api/rooms/[code]">) {
  return route(async () => {
    const ip = clientIp(req);
    if (await overLimit(`miss:${ip}`, 20)) {
      throw new HttpError(429, "Too many wrong room codes. Wait ten minutes and try again.");
    }
    await limit(`view:${ip}`, 240, 60);
    const code = parseCode((await ctx.params).code);
    const room = await loadRoomFresh(code);
    if (!room) {
      await limit(`miss:${ip}`, 20, 10 * 60, "Too many wrong room codes. Wait ten minutes and try again.");
      throw new HttpError(404, "No room uses that code. Check it with your organizer.");
    }
    return Response.json(await roomView(room), { headers: { "Cache-Control": "no-store" } });
  });
}
