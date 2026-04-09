"use client";

import { useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useRepositories } from "@/hooks/useRepositories";
import { GitHubRepository } from "@/types/repository";
import { SessionGuard } from "@/components/auth/SessionGuard";
import { RepositoryListWithError } from "@/components/repositories/RepositoryList";
import { Button } from "@/components/ui/button";
import { CheckCircle2, LogOut, RefreshCw } from "lucide-react";

function DashboardContent() {
  const router = useRouter();
  const { data: session } = useSession();
  const { repositories, isLoading, error, refetch } = useRepositories();

  const handleSelectRepository = (repo: GitHubRepository) => {
    const encodedId = encodeURIComponent(repo.fullName);
    router.push(`/dashboard/${encodedId}`);
  };

  const handleSignOut = async () => {
    await signOut({ callbackUrl: "/" });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white sticky top-0 z-10">
        <div className="container max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-6 w-6 text-primary" aria-hidden="true" />
            <span className="font-bold text-lg">SDD Compliance</span>
          </div>
          <div className="flex items-center gap-3">
            {session?.user?.image && (
              <img
                src={session.user.image}
                alt={`${session.user.name ?? "사용자"} 프로필`}
                className="h-8 w-8 rounded-full"
                aria-hidden="true"
              />
            )}
            <span className="text-sm font-medium hidden sm:block">
              {session?.user?.name ?? session?.user?.login ?? "사용자"}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSignOut}
              aria-label="로그아웃"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline ml-1">로그아웃</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="container max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold">저장소 선택</h1>
            <p className="text-sm text-muted-foreground mt-1">
              검증할 GitHub 저장소를 선택하세요
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={refetch}
            disabled={isLoading}
            aria-label="저장소 목록 새로고침"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            새로고침
          </Button>
        </div>

        <RepositoryListWithError
          repositories={repositories}
          isLoading={isLoading}
          error={error}
          onSelect={handleSelectRepository}
          onRefetch={refetch}
        />
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <SessionGuard>
      <DashboardContent />
    </SessionGuard>
  );
}
