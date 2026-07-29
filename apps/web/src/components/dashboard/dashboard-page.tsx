import { ArrowRight, ScanLine } from "lucide-react";
import Link from "next/link";
import type { DashboardData } from "@/domain/dashboard";
import { RecentTaskTable } from "./recent-task-table";
import { VersionPanel } from "./version-panel";
import { WorkflowPanel } from "./workflow-panel";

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
      <WorkflowPanel />
      <RecentTaskTable tasks={data.recentTasks} />
    </div>
  );
}
