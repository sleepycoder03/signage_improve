"use client";

/* eslint-disable @next/next/no-img-element */

import { ArrowLeft, ArrowRight, CheckCircle2, CloudCog, Eye, Info, Lightbulb, LoaderCircle, RotateCcw, ScanLine, ShieldAlert, Sparkles, TriangleAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { AccessibilityAssessmentResult } from "@/domain/accessibility-assessment";
import type { SignDetectionResult } from "@/domain/sign-detection";
import { AccessibilityAssessmentResultView } from "./accessibility-assessment-result";
import { AnalysisStepper } from "./analysis-stepper";
import { CandidateSelection } from "./candidate-selection";
import { UploadDropzone } from "./upload-dropzone";

const qualityTips = [
  "尽量正对标识拍摄，并保留少量周边环境",
  "保证图形和文字清晰，避免严重反光或遮挡",
  "多标识场景可以上传，下一步将选择研究目标",
];

type AnalysisStep = "upload" | "candidates" | "assessment";
type DetectionStatus = "idle" | "detecting" | "success" | "error";
type AssessmentStatus = "idle" | "assessing" | "success" | "error";

interface ErrorResponse {
  error?: string;
}

const headerMeta: Record<AnalysisStep, { eyebrow: string; description: string }> = {
  upload: {
    eyebrow: "NEW ANALYSIS · STEP 01",
    description: "从一张现场照片开始。正式评估前，你将有机会确认目标并校正提取结果。",
  },
  candidates: {
    eyebrow: "NEW ANALYSIS · STEP 02",
    description: "云端已提取候选标识，请确认本次研究的评分目标。",
  },
  assessment: {
    eyebrow: "NEW ANALYSIS · STEP 03",
    description: "对确认的目标执行适老化评分，生成五维分数、图片证据与改进建议。",
  },
};

export function NewAnalysisPage() {
  const [step, setStep] = useState<AnalysisStep>("upload");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<DetectionStatus>("idle");
  const [result, setResult] = useState<SignDetectionResult | null>(null);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const selectedCandidateIdRef = useRef<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [assessmentStatus, setAssessmentStatus] = useState<AssessmentStatus>("idle");
  const [assessmentResult, setAssessmentResult] = useState<AccessibilityAssessmentResult | null>(null);
  const [assessmentError, setAssessmentError] = useState<string | null>(null);

  const selectedCandidate = result?.candidates.find(
    (candidate) => candidate.id === selectedCandidateId,
  ) ?? null;
  const currentStep = step === "assessment" ? 3 : step === "candidates" ? 2 : 1;
  const header = headerMeta[step];

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function clearAssessment() {
    setAssessmentStatus("idle");
    setAssessmentResult(null);
    setAssessmentError(null);
  }

  function resetAll() {
    setFile(null);
    setPreviewUrl(null);
    setStatus("idle");
    setResult(null);
    setSelectedCandidateId(null);
    selectedCandidateIdRef.current = null;
    setError(null);
    clearAssessment();
    setStep("upload");
  }

  function handleFileChange(nextFile: File | null) {
    setFile(nextFile);
    setPreviewUrl(nextFile ? URL.createObjectURL(nextFile) : null);
    setStatus("idle");
    setResult(null);
    setSelectedCandidateId(null);
    selectedCandidateIdRef.current = null;
    setError(null);
    clearAssessment();
  }

  function handleSelectCandidate(id: string) {
    setSelectedCandidateId(id);
    selectedCandidateIdRef.current = id;
    clearAssessment();
  }

  async function handleDetect() {
    if (!file || status === "detecting") return;

    setStatus("detecting");
    setResult(null);
    setSelectedCandidateId(null);
    selectedCandidateIdRef.current = null;
    setError(null);
    clearAssessment();

    const formData = new FormData();
    formData.set("image", file);

    try {
      const response = await fetch("/api/analysis/detect", {
        method: "POST",
        body: formData,
      });
      const body = await response.json() as SignDetectionResult | ErrorResponse;

      if (!response.ok) {
        const message = "error" in body && body.error ? body.error : "云端识别失败，请稍后重试。";
        throw new Error(message);
      }

      const detectionResult = body as SignDetectionResult;
      const firstCandidateId = detectionResult.candidates[0]?.id ?? null;
      setResult(detectionResult);
      setSelectedCandidateId(firstCandidateId);
      selectedCandidateIdRef.current = firstCandidateId;
      setStatus("success");
      setStep("candidates");
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "云端识别失败，请稍后重试。");
      setStatus("error");
    }
  }

  function handleConfirmCandidate() {
    if (!selectedCandidate) return;
    setStep("assessment");
    handleAssess();
  }

  async function handleAssess() {
    if (!file || !selectedCandidate || assessmentStatus === "assessing") return;

    const candidateIdAtRequest = selectedCandidate.id;
    setAssessmentStatus("assessing");
    setAssessmentResult(null);
    setAssessmentError(null);

    const formData = new FormData();
    formData.set("image", file);
    formData.set("candidate", JSON.stringify(selectedCandidate));

    try {
      const response = await fetch("/api/analysis/assess", {
        method: "POST",
        body: formData,
      });
      const body = await response.json() as AccessibilityAssessmentResult | ErrorResponse;

      if (selectedCandidateIdRef.current !== candidateIdAtRequest) return;
      if (!response.ok) {
        const message = "error" in body && body.error ? body.error : "适老化评分失败，请稍后重试。";
        throw new Error(message);
      }

      const nextAssessment = body as AccessibilityAssessmentResult;
      if (nextAssessment.candidateId !== candidateIdAtRequest) {
        throw new Error("评分结果与当前标识不匹配，请重试。");
      }

      setAssessmentResult(nextAssessment);
      setAssessmentStatus("success");
    } catch (caughtError) {
      if (selectedCandidateIdRef.current !== candidateIdAtRequest) return;
      setAssessmentError(caughtError instanceof Error ? caughtError.message : "适老化评分失败，请稍后重试。");
      setAssessmentStatus("error");
    }
  }

  return (
    <div className="analysis-page">
      <header className="analysis-header">
        <div>
          <p className="page-eyebrow">{header.eyebrow}</p>
          <h1>新建标识分析</h1>
          <p>{header.description}</p>
        </div>
        <div className="analysis-header__rule"><ShieldAlert size={16} /><span>人工确认是正式评分的前置条件</span></div>
      </header>

      <AnalysisStepper currentStep={currentStep} />

      {step === "upload" ? (
        <div className="analysis-layout">
          <section className="upload-panel" aria-labelledby="upload-title">
            <div className="panel-heading">
              <div className="panel-heading__number">01</div>
              <div><span>研究输入</span><h2 id="upload-title">上传现场照片</h2></div>
            </div>
            <UploadDropzone file={file} onFileChange={handleFileChange} />
            <div className="upload-actions">
              {result ? (
                <p><CheckCircle2 size={15} /> 已保留识别结果，可直接继续，或重新上传照片开始新的识别。</p>
              ) : (
                <p><Info size={15} /> 点击识别后，照片将发送到已配置的云端 AI；图片不会写入本站磁盘。</p>
              )}
              {result ? (
                <button
                  className="primary-button"
                  type="button"
                  onClick={() => setStep("candidates")}
                >
                  查看候选标识
                  <ArrowRight size={16} />
                </button>
              ) : (
                <button
                  className="primary-button"
                  type="button"
                  disabled={!file || status === "detecting"}
                  onClick={handleDetect}
                >
                  {status === "detecting" ? <LoaderCircle className="spin-icon" size={18} /> : <ScanLine size={18} />}
                  {status === "detecting" ? "正在调用云端识别…" : "开始识别候选标识"}
                  {status === "detecting" ? null : <ArrowRight size={16} />}
                </button>
              )}
            </div>

            {status === "detecting" ? (
              <div className="detection-status" role="status" aria-live="polite">
                <LoaderCircle className="spin-icon" size={18} />
                <div><strong>云端 AI 正在分析照片</strong><span>正在查找照片中的实体标识，请稍候。</span></div>
              </div>
            ) : null}

            {status === "error" && error ? (
              <div className="detection-status detection-status--error" role="alert">
                <TriangleAlert size={18} />
                <div><strong>识别未完成</strong><span>{error}</span></div>
              </div>
            ) : null}
          </section>

          <aside className="analysis-guidance">
            <section className="guidance-card">
              <div className="guidance-card__title"><Eye size={18} /><h2>拍摄质量建议</h2></div>
              <p>高质量输入有助于候选排序、OCR 和颜色测量。可参考下方拍摄样例。</p>
              <ul>{qualityTips.map((tip) => <li key={tip}><CheckCircle2 size={14} />{tip}</li>)}</ul>
              <img
                className="guidance-sample"
                src="/images/capture-sample.png"
                alt="拍摄样例：正对标识拍摄、画面清晰并保留少量周边环境"
              />
              <p className="guidance-sample__caption">拍摄样例：正对标识、画面清晰并保留少量周边环境</p>
            </section>
            <section className="guidance-card guidance-card--cloud">
              <div className="guidance-card__title"><CloudCog size={18} /><h2>云端处理说明</h2></div>
              <p>候选识别与语义判断将调用服务端配置的云端模型。API 密钥只保存在服务端，不会发送到浏览器。</p>
              <a href="/methodology">查看数据与隐私边界 →</a>
            </section>
            <section className="guidance-tip">
              <Lightbulb size={17} />
              <p><strong>没有检测到目标也可以继续。</strong>选择步骤将提供手动画框兜底。</p>
            </section>
          </aside>
        </div>
      ) : null}

      {step === "candidates" && result && previewUrl ? (
        <section className="upload-panel" aria-labelledby="candidates-title">
          <div className="panel-heading">
            <div className="panel-heading__number">02</div>
            <div><span>选择目标</span><h2 id="candidates-title">确认候选标识</h2></div>
          </div>
          <CandidateSelection
            imageUrl={previewUrl}
            result={result}
            selectedId={selectedCandidateId}
            onSelect={handleSelectCandidate}
          />
          <div className="upload-actions">
            <button
              className="secondary-button"
              type="button"
              onClick={() => setStep("upload")}
            >
              <ArrowLeft size={16} />
              返回上一步
            </button>
            <button
              className="primary-button"
              type="button"
              disabled={!selectedCandidate}
              onClick={handleConfirmCandidate}
            >
              确认目标，开始适老化评估
              <ArrowRight size={16} />
            </button>
          </div>
        </section>
      ) : null}

      {step === "assessment" && selectedCandidate ? (
        <section className="upload-panel" aria-labelledby="assessment-title">
          <div className="panel-heading">
            <div className="panel-heading__number">03</div>
            <div><span>执行评估</span><h2 id="assessment-title">适老化评分</h2></div>
          </div>
          <p className="assessment-target">当前评分目标：{selectedCandidate.label}</p>

          <div className="upload-actions">
            <button
              className="secondary-button"
              type="button"
              onClick={() => setStep("candidates")}
            >
              <ArrowLeft size={16} />
              返回上一步
            </button>
            <button
              className="primary-button"
              type="button"
              disabled={assessmentStatus === "assessing"}
              onClick={handleAssess}
            >
              {assessmentStatus === "assessing" ? <LoaderCircle className="spin-icon" size={18} /> : <Sparkles size={18} />}
              {assessmentStatus === "assessing"
                ? "正在进行适老化评分…"
                : assessmentResult ? "重新评分" : "开始适老化评分"}
            </button>
          </div>

          {assessmentStatus === "assessing" ? (
            <div className="assessment-status" role="status" aria-live="polite">
              <LoaderCircle className="spin-icon" size={18} />
              <div><strong>云端 AI 正在评估选中标识</strong><span>正在生成五维分数、图片证据和改进建议。</span></div>
            </div>
          ) : null}

          {assessmentStatus === "error" && assessmentError ? (
            <div className="assessment-status assessment-status--error" role="alert">
              <TriangleAlert size={18} />
              <div><strong>评分未完成</strong><span>{assessmentError}</span></div>
            </div>
          ) : null}

          {assessmentStatus === "success" && assessmentResult ? (
            <AccessibilityAssessmentResultView result={assessmentResult} />
          ) : null}

          <div className="analysis-footer">
            <button
              className="secondary-button"
              type="button"
              onClick={resetAll}
            >
              <RotateCcw size={16} />
              开始新的分析
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}
