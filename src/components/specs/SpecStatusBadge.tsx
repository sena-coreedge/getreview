import { CheckCircle2, XCircle } from "lucide-react";
import { SpecStatus, SpecStatusBadgeProps, SpecType } from "@/types/spec";
import { Badge } from "@/components/ui/badge";

const SPEC_TYPE_LABEL: Record<SpecType, string> = {
  PRD: "PRD.md",
  TECH_SPEC: "TECH_SPEC.md",
};

export function SpecStatusBadge({ status, specType }: SpecStatusBadgeProps) {
  const label = SPEC_TYPE_LABEL[specType];

  if (status === "registered") {
    return (
      <Badge variant="success" className="gap-1.5 py-1 px-3">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{label} 등록됨</span>
      </Badge>
    );
  }

  return (
    <Badge variant="muted" className="gap-1.5 py-1 px-3">
      <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label} 미등록</span>
    </Badge>
  );
}
