import { enterSchema } from "@/lib/schemas";
import { clientIp, HttpError, limit, readJson, route } from "@/lib/server/http";
import { mutateRoom, parseCode, setPlayerCookie, startSession } from "@/lib/server/rooms";
import { hashPin, verifyPin } from "@/lib/server/secure";

/**
 * Pick your name and lock it with a PIN (first time), or unlock it with
 * the same PIN on another device. Wrong PINs are rate limited per name.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/rooms/[code]/enter">) {
  return route(async () => {
    const code = parseCode((await ctx.params).code);
    const ip = clientIp(req);
    await limit(`enter-ip:${ip}`, 40, 15 * 60);
    const { playerId, pin } = await readJson(req, enterSchema);

    // Hash a fresh PIN outside the CAS loop (scrypt is deliberately slow).
    const freshPin = await hashPin(pin);

    const { result } = await mutateRoom(code, async (room) => {
      const player = room.players.find((p) => p.id === playerId);
      if (!player) throw new HttpError(404, "That name isn't in this room anymore. Refresh the page.");

      if (!player.pin) {
        player.pin = freshPin;
        player.claimedAt = new Date().toISOString();
        return { cookie: startSession(player), claimed: true };
      }

      await limit(`pin:${code}:${player.id}`, 6, 15 * 60, "Too many wrong PINs for this name. Wait 15 minutes, or ask the organizer to reset it.");
      if (!(await verifyPin(pin, player.pin))) {
        throw new HttpError(401, "That PIN doesn't match. If you forgot it, the organizer can reset it.");
      }
      return { cookie: startSession(player), claimed: false };
    });

    await setPlayerCookie(code, result.cookie);
    return Response.json({ ok: true, claimed: result.claimed });
  });
}
