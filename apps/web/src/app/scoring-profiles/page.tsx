import type { Metadata } from "next";
import { BookOpenCheck, FileStack, LockKeyhole, Scale, TableProperties } from "lucide-react";
import { SectionPlaceholder } from "@/components/shared/section-placeholder";

export const metadata: Metadata = { title: "评分体系" };

const fields = [
  ["视觉辨识", "颜色对比度", "20%", "确定性测量", "第 12 页"],
  ["文字可读", "最小相对字号", "25%", "OCR + 尺度参照", "第 18 页"],
  ["信息简洁", "信息项数量", "15%", "规则 + 语义复核", "第 24 页"],
];

export default function ScoringProfilesPage() {
  return (
    <SectionPlaceholder
      eyebrow="SCORING PROFILE"
      title="评分体系"
      description="把指南条款转化为可编辑、可发布、可复现的项目级适老化评分规则。"
      icon={Scale}
    >
      <div className="foundation-grid foundation-grid--scoring">
        <section className="foundation-card">
          <div className="foundation-card__heading"><FileStack size={18} /><div><span>文档来源</span><h2>指南解析流程</h2></div></div>
          <ol className="preview-timeline">
            <li><strong>上传指南</strong><span>PDF、DOCX 或纯文本</span></li>
            <li><strong>按页切分条款</strong><span>保留页码与段落位置</span></li>
            <li><strong>生成规则草稿</strong><span>AI 只提取，不自动发布</span></li>
            <li><strong>人工确认并发布</strong><span>生成不可变版本快照</span></li>
          </ol>
        </section>
        <section className="foundation-card foundation-card--wide">
          <div className="foundation-card__heading"><TableProperties size={18} /><div><span>规则结构</span><h2>字段预览</h2></div></div>
          <div className="rule-preview-table">
            <div className="rule-preview-row rule-preview-row--head"><span>维度</span><span>指标</span><span>权重</span><span>判定方法</span><span>来源</span></div>
            {fields.map((row) => <div className="rule-preview-row" key={row[1]}>{row.map((cell) => <span key={cell}>{cell}</span>)}</div>)}
          </div>
          <div className="foundation-note"><LockKeyhole size={15} /><span>下一阶段将接入指南上传、草稿编辑、发布校验和版本冻结。</span></div>
        </section>
      </div>
      <section className="principle-strip"><BookOpenCheck size={18} /><div><strong>来源完整性是发布门槛</strong><span>缺少条款来源、字段类型错误或权重冲突时，系统必须阻止发布。</span></div></section>
    </SectionPlaceholder>
  );
}
