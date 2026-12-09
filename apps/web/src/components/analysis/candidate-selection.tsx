"use client";

/* eslint-disable @next/next/no-img-element */

import { Check, ScanSearch } from "lucide-react";
import { useMemo, useState, type SyntheticEvent } from "react";
import { signCategories, signCategoryLabels, type SignCategory } from "@/domain/sign-categories";
import type { SignCandidate, SignDetectionResult } from "@/domain/sign-detection";
import { usesNationalStandard } from "@/domain/standard-matching";

interface CandidateSelectionBaseProps {
  imageUrl: string;
  result: SignDetectionResult;
}

interface CandidateSelectionInteractiveProps extends CandidateSelectionBaseProps {
  focusedId: string | null;
  includedIds: string[];
  onFocus: (id: string) => void;
  onToggleIncluded: (id: string) => void;
  onCategoryChange: (id: string, category: SignCategory) => void;
  selectedId?: never;
  onSelect?: never;
}

interface CandidateSelectionLegacyProps extends CandidateSelectionBaseProps {
  selectedId: string | null;
  onSelect: (id: string) => void;
  focusedId?: never;
  includedIds?: never;
  onFocus?: never;
  onToggleIncluded?: never;
  onCategoryChange?: never;
}

type CandidateSelectionProps = CandidateSelectionInteractiveProps | CandidateSelectionLegacyProps;

type CandidateSelectionMode =
  | {
      kind: "interactive";
      focusedId: string | null;
      includedIds: string[];
      onFocus: (id: string) => void;
      onToggleIncluded: (id: string) => void;
      onCategoryChange: (id: string, category: SignCategory) => void;
    }
  | {
      kind: "legacy";
      focusedId: string | null;
      onFocus: (id: string) => void;
    };

interface ImageDimensions {
  width: number;
  height: number;
}

function confidenceLabel(confidence: number): string {
  return `${Math.round(confidence * 100)}%`;
}

function cropStyle(candidate: SignCandidate, dimensions: ImageDimensions) {
  const { box } = candidate;

  return {
    aspectRatio: `${box.width * dimensions.width} / ${box.height * dimensions.height}`,
  };
}

function selectionMode(props: CandidateSelectionProps): CandidateSelectionMode {
  if (typeof props.onFocus === "function") {
    return {
      kind: "interactive",
      focusedId: props.focusedId,
      includedIds: props.includedIds,
      onFocus: props.onFocus,
      onToggleIncluded: props.onToggleIncluded,
      onCategoryChange: props.onCategoryChange,
    };
  }

  return {
    kind: "legacy",
    focusedId: props.selectedId,
    onFocus: props.onSelect,
  };
}

