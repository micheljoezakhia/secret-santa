import { z } from "zod";
import { HttpError, readJson, route } from "@/lib/server/http";
import { matchFor, mutateRoom, parseCode, requirePlayer, requireRoom, roomView } from "@/lib/server/rooms";

const meActionSchema = z.discriminatedUnion("action", [z.object({ action: z.literal("open") })]);

/** Actions a signed-in guest takes on their own envelope. */
export async function POST(req: Request, ctx: RouteContext<"/api/rooms/[code]/me">) {
  return route(async () => {
    const code = parseCode((await ctx.params).code);
    const body = await readJson(req, meActionSchema);
    const me = await requirePlayer(await requireRoom(code));

    if (body.action === "open") {
      const { room } = await mutateRoom(code, (room) => {
        const player = room.players.find((p) => p.id === me.id);
        if (!player) throw new HttpError(404, "You're not on this guest list anymore.");
        if (!room.draw || !matchFor(room, player)) throw new HttpError(409, "The draw hasn't happened yet.");
        player.viewedAt ??= new Date().toISOString();
        player.matchChangedAt = null;
      });
      return Response.json(await roomView(room));
    }
    throw new HttpError(400, "Unknown action.");
  });
}
