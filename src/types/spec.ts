export type SpecType = "PRD" | "TECH_SPEC";
export type SpecSource = "upload" | "repo_path";
export type SpecStatus = "registered" | "unregistered";

export interface SpecDocument {
  id: string;
  userId: string;
  repositoryId: string;
  specType: SpecType;
  source: SpecSource;
  fileName: string;
  content: string;
  fileSizeBytes: number;
  repoPath: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface SpecUploaderProps {
  repositoryId: string;
  specType: SpecType;
  currentSpec: SpecDocument | null;
  onSuccess: (spec: SpecDocument) => void;
}

export interface SpecStatusBadgeProps {
  status: SpecStatus;
  specType: SpecType;
}

export interface SpecPathInputProps {
  repositoryFullName: string;
  specType: SpecType;
  onConfirm: (path: string) => void;
}
