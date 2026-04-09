import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface RouteParams {
  params: { specId: string };
}

export async function GET(
  _request: NextRequest,
  { params }: RouteParams
): Promise<NextResponse> {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "인증이 필요합니다.", code: "UNAUTHORIZED" },
      { status: 401 }
    );
  }

  const spec = await prisma.specDocument.findFirst({
    where: { id: params.specId, userId: session.user.id },
  });

  if (!spec) {
    return NextResponse.json(
      { error: "스펙 문서를 찾을 수 없습니다.", code: "NOT_FOUND" },
      { status: 404 }
    );
  }

  return NextResponse.json({
    ...spec,
    specType: spec.specType === "PRD" ? "PRD" : "TECH_SPEC",
    source: spec.source === "UPLOAD" ? "upload" : "repo_path",
  });
}

export async function DELETE(
  _request: NextRequest,
  { params }: RouteParams
): Promise<NextResponse> {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "인증이 필요합니다.", code: "UNAUTHORIZED" },
      { status: 401 }
    );
  }

  const spec = await prisma.specDocument.findFirst({
    where: { id: params.specId, userId: session.user.id },
  });

  if (!spec) {
    return NextResponse.json(
      { error: "스펙 문서를 찾을 수 없습니다.", code: "NOT_FOUND" },
      { status: 404 }
    );
  }

  await prisma.specDocument.delete({ where: { id: params.specId } });

  return NextResponse.json({ success: true });
}
