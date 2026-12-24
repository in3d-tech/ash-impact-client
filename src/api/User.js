import mongoose from "mongoose";

export const ROLES = ["admin", "user"];

// A course as it appears in the cart / purchased list.
// title, price etc. are a snapshot taken when it was added, so the cart can render
// without looking anything up. `key` is the course's video id.
const courseItemFields = {
  key: { type: String, required: true },
  title: { type: String, default: "" },
  price: { type: Number, default: 0 },
  thumbnail: { type: String },
  folderName: { type: String },
  folderColor: { type: String },
};

const cartItemSchema = new mongoose.Schema(
  { ...courseItemFields, addedAt: { type: Date, default: Date.now } },
  { _id: false },
);
const ownedCourseSchema = new mongoose.Schema(
  { ...courseItemFields, purchasedAt: { type: Date, default: Date.now } },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    firstName: { type: String, trim: true, default: "" },
    lastName: { type: String, trim: true, default: "" },
    // Stored in international format, e.g. +972501234567. Empty for Google sign-ups.
    phone: { type: String, default: null },
    // Never returned unless asked for with .select("+passwordHash"). Empty for Google-only accounts.
    passwordHash: { type: String, select: false },
    googleId: { type: String, unique: true, sparse: true },
    role: { type: String, enum: ROLES, default: "user" },
    lastLoginAt: { type: Date },
    notificationsSeenAt: { type: Date }, // notifications later than this are unread

    // ---- Shop ----
    likes: { type: [String], default: [] }, // course keys
    cart: { type: [cartItemSchema], default: [] },
    courses: { type: [ownedCourseSchema], default: [] }, // purchased
  },
  { timestamps: true },
);

export const User = mongoose.model("User", userSchema);

const plainItem = (i) => ({
  key: i.key,
  title: i.title ?? "",
  price: i.price ?? 0,
  ...(i.thumbnail ? { thumbnail: i.thumbnail } : {}),
  ...(i.folderName ? { folderName: i.folderName } : {}),
  ...(i.folderColor ? { folderColor: i.folderColor } : {}),
});

/** Likes, cart and purchased courses, as the client sees them. */
export function shopOf(u) {
  return {
    likes: [...(u.likes ?? [])],
    cart: (u.cart ?? []).map((i) => ({ ...plainItem(i), addedAt: i.addedAt?.toISOString() })),
    courses: (u.courses ?? []).map((c) => ({
      ...plainItem(c),
      purchasedAt: c.purchasedAt?.toISOString(),
    })),
  };
}

/** What the client gets back. Never includes passwordHash. */
export function toPublicUser(u) {
  return {
    id: u._id.toString(),
    email: u.email,
    firstName: u.firstName ?? "",
    lastName: u.lastName ?? "",
    name: [u.firstName, u.lastName].filter(Boolean).join(" "),
    phone: u.phone ?? null,
    role: u.role,
    createdAt: u.createdAt,
    ...shopOf(u),
  };
}
