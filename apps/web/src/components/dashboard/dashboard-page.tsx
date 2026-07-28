import { ArrowRight, ClipboardCheck, Layers3, ScanLine, TriangleAlert } from "lucide-react";
import Link from "next/link";
import type { DashboardData } from "@/domain/dashboard";
import { MetricCard } from "./metric-card";
import { RecentTaskTable } from "./recent-task-table";
import { VersionPanel } from "./version-panel";
import { WorkflowCard } from "./workflow-card";

export function DashboardPage({ data }: { data: DashboardData }) {
  return (
    <div className="dashboard-page">
      <header className="page-hero">
        <div>
          <p className="page-eyebrow">AGE-FRIENDLY SAFETY SIGN RESEARCH</p>
          <h1>安全标识研究工作台</h1>
          <p className="page-lead">识别现场标识，核查国家标准，并用可复现的规则评估适老化表现。</p>
        </div>
        <Link className="primary-button" href="/analysis/new">
          <ScanLine size={19} />
          新建标识分析
          <ArrowRight size={17} />
        </Link>
      </header>

      <VersionPanel profileVersion={data.profileVersion} standardPackVersion={data.standardPackVersion} />

      <div className="dashboard-grid">
        <div className="dashboard-main-column">
          <section className="metric-grid" aria-label="任务概览">
            <MetricCard label="正在处理" value={String(data.queueCount)} note="1 项等待人工确认" icon={Layers3} tone="teal" />
            <MetricCard label="已完成研究" value={String(data.completedCount)} note="较上周新增 6 项" icon={ClipboardCheck} tone="ink" />
            <MetricCard label="平均适老化得分" value={String(data.averageScore)} note="满分 100 分" icon={ScanLine} tone="teal" />
            <MetricCard label="需要复核" value={String(data.reviewCount)} note="证据或质量不足" icon={TriangleAlert} tone="amber" />
          </section>
          <RecentTaskTable tasks={data.recentTasks} />
        </div>
        <WorkflowCard />
      </div>
    </div>
  );
}
