import { autoDrawDue, performDraw, saveHistory } from "./draws";
import { loadRoom, mutateRoom, type RoomRecord } from "./rooms";

/**
 * Loads a room and runs any scheduled automatic draw that is due.
 * There is no cron job: the first visit after the scheduled time triggers it.
 */
export async function loadRoomFresh(code: string): Promise<RoomRecord | null> {
  const room = await loadRoom(code);
  if (!room || !autoDrawDue(room)) return room;
  try {
    const { room: next, result } = await mutateRoom(code, (r) =>
      autoDrawDue(r) ? performDraw(r, "Automatic draw at the scheduled time") : null,
    );
    if (result) await saveHistory(result).catch((e) => console.error("history", e));
    return next;
  } catch (e) {
    console.error("auto draw failed", e);
    return room;
  }
}
