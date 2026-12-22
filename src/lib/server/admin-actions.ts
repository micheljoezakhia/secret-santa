import type { AdminAction } from "@/lib/schemas";
import { HttpError } from "./http";
import { assertUniqueNames, MAX_PLAYERS, newPlayer, type RoomRecord } from "./rooms";

function findPlayer(room: RoomRecord, id: string) {
  const p = room.players.find((x) => x.id === id);
  if (!p) throw new HttpError(404, "That guest isn't in this room anymore.");
  return p;
}

export function applyAdminAction(room: RoomRecord, action: AdminAction) {
  switch (action.action) {
    case "addPlayers": {
      if (room.players.length + action.names.length > MAX_PLAYERS) {
        throw new HttpError(400, `A room can hold up to ${MAX_PLAYERS} guests.`);
      }
      assertUniqueNames([...room.players.map((p) => p.name), ...action.names]);
      room.players.push(...action.names.map(newPlayer));
      return;
    }
    case "renamePlayer": {
      const p = findPlayer(room, action.playerId);
      assertUniqueNames(room.players.map((x) => (x.id === p.id ? action.name : x.name)));
      p.name = action.name;
      return;
    }
    case "removePlayer": {
      findPlayer(room, action.playerId);
      room.players = room.players.filter((p) => p.id !== action.playerId);
      return;
    }
    case "resetPin": {
      const p = findPlayer(room, action.playerId);
      p.pin = null;
      p.claimedAt = null;
      p.sessions = [];
      return;
    }
    case "updateRoom": {
      room.name = action.name;
      room.budget = action.budget;
      room.note = action.note.trim();
      return;
    }
  }
}
