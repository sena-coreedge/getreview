import { ValidationItem, ValidationResult } from "@/types/validation";

const STATUS_LABEL: Record<string, string> = {
  compliant: "준수",
  non_compliant: "미준수",
  unverifiable: "확인 불가",
};

const SPEC_TYPE_LABEL: Record<string, string> = {
  PRD: "PRD.md",
  TECH_SPEC: "TECH_SPEC.md",
};

export function buildJsonExport(result: ValidationResult): object {
  return {
    exportedAt: new Date().toISOString(),
    validation: {
      id: result.id,
      repositoryId: result.repositoryId,
      status: result.status,
      complianceRate: result.complianceRate,
      totalItems: result.totalItems,
      compliantCount: result.compliantCount,
      nonCompliantCount: result.nonCompliantCount,
      unverifiableCount: result.unverifiableCount,
      startedAt: result.startedAt,
      completedAt: result.completedAt,
    },
    items: result.items.map((item) => ({
      id: item.id,
      specType: item.specType,
      specSection: item.specSection,
      specContent: item.specContent,
      status: item.status,
      relatedFilePath: item.relatedFilePath,
      relatedCodeSnippet: item.relatedCodeSnippet,
      reasoning: item.reasoning,
    })),
  };
}

export function buildPdfContent(result: ValidationResult): {
  title: string;
  summary: string;
  items: { section: string; status: string; reasoning: string; filePath?: string }[];
} {
  const summary = [
    `저장소: ${result.repositoryId}`,
    `준수율: ${result.complianceRate}%`,
    `전체 항목: ${result.totalItems}`,
    `준수: ${result.compliantCount}`,
    `미준수: ${result.nonCompliantCount}`,
    `확인 불가: ${result.unverifiableCount}`,
    `검증 완료: ${result.completedAt ? new Date(result.completedAt).toLocaleString("ko-KR") : "-"}`,
  ].join("\n");

  const items = result.items.map((item: ValidationItem) => ({
    section: `[${SPEC_TYPE_LABEL[item.specType] ?? item.specType}] ${item.specSection}`,
    status: STATUS_LABEL[item.status] ?? item.status,
    reasoning: item.reasoning,
    filePath: item.relatedFilePath ?? undefined,
  }));

  return {
    title: `SDD Compliance Report - ${result.repositoryId}`,
    summary,
    items,
  };
}
