/** Shapes shared by the API and the UI. Server-only records live in lib/server/rooms.ts. */

export type Budget = { amount: number; currency: string };

/** All ISO timestamps (UTC). Any of them can be unset. */
export type RoomDates = {
  /** Optional: the draw runs by itself at this time. */
  drawAt: string | null;
  /** When gifts are exchanged. */
  exchangeAt: string | null;
  /** When Secret Santa ends and everything is revealed. */
  endsAt: string | null;
};

export type DrawStyle = "classic" | "circle";

/** One line of a wishlist, with an optional shop or inspiration link. */
export type Wish = { text: string; link: string | null };

/** How far a Santa is with their gift. */
export type GiftStatus = "bought" | "wrapped" | "given";
export const GIFT_STEPS: { id: GiftStatus; label: string; done: string }[] = [
  { id: "bought", label: "Bought", done: "has bought your gift" },
  { id: "wrapped", label: "Wrapped", done: "has wrapped your gift" },
  { id: "given", label: "Handed over", done: "has handed over your gift" },
];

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

/**
 * How many guests have reached each gift step (counting later steps too).
 * Only totals: per-guest progress next to "your Santa wrapped your gift"
 * would let a guest work out who their Santa is.
 */
export type GiftProgress = Record<GiftStatus, number>;

export type MeView = {
  id: string;
  name: string;
  envelope: "waiting" | "sealed" | "opened";
  /** Only present once they have opened their envelope. */
  match: { id: string; name: string; wishes: Wish[] } | null;
  /** A late change gave them a new match they haven't opened yet. */
  matchChanged: boolean;
  /** Their own wishlist, which only their Santa can read. */
  wishes: Wish[];
  /** Progress on the gift they are giving. */
  gift: GiftStatus | null;
  /** Progress on the gift coming to them, without saying who it is from. */
  santaGift: GiftStatus | null;
  /** Player id of the guest they think is their Santa. */
  guess: string | null;
};

/** Everything that becomes public once Secret Santa ends. */
export type RevealView = {
  at: string;
  /** The secret salt, so anyone can recompute the draw fingerprint. */
  salt: string;
  /** [giverId, receiverId] */
  pairs: [string, string][];
  guesses: { playerId: string; guessId: string; correct: boolean }[];
};

export type DrawSummary = { number: number; at: string; commitment: string; style: DrawStyle };
export type DrawLogEntry = { number: number; at: string; commitment: string; note: string };

export type RoomView = {
  code: string;
  name: string;
  createdAt: string;
  budget: Budget | null;
  note: string;
  dates: RoomDates;
  players: PlayerView[];
  me: MeView | null;
  isAdmin: boolean;
  draw: DrawSummary | null;
  drawLog: DrawLogEntry[];
  /** Null before the draw. */
  giftProgress: GiftProgress | null;
  /** Null until Secret Santa ends (end date passed or the organizer revealed early). */
  reveal: RevealView | null;
};

export type AdminView = {
  room: RoomView;
  players: AdminPlayerView[];
  exclusions: [string, string][];
  drawStyle: DrawStyle;
};

export type MailMessage = { id: string; mine: boolean; text: string; at: string };

export type MailView = {
  /** Letters with the person you drew (null until you open your envelope). */
  toGiftee: { name: string; messages: MailMessage[] } | null;
  /** Letters with your own Secret Santa, who stays anonymous. */
  fromSanta: { messages: MailMessage[]; /** Only after the reveal. */ name: string | null } | null;
};

export type ApiError = { error: string };
