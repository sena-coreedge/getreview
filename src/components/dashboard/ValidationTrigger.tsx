"use client";

import { Play, Loader2, AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { useState } from "react";
import { ValidationTriggerProps } from "@/types/validation";
import { useValidation } from "@/hooks/useValidation";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

const MONTHLY_LIMIT = 10;

export function ValidationTrigger({
  repositoryId,
  hasRequiredSpecs,
  onValidationStart,
}: ValidationTriggerProps) {
  const [warningMessage, setWarningMessage] = useState<string | null>(null);
  const { startValidation, currentValidation, isPolling, monthlyUsageCount } =
    useValidation(repositoryId);

  const remainingCount = MONTHLY_LIMIT - monthlyUsageCount;
  const isRunning = isPolling || currentValidation?.status === "running";
  const isCompleted = currentValidation?.status === "completed";
  const isFailed = currentValidation?.status === "failed";

  const handleStart = async () => {
    setWarningMessage(null);

    if (!hasRequiredSpecs) {
      setWarningMessage("PRD.md 또는 TECH_SPEC.md 중 최소 하나를 등록해야 검증을 시작할 수 있습니다.");
      return;
    }

    if (remainingCount <= 0) {
      setWarningMessage("이번 달 검증 횟수(10회)를 모두 사용했습니다. 다음 달에 다시 시도해주세요.");
      return;
    }

    try {
      const validationId = await startValidation();
      onValidationStart(validationId);
    } catch (err) {
      setWarningMessage(
        err instanceof Error ? err.message : "검증 시작에 실패했습니다."
      );
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          onClick={handleStart}
          disabled={isRunning || !hasRequiredSpecs}
          size="lg"
          className="gap-2"
          aria-label={isRunning ? "검증 진행 중" : "SDD 준수 검증 시작"}
        >
          {isRunning ? (
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
          ) : (
            <Play className="h-5 w-5" aria-hidden="true" />
          )}
          {isRunning ? "검증 진행 중..." : "검증 시작"}
        </Button>

        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>이번 달 남은 횟수:</span>
          <span
            className={`font-semibold ${remainingCount <= 3 ? "text-destructive" : "text-foreground"}`}
            aria-label={`이번 달 남은 검증 횟수 ${remainingCount}회`}
          >
            {remainingCount}/{MONTHLY_LIMIT}
          </span>
        </div>
      </div>

      {warningMessage && (
        <div
          className="flex items-start gap-2 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2"
          role="alert"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          {warningMessage}
        </div>
      )}

      {isRunning && (
        <div className="space-y-2" role="status" aria-live="polite">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>스펙 문서와 코드를 분석 중입니다. 최대 5분 소요될 수 있습니다.</span>
          </div>
          <Progress value={undefined} className="h-2 animate-pulse" />
        </div>
      )}

      {isCompleted && (
        <div
          className="flex items-center gap-2 text-sm text-green-700 bg-green-50 border border-green-200 rounded-md px-3 py-2"
          role="status"
          aria-live="polite"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          검증이 완료되었습니다.
        </div>
      )}

      {isFailed && (
        <div
          className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-md px-3 py-2"
          role="alert"
          aria-live="assertive"
        >
          <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          검증에 실패했습니다. 다시 시도하거나 저장소 접근 권한을 확인해주세요.
        </div>
      )}
    </div>
  );
}
