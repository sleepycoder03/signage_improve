import { ArrowRight, ScanLine, LibraryBig, SlidersHorizontal } from "lucide-react";
import Link from "next/link";

const optimizationParts = [
  {
    label: "评估体系",
    icon: SlidersHorizontal,
    title: "适老化评价",
    text: "以百分制评估标识的适老化表现，由固定维度汇总并保留图片证据、改进建议与判断限制。",
  },
  {
    label: "国家标准",
    icon: LibraryBig,
    title: "GB 标识准则",
    text: "对适用类别核查国家标准，只列明确不符合项；非安全类标识不套用国标。",
  },
];

const signCategories = [
  { name: "道路标志", desc: "交通引导、方向指示与通行管控类标识。" },
  { name: "警示标志", desc: "提醒潜在危险的警告与注意类标识。" },
  { name: "生活标志", desc: "日常场景中的指引、服务与设施提示标识。" },
  { name: "环境监测", desc: "空气质量、辐射、温湿度等环境提示标识。" },
  { name: "救护标志", desc: "急救、医疗援助与生命救援相关标识。" },
  { name: "火警标志", desc: "消防设备、疏散通道与火灾应急标识。" },
  { name: "设施标志", desc: "公共设备、管线与建筑附属设施标识。" },
];

export function DashboardPage() {
  return (
    <div className="dashboard-page">
      <header className="page-hero">
        <div>
          <p className="page-eyebrow">AGE-FRIENDLY SAFETY SIGN RESEARCH</p>
          <h1>标识适老化研究</h1>
          <p className="page-lead">识别现场标识，核查国家标准，并用可复现的规则评估适老化表现。</p>
        </div>
      </header>

      <section className="home-section" aria-labelledby="home-optimization-title">
        <div className="home-section__head">
          <div>
            <p className="section-eyebrow">SIGN OPTIMIZATION</p>
            <h2 id="home-optimization-title">标识优化</h2>
            <p className="section-lead">依据下列准则对现场标识进行识别、评分与适老化改进。</p>
          </div>
          <Link className="primary-button" href="/analysis/new">
            <ScanLine size={19} />
            新建标识分析
            <ArrowRight size={17} />
          </Link>
        </div>
        <div className="principle-grid principle-grid--split">
          {optimizationParts.map((item) => {
            const Icon = item.icon;
            return (
              <article className="opt-part" key={item.title}>
                <span className="opt-part__label">
                  <Icon size={14} />
                  {item.label}
                </span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="home-section" aria-labelledby="home-collection-title">
        <div className="home-section__head">
          <div>
            <p className="section-eyebrow">SIGN COLLECTION</p>
            <h2 id="home-collection-title">标识收集</h2>
            <p className="section-lead">按类别归档现场采集的安全标识样本，便于检索与横向对比。</p>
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
    </div>
  );
}
