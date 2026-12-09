import { AlertTriangle, CheckCircle2, Eye, Lightbulb, Ruler, Sparkles } from "lucide-react";
import type { AccessibilityAssessmentResult } from "@/domain/accessibility-assessment";

interface AccessibilityAssessmentResultProps {
  result: AccessibilityAssessmentResult;
}

export function AccessibilityAssessmentResultView({ result }: AccessibilityAssessmentResultProps) {
  return (
    <section className="assessment-result" aria-labelledby="assessment-result-title">
      <div className="assessment-result__summary">
        <div className="assessment-result__score">
          <span id="assessment-result-title">适老化得分</span>
          <div><strong>{result.overallScore}</strong><small>/ 100</small></div>
          <b>{result.grade}</b>
        </div>
        <div className="assessment-result__conclusion">
          <span><Sparkles size={15} />AI 视觉评估结论</span>
          <p>{result.summary}</p>
        </div>
      </div>

      <div className="assessment-result__dimensions" aria-label="适老化分项评分">
        {result.dimensions.map((dimension) => (
          <article className="assessment-dimension" key={dimension.key}>
            <div className="assessment-dimension__heading">
              <strong>{dimension.label}</strong>
              <span>{dimension.score} / {dimension.maxScore}</span>
            </div>
            <div
              className="assessment-dimension__bar"
              role="progressbar"
              aria-label={`${dimension.label}得分`}
              aria-valuemin={0}
              aria-valuemax={dimension.maxScore}
              aria-valuenow={dimension.score}
            >
              <i style={{ width: `${(dimension.score / dimension.maxScore) * 100}%` }} />
            </div>
            <dl className="assessment-dimension__details">
              <div><dt><Eye size={14} />图片证据</dt><dd>{dimension.evidence}</dd></div>
              <div><dt><Lightbulb size={14} />改进建议</dt><dd>{dimension.recommendation}</dd></div>
            </dl>
          </article>
        ))}
      </div>

      <div className="assessment-result__lists">
        <section>
          <h3><CheckCircle2 size={16} />表现较好</h3>
          {result.strengths.length > 0 ? (
            <ul>{result.strengths.map((item) => <li key={item}>{item}</li>)}</ul>
          ) : <p>当前照片中没有足够证据确认明显优势。</p>}
        </section>
        <section>
          <h3><AlertTriangle size={16} />主要问题</h3>
          {result.issues.length > 0 ? (
            <ul>{result.issues.map((item) => <li key={item}>{item}</li>)}</ul>
          ) : <p>当前照片中没有发现明显适老化问题。</p>}
        </section>
      </div>

      <div className="assessment-result__limitations">
        <Ruler size={17} />
        <div>
          <strong>AI 视觉评估不能替代实地测量</strong>
          <ul>{result.limitations.map((item) => <li key={item}>{item}</li>)}</ul>
        </div>
      </div>
    </section>
  );
}
