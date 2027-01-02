import type { cookies } from "next/headers";

// Options for cookies with a personal view per browser, e.g. the collapsed sidebar. They are set by the server: Safari
// deletes cookies set via JavaScript after 7 days without a visit.
export const VIEW_COOKIE = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  maxAge: 60 * 60 * 24 * 400,
  path: "/",
} as const;

type CookieStore = Awaited<ReturnType<typeof cookies>>;

// Some of these cookies hold a list of IDs, separated by commas, e.g. the collapsed projects. Who reads one drops the
// IDs it does not know.
export function idList(value: string | undefined): string[] {
  return value ? value.split(",") : [];
}

// The list with the ID added, or without it if it was in there
export function toggled<T>(ids: T[], id: T): T[] {
  return ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id];
}

// Changes the list of IDs in such a cookie, read with `parse`; without IDs the cookie is deleted
export function changeIdList<T extends string>(
  store: CookieStore,
  name: string,
  parse: (value: string | undefined) => T[],
  change: (ids: T[]) => T[],
) {
  const next = change(parse(store.get(name)?.value));
  if (next.length > 0) store.set(name, next.join(","), VIEW_COOKIE);
  else store.delete(name);
}
