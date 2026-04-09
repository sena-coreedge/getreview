"use client";

import { AlertCircle, RefreshCw, FolderOpen } from "lucide-react";
import { RepositoryListProps } from "@/types/repository";
import { RepositoryCard } from "./RepositoryCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

function RepositorySkeleton() {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2">
              <div className="h-4 w-4 rounded bg-gray-200 animate-pulse" />
              <div className="h-4 w-48 rounded bg-gray-200 animate-pulse" />
              <div className="h-5 w-16 rounded-full bg-gray-200 animate-pulse" />
            </div>
            <div className="h-3 w-72 rounded bg-gray-100 animate-pulse ml-6" />
            <div className="h-3 w-32 rounded bg-gray-100 animate-pulse ml-6" />
          </div>
          <div className="h-9 w-20 rounded bg-gray-200 animate-pulse shrink-0" />
        </div>
      </CardContent>
    </Card>
  );
}

export function RepositoryList({ repositories, isLoading, onSelect }: RepositoryListProps) {
  if (isLoading) {
    return (
      <div className="space-y-3" aria-label="저장소 목록 로딩 중" role="status">
        {Array.from({ length: 6 }).map((_, i) => (
          <RepositorySkeleton key={i} />
        ))}
        <span className="sr-only">저장소 목록을 불러오는 중입니다...</span>
      </div>
    );
  }

  if (repositories.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <FolderOpen className="h-12 w-12 text-muted-foreground mb-4" aria-hidden="true" />
        <h3 className="text-lg font-semibold mb-2">저장소가 없습니다</h3>
        <p className="text-sm text-muted-foreground">
          GitHub 계정에 접근 가능한 저장소가 없거나 권한이 없습니다.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3" role="list" aria-label="저장소 목록">
      {repositories.map((repo) => (
        <div key={repo.id} role="listitem">
          <RepositoryCard repository={repo} onSelect={onSelect} />
        </div>
      ))}
    </div>
  );
}

interface RepositoryListWithErrorProps extends RepositoryListProps {
  error: string | null;
  onRefetch: () => void;
}

export function RepositoryListWithError({
  repositories,
  isLoading,
  onSelect,
  error,
  onRefetch,
}: RepositoryListWithErrorProps) {
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center gap-4">
        <AlertCircle className="h-12 w-12 text-destructive" aria-hidden="true" />
        <div>
          <h3 className="text-lg font-semibold mb-1">저장소 목록 불러오기 실패</h3>
          <p className="text-sm text-muted-foreground">{error}</p>
        </div>
        <Button onClick={onRefetch} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          다시 시도
        </Button>
      </div>
    );
  }

  return (
    <RepositoryList
      repositories={repositories}
      isLoading={isLoading}
      onSelect={onSelect}
    />
  );
}
