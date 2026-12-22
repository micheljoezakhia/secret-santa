import type { AdminAction } from "@/lib/schemas";
import { isDrawPossible } from "./draw-engine";
import { performDraw, slipIn, spliceOut, type HistoryWrite } from "./draws";
import { HttpError } from "./http";
import { assertNotRevealed, assertUniqueNames, MAX_PLAYERS, newPlayer, type RoomRecord } from "./rooms";

function findPlayer(room: RoomRecord, id: string) {
  const p = room.players.find((x) => x.id === id);
  if (!p) throw new HttpError(404, "That guest isn't in this room anymore.");
  return p;
}

/**
 * Applies one organizer action to the room record (inside mutateRoom).
 * Returns draw history to save once the write has succeeded.
 */
export async function applyAdminAction(room: RoomRecord, action: AdminAction): Promise<HistoryWrite | null> {
  switch (action.action) {
    case "addPlayers": {
      if (room.draw) assertNotRevealed(room);
      if (room.players.length + action.names.length > MAX_PLAYERS) {
        throw new HttpError(400, `A room can hold up to ${MAX_PLAYERS} guests.`);
      }
      assertUniqueNames([...room.players.map((p) => p.name), ...action.names]);
      const added = action.names.map(newPlayer);
      room.players.push(...added);
      if (!room.draw) return null;
      if (action.placement === "redraw") {
        return performDraw(room, `Redrawn to include ${added.map((p) => p.name).join(", ")}`);
      }
      for (const p of added) slipIn(room, p.id, p.name);
      return null;
    }
    case "renamePlayer": {
      const p = findPlayer(room, action.playerId);
      assertUniqueNames(room.players.map((x) => (x.id === p.id ? action.name : x.name)));
      p.name = action.name;
      return null;
    }
    case "removePlayer": {
      const p = findPlayer(room, action.playerId);
      if (room.draw) assertNotRevealed(room);
      if (room.draw) {
        if (room.players.length - 1 < 3) throw new HttpError(400, "A drawn room needs at least three guests.");
        if (action.placement !== "redraw") spliceOut(room, p.id, p.name);
      }
      room.players = room.players.filter((x) => x.id !== p.id);
      room.exclusions = room.exclusions.filter(([a, b]) => a !== p.id && b !== p.id);
      if (room.draw && action.placement === "redraw") {
        // Drop the old pairs that mention them, then redraw everyone.
        const pairs = { ...room.draw.pairs };
        delete pairs[p.id];
        room.draw = { ...room.draw, pairs };
        return performDraw(room, `Redrawn after ${p.name} left`);
      }
      return null;
    }
    case "resetPin": {
      const p = findPlayer(room, action.playerId);
      p.pin = null;
      p.claimedAt = null;
      p.sessions = [];
      return null;
    }
    case "updateRoom": {
      room.name = action.name;
      room.budget = action.budget;
      room.note = action.note.trim();
      return null;
    }
    case "setExclusions": {
      assertNotRevealed(room);
      const ids = new Set(room.players.map((p) => p.id));
      const seen = new Set<string>();
      const pairs: [string, string][] = [];
      for (const [a, b] of action.pairs) {
        if (a === b) throw new HttpError(400, "Pick two different people to keep apart.");
        if (!ids.has(a) || !ids.has(b)) throw new HttpError(400, "One of those guests isn't in this room anymore.");
        const k = [a, b].sort().join("|");
        if (seen.has(k)) continue;
        seen.add(k);
        pairs.push([a, b]);
      }
      if (!isDrawPossible([...ids], pairs, room.drawStyle)) {
        throw new HttpError(400, "With that rule there's no valid draw left. Try removing another rule first.");
      }
      room.exclusions = pairs;
      return null;
    }
    case "setDrawStyle": {
      assertNotRevealed(room);
      if (!isDrawPossible(room.players.map((p) => p.id), room.exclusions, action.style)) {
        throw new HttpError(400, "One big circle isn't possible with the current keep-apart rules.");
      }
      room.drawStyle = action.style;
      return null;
    }
    case "setDates": {
      room.dates = action.dates;
      return null;
    }
    case "draw": {
      assertNotRevealed(room);
      return performDraw(room, room.draw ? "Redrawn by the organizer" : "First draw");
    }
    case "reveal": {
      if (!room.draw) throw new HttpError(409, "There's nothing to reveal before the draw.");
      room.revealedAt ??= new Date().toISOString();
      return null;
    }
  }
}
