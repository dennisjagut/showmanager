import { api, query } from "@/lib/api/client";
import { idOf } from "@/lib/api/path";
import type { SongDetails, SongList } from "@/lib/api/types";
import { param, type SearchParams } from "@/lib/search-params";

// Reading from the API. The filter of the list is passed on from the URL.

export function getSongs(sp: SearchParams = {}) {
  return api.get<SongList>(`/songs${query({ status: param(sp, "status") })}`);
}

export function getSong(id: string) {
  return api.get<SongDetails>(`/songs/${idOf(id)}`);
}
