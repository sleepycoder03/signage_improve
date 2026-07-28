import { ArrowUpRight, Minus } from "lucide-react";
import Link from "next/link";
import type { ComplianceStatus, DashboardTask } from "@/domain/dashboard";
import { getTaskStatusMeta } from "@/domain/analysis-task";

const complianceMeta: Record<ComplianceStatus, { label: string; tone: string }> = {
  pass: { label: "通过", tone: "success" },
  warning: { label: "需核查", tone: "warning" },
  fail: { label: "不通过", tone: "danger" },
  pending: { label: "待评估", tone: "neutral" },
};

export function RecentTaskTable({ tasks }: { tasks: DashboardTask[] }) {
  return (
    <section className="recent-section" aria-labelledby="recent-title">
      <div className="section-heading-row">
        <div>
          <span className="section-index">最近任务 / 03</span>
          <h2 id="recent-title">研究记录</h2>
        </div>
        <Link href="/history">查看全部记录 <ArrowUpRight size={15} /></Link>
      </div>
      <div className="task-table-wrap">
        <table className="task-table">
          <thead>
            <tr>
              <th>研究对象</th>
              <th>处理状态</th>
              <th>合规性</th>
              <th>适老化得分</th>
              <th>可信度</th>
              <th>更新时间</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task) => {
              const status = getTaskStatusMeta(task.status);
              const compliance = complianceMeta[task.compliance];
              return (
                <tr key={task.id}>
                  <td>
                    <Link className="task-title" href={`/history?task=${task.id}`}>
                      <strong>{task.title}</strong>
                      <span>{task.id} · {task.category}</span>
                    </Link>
                  </td>
                  <td><span className={`status-badge status-badge--${status.tone}`}><i />{status.label}</span></td>
                  <td><span className={`compliance compliance--${compliance.tone}`}>{compliance.label}</span></td>
                  <td>{task.score === null ? <Minus size={17} className="muted-icon" /> : <strong className="score-cell">{task.score}</strong>}</td>
                  <td>{task.confidence}</td>
                  <td className="task-time">{task.updatedAt}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
