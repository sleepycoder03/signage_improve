export const analysisTaskStatuses = [
  "draft",
  "uploaded",
  "detecting",
  "candidate_selection",
  "correction",
  "standardized",
  "evaluating",
  "evaluated",
  "generating",
  "completed",
  "failed",
] as const;

export type AnalysisTaskStatus = (typeof analysisTaskStatuses)[number];
export type StatusTone = "neutral" | "info" | "warning" | "success" | "danger";

export interface TaskStatusMeta {
  label: string;
  tone: StatusTone;
  description: string;
}

const statusMeta: Record<AnalysisTaskStatus, TaskStatusMeta> = {
  draft: { label: "草稿", tone: "neutral", description: "尚未上传现场照片" },
  uploaded: { label: "已上传", tone: "info", description: "等待候选标识检测" },
  detecting: { label: "识别中", tone: "info", description: "正在定位候选安全标识" },
  candidate_selection: {
    label: "待选择",
    tone: "warning",
    description: "需要选择目标标识",
  },
  correction: { label: "待校正", tone: "warning", description: "需要确认边框与四角点" },
  standardized: { label: "已标准化", tone: "info", description: "图像已准备好进行评估" },
  evaluating: { label: "评估中", tone: "info", description: "正在执行合规与适老化评估" },
  evaluated: { label: "已评估", tone: "success", description: "可查看证据并生成优化方案" },
  generating: { label: "生成中", tone: "info", description: "正在生成优化参考图" },
  completed: { label: "已完成", tone: "success", description: "分析、优化与报告均已完成" },
  failed: { label: "处理失败", tone: "danger", description: "当前步骤可检查后重试" },
};

const transitions: Partial<Record<AnalysisTaskStatus, readonly AnalysisTaskStatus[]>> = {
  draft: ["uploaded"],
  uploaded: ["detecting"],
  detecting: ["candidate_selection", "failed"],
  candidate_selection: ["correction"],
  correction: ["standardized"],
  standardized: ["evaluating"],
  evaluating: ["evaluated", "failed"],
  evaluated: ["generating"],
  generating: ["completed", "failed"],
};

export function canTransition(
  from: AnalysisTaskStatus,
  to: AnalysisTaskStatus,
): boolean {
  return transitions[from]?.includes(to) ?? false;
}

export function getTaskStatusMeta(status: AnalysisTaskStatus): TaskStatusMeta {
  return statusMeta[status];
}
