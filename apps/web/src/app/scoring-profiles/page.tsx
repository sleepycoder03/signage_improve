import type { Metadata } from "next";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Eye,
  Flame,
  Info,
  ScanSearch,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import {
  assessmentDimensions,
  assessmentGradeBands,
  type AssessmentDimensionKey,
} from "@/domain/accessibility-assessment";
import { getStandardCatalog, type StandardReference } from "@/domain/standard-matching";

export const metadata: Metadata = { title: "评分体系" };
export const dynamic = "force-dynamic";

const dimensionDetails: Record<
  AssessmentDimensionKey,
  { summary: string; checks: string[] }
> = {
  "visual-contrast": {
    summary: "判断标识主体、文字和背景在现场光照下是否容易分辨。",
    checks: ["主体与背景对比", "颜色边界与辨识度", "避免仅用颜色传递信息"],
  },
  "text-readability": {
    summary: "检查文字大小、字形、间距与画面清晰度是否支持老年人阅读。",
    checks: ["字号与笔画清晰度", "文字和底色对比", "遮挡、反光与模糊"],
  },
  "semantic-clarity": {
    summary: "判断图形、箭头和文字表达是否明确，是否容易产生误解。",
    checks: ["图形含义明确", "文字与图形一致", "方向和动作指引清楚"],
  },
  "information-simplicity": {
    summary: "评估信息数量和层级，避免阅读负担过重或重点不突出。",
    checks: ["核心信息优先", "层级数量适中", "无关内容不过度干扰"],
  },
  "environment-visibility": {
    summary: "根据照片证据判断安装位置、视线关系与周边环境的可见性。",
    checks: ["主要视线可见", "无遮挡与环境干扰", "距离和安装位置合理"],
  },
};



const standardDescriptions: Record<
  StandardReference["id"],
  { scope: string; verification: string[] }
> = {
  "gb-2894-2025": {
    scope: "用于安全警示标识的颜色、几何形状、图形符号及组合方式核验。",
    verification: ["安全色使用明显错误", "形状与警示含义冲突", "图形符号或组合方式不符合要求"],
  },
  "gb-13495-1-2015": {
    scope: "用于消防设施、疏散和安全出口等消防安全标志的图形核验。",
    verification: ["消防图形使用错误", "方向辅助标志组合错误", "标志含义与现场对象不一致"],
  },
  "gb-13495-3-2026": {
    scope: "用于消防安全标志的设置位置、组合和现场布置要求核验。",
    verification: ["生效后纳入自动核验", "当前仅展示标准状态", "不参与本次不符合项判定"],
  },
};

function formatEffectiveDate(effectiveDate: string) {
  return `${effectiveDate} 起实施`;
}

