import { api, query } from "@/lib/api/client";
import { idOf } from "@/lib/api/path";
import type { TodoDetails, TodoList, TodoOptions, TodoSubject } from "@/lib/api/types";
import { param, type SearchParams } from "@/lib/search-params";

// Reading from the API. The filters of the list are passed on from the URL.

export function getTodos(sp: SearchParams = {}) {
  return api.get<TodoList>(`/todos${query({ view: param(sp, "view"), mine: param(sp, "mine") === "1" })}`);
}

// Open and done to-dos of a show or festival
export async function getTodosOf(kind: TodoSubject["kind"], id: string): Promise<TodoDetails[]> {
  const { rows } = await api.get<TodoList>(`/todos${query({ view: "all", [`${kind}_id`]: idOf(id) })}`);
  return rows;
}

export function getTodo(id: string) {
  return api.get<TodoDetails>(`/todos/${idOf(id)}`);
}

// Band members, shows and festivals for the form
export function getTodoOptions() {
  return api.get<TodoOptions>("/todos/options");
}
