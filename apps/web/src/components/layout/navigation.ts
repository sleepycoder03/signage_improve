import {
  BookOpenCheck,
  ClipboardList,
  History,
  Images,
  LayoutDashboard,
  ScanSearch,
  type LucideIcon,
} from "lucide-react";

export interface NavigationChild {
  label: string;
  href: string;
}

export interface NavigationSection {
  label: string;
  icon: LucideIcon;
  /** 有 children 时为可展开分组；无 children 时作为直接跳转链接（需提供 href）。 */
  href?: string;
  children?: NavigationChild[];
}

export const primaryNavigation: NavigationSection[] = [
  { label: "首页", href: "/", icon: LayoutDashboard },
  {
    label: "标识优化",
    icon: ScanSearch,
    children: [
      { label: "新建分析", href: "/analysis/new" },
      { label: "评分体系", href: "/scoring-profiles" },
      { label: "历史任务", href: "/history" },
      { label: "方法说明", href: "/methodology" },
    ],
  },
  { label: "标识收集", href: "/collection", icon: Images },
];
