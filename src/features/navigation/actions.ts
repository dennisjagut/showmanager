"use server";

import { cookies } from "next/headers";
import { VIEW_COOKIE, changeIdList, toggled } from "@/lib/view-cookie";
import { HIDDEN_MODULES_COOKIE, SIDEBAR_COOKIE, isModuleId, parseHiddenModules } from "./modules";

// Toggles one module. Toggling instead of sending the whole list, so quick clicks in a row all arrive.
export async function toggleModule(id: string) {
  if (!isModuleId(id)) throw new Error("Unknown module");
  changeIdList(await cookies(), HIDDEN_MODULES_COOKIE, parseHiddenModules, (hidden) => toggled(hidden, id));
}

export async function collapseSidebar(collapsed: boolean) {
  const store = await cookies();
  if (collapsed) store.set(SIDEBAR_COOKIE, "collapsed", VIEW_COOKIE);
  else store.delete(SIDEBAR_COOKIE);
}
