import type { TodoSubject } from "@/lib/api/types";

// What a to-do is about: a show or a festival. In forms and URLs it is one value, e.g. "show:3".

export type SubjectRef = Pick<TodoSubject, "kind" | "id">;

export const SUBJECT_ICON: Record<TodoSubject["kind"], string> = { show: "🎤", festival: "📨" };

export function subjectValue({ kind, id }: SubjectRef): string {
  return `${kind}:${id}`;
}

// Null for an empty value, and for an unknown one (it can only come from an edited address)
export function parseSubject(value: unknown): SubjectRef | null {
  const match = typeof value === "string" ? /^(show|festival):(\d+)$/.exec(value) : null;
  return match ? { kind: match[1] as TodoSubject["kind"], id: Number(match[2]) } : null;
}

export function subjectHref({ kind, id }: SubjectRef): string {
  return kind === "show" ? `/shows/${id}` : `/festivals/${id}`;
}
