"use client";

import { Upload, RefreshCw, FileText, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { useRef, useState } from "react";
import { SpecDocument, SpecType, SpecUploaderProps } from "@/types/spec";
import { useSpecUpload } from "@/hooks/useSpecUpload";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SpecStatusBadge } from "./SpecStatusBadge";
import { SpecPathInput } from "./SpecPathInput";

const MAX_FILE_SIZE = 1_048_576;

const SPEC_TYPE_LABEL: Record<SpecType, string> = {
  PRD: "PRD.md",
  TECH_SPEC: "TECH_SPEC.md",
};

type UploadMode = "file" | "path";

export function SpecUploader({ repositoryId, specType, currentSpec, onSuccess }: SpecUploaderProps) {
  const [mode, setMode] = useState<UploadMode>("file");
  const [dragOver, setDragOver] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { uploadFile, linkRepoPath, isUploading, error: uploadError } = useSpecUpload();

  const label = SPEC_TYPE_LABEL[specType];
  const status = currentSpec ? "registered" : "unregistered";
  const inputId = `file-input-${specType}`;

  const handleFileSelect = async (file: File) => {
    setLocalError(null);
    setSuccessMessage(null);

    if (!file.name.endsWith(".md")) {
      setLocalError(".md 파일만 업로드할 수 있습니다.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setLocalError("파일 크기가 1MB를 초과합니다.");
      return;
    }

    if (currentSpec) {
      const confirmed = window.confirm(
        `이미 등록된 ${label}이 있습니다. 새 파일로 교체하시겠습니까? 이전 파일이 삭제됩니다.`
      );
      if (!confirmed) return;

      await fetch(`/api/specs/${currentSpec.id}`, { method: "DELETE" });
    }

    try {
      const spec = await uploadFile(file, repositoryId, specType);
      setSuccessMessage(`${label}이 성공적으로 등록되었습니다.`);
      onSuccess(spec);
    } catch {
      // uploadError에서 처리됨
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handlePathConfirm = async (path: string) => {
    setLocalError(null);
    setSuccessMessage(null);

    if (currentSpec) {
      const confirmed = window.confirm(
        `이미 등록된 ${label}이 있습니다. 새 경로로 교체하시겠습니까? 이전 파일이 삭제됩니다.`
      );
      if (!confirmed) return;

      await fetch(`/api/specs/${currentSpec.id}`, { method: "DELETE" });
    }

    try {
      const [owner, repo] = repositoryId.split("/");
      const repositoryFullName = `${owner}/${repo}`;
      const spec = await linkRepoPath(path, repositoryId, specType, repositoryFullName);
      setSuccessMessage(`${label}이 저장소 경로로 연결되었습니다.`);
      onSuccess(spec);
    } catch {
      // uploadError에서 처리됨
    }
  };

  const displayError = localError ?? uploadError;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">{label}</CardTitle>
          <SpecStatusBadge status={status} specType={specType} />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Button
            variant={mode === "file" ? "default" : "outline"}
            size="sm"
            onClick={() => setMode("file")}
            aria-pressed={mode === "file"}
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            파일 업로드
          </Button>
          <Button
            variant={mode === "path" ? "default" : "outline"}
            size="sm"
            onClick={() => setMode("path")}
            aria-pressed={mode === "path"}
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            경로 지정
          </Button>
        </div>

        {mode === "file" && (
          <div>
            <div
              className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer ${
                dragOver
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/50 hover:bg-accent/50"
              } ${isUploading ? "opacity-50 pointer-events-none" : ""}`}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              aria-label={`${label} 파일 업로드 영역. 클릭하거나 파일을 드래그하세요.`}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  fileInputRef.current?.click();
                }
              }}
            >
              {isUploading ? (
                <div className="flex flex-col items-center gap-2">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">업로드 중...</p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <Upload className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm font-medium">
                    클릭하거나 파일을 드래그하세요
                  </p>
                  <p className="text-xs text-muted-foreground">.md 파일 전용, 최대 1MB</p>
                </div>
              )}
            </div>
            <input
              ref={fileInputRef}
              id={inputId}
              type="file"
              accept=".md"
              className="sr-only"
              onChange={handleInputChange}
              aria-label={`${label} 파일 선택`}
            />
          </div>
        )}

        {mode === "path" && (
          <SpecPathInput
            repositoryFullName={repositoryId}
            specType={specType}
            onConfirm={handlePathConfirm}
          />
        )}

        {displayError && (
          <div
            className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 rounded-md px-3 py-2"
            role="alert"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {displayError}
          </div>
        )}

        {successMessage && (
          <div
            className="flex items-center gap-2 text-sm text-green-700 bg-green-50 rounded-md px-3 py-2"
            role="status"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            {successMessage}
          </div>
        )}

        {currentSpec && (
          <div className="text-xs text-muted-foreground border-t pt-3">
            <p className="font-medium">현재 등록된 파일</p>
            <p className="mt-0.5">{currentSpec.fileName}</p>
            {currentSpec.repoPath && (
              <p className="text-xs mt-0.5 font-mono">{currentSpec.repoPath}</p>
            )}
            <p className="mt-0.5">
              크기: {(currentSpec.fileSizeBytes / 1024).toFixed(1)}KB
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
