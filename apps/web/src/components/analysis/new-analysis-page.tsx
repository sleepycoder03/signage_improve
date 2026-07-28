"use client";

import { ArrowRight, CheckCircle2, CloudCog, Eye, Info, Lightbulb, ScanLine, ShieldAlert } from "lucide-react";
import { useState } from "react";
import { AnalysisStepper } from "./analysis-stepper";
import { UploadDropzone } from "./upload-dropzone";

const qualityTips = [
  "尽量正对标识拍摄，并保留少量周边环境",
  "保证图形和文字清晰，避免严重反光或遮挡",
  "多标识场景可以上传，下一步将选择研究目标",
];

export function NewAnalysisPage() {
  const [file, setFile] = useState<File | null>(null);
  const [notice, setNotice] = useState(false);

  return (
    <div className="analysis-page">
      <header className="analysis-header">
        <div>
          <p className="page-eyebrow">NEW ANALYSIS · STEP 01</p>
          <h1>新建标识分析</h1>
          <p>从一张现场照片开始。正式评估前，你将有机会确认目标并校正提取结果。</p>
        </div>
        <div className="analysis-header__rule"><ShieldAlert size={16} /><span>人工确认是正式评分的前置条件</span></div>
      </header>

      <AnalysisStepper />

      <div className="analysis-layout">
        <section className="upload-panel" aria-labelledby="upload-title">
          <div className="panel-heading">
            <div className="panel-heading__number">01</div>
            <div><span>研究输入</span><h2 id="upload-title">上传现场照片</h2></div>
          </div>
          <UploadDropzone file={file} onFileChange={(nextFile) => { setFile(nextFile); setNotice(false); }} />
          <div className="upload-actions">
            <p><Info size={15} /> 本阶段只进行本地格式与大小校验，尚未上传文件。</p>
            <button
              className="primary-button"
              type="button"
              disabled={!file}
              onClick={() => setNotice(true)}
            >
              <ScanLine size={18} />
              开始识别候选标识
              <ArrowRight size={16} />
            </button>
          </div>
          {notice ? (
            <div className="integration-notice" role="status">
              <CheckCircle2 size={18} />
              <div><strong>照片已通过前端校验</strong><span>候选检测服务会在下一阶段接入；当前不会发送或保存照片。</span></div>
            </div>
          ) : null}
        </section>

        <aside className="analysis-guidance">
          <section className="guidance-card">
            <div className="guidance-card__title"><Eye size={18} /><h2>拍摄质量建议</h2></div>
            <p>高质量输入有助于候选排序、OCR 和颜色测量。</p>
            <ul>{qualityTips.map((tip) => <li key={tip}><CheckCircle2 size={14} />{tip}</li>)}</ul>
          </section>
          <section className="guidance-card guidance-card--cloud">
            <div className="guidance-card__title"><CloudCog size={18} /><h2>云端处理说明</h2></div>
            <p>后续候选识别与语义判断可能调用配置的云端模型。调用前会显示供应商与用途，密钥仅保存在服务端。</p>
            <a href="/methodology">查看数据与隐私边界 →</a>
          </section>
          <section className="guidance-tip">
            <Lightbulb size={17} />
            <p><strong>没有检测到目标也可以继续。</strong>选择步骤将提供手动画框兜底。</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
