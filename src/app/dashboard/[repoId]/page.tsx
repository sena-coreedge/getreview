"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SpecDocument } from "@/types/spec";
import { SessionGuard } from "@/components/auth/SessionGuard";
import { SpecUploader } from "@/components/specs/SpecUploader";
import { ValidationTrigger } from "@/components/dashboard/ValidationTrigger";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, CheckCircle2, ExternalLink, AlertTriangle } from "lucide-react";

function RepoValidationContent() {
  const params = useParams();
  const router = useRouter();
  const repoId = decodeURIComponent(params.repoId as string);

  const [prdSpec, setPrdSpec] = useState<SpecDocument | null>(null);
  const [techSpec, setTechSpec] = useState<SpecDocument | null>(null);
  const [isLoadingSpecs, setIsLoadingSpecs] = useState(true);

  useEffect(() => {
    const fetchSpecs = async () => {
      setIsLoadingSpecs(true);
      try {
        const response = await fetch(
          `/api/specs?repositoryId=${encodeURIComponent(repoId)}`
        );
        if (response.ok) {
          const specs = (await response.json()) as SpecDocument[];
          setPrdSpec(specs.find((s) => s.specType === "PRD") ?? null);
          setTechSpec(specs.find((s) => s.specType === "TECH_SPEC") ?? null);
        }
      } finally {
        setIsLoadingSpecs(false);
      }
    };

    fetchSpecs();
  }, [repoId]);

  const hasRequiredSpecs = prdSpec !== null || techSpec !== null;
  const hasBothSpecs = prdSpec !== null && techSpec !== null;

  const handleValidationStart = (validationId: string) => {
    router.push(`/dashboard/${encodeURIComponent(repoId)}/result?validationId=${validationId}`);
  };

  const [owner, repo] = repoId.split("/");
  const githubUrl = `https://github.com/${repoId}`;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white sticky top-0 z-10">
        <div className="container max-w-5xl mx-auto px-4 h-16 flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/dashboard")}
            aria-label="저장소 목록으로 돌아가기"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            뒤로
          </Button>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-primary" aria-hidden="true" />
            <span className="font-bold">SDD Compliance</span>
          </div>
        </div>
      </header>

      <main className="container max-w-5xl mx-auto px-4 py-8 space-y-6">
        <div>
          <div className="flex flex-wrap items-center gap-3 mb-1">
            <h1 className="text-2xl font-bold">{repo}</h1>
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary transition-colors"
              aria-label={`GitHub에서 ${repoId} 열기`}
            >
              <span className="text-xs">{owner}</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>
          <p className="text-sm text-muted-foreground">
            SDD 스펙 문서를 등록하고 코드 준수 여부를 검증하세요.
          </p>
        </div>

        <section aria-labelledby="spec-section-heading">
          <h2 id="spec-section-heading" className="text-lg font-semibold mb-4">
            스펙 문서 등록
          </h2>
          {isLoadingSpecs ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[0, 1].map((i) => (
                <div key={i} className="h-48 rounded-lg border bg-gray-100 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <SpecUploader
                repositoryId={repoId}
                specType="PRD"
                currentSpec={prdSpec}
                onSuccess={(spec) => setPrdSpec(spec)}
              />
              <SpecUploader
                repositoryId={repoId}
                specType="TECH_SPEC"
                currentSpec={techSpec}
                onSuccess={(spec) => setTechSpec(spec)}
              />
            </div>
          )}

          {!hasBothSpecs && hasRequiredSpecs && (
            <div
              className="mt-4 flex items-start gap-2 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2"
              role="note"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              PRD.md와 TECH_SPEC.md 모두 등록하면 더 정확한 검증 결과를 얻을 수 있습니다.
            </div>
          )}
        </section>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">검증 실행</CardTitle>
          </CardHeader>
          <CardContent>
            <ValidationTrigger
              repositoryId={repoId}
              hasRequiredSpecs={hasRequiredSpecs}
              onValidationStart={handleValidationStart}
            />
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

export default function RepoValidationPage() {
  return (
    <SessionGuard>
      <RepoValidationContent />
    </SessionGuard>
  );
}
