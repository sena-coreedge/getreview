import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { fetchFileContent } from "@/lib/github";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const session = await getServerSession(authOptions);

  if (!session?.accessToken) {
    return NextResponse.json(
      { error: "인증이 필요합니다.", code: "UNAUTHORIZED" },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const repo = searchParams.get("repo");
  const filePath = searchParams.get("path");

  if (!repo || !filePath) {
    return NextResponse.json(
      { error: "repo와 path 파라미터가 필요합니다.", code: "INTERNAL_ERROR" },
      { status: 400 }
    );
  }

  const [owner, repoName] = repo.split("/");

  if (!owner || !repoName) {
    return NextResponse.json(
      { error: "유효하지 않은 저장소 형식입니다.", code: "INTERNAL_ERROR" },
      { status: 400 }
    );
  }

  try {
    const content = await fetchFileContent(
      session.accessToken,
      owner,
      repoName,
      filePath
    );
    return NextResponse.json({ content, path: filePath });
  } catch {
    return NextResponse.json(
      { error: "파일을 찾을 수 없습니다.", code: "NOT_FOUND" },
      { status: 404 }
    );
  }
}
