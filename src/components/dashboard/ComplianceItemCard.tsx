"use client";

import { CheckCircle2, XCircle, HelpCircle, FileCode, ChevronRight } from "lucide-react";
import { useState } from "react";
import { ItemStatus, ValidationItem } from "@/types/validation";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SpecCodeComparison } from "./SpecCodeComparison";

const STATUS_CONFIG: Record<
  ItemStatus,
  { label: string; icon: React.ElementType; variant: "success" | "error" | "muted"; cardClass: string }
> = {
  compliant: {
    label: "준수",
    icon: CheckCircle2,
    variant: "success",
    cardClass: "border-l-4 border-l-green-500",
  },
  non_compliant: {
    label: "미준수",
    icon: XCircle,
    variant: "error",
    cardClass: "border-l-4 border-l-red-500",
  },
  unverifiable: {
    label: "확인 불가",
    icon: HelpCircle,
    variant: "muted",
    cardClass: "border-l-4 border-l-gray-400",
  },
};

const SPEC_TYPE_LABEL: Record<string, string> = {
  PRD: "PRD.md",
  TECH_SPEC: "TECH_SPEC.md",
};

interface ComplianceItemCardProps {
  item: ValidationItem;
  onClick: (item: ValidationItem) => void;
}

export function ComplianceItemCard({ item, onClick }: ComplianceItemCardProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const config = STATUS_CONFIG[item.status];
  const StatusIcon = config.icon;
  const isClickable = item.status === "non_compliant" || item.relatedCodeSnippet !== null;

  const handleClick = () => {
    setDialogOpen(true);
    onClick(item);
  };

  return (
    <>
      <Card className={`${config.cardClass} transition-shadow hover:shadow-sm`}>
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <StatusIcon
                className={`h-5 w-5 shrink-0 mt-0.5 ${
                  item.status === "compliant"
                    ? "text-green-600"
                    : item.status === "non_compliant"
                    ? "text-red-600"
                    : "text-gray-400"
                }`}
                aria-hidden="true"
              />
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={config.variant} className="text-xs">
                    {config.label}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {SPEC_TYPE_LABEL[item.specType] ?? item.specType}
                  </span>
                  <span className="text-xs font-medium truncate">{item.specSection}</span>
                </div>
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {item.specContent}
                </p>
                {item.relatedFilePath && (
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <FileCode className="h-3 w-3" aria-hidden="true" />
                    <span className="font-mono truncate">{item.relatedFilePath}</span>
                  </div>
                )}
              </div>
            </div>

            <Button
              variant="ghost"
              size="sm"
              className="shrink-0"
              onClick={handleClick}
              aria-label={`${item.specSection} 항목 상세 보기`}
            >
              상세
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 flex-wrap">
              <StatusIcon
                className={`h-5 w-5 shrink-0 ${
                  item.status === "compliant"
                    ? "text-green-600"
                    : item.status === "non_compliant"
                    ? "text-red-600"
                    : "text-gray-400"
                }`}
                aria-hidden="true"
              />
              <span>{item.specSection}</span>
              <span className="text-sm font-normal text-muted-foreground">
                ({SPEC_TYPE_LABEL[item.specType] ?? item.specType})
              </span>
            </DialogTitle>
          </DialogHeader>
          <SpecCodeComparison
            specContent={item.specContent}
            codeSnippet={item.relatedCodeSnippet}
            filePath={item.relatedFilePath}
            reasoning={item.reasoning}
            status={item.status}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
