import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { runValidation } from "@/lib/validator";

const MONTHLY_VALIDATION_LIMIT = 10;
const RESULT_EXPIRY_DAYS = 30;

function getMonthStart(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

function mapValidationStatus(
  status: string
): "pending" | "running" | "completed" | "failed" {
  switch (status) {
    case "PENDING": return "pending";
    case "RUNNING": return "running";
    case "COMPLETED": return "completed";
    case "FAILED": return "failed";
    default: return "pending";
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id || !session.accessToken) {
    return NextResponse.json(
      { error: "인증이 필요합니다.", code: "UNAUTHORIZED" },
      { status: 401 }
    );
  }

  const body = (await request.json()) as { repositoryId?: string };
  const { repositoryId } = body;

  if (!repositoryId) {
    return NextResponse.json(
      { error: "repositoryId가 필요합니다.", code: "INTERNAL_ERROR" },
      { status: 400 }
    );
  }

  const monthStart = getMonthStart();
  const monthlyCount = await prisma.validation.count({
    where: {
      userId: session.user.id,
      repositoryId,
      startedAt: { gte: monthStart },
    },
  });

  if (monthlyCount >= MONTHLY_VALIDATION_LIMIT) {
    return NextResponse.json(
      {
        error: "이번 달 검증 횟수(10회)를 모두 사용했습니다.",
        code: "VALIDATION_LIMIT_EXCEEDED",
      },
      { status: 429 }
    );
  }

  const specs = await prisma.specDocument.findMany({
    where: { userId: session.user.id, repositoryId },
  });

  if (specs.length === 0) {
    return NextResponse.json(
      { error: "등록된 스펙 문서가 없습니다.", code: "INTERNAL_ERROR" },
      { status: 400 }
    );
  }

  const prdSpec = specs.find((s) => s.specType === "PRD");
  const techSpec = specs.find((s) => s.specType === "TECH_SPEC");

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + RESULT_EXPIRY_DAYS);

  const validation = await prisma.validation.create({
    data: {
      userId: session.user.id,
      repositoryId,
      prdSpecId: prdSpec?.id ?? null,
      techSpecId: techSpec?.id ?? null,
      status: "PENDING",
      expiresAt,
    },
  });

  const mappedSpecs = specs.map((s) => ({
    ...s,
    specType: s.specType === "PRD" ? ("PRD" as const) : ("TECH_SPEC" as const),
    source: s.source === "UPLOAD" ? ("upload" as const) : ("repo_path" as const),
  }));

  const [owner, repo] = repositoryId.split("/");
  const defaultBranch = "main";

  runValidation(
    validation.id,
    repositoryId,
    session.accessToken,
    mappedSpecs,
    defaultBranch
  ).catch(() => {
    // 비동기 실행 - 에러는 validator.ts에서 DB에 기록
  });

  return NextResponse.json({
    validationId: validation.id,
    monthlyCount: monthlyCount + 1,
  });
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "인증이 필요합니다.", code: "UNAUTHORIZED" },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const repositoryId = searchParams.get("repositoryId");

  if (!repositoryId) {
    return NextResponse.json(
      { error: "repositoryId 파라미터가 필요합니다.", code: "INTERNAL_ERROR" },
      { status: 400 }
    );
  }

  const validations = await prisma.validation.findMany({
    where: {
      userId: session.user.id,
      repositoryId,
      expiresAt: { gt: new Date() },
    },
    orderBy: { startedAt: "desc" },
    take: 20,
  });

  return NextResponse.json(
    validations.map((v) => ({
      ...v,
      status: mapValidationStatus(v.status),
    }))
  );
}
