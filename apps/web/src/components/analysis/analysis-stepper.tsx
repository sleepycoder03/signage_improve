import { Check, CircleDotDashed, ImageUp, ScanSearch, Sparkles } from "lucide-react";

const steps = [
  { number: "01", label: "上传照片", note: "输入与质量检查", icon: ImageUp },
  { number: "02", label: "确认目标标识", note: "候选标识确认", icon: ScanSearch },
  { number: "03", label: "执行评估", note: "合规与适老化", icon: CircleDotDashed },
  { number: "04", label: "优化报告", note: "参考图与证据", icon: Sparkles },
];

interface AnalysisStepperProps {
  currentStep?: number;
}

export function AnalysisStepper({ currentStep = 1 }: AnalysisStepperProps) {
  return (
    <ol className="analysis-stepper" aria-label="分析步骤">
      {steps.map((step, index) => {
        const Icon = step.icon;
        const stepNumber = index + 1;
        const completed = stepNumber < currentStep;
        const current = stepNumber === currentStep;
        const className = [
          "analysis-step",
          current ? "analysis-step--current" : "",
          completed ? "analysis-step--completed" : "",
        ].filter(Boolean).join(" ");

        return (
          <li className={className} key={step.number} aria-current={current ? "step" : undefined}>
            <div className="analysis-step__marker">
              {completed || current ? <Check size={15} /> : <Icon size={16} />}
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
