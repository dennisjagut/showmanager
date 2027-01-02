import { idList } from "@/lib/view-cookie";

// Which projects are collapsed is a personal view per browser. It lives in a cookie, so the server renders the list
// correctly right away and nothing jumps while loading.
export const COLLAPSED_PROJECTS_COOKIE = "showmanager_collapsed_projects";

export function parseCollapsedProjects(value: string | undefined): string[] {
  return idList(value).filter((id) => /^\d+$/.test(id));
}
