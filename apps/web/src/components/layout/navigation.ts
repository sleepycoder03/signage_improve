import {
  BookOpenCheck,
  ClipboardList,
  History,
  LayoutDashboard,
  ScanSearch,
  type LucideIcon,
} from "lucide-react";

export interface NavigationItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const primaryNavigation: NavigationItem[] = [
  { label: "工作台", href: "/", icon: LayoutDashboard },
  { label: "新建分析", href: "/analysis/new", icon: ScanSearch },
  { label: "评分体系", href: "/scoring-profiles", icon: ClipboardList },
  { label: "历史任务", href: "/history", icon: History },
  { label: "方法说明", href: "/methodology", icon: BookOpenCheck },
];
