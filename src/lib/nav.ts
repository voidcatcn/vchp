import type { Component } from "vue";
import {
  FileText,
  Gamepad2,
  Home,
  Link2,
  Mail,
  Settings,
  Trophy,
  Wrench,
} from "@lucide/vue";
import { toolGroups, type ToolGroup } from "@/lib/tools";

/** 主导航项：桌面顶部编辑栏与移动菜单共用。 */
export interface NavItem {
  to: string;
  label: string;
  icon: Component;
  /** 工具入口在桌面导航中展开的分组菜单 */
  groups?: ToolGroup[];
}

export const navItems: NavItem[] = [
  { to: "/", label: "主页", icon: Home },
  { to: "/contact", label: "联系", icon: Mail },
  { to: "/posts", label: "博客", icon: FileText },
  { to: "/links", label: "友链", icon: Link2 },
  { to: "/rankings", label: "排名", icon: Trophy },
  { to: "/tools", label: "工具", icon: Wrench, groups: toolGroups },
  { to: "/games", label: "游戏", icon: Gamepad2 },
  { to: "/about", label: "设置", icon: Settings },
];