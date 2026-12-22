/** Shapes shared by the API and the UI. Server-only records live in lib/server/rooms.ts. */

export type Budget = { amount: number; currency: string };

export type DrawStyle = "classic" | "circle";

export type PlayerView = {
  id: string;
  name: string;
  claimed: boolean;
  /** Has broken the seal on their envelope (only meaningful after the draw). */
  opened: boolean;
};

export type AdminPlayerView = PlayerView & {
  claimedAt: string | null;
};

export type MeView = {
  id: string;
  name: string;
  envelope: "waiting" | "sealed" | "opened";
  /** Only present once they have opened their envelope. */
  match: { id: string; name: string } | null;
  /** A late change gave them a new match they haven't opened yet. */
  matchChanged: boolean;
};

export type DrawSummary = { number: number; at: string; commitment: string; style: DrawStyle };
export type DrawLogEntry = { number: number; at: string; commitment: string; note: string };

export type RoomView = {
  code: string;
  name: string;
  createdAt: string;
  budget: Budget | null;
  note: string;
  players: PlayerView[];
  me: MeView | null;
  isAdmin: boolean;
  draw: DrawSummary | null;
  drawLog: DrawLogEntry[];
};

export type AdminView = {
  room: RoomView;
  players: AdminPlayerView[];
  exclusions: [string, string][];
  drawStyle: DrawStyle;
};

export type ApiError = { error: string };
