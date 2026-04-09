"use client";

import { useState } from "react";

export function useExport(): {
  exportValidation: (validationId: string, format: "pdf" | "json") => Promise<void>;
  isExporting: boolean;
  error: string | null;
} {
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const exportValidation = async (
    validationId: string,
    format: "pdf" | "json"
  ): Promise<void> => {
    setIsExporting(true);
    setError(null);

    try {
      const response = await fetch(`/api/export/${validationId}?format=${format}`);

      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        throw new Error(data.error ?? "내보내기에 실패했습니다.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `sdd-compliance-${validationId}.${format}`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "내보내기 중 오류가 발생했습니다.";
      setError(errMsg);
      throw err;
    } finally {
      setIsExporting(false);
    }
  };

  return { exportValidation, isExporting, error };
}
