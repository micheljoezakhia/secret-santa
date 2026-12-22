import { meActionSchema } from "@/lib/schemas";
import { HttpError, limit, readJson, route } from "@/lib/server/http";
import { matchFor, mutateRoom, parseCode, requirePlayer, requireRoom, roomView, type PlayerRecord, type RoomRecord } from "@/lib/server/rooms";

/** Actions a signed-in guest takes on their own envelope, wishlist and gift. */
export async function POST(req: Request, ctx: RouteContext<"/api/rooms/[code]/me">) {
  return route(async () => {
    const code = parseCode((await ctx.params).code);
    const body = await readJson(req, meActionSchema);
    const me = await requirePlayer(await requireRoom(code));
    await limit(`me:${code}:${me.id}`, 90, 10 * 60, "Slow down a little and try again in a few minutes.");

    const self = (room: RoomRecord): PlayerRecord => {
      const player = room.players.find((p) => p.id === me.id);
      if (!player) throw new HttpError(404, "You're not on this guest list anymore.");
      return player;
    };

    const { room } = await mutateRoom(code, (room) => {
      const player = self(room);
      switch (body.action) {
        case "open":
          if (!room.draw || !matchFor(room, player)) throw new HttpError(409, "The draw hasn't happened yet.");
          player.viewedAt ??= new Date().toISOString();
          player.matchChangedAt = null;
          return;
        case "setWishes":
          player.wishes = body.wishes.map((w) => ({ text: w.text, link: w.link || null }));
          return;
        case "setGift":
          if (!room.draw || !matchFor(room, player)) throw new HttpError(409, "The draw hasn't happened yet.");
          if (!player.viewedAt) throw new HttpError(409, "Open your envelope first.");
          player.gift = body.status;
          return;
        case "guess":
          if (!room.draw) throw new HttpError(409, "Wait for the draw before guessing.");
          if (room.revealedAt) throw new HttpError(409, "The reveal has happened, so guesses are locked.");
          if (body.playerId === player.id) throw new HttpError(400, "You can't be your own Santa.");
          if (body.playerId && !room.players.some((p) => p.id === body.playerId)) throw new HttpError(400, "That guest isn't in this room anymore.");
          player.guess = body.playerId;
          return;
      }
    });
    return Response.json(await roomView(room));
  });
}
