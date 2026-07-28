import { Check, CircleDotDashed, ImageUp, ScanSearch, Sparkles, SquareDashedMousePointer } from "lucide-react";

const steps = [
  { number: "01", label: "上传照片", note: "输入与质量检查", icon: ImageUp },
  { number: "02", label: "选择目标", note: "候选标识确认", icon: ScanSearch },
  { number: "03", label: "校正图像", note: "边框与透视矫正", icon: SquareDashedMousePointer },
  { number: "04", label: "执行评估", note: "合规与适老化", icon: CircleDotDashed },
  { number: "05", label: "优化报告", note: "参考图与证据", icon: Sparkles },
];

export function AnalysisStepper() {
  return (
    <ol className="analysis-stepper" aria-label="分析步骤">
      {steps.map((step, index) => {
        const Icon = step.icon;
        return (
          <li className={index === 0 ? "analysis-step analysis-step--current" : "analysis-step"} key={step.number}>
            <div className="analysis-step__marker">
              {index === 0 ? <Check size={15} /> : <Icon size={16} />}
            </div>
            <div>
              <span>{step.number}</span>
              <strong>{step.label}</strong>
              <small>{step.note}</small>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
