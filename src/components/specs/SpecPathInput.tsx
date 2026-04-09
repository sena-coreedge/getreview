"use client";

import { FolderSearch, Loader2, AlertCircle } from "lucide-react";
import { useState } from "react";
import { SpecPathInputProps } from "@/types/spec";
import { Button } from "@/components/ui/button";

export function SpecPathInput({ repositoryFullName, specType, onConfirm }: SpecPathInputProps) {
  const [path, setPath] = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const specTypeLabel = specType === "PRD" ? "PRD.md" : "TECH_SPEC.md";
  const inputId = `spec-path-input-${specType}`;
  const errorId = `spec-path-error-${specType}`;

  const handleConfirm = async () => {
    if (!path.trim()) {
      setError("경로를 입력해주세요.");
      return;
    }

    if (!path.trim().endsWith(".md")) {
      setError(".md 파일 경로만 허용됩니다.");
      return;
    }

    setIsValidating(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/repositories/file?repo=${encodeURIComponent(repositoryFullName)}&path=${encodeURIComponent(path.trim())}`
      );

      if (!response.ok) {
        throw new Error("해당 경로에서 파일을 찾을 수 없습니다.");
      }

      onConfirm(path.trim());
      setPath("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "파일 확인에 실패했습니다.");
    } finally {
      setIsValidating(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleConfirm();
    }
  };

  return (
    <div className="space-y-2">
      <label htmlFor={inputId} className="text-sm font-medium">
        {repositoryFullName} 저장소 내 {specTypeLabel} 경로
      </label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <FolderSearch
            className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            id={inputId}
            type="text"
            value={path}
            onChange={(e) => setPath(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="예: docs/PRD.md"
            className="w-full pl-9 pr-3 py-2 text-sm border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
            aria-describedby={error ? errorId : undefined}
            aria-invalid={error ? true : undefined}
            disabled={isValidating}
          />
        </div>
        <Button
          onClick={handleConfirm}
          disabled={isValidating || !path.trim()}
          size="sm"
          variant="outline"
        >
          {isValidating ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : null}
          {isValidating ? "확인 중..." : "연결"}
        </Button>
      </div>

      {error && (
        <div
          id={errorId}
          className="flex items-center gap-1.5 text-sm text-destructive"
          role="alert"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </div>
      )}
    </div>
  );
}
