import { autoDrawDue, performDraw, revealDue, saveHistory, type HistoryWrite } from "./draws";
import { loadRoom, mutateRoom, type RoomRecord } from "./rooms";

/**
 * Loads a room and applies anything the calendar says is due: a scheduled
 * automatic draw, and the reveal once the end date has passed.
 * There is no cron job: the first visit after the scheduled time triggers it.
 */
export async function loadRoomFresh(code: string): Promise<RoomRecord | null> {
  const room = await loadRoom(code);
  if (!room || !(autoDrawDue(room) || revealDue(room))) return room;
  try {
    const { room: next, result } = await mutateRoom(code, async (r): Promise<HistoryWrite | null> => {
      let history: HistoryWrite | null = null;
      if (autoDrawDue(r)) history = await performDraw(r, "Automatic draw at the scheduled time");
      if (revealDue(r)) r.revealedAt = new Date().toISOString();
      return history;
    });
    if (result) await saveHistory(result).catch((e) => console.error("history", e));
    return next;
  } catch (e) {
    console.error("scheduled update failed", e);
    return room;
  }
}
