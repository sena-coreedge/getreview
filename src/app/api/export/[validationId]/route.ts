import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildJsonExport, buildPdfContent } from "@/lib/export";
import { ValidationResult, ValidationItem, ItemStatus } from "@/types/validation";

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

function mapItemStatus(status: string): ItemStatus {
  switch (status) {
    case "COMPLIANT": return "compliant";
    case "NON_COMPLIANT": return "non_compliant";
    case "UNVERIFIABLE": return "unverifiable";
    default: return "unverifiable";
  }
}

export async function GET(
  request: NextRequest,
  { params }: RouteParams
): Promise<NextResponse> {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "인증이 필요합니다.", code: "UNAUTHORIZED" },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format");

  if (format !== "pdf" && format !== "json") {
    return NextResponse.json(
      { error: "format은 pdf 또는 json이어야 합니다.", code: "INTERNAL_ERROR" },
      { status: 400 }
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

  const validationResult: ValidationResult = {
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
    items: validation.items.map(
      (item): ValidationItem => ({
        id: item.id,
        validationId: item.validationId,
        specType: item.specType === "PRD" ? "PRD" : "TECH_SPEC",
        specSection: item.specSection,
        specContent: item.specContent,
        status: mapItemStatus(item.status),
        relatedFilePath: item.relatedFilePath,
        relatedCodeSnippet: item.relatedCodeSnippet,
        reasoning: item.reasoning,
      })
    ),
  };

  if (format === "json") {
    const jsonData = buildJsonExport(validationResult);
    const jsonString = JSON.stringify(jsonData, null, 2);

    return new NextResponse(jsonString, {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="sdd-compliance-${params.validationId}.json"`,
      },
    });
  }

  const pdfContent = buildPdfContent(validationResult);

  const htmlContent = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<title>${pdfContent.title}</title>
<style>
  body { font-family: sans-serif; font-size: 12px; padding: 24px; color: #1a1a1a; }
  h1 { font-size: 20px; margin-bottom: 16px; }
  h2 { font-size: 16px; margin-top: 24px; margin-bottom: 8px; }
  .summary { background: #f5f5f5; padding: 12px; border-radius: 4px; white-space: pre-line; margin-bottom: 24px; }
  .item { border: 1px solid #ddd; border-radius: 4px; padding: 12px; margin-bottom: 8px; }
  .item-section { font-weight: bold; margin-bottom: 4px; }
  .item-status { display: inline-block; padding: 2px 8px; border-radius: 99px; font-size: 11px; margin-bottom: 8px; }
  .status-compliant { background: #dcfce7; color: #166534; }
  .status-non_compliant { background: #fee2e2; color: #991b1b; }
  .status-unverifiable { background: #f3f4f6; color: #4b5563; }
  .item-reasoning { color: #555; }
  .item-filepath { font-family: monospace; font-size: 10px; color: #777; margin-top: 4px; }
</style>
</head>
<body>
<h1>${pdfContent.title}</h1>
<div class="summary">${pdfContent.summary}</div>
<h2>검증 항목 (${pdfContent.items.length}개)</h2>
${pdfContent.items
  .map(
    (item) => `
<div class="item">
  <div class="item-section">${item.section}</div>
  <span class="item-status status-${
    item.status === "준수" ? "compliant" : item.status === "미준수" ? "non_compliant" : "unverifiable"
  }">${item.status}</span>
  <div class="item-reasoning">${item.reasoning}</div>
  ${item.filePath ? `<div class="item-filepath">${item.filePath}</div>` : ""}
</div>`
  )
  .join("")}
</body>
</html>`;

  return new NextResponse(htmlContent, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="sdd-compliance-${params.validationId}.html"`,
    },
  });
}
