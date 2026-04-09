import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { LoginButton } from "@/components/auth/LoginButton";
import { CheckCircle2, GitBranch, BarChart3, FileText } from "lucide-react";

const FEATURES = [
  {
    icon: GitBranch,
    title: "GitHub OAuth 로그인",
    description: "저장소 읽기 권한만으로 간편하게 로그인하세요.",
  },
  {
    icon: FileText,
    title: "스펙 문서 연결",
    description: "PRD.md, TECH_SPEC.md를 업로드하거나 저장소 경로로 연결하세요.",
  },
  {
    icon: BarChart3,
    title: "자동 준수 검증",
    description: "Claude AI가 코드와 스펙 문서를 비교하여 준수율을 분석합니다.",
  },
  {
    icon: CheckCircle2,
    title: "결과 시각화",
    description: "준수/미준수/확인 불가 항목을 한눈에 확인하고 PDF/JSON으로 내보내세요.",
  },
];

export default async function LandingPage() {
  const session = await getServerSession(authOptions);

  if (session) {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="container max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-6 w-6 text-primary" aria-hidden="true" />
            <span className="font-bold text-lg">SDD Compliance</span>
          </div>
          <LoginButton />
        </div>
      </header>

      <main>
        <section className="container max-w-4xl mx-auto px-4 py-24 text-center">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
            스펙과 코드의{" "}
            <span className="text-primary">괴리</span>를
            <br />
            즉시 파악하세요
          </h1>
          <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
            SDD Compliance Dashboard는 GitHub 저장소의 실제 코드가
            PRD.md, TECH_SPEC.md를 얼마나 준수하는지 Claude AI로 자동 검증합니다.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <LoginButton className="text-base px-8 py-6 h-auto" />
            <div className="flex items-center gap-2 text-sm text-muted-foreground justify-center">
              <CheckCircle2 className="h-4 w-4 text-green-500" aria-hidden="true" />
              저장소 읽기 권한만 요청합니다
            </div>
          </div>
        </section>

        <section
          className="container max-w-5xl mx-auto px-4 py-16"
          aria-labelledby="features-heading"
        >
          <h2
            id="features-heading"
            className="text-2xl font-bold text-center mb-12"
          >
            주요 기능
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="flex gap-4 p-6 rounded-xl border bg-white shadow-sm"
                >
                  <div className="shrink-0 p-3 rounded-lg bg-primary/10">
                    <Icon className="h-6 w-6 text-primary" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-semibold mb-1">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground">
                      {feature.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="border-t bg-white py-12">
          <div className="container max-w-4xl mx-auto px-4 text-center">
            <p className="text-sm text-muted-foreground">
              MVP 기준 월 10회 무료 검증 제공 · 검증 결과 30일 보관 ·
              저장소 코드 쓰기/삭제 권한 불요
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
