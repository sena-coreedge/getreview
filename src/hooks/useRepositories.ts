"use client";

import { GitHubRepository } from "@/types/repository";
import { useCallback, useEffect, useState } from "react";

export function useRepositories(): {
  repositories: GitHubRepository[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
} {
  const [repositories, setRepositories] = useState<GitHubRepository[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRepositories = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/repositories");
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        throw new Error(data.error ?? "저장소 목록을 불러오는데 실패했습니다.");
      }
      const data = (await response.json()) as GitHubRepository[];
      setRepositories(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "알 수 없는 오류가 발생했습니다.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRepositories();
  }, [fetchRepositories]);

  return {
    repositories,
    isLoading,
    error,
    refetch: fetchRepositories,
  };
}
