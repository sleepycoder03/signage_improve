import type { Metadata } from "next";
import { CalendarRange, Filter, History, RotateCcw, Search } from "lucide-react";
import { SectionPlaceholder } from "@/components/shared/section-placeholder";

export const metadata: Metadata = { title: "历史任务" };

const previews = [
  ["养老机构东侧走廊", "警告标识", "72", "需核查", "v1.2 / 2026.07"],
  ["医院后勤配电区域", "禁止标识", "84", "通过", "v1.2 / 2026.07"],
  ["社区中心消防通道", "消防标识", "—", "评估中", "v1.2 / 2026.07"],
];

export default function HistoryPage() {
  return (
    <SectionPlaceholder
      eyebrow="RESEARCH ARCHIVE"
      title="历史任务"
      description="按任务状态、标识类别、评估结果和冻结版本回看每一次研究过程。"
      icon={History}
    >
      <section className="foundation-card">
        <div className="filter-preview" aria-label="历史任务筛选结构预览">
          <span><Search size={14} />任务名称或编号</span>
          <span><CalendarRange size={14} />时间范围</span>
          <span><Filter size={14} />类别与合规状态</span>
          <i>结构预览，筛选功能将在历史任务阶段接入</i>
        </div>
        <div className="history-preview">
          <div className="history-preview__head"><span>研究对象</span><span>类别</span><span>得分</span><span>合规性</span><span>冻结版本</span></div>
          {previews.map((row) => <div className="history-preview__row" key={row[0]}>{row.map((cell) => <span key={cell}>{cell}</span>)}</div>)}
        </div>
      </section>
      <section className="principle-strip"><RotateCcw size={18} /><div><strong>失败只重试当前阶段</strong><span>已成功生成的检测、校正、测量和评估产物不会在重试时被删除。</span></div></section>
    </SectionPlaceholder>
  );
}
