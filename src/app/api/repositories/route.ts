import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { fetchUserRepositories } from "@/lib/github";

export async function GET(): Promise<NextResponse> {
  const session = await getServerSession(authOptions);

  if (!session?.accessToken) {
    return NextResponse.json(
      { error: "인증이 필요합니다.", code: "UNAUTHORIZED" },
      { status: 401 }
    );
  }

  try {
    const repositories = await fetchUserRepositories(session.accessToken);
    return NextResponse.json(repositories);
  } catch (error) {
    return NextResponse.json(
      {
        error: "저장소 목록을 가져오는데 실패했습니다.",
        code: "INTERNAL_ERROR",
        details: error instanceof Error ? error.message : undefined,
      },
      { status: 500 }
    );
  }
}
