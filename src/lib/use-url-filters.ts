"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useState, useTransition } from "react";
import { linkWith } from "./search-params";

// How long typing has to pause before the search is applied
const SEARCH_DELAY_MS = 250;

/**
 * The filters of a list that live in the URL, for the controls in the browser (links on the server use linkWith).
 * `update` changes some parameters and keeps the others; the page is replaced without scrolling and `pending` is true
 * until it is there. `search` is the text of the search field, it goes into ?q= with a slight delay.
 */
export function useUrlFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [search, setSearch] = useState(params.get("q") ?? "");
  // The search text the URL has or is on its way to. A change that sets ?q= itself, e.g. resetting all filters, must
  // not be followed by the delayed search, which would bring back the filters of the page that is still shown.
  const [sent, setSent] = useState(search);

  function update(changes: Record<string, string | null>) {
    if ("q" in changes) setSent(changes.q ?? "");
    const href = linkWith(pathname, Object.fromEntries(params), changes);
    startTransition(() => router.replace(href, { scroll: false }));
  }

  const applySearch = useEffectEvent(() => update({ q: search || null }));

  useEffect(() => {
    if (search === sent) return;
    const timer = setTimeout(() => applySearch(), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [search, sent]);

  return { params, pending, update, search, setSearch };
}
