import { BookMarked, CalendarClock, CheckCircle2, LibraryBig } from "lucide-react";

interface VersionPanelProps {
  profileVersion: string;
  standardPackVersion: string;
}

export function VersionPanel({ profileVersion, standardPackVersion }: VersionPanelProps) {
  return (
    <section className="baseline-panel" aria-labelledby="baseline-title">
      <div className="baseline-panel__intro">
        <span className="section-index">研究基线 / 01</span>
        <div>
          <h2 id="baseline-title">本次评估将使用</h2>
          <p>任务进入正式评估后，规则版本会被冻结并写入研究报告。</p>
        </div>
      </div>
      <div className="baseline-panel__versions">
        <div className="baseline-version">
          <span><BookMarked size={17} />评分体系</span>
          <strong>{profileVersion}</strong>
          <small><CheckCircle2 size={13} /> 已发布 · 24 条规则</small>
        </div>
        <div className="baseline-version">
          <span><LibraryBig size={17} />国家标准库</span>
          <strong>{standardPackVersion}</strong>
          <small><CalendarClock size={13} /> 适用日期：2026-07-28</small>
        </div>
      </div>
    </section>
  );
}
