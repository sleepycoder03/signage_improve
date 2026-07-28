import { Check, MousePointer2, ScanSearch, Sparkles } from "lucide-react";

const steps = [
  { number: "01", title: "上传现场照片", note: "检查格式、清晰度与数据处理说明" },
  { number: "02", title: "选择候选标识", note: "从检测结果中确认本次研究对象" },
  { number: "03", title: "校正提取结果", note: "调整边框、四角点与前景轮廓" },
  { number: "04", title: "双轨评估", note: "合规状态与适老化百分制独立输出" },
  { number: "05", title: "优化与报告", note: "生成两类参考图和可追溯报告" },
];

export function WorkflowCard() {
  return (
    <aside className="workflow-card" aria-labelledby="workflow-title">
      <div className="workflow-card__visual" aria-hidden="true">
        <div className="sign-preview">
          <span className="sign-preview__triangle">!</span>
          <i className="scan-corner scan-corner--tl" />
          <i className="scan-corner scan-corner--tr" />
          <i className="scan-corner scan-corner--bl" />
          <i className="scan-corner scan-corner--br" />
        </div>
        <div className="visual-chip visual-chip--one"><ScanSearch size={14} />候选 01</div>
        <div className="visual-chip visual-chip--two"><MousePointer2 size={14} />人工确认</div>
      </div>
      <span className="section-index section-index--light">研究流程 / 02</span>
      <h2 id="workflow-title">每一步都保留证据</h2>
      <p className="workflow-card__lead">自动分析不会直接替代人工确认，正式评分前可修正目标和矫正结果。</p>
      <ol className="workflow-list">
        {steps.map((step, index) => (
          <li key={step.number} className={index === 0 ? "workflow-list__active" : ""}>
            <span>{index === 0 ? <Check size={14} /> : step.number}</span>
            <div><strong>{step.title}</strong><small>{step.note}</small></div>
          </li>
        ))}
      </ol>
      <div className="workflow-note"><Sparkles size={16} /><span>AI 只负责可追踪的辅助判断，不绕过确定性规则。</span></div>
    </aside>
  );
}
