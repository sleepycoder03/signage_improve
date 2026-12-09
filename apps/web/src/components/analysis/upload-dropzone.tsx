"use client";

import { FileImage, ImagePlus, Trash2, UploadCloud } from "lucide-react";
import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { validateImageFile } from "@/domain/upload-policy";

interface UploadDropzoneProps {
  file: File | null;
  onFileChange: (file: File | null) => void;
}

function formatFileSize(size: number): string {
  if (size < 1_000_000) return `${Math.max(1, Math.round(size / 1_000))} KB`;
  return `${(size / 1_000_000).toFixed(1)} MB`;
}

export function UploadDropzone({ file, onFileChange }: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  function acceptFile(candidate?: File) {
    if (!candidate) return;
    const result = validateImageFile(candidate);
    if (!result.ok) {
      setError(result.message);
      onFileChange(null);
      return;
    }
    setError(null);
    onFileChange(candidate);
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    acceptFile(event.target.files?.[0]);
    event.target.value = "";
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragActive(false);
    acceptFile(event.dataTransfer.files?.[0]);
  }

  if (file) {
    return (
      <div className="selected-file" aria-live="polite">
        <div className="selected-file__preview" aria-hidden="true"><FileImage size={35} /></div>
        <div className="selected-file__details">
          <span>已选择现场照片</span>
          <strong>{file.name}</strong>
          <small>{formatFileSize(file.size)} · {file.type.replace("image/", "").toUpperCase()}</small>
        </div>
        <button type="button" className="secondary-icon-button" onClick={() => onFileChange(null)} aria-label="移除已选照片">
          <Trash2 size={18} />
        </button>
      </div>
    );
  }

  return (
    <>
      <input
        ref={inputRef}
        className="visually-hidden"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label="选择现场照片"
        onChange={handleChange}
      />
      <div
        className={`upload-dropzone${dragActive ? " upload-dropzone--active" : ""}`}
        onDragEnter={(event) => { event.preventDefault(); setDragActive(true); }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
      >
        <div className="upload-dropzone__icon"><UploadCloud size={28} /></div>
        <h2>拖放一张现场照片到这里</h2>
        <p>请上传包含一个或多个实体标识的原始环境照片</p>
        <button type="button" className="outline-button" onClick={() => inputRef.current?.click()}>
          <ImagePlus size={17} /> 从设备选择图片
        </button>
        <small>支持 JPG、PNG、WebP · 单张最大 16 MB</small>
      </div>
      {error ? <p className="upload-error" role="alert">{error}</p> : null}
    </>
  );
}
