import { adminActionSchema } from "@/lib/schemas";
import { applyAdminAction } from "@/lib/server/admin-actions";
import { saveHistory } from "@/lib/server/draws";
import { loadRoomFresh } from "@/lib/server/load";
import { readJson, route } from "@/lib/server/http";
import { adminView, mutateRoom, parseCode, requireAdmin, requireRoom } from "@/lib/server/rooms";

export async function GET(_req: Request, ctx: RouteContext<"/api/rooms/[code]/admin">) {
  return route(async () => {
    const code = parseCode((await ctx.params).code);
    await requireAdmin(await requireRoom(code));
    const room = (await loadRoomFresh(code)) ?? (await requireRoom(code));
    return Response.json(await adminView(room), { headers: { "Cache-Control": "no-store" } });
  });
}

export async function POST(req: Request, ctx: RouteContext<"/api/rooms/[code]/admin">) {
  return route(async () => {
    const code = parseCode((await ctx.params).code);
    await requireAdmin(await requireRoom(code));
    const action = await readJson(req, adminActionSchema);
    const { room, result: history } = await mutateRoom(code, (r) => applyAdminAction(r, action));
    if (history) await saveHistory(history).catch((e) => console.error("history", e));
    return Response.json(await adminView(room));
  });
}
