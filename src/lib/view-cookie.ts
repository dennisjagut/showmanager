// Options for cookies with a personal view per browser, e.g. the collapsed sidebar. They are set by the server: Safari
// deletes cookies set via JavaScript after 7 days without a visit.
export const VIEW_COOKIE = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  maxAge: 60 * 60 * 24 * 400,
  path: "/",
} as const;
