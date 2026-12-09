import type { Metadata } from "next";
import Link from "next/link";
import { Camera } from "lucide-react";
import { SectionPlaceholder } from "@/components/shared/section-placeholder";

export const metadata: Metadata = { title: "标识收集" };

const signCategories = [
  { name: "道路标志", desc: "交通引导、方向指示与通行管控类标识。" },
  { name: "警示标志", desc: "提醒潜在危险的警告与注意类标识。" },
  { name: "生活标志", desc: "日常场景中的指引、服务与设施提示标识。" },
  { name: "环境监测", desc: "空气质量、辐射、温湿度等环境提示标识。" },
  { name: "救护标志", desc: "急救、医疗援助与生命救援相关标识。" },
  { name: "火警标志", desc: "消防设备、疏散通道与火灾应急标识。" },
  { name: "设施标志", desc: "公共设备、管线与建筑附属设施标识。" },
];

const collectionSteps = [
  { step: "01", title: "现场拍照采集", text: "前往街道、楼道、应急出口等场景拍摄安全标识照片，统一进入本地采集队列。" },
  { step: "02", title: "分类标签归档", text: "按消防应急、安全警示、常规指引等类别为样本打标，沉淀可检索的标识样本库。" },
  { step: "03", title: "采集批次管理", text: "以批次组织一次外勤或一类场所的采集结果，便于回溯与横向对比。" },
  { step: "04", title: "与优化打通", text: "采集到的样本可一键送往「标识优化」做识别、评分与适老化改进建议。" },
];

export default function CollectionPage() {
  return (
    <SectionPlaceholder
      eyebrow="SIGN COLLECTION"
      title="标识收集"
      description="用于系统化采集、分类与归档各类安全标识样本，为后续的识别与适老化优化提供素材基线。"
      icon={Camera}
      badge="采集模块预览"
    >
      <section className="home-section" aria-labelledby="collection-category-title">
        <div className="home-section__head">
          <div>
            <p className="section-eyebrow">SIGN CATEGORIES</p>
            <h2 id="collection-category-title">标识分类</h2>
            <p className="section-lead">按场景与用途将现场标识划分为七类，作为采集与归档的统一口径。</p>
          </div>
        </div>
        <div className="category-grid">
          {signCategories.map((item) => (
            <Link className="category-card" href="/collection" key={item.name}>
              <span className="category-card__name">{item.name}</span>
              <span className="category-card__desc">{item.desc}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="home-section" aria-labelledby="collection-step-title">
        <div className="home-section__head">
          <div>
            <p className="section-eyebrow">COLLECTION WORKFLOW</p>
            <h2 id="collection-step-title">收集步骤</h2>
            <p className="section-lead">从现场拍摄到进入优化，标识收集按以下顺序形成可追溯的采集闭环。</p>
          </div>
        </div>
        <ol className="step-list">
          {collectionSteps.map((item) => (
            <li className="step-item" key={item.step}>
              <span className="step-item__index">{item.step}</span>
              <div className="step-item__body">
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </SectionPlaceholder>
  );
}
