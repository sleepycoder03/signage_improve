import type { Metadata } from "next";
import { BadgeAlert, Binary, CloudCog, FileCheck2, Microscope, Scale, ShieldCheck } from "lucide-react";
import { SectionPlaceholder } from "@/components/shared/section-placeholder";

export const metadata: Metadata = { title: "方法与数据说明" };

const principles = [
  { icon: Scale, title: "国家标准与适老化分离", text: "适老化输出百分制；国家标准只列适用类别的明确不符合项，不参与总分。" },
  { icon: Binary, title: "人工确认优先", text: "云端先提取候选，用户可修正类别并确认目标后再进入评分。" },
  { icon: FileCheck2, title: "固定维度可以复核", text: "五项分值由服务端汇总为 100 分，并保留图片证据、改进建议和判断限制。" },
  { icon: BadgeAlert, title: "不确定性显式呈现", text: "仅凭照片无法确定的尺寸、距离或现场条件会标记为限制，而不是伪造结论。" },
  { icon: CloudCog, title: "云端密钥留在服务端", text: "API 密钥不进入浏览器；识别与评分只在用户主动提交时调用云端模型。" },
  { icon: ShieldCheck, title: "普通标识不套用国标", text: "非安全警示、非消防应急标识只进行适老化评分，避免错误引用国家标准。" },
];

export default function MethodologyPage() {
  return (
    <SectionPlaceholder
      eyebrow="METHOD & DATA BOUNDARY"
      title="方法与数据说明"
      description="说明平台如何形成结论、如何处理不确定性，以及数据在本地与云端之间的边界。"
      icon={Microscope}
      badge="研究方法说明"
    >
      <section className="method-grid">
        {principles.map(({ icon: Icon, title, text }, index) => (
          <article className="method-card" key={title}>
            <span>0{index + 1}</span>
            <Icon size={21} />
            <h2>{title}</h2>
            <p>{text}</p>
          </article>
        ))}
      </section>
      <section className="principle-strip principle-strip--dark">
        <CloudCog size={18} />
        <div>
          <strong>照片仅在主动分析时发送</strong>
          <span>候选识别和适老化评分会经本站服务端发送至已配置的云端模型；本站不持久化照片，第三方服务的数据留存以其政策为准。</span>
        </div>
      </section>
    </SectionPlaceholder>
  );
}
