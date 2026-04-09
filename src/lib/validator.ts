import { SpecDocument } from "@/types/spec";
import { analyzeSpecCompliance } from "./claude";
import { fetchCodeFiles } from "./github";
import { prisma } from "./prisma";

const MAX_VALIDATION_TIMEOUT_MS = 5 * 60 * 1000;

export async function runValidation(
  validationId: string,
  repositoryFullName: string,
  accessToken: string,
  specs: SpecDocument[],
  defaultBranch: string = "main"
): Promise<void> {
  const timeoutHandle = setTimeout(async () => {
    await prisma.validation.update({
      where: { id: validationId },
      data: { status: "FAILED", completedAt: new Date() },
    });
  }, MAX_VALIDATION_TIMEOUT_MS);

  try {
    await prisma.validation.update({
      where: { id: validationId },
      data: { status: "RUNNING" },
    });

    const [owner, repo] = repositoryFullName.split("/");

    const codeFiles = await fetchCodeFiles(
      accessToken,
      owner,
      repo,
      defaultBranch,
      50
    );

    const allItems: {
      specType: "PRD" | "TECH_SPEC";
      specSection: string;
      specContent: string;
      status: "compliant" | "non_compliant" | "unverifiable";
      relatedFilePath: string | null;
      relatedCodeSnippet: string | null;
      reasoning: string;
    }[] = [];

    for (const spec of specs) {
      const result = await analyzeSpecCompliance({
        specContent: spec.content,
        specType: spec.specType,
        repositoryFiles: codeFiles,
      });

      for (const item of result.items) {
        allItems.push({
          specType: spec.specType,
          specSection: item.specSection,
          specContent: item.specContent,
          status: item.status,
          relatedFilePath: item.relatedFilePath,
          relatedCodeSnippet: item.relatedCodeSnippet,
          reasoning: item.reasoning,
        });
      }
    }

    const totalItems = allItems.length;
    const compliantCount = allItems.filter((i) => i.status === "compliant").length;
    const nonCompliantCount = allItems.filter((i) => i.status === "non_compliant").length;
    const unverifiableCount = allItems.filter((i) => i.status === "unverifiable").length;

    const verifiableItems = totalItems - unverifiableCount;
    const complianceRate =
      verifiableItems > 0
        ? Math.round((compliantCount / verifiableItems) * 100)
        : 0;

    const prismaItemStatusMap = {
      compliant: "COMPLIANT" as const,
      non_compliant: "NON_COMPLIANT" as const,
      unverifiable: "UNVERIFIABLE" as const,
    };

    const prismaSpecTypeMap = {
      PRD: "PRD" as const,
      TECH_SPEC: "TECH_SPEC" as const,
    };

    await prisma.validation.update({
      where: { id: validationId },
      data: {
        status: "COMPLETED",
        complianceRate,
        totalItems,
        compliantCount,
        nonCompliantCount,
        unverifiableCount,
        completedAt: new Date(),
        items: {
          create: allItems.map((item) => ({
            specType: prismaSpecTypeMap[item.specType],
            specSection: item.specSection,
            specContent: item.specContent,
            status: prismaItemStatusMap[item.status],
            relatedFilePath: item.relatedFilePath,
            relatedCodeSnippet: item.relatedCodeSnippet,
            reasoning: item.reasoning,
          })),
        },
      },
    });

    clearTimeout(timeoutHandle);
  } catch (error) {
    clearTimeout(timeoutHandle);
    await prisma.validation.update({
      where: { id: validationId },
      data: { status: "FAILED", completedAt: new Date() },
    });
    throw error;
  }
}
