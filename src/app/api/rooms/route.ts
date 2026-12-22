import { createRoomSchema } from "@/lib/schemas";
import { clientIp, limit, readJson, route } from "@/lib/server/http";
import { assertUniqueNames, createRoom, setAdminCookie } from "@/lib/server/rooms";

/** Create a room. The organizer gets a secret key (returned once) and an admin cookie. */
export async function POST(req: Request) {
  return route(async () => {
    await limit(`create:${clientIp(req)}`, 12, 60 * 60, "That's a lot of new rooms. Try again in an hour.");
    const body = await readJson(req, createRoomSchema);
    assertUniqueNames(body.players);
    const { room, adminKey } = await createRoom({
      name: body.name,
      budget: body.budget,
      note: body.note.trim(),
      dates: body.dates,
      players: body.players,
    });
    await setAdminCookie(room.code, adminKey);
    return Response.json({ code: room.code, adminKey }, { status: 201 });
  });
}
