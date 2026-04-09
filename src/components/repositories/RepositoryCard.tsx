"use client";

import { Lock, Globe, Calendar, ArrowRight } from "lucide-react";
import { GitHubRepository, RepositoryCardProps } from "@/types/repository";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

function formatRelativeDate(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "오늘";
  if (diffDays === 1) return "1일 전";
  if (diffDays < 7) return `${diffDays}일 전`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}주 전`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)}개월 전`;
  return `${Math.floor(diffDays / 365)}년 전`;
}

export function RepositoryCard({ repository, onSelect }: RepositoryCardProps) {
  const handleSelect = () => {
    onSelect(repository);
  };

  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              {repository.private ? (
                <Lock className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              ) : (
                <Globe className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              )}
              <h3 className="font-semibold text-sm truncate">{repository.fullName}</h3>
              <Badge variant={repository.private ? "secondary" : "outline"} className="shrink-0">
                {repository.private ? "Private" : "Public"}
              </Badge>
            </div>

            {repository.description && (
              <p className="text-sm text-muted-foreground line-clamp-2 mb-3 ml-6">
                {repository.description}
              </p>
            )}

            <div className="flex items-center gap-1 ml-6 text-xs text-muted-foreground">
              <Calendar className="h-3 w-3" aria-hidden="true" />
              <time dateTime={repository.updatedAt}>
                업데이트: {formatRelativeDate(repository.updatedAt)}
              </time>
            </div>
          </div>

          <Button
            onClick={handleSelect}
            variant="outline"
            size="sm"
            className="shrink-0"
            aria-label={`${repository.fullName} 저장소 선택`}
          >
            선택
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
