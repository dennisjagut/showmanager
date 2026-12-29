import { api, query } from "@/lib/api/client";
import { idOf } from "@/lib/api/path";
import type { TodoDetails, TodoList, TodoOptions, TodoProject } from "@/lib/api/types";
import { param, type SearchParams } from "@/lib/search-params";

// Reading from the API. The filters of the list are passed on from the URL.

export function getTodos(sp: SearchParams = {}) {
  return api.get<TodoList>(`/todos${query({ view: param(sp, "view"), mine: param(sp, "mine") === "1" })}`);
}

export function getTodo(id: string) {
  return api.get<TodoDetails>(`/todos/${idOf(id)}`);
}

// Band members and projects for the form
export function getTodoOptions() {
  return api.get<TodoOptions>("/todos/options");
}

export function getProject(id: string) {
  return api.get<TodoProject>(`/todos/projects/${idOf(id)}`);
}