export function CandidateSelection(props: CandidateSelectionProps) {
  const { imageUrl, result } = props;
  const mode = selectionMode(props);
  const [dimensions, setDimensions] = useState<ImageDimensions>({ width: 1, height: 1 });
  const selectedCandidate = useMemo(
    () => result.candidates.find((candidate) => candidate.id === mode.focusedId) ?? result.candidates[0] ?? null,
    [mode.focusedId, result.candidates],
  );

  function handleImageLoad(event: SyntheticEvent<HTMLImageElement>) {
    const image = event.currentTarget;
    if (image.naturalWidth > 0 && image.naturalHeight > 0) {
      setDimensions({ width: image.naturalWidth, height: image.naturalHeight });
    }
  }

  if (result.candidates.length === 0) {
    return (
      <section className="candidate-section candidate-section--empty" aria-labelledby="candidate-title">
        <div className="candidate-section__heading">
          <div>
            <span>云端识别结果</span>
            <h2 id="candidate-title">未检测到可靠候选</h2>
          </div>
        </div>
        <p>{result.summary}</p>
        <strong>请换一张更清晰的照片重试。后续校正步骤也会提供手动画框功能。</strong>
      </section>
    );
  }

  return (
    <section className="candidate-section" aria-labelledby="candidate-title">
      <div className="candidate-section__heading">
        <div>
          <span>STEP 02 · 人工确认</span>
          <h2 id="candidate-title">选择候选标识</h2>
          <p className="assessment-hint">所有标识均进行适老化评分</p>
        </div>
        <p>{result.summary}</p>
      </div>

      <div className="candidate-workspace">
        <div className="candidate-stage-column">
          <div className="candidate-image-stage">
            <img src={imageUrl} alt="待识别的现场照片" onLoad={handleImageLoad} />
            {result.candidates.map((candidate, index) => {
              const selected = candidate.id === selectedCandidate?.id;
              return (
                <button
                  key={candidate.id}
                  className={`candidate-box${selected ? " candidate-box--selected" : ""}`}
                  type="button"
                  aria-label={`选择图中候选 ${index + 1}`}
                  aria-pressed={selected}
                  onClick={() => mode.onFocus(candidate.id)}
                  style={{
                    left: `${candidate.box.left * 100}%`,
                    top: `${candidate.box.top * 100}%`,
                    width: `${candidate.box.width * 100}%`,
                    height: `${candidate.box.height * 100}%`,
                  }}
                >
                  <span>{index + 1}</span>
                </button>
              );
            })}
          </div>
          <p className="candidate-stage-note"><ScanSearch size={15} /> 点击图中边框或右侧列表确认要提取的标识。</p>
        </div>

        <div className="candidate-review">
          <div className="candidate-list" aria-label="候选标识列表">
            {result.candidates.map((candidate, index) => {
              const selected = candidate.id === selectedCandidate?.id;
              return (
                <div
                  key={candidate.id}
                  className={`candidate-option${selected ? " candidate-option--selected" : ""}`}
                >
                  <button
                    className="candidate-option__focus"
                    type="button"
                    aria-label={`聚焦 ${candidate.label}`}
                    aria-pressed={selected}
                    onClick={() => mode.onFocus(candidate.id)}
                  >
                    <span className="candidate-option__index">{selected ? <Check size={14} /> : index + 1}</span>
                    <span className="candidate-option__content">
                      <strong>{candidate.label}</strong>
                      <small>{signCategoryLabels[candidate.category]} · 置信度 {confidenceLabel(candidate.confidence)}</small>
                    </span>
                  </button>
                  {mode.kind === "interactive" ? (
                    <div className="candidate-option__controls">
                      <label className="candidate-option__include">
                        <input
                          type="checkbox"
                          aria-label={`纳入 ${candidate.label}`}
                          checked={mode.includedIds.includes(candidate.id)}
                          onChange={() => mode.onToggleIncluded(candidate.id)}
                        />
                        <span>纳入评估</span>
                      </label>
                      <select
                        className="candidate-category-select"
                        aria-label={`修改 ${candidate.label} 的标识类别`}
                        value={candidate.category}
                        onChange={(event) => mode.onCategoryChange(candidate.id, event.currentTarget.value as SignCategory)}
                      >
                        {signCategories.map((category) => (
                          <option key={category} value={category}>{signCategoryLabels[category]}</option>
                        ))}
                      </select>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          {selectedCandidate ? (
            <div className="candidate-preview-card">
              <div className="candidate-preview-card__heading">
                <span>提取区域预览</span>
                <strong>{selectedCandidate.label}</strong>
              </div>
              <div className="candidate-crop" style={cropStyle(selectedCandidate, dimensions)}>
                <img
                  src={imageUrl}
                  alt={`${selectedCandidate.label}提取预览`}
                  style={{
                    width: `${100 / selectedCandidate.box.width}%`,
                    maxWidth: "none",
                    left: `${-(selectedCandidate.box.left / selectedCandidate.box.width) * 100}%`,
                    top: `${-(selectedCandidate.box.top / selectedCandidate.box.height) * 100}%`,
                  }}
                />
              </div>
              <p>{selectedCandidate.description}</p>
              <div className="assessment-hint">
                {usesNationalStandard(selectedCandidate.category) ? (
                  <>
                    <strong>评分路径：国家标准匹配 + 适老化评分</strong>
                    <span>将核验系统内置的适用国家标准；未匹配到时仅进行适老化评分。</span>
                  </>
                ) : (
                  <>
                    <strong>评分路径：仅适老化评分</strong>
                    <span>该类别不使用国家标准评分。</span>
                  </>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
