"use client";

import { useTranslations } from "next-intl";
import { TextField } from "@/components/ui/Field";
import { cn } from "@/lib/cn";
import { useUrlFilters } from "@/lib/use-url-filters";

// Search field of the contact list; the search goes into the URL (?q=) with a slight delay, the other filters stay
export function ContactSearch() {
  const t = useTranslations("contacts");
  const { pending, search, setSearch } = useUrlFilters();

  return (
    <TextField
      label={t("search")}
      type="search"
      placeholder={t("searchPlaceholder")}
      value={search}
      onChange={(e) => setSearch(e.target.value)}
      className={cn("min-w-56 flex-1 transition-opacity", pending && "opacity-70")}
      inputClassName="py-1.5"
    />
  );
}
