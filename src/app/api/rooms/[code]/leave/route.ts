import { route } from "@/lib/server/http";
import { clearPlayerCookie, currentSessionHash, mutateRoom, parseCode } from "@/lib/server/rooms";

/** Sign this device out of the room (other devices stay signed in). */
export async function POST(_req: Request, ctx: RouteContext<"/api/rooms/[code]/leave">) {
  return route(async () => {
    const code = parseCode((await ctx.params).code);
    const hash = await currentSessionHash(code);
    if (hash) {
      await mutateRoom(code, (room) => {
        for (const p of room.players) p.sessions = p.sessions.filter((s) => s !== hash);
      });
    }
    await clearPlayerCookie(code);
    return Response.json({ ok: true });
  });
}
