export interface GitHubRepository {
  id: number;
  name: string;
  fullName: string;
  private: boolean;
  description: string | null;
  defaultBranch: string;
  updatedAt: string;
  htmlUrl: string;
}

export interface GitHubFileContent {
  name: string;
  path: string;
  type: "file" | "dir" | "symlink" | "submodule";
  size: number;
  downloadUrl: string | null;
  encoding?: string;
  content?: string;
}

export interface RepositoryListProps {
  repositories: GitHubRepository[];
  isLoading: boolean;
  onSelect: (repo: GitHubRepository) => void;
}

export interface RepositoryCardProps {
  repository: GitHubRepository;
  onSelect: (repo: GitHubRepository) => void;
}
