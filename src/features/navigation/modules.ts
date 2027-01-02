import { idList } from "@/lib/view-cookie";

// The areas of the app. A new module is a new entry here, the sidebar and the mobile menu only read this list.
// The label is in the messages under "modules.<id>".
export const MODULES = [
  { id: "dashboard", href: "/", icon: "🏠", isActive: (p: string) => p === "/" },
  { id: "todos", href: "/todos", icon: "✅", isActive: (p: string) => p.startsWith("/todos") },
  { id: "shows", href: "/shows", icon: "🎤", isActive: (p: string) => p.startsWith("/shows") },
  { id: "songs", href: "/songs", icon: "💿", isActive: (p: string) => p.startsWith("/songs") },
  {
    id: "applications",
    href: "/applications",
    icon: "📨",
    isActive: (p: string) => p.startsWith("/applications") || p.startsWith("/festivals"),
  },
  { id: "calculator", href: "/calculator", icon: "🧮", isActive: (p: string) => p.startsWith("/calculator") },
  { id: "contacts", href: "/contacts", icon: "📇", isActive: (p: string) => p.startsWith("/contacts") },
  { id: "masterdata", href: "/masterdata", icon: "🗂️", isActive: (p: string) => p.startsWith("/masterdata") },
  { id: "data", href: "/data", icon: "💾", isActive: (p: string) => p.startsWith("/data") },
] as const;

export type Module = (typeof MODULES)[number];
export type ModuleId = Module["id"];

// Hidden modules and the collapsed sidebar are a personal view per browser. They live in cookies instead of
// localStorage, so the server renders the navigation correctly right away and nothing jumps while loading.
export const HIDDEN_MODULES_COOKIE = "showmanager_hidden_modules";
export const SIDEBAR_COOKIE = "showmanager_sidebar";

export function isModuleId(id: string): id is ModuleId {
  return MODULES.some((m) => m.id === id);
}

// Unknown IDs (e.g. from a removed module) are dropped
export function parseHiddenModules(value: string | undefined): ModuleId[] {
  return idList(value).filter(isModuleId);
}
