import type { Metadata } from "next";
import { BadgeAlert, Binary, CloudCog, FileCheck2, Microscope, Scale, ShieldCheck } from "lucide-react";
import { SectionPlaceholder } from "@/components/shared/section-placeholder";

export const metadata: Metadata = { title: "方法与数据说明" };

const principles = [
  { icon: Scale, title: "合规与适老化分离", text: "合规输出状态，适老化输出百分制，两条轨道不合并。" },
  { icon: Binary, title: "确定性判断优先", text: "颜色、形状、比例和布局优先由测量与规则引擎完成。" },
  { icon: FileCheck2, title: "证据可以重算", text: "保存规则、权重、测量值、条款来源和算法版本。" },
  { icon: BadgeAlert, title: "不确定性显式呈现", text: "证据不足时标记需要复核或不可判定，而不是伪造结论。" },
  { icon: CloudCog, title: "云端调用可追踪", text: "记录供应商、用途、模型版本和调用时间，不暴露密钥。" },
  { icon: ShieldCheck, title: "创意图不是法定标识", text: "生成结果永久显示研究参考免责声明。" },
];

export default function MethodologyPage() {
  return (
    <SectionPlaceholder
      eyebrow="METHOD & DATA BOUNDARY"
      title="方法与数据说明"
      description="说明平台如何形成结论、如何处理不确定性，以及数据在本地与云端之间的边界。"
      icon={Microscope}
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
      <section className="principle-strip principle-strip--dark"><CloudCog size={18} /><div><strong>当前第一阶段不会发送照片</strong><span>上传入口只执行浏览器内格式和大小校验；云端识别将在服务端能力接入后启用。</span></div></section>
    </SectionPlaceholder>
  );
}
