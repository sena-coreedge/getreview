"use client";

import { SpecDocument, SpecType } from "@/types/spec";
import { useState } from "react";

const MAX_FILE_SIZE = 1_048_576;

export function useSpecUpload(): {
  uploadFile: (file: File, repositoryId: string, specType: SpecType) => Promise<SpecDocument>;
  linkRepoPath: (path: string, repositoryId: string, specType: SpecType, repositoryFullName: string) => Promise<SpecDocument>;
  isUploading: boolean;
  error: string | null;
} {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const uploadFile = async (
    file: File,
    repositoryId: string,
    specType: SpecType
  ): Promise<SpecDocument> => {
    if (!file.name.endsWith(".md")) {
      const errMsg = ".md 파일만 업로드할 수 있습니다.";
      setError(errMsg);
      throw new Error(errMsg);
    }

    if (file.size > MAX_FILE_SIZE) {
      const errMsg = "파일 크기가 1MB를 초과합니다.";
      setError(errMsg);
      throw new Error(errMsg);
    }

    setIsUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("repositoryId", repositoryId);
      formData.append("specType", specType);

      const response = await fetch("/api/specs", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        throw new Error(data.error ?? "파일 업로드에 실패했습니다.");
      }

      const spec = (await response.json()) as SpecDocument;
      return spec;
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "업로드 중 오류가 발생했습니다.";
      setError(errMsg);
      throw err;
    } finally {
      setIsUploading(false);
    }
  };

  const linkRepoPath = async (
    path: string,
    repositoryId: string,
    specType: SpecType,
    repositoryFullName: string
  ): Promise<SpecDocument> => {
    setIsUploading(true);
    setError(null);

    try {
      const response = await fetch("/api/specs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repoPath: path,
          repositoryId,
          specType,
          repositoryFullName,
        }),
      });

      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        throw new Error(data.error ?? "경로 연결에 실패했습니다.");
      }

      const spec = (await response.json()) as SpecDocument;
      return spec;
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "경로 연결 중 오류가 발생했습니다.";
      setError(errMsg);
      throw err;
    } finally {
      setIsUploading(false);
    }
  };

  return { uploadFile, linkRepoPath, isUploading, error };
}