function StandardCard({ standard }: { standard: StandardReference }) {
  const detail = standardDescriptions[standard.id];
  const isUpcoming = standard.status === "upcoming";

  return (
    <article className={`standard-catalog-card${isUpcoming ? " standard-catalog-card--upcoming" : ""}`}>
      <div className="standard-catalog-card__topline">
        <strong>{standard.code}</strong>
        <span className={`standard-status standard-status--${standard.status}`}>
          {isUpcoming ? "待生效" : "现行"}
        </span>
      </div>
      <h3>{standard.name}</h3>
      <p>{detail.scope}</p>
      <div className="standard-catalog-card__date">
        <BookOpenCheck size={14} aria-hidden="true" />
        <span>{formatEffectiveDate(standard.effectiveDate)}</span>
      </div>
      <div className="standard-verification-list">
        <span>{isUpcoming ? "处理方式" : "可核验的不符合项"}</span>
        <ul>
          {detail.verification.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </div>
      <a href={standard.sourceUrl} target="_blank" rel="noreferrer">
        查看国家标准公开信息
        <ExternalLink size={13} aria-hidden="true" />
      </a>
    </article>
  );
}

export default function ScoringProfilesPage() {
  const standards = getStandardCatalog(new Date());
  const totalScore = assessmentDimensions.reduce(
    (total, dimension) => total + dimension.maxScore,
    0,
  );

  return (
    <div className="foundation-page scoring-profiles-page">
      <header className="foundation-hero">
        <div>
          <p className="page-eyebrow">SCORING PROFILE</p>
          <h1>评分体系</h1>
          <p>
            适老化评分与国家标准核验相互独立：所有标识进行适老化评分，安全警示和消防应急标识再核验国家标准不符合项。
          </p>
        </div>
        <div className="scoring-profile-status">
          <Sparkles size={16} aria-hidden="true" />
          <div>
            <strong>分析流程已启用</strong>
            <span>规则与识别结果自动衔接</span>
          </div>
        </div>
      </header>

      <div className="scoring-system-stack">
        <section className="scoring-system-card" aria-labelledby="accessibility-rubric-heading">
          <div className="scoring-system-card__header">
            <div className="scoring-system-card__title">
              <span className="scoring-system-card__index">01</span>
              <div>
                <p>ACCESSIBILITY SCORE</p>
                <h2 id="accessibility-rubric-heading">适老化评分准则</h2>
              </div>
            </div>
            <div className="scoring-total-badge">
              <span>独立总分</span>
              <strong>{totalScore} 分</strong>
            </div>
          </div>

          <div className="scoring-system-intro">
            <div>
              <CheckCircle2 size={17} aria-hidden="true" />
              <p><strong>适用于所有识别到的标识</strong>，五个维度分别评分并汇总为 100 分。</p>
            </div>
            <div>
              <ScanSearch size={17} aria-hidden="true" />
              <p>评分依据当前照片中的可见证据，无法确认的现场条件会单独列为限制。</p>
            </div>
          </div>

          <div className="scoring-dimension-grid">
            {assessmentDimensions.map((dimension, index) => {
              const detail = dimensionDetails[dimension.key];
              return (
                <article className="scoring-dimension-card" key={dimension.key}>
                  <div className="scoring-dimension-card__heading">
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    <div>
                      <h3>{dimension.label}</h3>
                      <p>{detail.summary}</p>
                    </div>
                    <strong className="scoring-score-badge">{dimension.maxScore} 分</strong>
                  </div>
                  <ul>
                    {detail.checks.map((check) => (
                      <li key={check}><BadgeCheck size={14} aria-hidden="true" />{check}</li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>

          <div className="scoring-grade-section">
            <div className="scoring-grade-section__heading">
              <div>
                <p>RESULT LEVEL</p>
                <h3>评分等级</h3>
              </div>
              <span>最终得分按以下区间自动给出适老化等级</span>
            </div>
            <div className="scoring-grade-grid">
              {assessmentGradeBands.map((grade) => (
                <div className={`scoring-grade scoring-grade--${grade.tone}`} key={grade.name}>
                  <strong>{grade.name}</strong>
                  <span>{grade.range} 分</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="scoring-system-card scoring-system-card--standards" aria-labelledby="national-standard-heading">
          <div className="scoring-system-card__header">
            <div className="scoring-system-card__title">
              <span className="scoring-system-card__index">02</span>
              <div>
                <p>NATIONAL STANDARD REVIEW</p>
                <h2 id="national-standard-heading">国家标准核验准则</h2>
              </div>
            </div>
            <div className="standard-nonscoring-badge">
              <ClipboardCheck size={16} aria-hidden="true" />
              <strong>国家标准不计分，仅列出不符合项</strong>
            </div>
          </div>

          <div className="standard-route-summary">
            <div className="standard-route-card standard-route-card--applicable">
              <div className="standard-route-card__icon"><ShieldAlert size={20} aria-hidden="true" /></div>
              <div>
                <span>进入国家标准核验</span>
                <h3>安全警示标识</h3>
                <p>匹配安全色、安全标志和相关图形要求。</p>
              </div>
              <ArrowRight size={17} aria-hidden="true" />
            </div>
            <div className="standard-route-card standard-route-card--applicable">
              <div className="standard-route-card__icon"><Flame size={20} aria-hidden="true" /></div>
              <div>
                <span>进入国家标准核验</span>
                <h3>消防应急标识</h3>
                <p>匹配消防图形、方向组合和设置要求。</p>
              </div>
              <ArrowRight size={17} aria-hidden="true" />
            </div>
            <div className="standard-route-card standard-route-card--accessibility">
              <div className="standard-route-card__icon"><Eye size={20} aria-hidden="true" /></div>
              <div>
                <span>不进入国家标准核验</span>
                <h3>其他标识仅进行适老化评分</h3>
                <p>导向、服务、信息公告等标识仍完整执行五维评分。</p>
              </div>
            </div>
          </div>

          <div className="standard-catalog-heading">
            <div>
              <p>STANDARD CATALOG</p>
              <h3>当前标准目录</h3>
            </div>
            <span>标准状态按实施日期自动更新；待生效标准不参与当前判定。</span>
          </div>

          <div className="standard-catalog-grid">
            {standards.map((standard) => (
              <StandardCard key={standard.id} standard={standard} />
            ))}
          </div>

          <div className="standard-evidence-note">
            <AlertTriangle size={19} aria-hidden="true" />
            <div>
              <strong>只报告能够从照片证据中确认的不符合项</strong>
              <p>
                安装高度、连续视距、照明条件或现场布置等无法由单张照片可靠判断的项目，不推测为不符合，统一提示“需要现场复核”。
              </p>
            </div>
            <span><Info size={13} aria-hidden="true" />需要现场复核</span>
          </div>
        </section>
      </div>
    </div>
  );
}
