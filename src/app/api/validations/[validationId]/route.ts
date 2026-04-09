import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface RouteParams {
  params: { validationId: string };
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

function mapItemStatus(
  status: string
): "compliant" | "non_compliant" | "unverifiable" {
  switch (status) {
    case "COMPLIANT": return "compliant";
    case "NON_COMPLIANT": return "non_compliant";
    case "UNVERIFIABLE": return "unverifiable";
    default: return "unverifiable";
  }
}

function mapSpecType(type: string): "PRD" | "TECH_SPEC" {
  return type === "PRD" ? "PRD" : "TECH_SPEC";
}

export async function GET(
  _request: NextRequest,
  { params }: RouteParams
): Promise<NextResponse> {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "인증이 필요합니다.", code: "UNAUTHORIZED" },
      { status: 401 }
    );
  }

  const validation = await prisma.validation.findFirst({
    where: {
      id: params.validationId,
      userId: session.user.id,
      expiresAt: { gt: new Date() },
    },
    include: { items: true },
  });

  if (!validation) {
    return NextResponse.json(
      { error: "검증 결과를 찾을 수 없습니다.", code: "NOT_FOUND" },
      { status: 404 }
    );
  }

  return NextResponse.json({
    id: validation.id,
    userId: validation.userId,
    repositoryId: validation.repositoryId,
    prdSpecId: validation.prdSpecId,
    techSpecId: validation.techSpecId,
    status: mapValidationStatus(validation.status),
    complianceRate: validation.complianceRate ?? 0,
    totalItems: validation.totalItems,
    compliantCount: validation.compliantCount,
    nonCompliantCount: validation.nonCompliantCount,
    unverifiableCount: validation.unverifiableCount,
    startedAt: validation.startedAt,
    completedAt: validation.completedAt,
    expiresAt: validation.expiresAt,
    items: validation.items.map((item) => ({
      id: item.id,
      validationId: item.validationId,
      specType: mapSpecType(item.specType),
      specSection: item.specSection,
      specContent: item.specContent,
      status: mapItemStatus(item.status),
      relatedFilePath: item.relatedFilePath,
      relatedCodeSnippet: item.relatedCodeSnippet,
      reasoning: item.reasoning,
    })),
  });
}
