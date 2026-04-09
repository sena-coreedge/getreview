import { GitHubFileContent, GitHubRepository } from "@/types/repository";

const GITHUB_API_BASE = "https://api.github.com";

async function githubFetch<T>(
  path: string,
  accessToken: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(`${GITHUB_API_BASE}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/vnd.github.v3+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `GitHub API error ${response.status}: ${errorText}`
    );
  }

  return response.json() as Promise<T>;
}

export async function fetchUserRepositories(
  accessToken: string
): Promise<GitHubRepository[]> {
  interface GitHubApiRepo {
    id: number;
    name: string;
    full_name: string;
    private: boolean;
    description: string | null;
    default_branch: string;
    updated_at: string;
    html_url: string;
  }

  const repos = await githubFetch<GitHubApiRepo[]>(
    "/user/repos?sort=updated&direction=desc&per_page=100&type=all",
    accessToken
  );

  return repos.map((repo) => ({
    id: repo.id,
    name: repo.name,
    fullName: repo.full_name,
    private: repo.private,
    description: repo.description,
    defaultBranch: repo.default_branch,
    updatedAt: repo.updated_at,
    htmlUrl: repo.html_url,
  }));
}

export async function fetchRepositoryContents(
  accessToken: string,
  owner: string,
  repo: string,
  path: string
): Promise<GitHubFileContent[]> {
  interface GitHubApiContent {
    name: string;
    path: string;
    type: "file" | "dir" | "symlink" | "submodule";
    size: number;
    download_url: string | null;
    encoding?: string;
    content?: string;
  }

  const contents = await githubFetch<GitHubApiContent | GitHubApiContent[]>(
    `/repos/${owner}/${repo}/contents/${path}`,
    accessToken
  );

  const items = Array.isArray(contents) ? contents : [contents];

  return items.map((item) => ({
    name: item.name,
    path: item.path,
    type: item.type,
    size: item.size,
    downloadUrl: item.download_url,
    encoding: item.encoding,
    content: item.content,
  }));
}

export async function fetchFileContent(
  accessToken: string,
  owner: string,
  repo: string,
  filePath: string
): Promise<string> {
  interface GitHubApiFile {
    encoding: string;
    content: string;
    download_url: string | null;
  }

  const file = await githubFetch<GitHubApiFile>(
    `/repos/${owner}/${repo}/contents/${filePath}`,
    accessToken
  );

  if (file.encoding === "base64") {
    const cleaned = file.content.replace(/\n/g, "");
    return Buffer.from(cleaned, "base64").toString("utf-8");
  }

  if (file.download_url) {
    const response = await fetch(file.download_url);
    return response.text();
  }

  throw new Error("Unable to decode file content");
}

export async function fetchRepositoryTree(
  accessToken: string,
  owner: string,
  repo: string,
  branch: string
): Promise<{ path: string; type: string; size?: number }[]> {
  interface GitHubTreeResponse {
    tree: {
      path?: string;
      type?: string;
      size?: number;
    }[];
    truncated: boolean;
  }

  const treeData = await githubFetch<GitHubTreeResponse>(
    `/repos/${owner}/${repo}/git/trees/${branch}?recursive=1`,
    accessToken
  );

  return treeData.tree
    .filter((item) => item.path && item.type)
    .map((item) => ({
      path: item.path!,
      type: item.type!,
      size: item.size,
    }));
}

export async function fetchCodeFiles(
  accessToken: string,
  owner: string,
  repo: string,
  branch: string,
  maxFiles = 50
): Promise<{ path: string; content: string }[]> {
  const tree = await fetchRepositoryTree(accessToken, owner, repo, branch);

  const priorityDirs = ["src/", "app/", "lib/", "pages/", "components/"];
  const targetExtensions = [".ts", ".tsx", ".js", ".jsx", ".py", ".go", ".rb"];

  const codeFiles = tree
    .filter((item) => {
      if (item.type !== "blob") return false;
      if (!targetExtensions.some((ext) => item.path.endsWith(ext))) return false;
      if (item.size && item.size > 100_000) return false;
      return true;
    })
    .sort((a, b) => {
      const aInPriority = priorityDirs.some((dir) => a.path.startsWith(dir));
      const bInPriority = priorityDirs.some((dir) => b.path.startsWith(dir));
      if (aInPriority && !bInPriority) return -1;
      if (!aInPriority && bInPriority) return 1;
      return 0;
    })
    .slice(0, maxFiles);

  const fileContents = await Promise.allSettled(
    codeFiles.map(async (file) => {
      const content = await fetchFileContent(accessToken, owner, repo, file.path);
      return { path: file.path, content };
    })
  );

  return fileContents
    .filter((result): result is PromiseFulfilledResult<{ path: string; content: string }> =>
      result.status === "fulfilled"
    )
    .map((result) => result.value);
}
