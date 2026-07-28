import type { AnalysisTaskStatus } from "./analysis-task";

export type ComplianceStatus = "pass" | "warning" | "fail" | "pending";

export interface DashboardTask {
  id: string;
  title: string;
  category: string;
  status: AnalysisTaskStatus;
  compliance: ComplianceStatus;
  score: number | null;
  confidence: "高" | "中" | "待评估";
  updatedAt: string;
}

export interface DashboardData {
  profileVersion: string;
  standardPackVersion: string;
  queueCount: number;
  completedCount: number;
  averageScore: number;
  reviewCount: number;
  recentTasks: DashboardTask[];
}

export const dashboardFixture: DashboardData = {
  profileVersion: "适老化指南 v1.2",
  standardPackVersion: "GB 安全标识规则包 2026.07",
  queueCount: 2,
  completedCount: 18,
  averageScore: 76,
  reviewCount: 3,
  recentTasks: [
    {
      id: "AS-0728-018",
      title: "养老机构东侧走廊",
      category: "警告标识",
      status: "completed",
      compliance: "warning",
      score: 72,
      confidence: "高",
      updatedAt: "今天 15:42",
    },
    {
      id: "AS-0728-017",
      title: "社区中心消防通道",
      category: "消防标识",
      status: "evaluating",
      compliance: "pending",
      score: null,
      confidence: "待评估",
      updatedAt: "今天 14:18",
    },
    {
      id: "AS-0727-016",
      title: "康养中心一层出口",
      category: "疏散标识",
      status: "candidate_selection",
      compliance: "pending",
      score: null,
      confidence: "待评估",
      updatedAt: "昨天 17:06",
    },
    {
      id: "AS-0727-015",
      title: "医院后勤配电区域",
      category: "禁止标识",
      status: "completed",
      compliance: "pass",
      score: 84,
      confidence: "中",
      updatedAt: "昨天 11:24",
    },
  ],
};
