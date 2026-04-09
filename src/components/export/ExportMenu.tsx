"use client";

import { Download, FileJson, FileText, Loader2 } from "lucide-react";
import { useState } from "react";
import { useExport } from "@/hooks/useExport";
import { Button } from "@/components/ui/button";

interface ExportMenuProps {
  validationId: string;
  onExport?: (format: "pdf" | "json") => void;
}

export function ExportMenu({ validationId, onExport }: ExportMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { exportValidation, isExporting, error } = useExport();

  const handleExport = async (format: "pdf" | "json") => {
    setIsOpen(false);
    try {
      await exportValidation(validationId, format);
      onExport?.(format);
    } catch {
      // error는 useExport에서 관리
    }
  };

  return (
    <div className="relative">
      <Button
        variant="outline"
        onClick={() => setIsOpen((prev) => !prev)}
        disabled={isExporting}
        aria-haspopup="true"
        aria-expanded={isOpen}
        aria-label="검증 결과 내보내기"
      >
        {isExporting ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Download className="h-4 w-4" aria-hidden="true" />
        )}
        {isExporting ? "내보내는 중..." : "내보내기"}
      </Button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
            aria-hidden="true"
          />
          <div
            className="absolute right-0 top-full mt-1 z-20 w-40 rounded-md border bg-background shadow-md"
            role="menu"
            aria-label="내보내기 형식 선택"
          >
            <button
              className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-accent rounded-t-md transition-colors text-left"
              onClick={() => handleExport("pdf")}
              role="menuitem"
              aria-label="PDF 형식으로 내보내기"
            >
              <FileText className="h-4 w-4 text-red-500" aria-hidden="true" />
              PDF로 내보내기
            </button>
            <button
              className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-accent rounded-b-md transition-colors text-left"
              onClick={() => handleExport("json")}
              role="menuitem"
              aria-label="JSON 형식으로 내보내기"
            >
              <FileJson className="h-4 w-4 text-yellow-500" aria-hidden="true" />
              JSON으로 내보내기
            </button>
          </div>
        </>
      )}

      {error && (
        <p className="absolute top-full mt-1 right-0 text-xs text-destructive bg-destructive/10 rounded px-2 py-1 whitespace-nowrap" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
