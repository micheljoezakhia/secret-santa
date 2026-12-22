import { z } from "zod";
import { limit, readJson, route } from "@/lib/server/http";
import { mailView, postMail } from "@/lib/server/mail";
import { parseCode, requirePlayer, requireRoom } from "@/lib/server/rooms";

const postSchema = z.object({
  thread: z.enum(["giftee", "santa"]),
  text: z.string().trim().min(1, "Write something first.").max(500, "Keep it under 500 characters."),
});

/** Anonymous Santa mail for the signed-in guest. */
export async function GET(_req: Request, ctx: RouteContext<"/api/rooms/[code]/mail">) {
  return route(async () => {
    const code = parseCode((await ctx.params).code);
    const room = await requireRoom(code);
    const me = await requirePlayer(room);
    await limit(`mail-read:${code}:${me.id}`, 120, 60);
    return Response.json(await mailView(room, me), { headers: { "Cache-Control": "no-store" } });
  });
}

export async function POST(req: Request, ctx: RouteContext<"/api/rooms/[code]/mail">) {
  return route(async () => {
    const code = parseCode((await ctx.params).code);
    const body = await readJson(req, postSchema);
    const room = await requireRoom(code);
    const me = await requirePlayer(room);
    await limit(`mail-send:${code}:${me.id}`, 30, 10 * 60, "That's a lot of letters. Wait a few minutes before sending more.");
    await postMail(room, me, body.thread, body.text);
    return Response.json(await mailView(room, me));
  });
}
