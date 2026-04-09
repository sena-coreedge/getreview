import { CheckCircle2, XCircle, HelpCircle, FileCode } from "lucide-react";
import { ItemStatus, SpecCodeComparisonProps } from "@/types/validation";
import { Badge } from "@/components/ui/badge";

const STATUS_CONFIG: Record<ItemStatus, { label: string; icon: React.ElementType; variant: "success" | "error" | "muted" }> = {
  compliant: { label: "준수", icon: CheckCircle2, variant: "success" },
  non_compliant: { label: "미준수", icon: XCircle, variant: "error" },
  unverifiable: { label: "확인 불가", icon: HelpCircle, variant: "muted" },
};

export function SpecCodeComparison({
  specContent,
  codeSnippet,
  filePath,
  reasoning,
  status,
}: SpecCodeComparisonProps) {
  const config = STATUS_CONFIG[status];
  const StatusIcon = config.icon;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <StatusIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
        <Badge variant={config.variant}>
          {config.label}
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
            스펙 원문
          </h4>
          <div className="rounded-md border bg-muted/30 p-3">
            <p className="text-sm whitespace-pre-wrap break-words">{specContent}</p>
          </div>
        </div>

        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
            실제 코드
          </h4>
          {codeSnippet ? (
            <div className="rounded-md border bg-gray-950 p-3">
              {filePath && (
                <div className="flex items-center gap-1.5 mb-2 pb-2 border-b border-gray-800">
                  <FileCode className="h-3.5 w-3.5 text-gray-400" aria-hidden="true" />
                  <span className="text-xs text-gray-400 font-mono">{filePath}</span>
                </div>
              )}
              <pre className="text-xs text-gray-200 overflow-x-auto whitespace-pre-wrap break-words">
                <code>{codeSnippet}</code>
              </pre>
            </div>
          ) : (
            <div className="rounded-md border bg-muted/30 p-3 flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
              <p className="text-sm text-muted-foreground">
                {status === "unverifiable"
                  ? "코드만으로 준수 여부를 판단할 수 없습니다."
                  : "관련 구현 코드를 찾을 수 없습니다."}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-md border bg-blue-50 dark:bg-blue-950/20 p-3 space-y-1">
        <h4 className="text-sm font-semibold text-blue-800 dark:text-blue-200">판단 근거</h4>
        <p className="text-sm text-blue-700 dark:text-blue-300">{reasoning}</p>
      </div>
    </div>
  );
}
