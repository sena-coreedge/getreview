import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { fetchFileContent } from "@/lib/github";
import { prisma } from "@/lib/prisma";

const MAX_FILE_SIZE = 1_048_576;

function mapSpecType(raw: string): "PRD" | "TECH_SPEC" {
  if (raw === "PRD") return "PRD";
  if (raw === "TECH_SPEC") return "TECH_SPEC";
  throw new Error("Invalid specType");
}

function mapSpecSource(raw: string): "UPLOAD" | "REPO_PATH" {
  if (raw === "UPLOAD") return "UPLOAD";
  if (raw === "REPO_PATH") return "REPO_PATH";
  throw new Error("Invalid specSource");
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id || !session.accessToken) {
    return NextResponse.json(
      { error: "인증이 필요합니다.", code: "UNAUTHORIZED" },
      { status: 401 }
    );
  }

  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const repositoryId = formData.get("repositoryId") as string | null;
    const specTypeRaw = formData.get("specType") as string | null;

    if (!file || !repositoryId || !specTypeRaw) {
      return NextResponse.json(
        { error: "file, repositoryId, specType은 필수입니다.", code: "INTERNAL_ERROR" },
        { status: 400 }
      );
    }

    if (!file.name.endsWith(".md")) {
      return NextResponse.json(
        { error: ".md 파일만 업로드할 수 있습니다.", code: "INVALID_FILE_TYPE" },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "파일 크기가 1MB를 초과합니다.", code: "FILE_TOO_LARGE" },
        { status: 400 }
      );
    }

    let specType: "PRD" | "TECH_SPEC";
    try {
      specType = mapSpecType(specTypeRaw);
    } catch {
      return NextResponse.json(
        { error: "specType은 PRD 또는 TECH_SPEC이어야 합니다.", code: "INTERNAL_ERROR" },
        { status: 400 }
      );
    }

    const content = await file.text();

    const spec = await prisma.specDocument.upsert({
      where: {
        userId_repositoryId_specType: {
          userId: session.user.id,
          repositoryId,
          specType,
        },
      },
      update: {
        source: "UPLOAD",
        fileName: file.name,
        content,
        fileSizeBytes: file.size,
        repoPath: null,
      },
      create: {
        userId: session.user.id,
        repositoryId,
        specType,
        source: "UPLOAD",
        fileName: file.name,
        content,
        fileSizeBytes: file.size,
        repoPath: null,
      },
    });

    return NextResponse.json({
      ...spec,
      specType: spec.specType === "PRD" ? "PRD" : "TECH_SPEC",
      source: spec.source === "UPLOAD" ? "upload" : "repo_path",
    });
  }

  const body = (await request.json()) as {
    repoPath?: string;
    repositoryId?: string;
    specType?: string;
    repositoryFullName?: string;
  };

  const { repoPath, repositoryId, specType: specTypeRaw, repositoryFullName } = body;

  if (!repoPath || !repositoryId || !specTypeRaw || !repositoryFullName) {
    return NextResponse.json(
      { error: "repoPath, repositoryId, specType, repositoryFullName은 필수입니다.", code: "INTERNAL_ERROR" },
      { status: 400 }
    );
  }

  if (!repoPath.endsWith(".md")) {
    return NextResponse.json(
      { error: ".md 파일 경로만 허용됩니다.", code: "INVALID_FILE_TYPE" },
      { status: 400 }
    );
  }

  let specType: "PRD" | "TECH_SPEC";
  try {
    specType = mapSpecType(specTypeRaw);
  } catch {
    return NextResponse.json(
      { error: "specType은 PRD 또는 TECH_SPEC이어야 합니다.", code: "INTERNAL_ERROR" },
      { status: 400 }
    );
  }

  const [owner, repo] = repositoryFullName.split("/");

  if (!owner || !repo) {
    return NextResponse.json(
      { error: "유효하지 않은 저장소 이름입니다.", code: "INTERNAL_ERROR" },
      { status: 400 }
    );
  }

  let content: string;
  try {
    content = await fetchFileContent(session.accessToken, owner, repo, repoPath);
  } catch {
    return NextResponse.json(
      { error: "저장소에서 파일을 찾을 수 없습니다.", code: "NOT_FOUND" },
      { status: 404 }
    );
  }

  const fileName = repoPath.split("/").pop() ?? repoPath;
  const fileSizeBytes = Buffer.byteLength(content, "utf-8");

  if (fileSizeBytes > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: "파일 크기가 1MB를 초과합니다.", code: "FILE_TOO_LARGE" },
      { status: 400 }
    );
  }

  const spec = await prisma.specDocument.upsert({
    where: {
      userId_repositoryId_specType: {
        userId: session.user.id,
        repositoryId,
        specType,
      },
    },
    update: {
      source: "REPO_PATH",
      fileName,
      content,
      fileSizeBytes,
      repoPath,
    },
    create: {
      userId: session.user.id,
      repositoryId,
      specType,
      source: "REPO_PATH",
      fileName,
      content,
      fileSizeBytes,
      repoPath,
    },
  });

  return NextResponse.json({
    ...spec,
    specType: spec.specType === "PRD" ? "PRD" : "TECH_SPEC",
    source: spec.source === "UPLOAD" ? "upload" : "repo_path",
  });
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "인증이 필요합니다.", code: "UNAUTHORIZED" },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const repositoryId = searchParams.get("repositoryId");

  if (!repositoryId) {
    return NextResponse.json(
      { error: "repositoryId 파라미터가 필요합니다.", code: "INTERNAL_ERROR" },
      { status: 400 }
    );
  }

  const specs = await prisma.specDocument.findMany({
    where: {
      userId: session.user.id,
      repositoryId,
    },
  });

  return NextResponse.json(
    specs.map((spec) => ({
      ...spec,
      specType: spec.specType === "PRD" ? "PRD" : "TECH_SPEC",
      source: spec.source === "UPLOAD" ? "upload" : "repo_path",
    }))
  );
}
