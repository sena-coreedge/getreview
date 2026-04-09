"use client";

import { ValidationResult } from "@/types/validation";
import { useCallback, useEffect, useRef, useState } from "react";

const POLLING_INTERVAL_MS = 3000;

export function useValidation(repositoryId: string): {
  startValidation: () => Promise<string>;
  currentValidation: ValidationResult | null;
  isPolling: boolean;
  monthlyUsageCount: number;
} {
  const [currentValidation, setCurrentValidation] = useState<ValidationResult | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  const [monthlyUsageCount, setMonthlyUsageCount] = useState(0);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const validationIdRef = useRef<string | null>(null);

  const stopPolling = useCallback(() => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
    setIsPolling(false);
  }, []);

  const pollValidationStatus = useCallback(async (validationId: string) => {
    try {
      const response = await fetch(`/api/validations/${validationId}`);
      if (!response.ok) return;

      const data = (await response.json()) as ValidationResult;
      setCurrentValidation(data);

      if (data.status === "completed" || data.status === "failed") {
        stopPolling();
      }
    } catch {
      // 폴링 중 오류는 다음 간격에 재시도
    }
  }, [stopPolling]);

  const startPolling = useCallback((validationId: string) => {
    setIsPolling(true);
    validationIdRef.current = validationId;

    pollValidationStatus(validationId);

    pollingRef.current = setInterval(() => {
      pollValidationStatus(validationId);
    }, POLLING_INTERVAL_MS);
  }, [pollValidationStatus]);

  const startValidation = useCallback(async (): Promise<string> => {
    const response = await fetch("/api/validations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ repositoryId }),
    });

    if (!response.ok) {
      const data = (await response.json()) as { error?: string };
      throw new Error(data.error ?? "검증 시작에 실패했습니다.");
    }

    const data = (await response.json()) as { validationId: string; monthlyCount: number };
    setMonthlyUsageCount(data.monthlyCount);

    startPolling(data.validationId);

    return data.validationId;
  }, [repositoryId, startPolling]);

  useEffect(() => {
    return () => {
      stopPolling();
    };
  }, [stopPolling]);

  return {
    startValidation,
    currentValidation,
    isPolling,
    monthlyUsageCount,
  };
}
