import { z } from "zod";

export const nameSchema = z
  .string()
  .transform((s) => s.replace(/\s+/g, " ").trim())
  .pipe(z.string().min(1, "Every guest needs a name.").max(40, "Names can be up to 40 characters."));

export const roomNameSchema = z
  .string()
  .transform((s) => s.replace(/\s+/g, " ").trim())
  .pipe(z.string().min(1, "Give the room a name.").max(60, "Room names can be up to 60 characters."));

export const budgetSchema = z
  .object({
    amount: z.number().min(0).max(100000),
    currency: z.string().trim().min(1).max(4),
  })
  .nullable();

const isoDate = z
  .string()
  .refine((v) => !Number.isNaN(Date.parse(v)), "That date isn't valid.")
  .nullable();

export const datesSchema = z
  .object({ drawAt: isoDate, exchangeAt: isoDate, endsAt: isoDate })
  .refine((d) => !d.exchangeAt || !d.endsAt || Date.parse(d.endsAt) >= Date.parse(d.exchangeAt), {
    message: "Secret Santa should end on or after the gift swap.",
  })
  .refine((d) => !d.drawAt || !d.exchangeAt || Date.parse(d.drawAt) < Date.parse(d.exchangeAt), {
    message: "The automatic draw has to happen before the gift swap.",
  });

const httpUrl = z
  .string()
  .trim()
  .max(300)
  .refine((v) => {
    try {
      const u = new URL(v);
      return u.protocol === "https:" || u.protocol === "http:";
    } catch {
      return false;
    }
  }, "Links need to start with https://");

export const wishesSchema = z
  .array(
    z.object({
      text: z.string().trim().min(1, "Write something for each wish.").max(120, "Keep each wish under 120 characters."),
      link: httpUrl.nullable().default(null),
    }),
  )
  .max(8, "Up to 8 wishes.");

export const meActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("open") }),
  z.object({ action: z.literal("setWishes"), wishes: wishesSchema }),
  z.object({ action: z.literal("setGift"), status: z.enum(["bought", "wrapped", "given"]).nullable() }),
  z.object({ action: z.literal("guess"), playerId: z.string().max(40).nullable() }),
]);

export const pinSchema = z.string().regex(/^\d{4,8}$/, "PINs are 4 to 8 digits.");

export const createRoomSchema = z.object({
  name: roomNameSchema,
  budget: budgetSchema.default(null),
  note: z.string().max(400).default(""),
  dates: datesSchema.default({ drawAt: null, exchangeAt: null, endsAt: null }),
  players: z.array(nameSchema).min(2, "Add at least two guests.").max(60, "A room can hold up to 60 guests."),
});

export const enterSchema = z.object({
  playerId: z.string().min(1).max(40),
  pin: pinSchema,
});

export const adminSessionSchema = z.object({ key: z.string().min(10).max(100) });

export const adminActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("addPlayers"),
    names: z.array(nameSchema).min(1).max(60),
    /** After the draw: slip them in (one envelope changes) or redraw everyone. */
    placement: z.enum(["slip", "redraw"]).optional(),
  }),
  z.object({ action: z.literal("renamePlayer"), playerId: z.string(), name: nameSchema }),
  z.object({
    action: z.literal("removePlayer"),
    playerId: z.string(),
    /** After the draw: hand their match to their Santa, or redraw everyone. */
    placement: z.enum(["splice", "redraw"]).optional(),
  }),
  z.object({ action: z.literal("setExclusions"), pairs: z.array(z.tuple([z.string(), z.string()])).max(200) }),
  z.object({ action: z.literal("setDrawStyle"), style: z.enum(["classic", "circle"]) }),
  z.object({ action: z.literal("draw") }),
  z.object({ action: z.literal("reveal") }),
  z.object({ action: z.literal("setDates"), dates: datesSchema }),
  z.object({ action: z.literal("resetPin"), playerId: z.string() }),
  z.object({
    action: z.literal("updateRoom"),
    name: roomNameSchema,
    budget: budgetSchema,
    note: z.string().max(400),
  }),
]);

export type AdminAction = z.infer<typeof adminActionSchema>;
