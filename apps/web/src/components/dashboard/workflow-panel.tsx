const steps = [
  { number: "01", title: "上传现场照片", note: "检查格式、清晰度与数据处理说明" },
  { number: "02", title: "选择候选标识", note: "从检测结果中确认本次研究对象" },
  { number: "03", title: "校正提取结果", note: "调整边框、四角点与前景轮廓" },
  { number: "04", title: "双轨评估", note: "合规状态与适老化百分制独立输出" },
  { number: "05", title: "优化与报告", note: "生成两类参考图和可追溯报告" },
];

export function WorkflowPanel() {
  return (
    <section className="workflow-panel" aria-labelledby="workflow-title">
      <div className="workflow-panel__heading">
        <div>
          <span className="section-index">研究流程 / 02</span>
          <h2 id="workflow-title">每一步都保留证据</h2>
        </div>
        <p className="workflow-panel__lead">
          自动分析不会直接替代人工确认，正式评分前可修正目标和矫正结果。
        </p>
      </div>

      <ol className="workflow-list">
        {steps.map((step) => (
          <li key={step.number}>
            <span>{step.number}</span>
            <strong>{step.title}</strong>
            <p>{step.note}</p>
          </li>
        ))}
      </ol>

      <p className="workflow-panel__note">AI 只负责可追踪的辅助判断，不绕过确定性规则。</p>
    </section>
  );
}
