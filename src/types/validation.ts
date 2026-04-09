import { SpecType } from "./spec";

export type ValidationStatus = "pending" | "running" | "completed" | "failed";
export type ItemStatus = "compliant" | "non_compliant" | "unverifiable";

export interface ValidationResult {
  id: string;
  userId: string;
  repositoryId: string;
  prdSpecId: string | null;
  techSpecId: string | null;
  status: ValidationStatus;
  complianceRate: number;
  totalItems: number;
  compliantCount: number;
  nonCompliantCount: number;
  unverifiableCount: number;
  items: ValidationItem[];
  startedAt: Date;
  completedAt: Date | null;
  expiresAt: Date;
}

export interface ValidationItem {
  id: string;
  validationId: string;
  specType: SpecType;
  specSection: string;
  specContent: string;
  status: ItemStatus;
  relatedFilePath: string | null;
  relatedCodeSnippet: string | null;
  reasoning: string;
}

export interface ComplianceDashboardProps {
  validationResult: ValidationResult;
  onExport: (format: "pdf" | "json") => void;
}

export interface ComplianceGaugeProps {
  rate: number;
  size?: "sm" | "md" | "lg";
}

export interface ComplianceItemListProps {
  items: ValidationItem[];
  filter: ItemStatus | "all";
  onItemClick: (item: ValidationItem) => void;
}

export interface SpecCodeComparisonProps {
  specContent: string;
  codeSnippet: string | null;
  filePath: string | null;
  reasoning: string;
  status: ItemStatus;
}

export interface ValidationTriggerProps {
  repositoryId: string;
  hasRequiredSpecs: boolean;
  onValidationStart: (validationId: string) => void;
}

export interface ApiError {
  error: string;
  code:
    | "UNAUTHORIZED"
    | "NOT_FOUND"
    | "VALIDATION_LIMIT_EXCEEDED"
    | "FILE_TOO_LARGE"
    | "INVALID_FILE_TYPE"
    | "INTERNAL_ERROR";
  details?: string;
}
