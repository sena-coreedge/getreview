import Anthropic from "@anthropic-ai/sdk";
import { SpecType } from "@/types/spec";
import { ItemStatus } from "@/types/validation";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
});

const SYSTEM_PROMPT = `당신은 SDD(Spec-Driven Development) 준수 검증 전문가입니다.
주어진 스펙 문서(PRD.md 또는 TECH_SPEC.md)의 각 요구사항이
실제 코드에서 구현되었는지 분석합니다.

각 스펙 항목에 대해 다음 중 하나로 분류하세요:
- COMPLIANT: 코드에서 해당 스펙이 명확히 구현됨
- NON_COMPLIANT: 코드에서 해당 스펙이 미구현되거나 다르게 구현됨
- UNVERIFIABLE: 코드만으로 준수 여부를 판단할 수 없음

응답은 반드시 다음 JSON 형식으로만 반환하세요:
{
  "items": [
    {
      "specSection": "섹션명 (예: 기능 1, 수용 기준, 3.1 성능 등)",
      "specContent": "해당 스펙 원문 내용",
      "status": "COMPLIANT | NON_COMPLIANT | UNVERIFIABLE",
      "relatedFilePath": "관련 파일 경로 또는 null",
      "relatedCodeSnippet": "관련 코드 스니펫 (최대 500자) 또는 null",
      "reasoning": "판단 근거 설명 (한국어)"
    }
  ]
}`;

export interface ClaudeValidationRequest {
  specContent: string;
  specType: SpecType;
  repositoryFiles: { path: string; content: string }[];
}

export interface ClaudeValidationResponseItem {
  specSection: string;
  specContent: string;
  status: ItemStatus;
  relatedFilePath: string | null;
  relatedCodeSnippet: string | null;
  reasoning: string;
}

export interface ClaudeValidationResponse {
  items: ClaudeValidationResponseItem[];
}

function normalizeItemStatus(raw: string): ItemStatus {
  const upper = raw.toUpperCase();
  if (upper === "COMPLIANT") return "compliant";
  if (upper === "NON_COMPLIANT") return "non_compliant";
  return "unverifiable";
}

function buildUserMessage(request: ClaudeValidationRequest): string {
  const specTypeLabel = request.specType === "PRD" ? "PRD.md" : "TECH_SPEC.md";

  const filesSection = request.repositoryFiles
    .map((file) => `### 파일: ${file.path}\n\`\`\`\n${file.content.slice(0, 3000)}\n\`\`\``)
    .join("\n\n");

  return `## 스펙 문서 (${specTypeLabel})

${request.specContent}

---

## 저장소 코드 파일 목록

${filesSection}

---

위 스펙 문서의 각 요구사항 항목이 코드에서 구현되었는지 분석하여 JSON 형식으로 반환하세요.`;
}

export async function analyzeSpecCompliance(
  request: ClaudeValidationRequest
): Promise<ClaudeValidationResponse> {
  const userMessage = buildUserMessage(request);

  const message = await anthropic.messages.create({
    model: "claude-3-5-sonnet-20241022",
    max_tokens: 8096,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: userMessage,
      },
    ],
  });

  const content = message.content[0];
  if (content.type !== "text") {
    throw new Error("Unexpected response type from Claude API");
  }

  const rawText = content.text.trim();
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("No JSON found in Claude API response");
  }

  const parsed = JSON.parse(jsonMatch[0]) as {
    items: {
      specSection: string;
      specContent: string;
      status: string;
      relatedFilePath: string | null;
      relatedCodeSnippet: string | null;
      reasoning: string;
    }[];
  };

  return {
    items: parsed.items.map((item) => ({
      specSection: item.specSection,
      specContent: item.specContent,
      status: normalizeItemStatus(item.status),
      relatedFilePath: item.relatedFilePath,
      relatedCodeSnippet: item.relatedCodeSnippet,
      reasoning: item.reasoning,
    })),
  };
}
