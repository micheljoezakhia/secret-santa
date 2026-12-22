/** Shapes shared by the API and the UI. Server-only records live in lib/server/rooms.ts. */

export type Budget = { amount: number; currency: string };

export type PlayerView = {
  id: string;
  name: string;
  claimed: boolean;
};

export type AdminPlayerView = PlayerView & {
  claimedAt: string | null;
};

export type MeView = {
  id: string;
  name: string;
};

export type RoomView = {
  code: string;
  name: string;
  createdAt: string;
  budget: Budget | null;
  note: string;
  players: PlayerView[];
  me: MeView | null;
  isAdmin: boolean;
};

export type AdminView = {
  room: RoomView;
  players: AdminPlayerView[];
};

export type ApiError = { error: string };
