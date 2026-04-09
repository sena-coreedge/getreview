"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, Suspense } from "react";
import { ValidationResult } from "@/types/validation";
import { SessionGuard } from "@/components/auth/SessionGuard";
import { ComplianceDashboard } from "@/components/dashboard/ComplianceDashboard";
import { Button } from "@/components/ui/button";
import { ArrowLeft, CheckCircle2, Loader2, XCircle, RefreshCw } from "lucide-react";
import { useExport } from "@/hooks/useExport";

const POLLING_INTERVAL_MS = 3000;

function ResultContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const repoId = decodeURIComponent(params.repoId as string);
  const validationId = searchParams.get("validationId");

  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { exportValidation } = useExport();

  useEffect(() => {
    if (!validationId) {
      setError("검증 ID가 없습니다.");
      setIsLoading(false);
      return;
    }

    let intervalId: NodeJS.Timeout | null = null;

    const fetchValidation = async () => {
      try {
        const response = await fetch(`/api/validations/${validationId}`);
        if (!response.ok) {
          const data = (await response.json()) as { error?: string };
          throw new Error(data.error ?? "검증 결과를 불러오는데 실패했습니다.");
        }
        const data = (await response.json()) as ValidationResult;
        setValidation(data);

        if (data.status === "completed" || data.status === "failed") {
          if (intervalId) {
            clearInterval(intervalId);
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "알 수 없는 오류가 발생했습니다.");
        if (intervalId) {
          clearInterval(intervalId);
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchValidation();

    intervalId = setInterval(fetchValidation, POLLING_INTERVAL_MS);

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [validationId]);

  const handleExport = async (format: "pdf" | "json") => {
    if (validationId) {
      await exportValidation(validationId, format);
    }
  };

  const isRunning = validation?.status === "pending" || validation?.status === "running";

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white sticky top-0 z-10">
        <div className="container max-w-5xl mx-auto px-4 h-16 flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push(`/dashboard/${encodeURIComponent(repoId)}`)}
            aria-label="저장소 검증 페이지로 돌아가기"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            뒤로
          </Button>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-primary" aria-hidden="true" />
            <span className="font-bold">SDD Compliance</span>
          </div>
          <span className="text-sm text-muted-foreground hidden sm:block">
            {repoId}
          </span>
        </div>
      </header>

      <main className="container max-w-5xl mx-auto px-4 py-8">
        {isLoading && (
          <div
            className="flex flex-col items-center justify-center py-24 gap-4"
            role="status"
            aria-live="polite"
          >
            <Loader2 className="h-10 w-10 animate-spin text-primary" aria-hidden="true" />
            <p className="text-muted-foreground">검증 결과를 불러오는 중...</p>
          </div>
        )}

        {!isLoading && error && (
          <div
            className="flex flex-col items-center justify-center py-24 gap-4 text-center"
            role="alert"
          >
            <XCircle className="h-12 w-12 text-destructive" aria-hidden="true" />
            <div>
              <h2 className="text-lg font-semibold mb-1">오류가 발생했습니다</h2>
              <p className="text-sm text-muted-foreground">{error}</p>
            </div>
            <Button
              variant="outline"
              onClick={() => router.push(`/dashboard/${encodeURIComponent(repoId)}`)}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              다시 시도
            </Button>
          </div>
        )}

        {!isLoading && !error && isRunning && (
          <div
            className="flex flex-col items-center justify-center py-24 gap-4 text-center"
            role="status"
            aria-live="polite"
          >
            <Loader2 className="h-12 w-12 animate-spin text-primary" aria-hidden="true" />
            <div>
              <h2 className="text-xl font-semibold mb-2">검증 진행 중...</h2>
              <p className="text-sm text-muted-foreground">
                Claude AI가 스펙 문서와 코드를 분석하고 있습니다.
                <br />
                최대 5분 소요될 수 있습니다.
              </p>
            </div>
          </div>
        )}

        {!isLoading && !error && validation?.status === "failed" && (
          <div
            className="flex flex-col items-center justify-center py-24 gap-4 text-center"
            role="alert"
          >
            <XCircle className="h-12 w-12 text-destructive" aria-hidden="true" />
            <div>
              <h2 className="text-xl font-semibold mb-2">검증 실패</h2>
              <p className="text-sm text-muted-foreground">
                저장소 코드나 스펙 문서에 접근할 수 없거나 처리 중 오류가 발생했습니다.
                <br />
                저장소 접근 권한을 확인하고 다시 시도해주세요.
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => router.push(`/dashboard/${encodeURIComponent(repoId)}`)}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              다시 검증하기
            </Button>
          </div>
        )}

        {!isLoading && !error && validation?.status === "completed" && (
          <ComplianceDashboard
            validationResult={validation}
            onExport={handleExport}
          />
        )}
      </main>
    </div>
  );
}

export default function ResultPage() {
  return (
    <SessionGuard>
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center" role="status">
            <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden="true" />
          </div>
        }
      >
        <ResultContent />
      </Suspense>
    </SessionGuard>
  );
}
