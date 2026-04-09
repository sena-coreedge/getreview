# TECH_SPEC: SDD Compliance Dashboard

> PRD 참조: PRD.md (SDD Compliance Dashboard)

---

## 1. 기술 스택

| 구분 | 기술 | 버전 | 선정 근거 |
|------|------|------|-----------|
| Framework | Next.js | 14+ (App Router) | SSR/SSG 지원, API Route Handler 내장, Vercel 최적화 |
| Language | TypeScript | 5+ | 타입 안전성, 대규모 인터페이스 정의에 적합 |
| Styling | Tailwind CSS | 3.4+ | 유틸리티 기반 빠른 프로토타이핑, 반응형 클래스 내장 |
| UI Components | shadcn/ui | latest | 접근성 준수, 커스터마이즈 가능, Radix UI 기반 |
| Auth | NextAuth.js | 4+ | GitHub OAuth 내장 Provider, 세션 관리 자동화 |
| ORM | Prisma | 5+ | 타입 안전 DB 접근, 마이그레이션 관리 |
| Database | PostgreSQL | 15+ | 관계형 데이터 모델, Vercel Postgres 호환 |
| AI Engine | Claude API (Anthropic) | claude-3-5-sonnet | 스펙 문서 vs 코드 준수 여부 분석 |
| File Upload | Next.js Route Handler + FormData | - | 별도 라이브러리 없이 .md 파일 처리 |
| PDF Export | jsPDF | 2+ | 클라이언트 사이드 PDF 생성 |
| Deployment | Vercel | - | Next.js 최적화 배포 환경, Serverless Functions |

---

## 2. 프로젝트 구조

```
src/
├── app/
│   ├── layout.tsx                    # 루트 레이아웃, 세션 Provider 래핑
│   ├── page.tsx                      # 랜딩 페이지 (로그인 유도)
│   ├── globals.css                   # 글로벌 스타일
│   ├── auth/
│   │   └── [...nextauth]/
│   │       └── route.ts              # NextAuth.js 핸들러
│   ├── dashboard/
│   │   ├── page.tsx                  # 저장소 목록 대시보드
│   │   └── [repoId]/
│   │       ├── page.tsx              # 개별 저장소 검증 대시보드
│   │       └── result/
│   │           └── page.tsx          # 검증 결과 상세 페이지
│   └── api/
│       ├── auth/
│       │   └── [...nextauth]/
│       │       └── route.ts          # NextAuth route handler
│       ├── repositories/
│       │   └── route.ts              # GET: GitHub 저장소 목록 조회
│       ├── specs/
│       │   ├── route.ts              # POST: 스펙 문서 업로드
│       │   └── [specId]/
│       │       └── route.ts          # GET/DELETE: 스펙 문서 조회/삭제
│       ├── validations/
│       │   ├── route.ts              # POST: 검증 시작, GET: 검증 목록
│       │   └── [validationId]/
│       │       └── route.ts          # GET: 검증 결과 조회
│       └── export/
│           └── [validationId]/
│               └── route.ts          # GET: PDF/JSON 내보내기
├── components/
│   ├── auth/
│   │   ├── LoginButton.tsx           # GitHub OAuth 로그인 버튼
│   │   └── SessionGuard.tsx          # 인증 상태 가드 컴포넌트
│   ├── repositories/
│   │   ├── RepositoryList.tsx        # 저장소 목록 표시
│   │   └── RepositoryCard.tsx        # 개별 저장소 카드
│   ├── specs/
│   │   ├── SpecUploader.tsx          # 스펙 문서 업로드 UI
│   │   ├── SpecStatusBadge.tsx       # 등록됨/미등록 상태 배지
│   │   └── SpecPathInput.tsx         # 저장소 경로 지정 입력
│   ├── dashboard/
│   │   ├── ComplianceDashboard.tsx   # 검증 결과 대시보드 메인
│   │   ├── ComplianceGauge.tsx       # 준수율 게이지 차트
│   │   ├── ComplianceItemList.tsx    # 항목별 준수/미준수/확인불가 목록
│   │   ├── ComplianceItemCard.tsx    # 개별 항목 카드 (클릭 시 비교 뷰)
│   │   ├── SpecCodeComparison.tsx    # 스펙 원문 vs 실제 코드 비교
│   │   └── ValidationTrigger.tsx     # "검증 시작" 버튼 + 진행 상태
│   ├── export/
│   │   └── ExportMenu.tsx            # PDF/JSON 내보내기 메뉴
│   └── ui/                           # shadcn/ui 컴포넌트 (자동 생성)
│       ├── button.tsx
│       ├── card.tsx
│       ├── badge.tsx
│       ├── progress.tsx
│       └── dialog.tsx
├── hooks/
│   ├── useRepositories.ts            # 저장소 목록 fetch 훅
│   ├── useSpecUpload.ts              # 스펙 문서 업로드 훅
│   ├── useValidation.ts              # 검증 실행 및 상태 폴링 훅
│   └── useExport.ts                  # PDF/JSON 내보내기 훅
├── lib/
│   ├── auth.ts                       # NextAuth.js 설정
│   ├── prisma.ts                     # Prisma 클라이언트 싱글턴
│   ├── github.ts                     # GitHub API 호출 유틸리티
│   ├── claude.ts                     # Claude API 호출 유틸리티
│   ├── validator.ts                  # SDD 검증 오케스트레이터
│   └── export.ts                     # PDF/JSON 생성 유틸리티
└── types/
    ├── repository.ts                 # Repository 관련 타입
    ├── spec.ts                       # 스펙 문서 관련 타입
    ├── validation.ts                 # 검증 결과 관련 타입
    └── next-auth.d.ts               # NextAuth 세션 타입 확장
```

---

## 3. 구현 명세

### 기능 1: GitHub OAuth 로그인 및 저장소 선택 → 구현 명세

> PRD 매핑: 기능 1 - GitHub OAuth로 로그인하고 검증할 저장소를 선택한다

**파일**: `src/app/page.tsx`, `src/components/auth/LoginButton.tsx`, `src/components/repositories/RepositoryList.tsx`, `src/lib/auth.ts`

**타입 인터페이스**:
```typescript
// src/types/repository.ts

interface GitHubRepository {
  id: number;
  name: string;
  fullName: string;         // "owner/repo" 형식
  private: boolean;
  description: string | null;
  defaultBranch: string;
  updatedAt: string;
  htmlUrl: string;
}

interface RepositoryListProps {
  repositories: GitHubRepository[];
  isLoading: boolean;
  onSelect: (repo: GitHubRepository) => void;
}

interface RepositoryCardProps {
  repository: GitHubRepository;
  onSelect: (repo: GitHubRepository) => void;
}
```

**NextAuth.js 설정**:
```typescript
// src/lib/auth.ts

import { NextAuthOptions } from "next-auth";
import GitHubProvider from "next-auth/providers/github";

export const authOptions: NextAuthOptions = {
  providers: [
    GitHubProvider({
      clientId: process.env.GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!,
      authorization: {
        params: { scope: "read:user repo" },  // read-only
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 24 * 60 * 60,  // 24시간 자동 만료
  },
  callbacks: {
    async jwt({ token, account }) {
      if (account) {
        token.accessToken = account.access_token;
      }
      return token;
    },
    async session({ session, token }) {
      session.accessToken = token.accessToken as string;
      return session;
    },
  },
};
```

**핵심 함수**:
```typescript
// src/lib/github.ts

async function fetchUserRepositories(accessToken: string): Promise<GitHubRepository[]>
// GitHub API /user/repos 호출, public + private 저장소 반환
// 정렬: updated_at DESC, 페이지당 100개

async function fetchRepositoryContents(
  accessToken: string,
  owner: string,
  repo: string,
  path: string
): Promise<GitHubFileContent[]>
// 특정 경로의 파일 목록/내용 조회

async function fetchFileContent(
  accessToken: string,
  owner: string,
  repo: string,
  filePath: string
): Promise<string>
// 단일 파일 내용 base64 디코딩 후 반환
```

```typescript
// src/hooks/useRepositories.ts

function useRepositories(): {
  repositories: GitHubRepository[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}
// GET /api/repositories 호출, useEffect 기반 fetch
```

**수용 기준 매핑**:
| PRD 수용 기준 | 구현 방법 |
|--------------|-----------|
| GitHub OAuth 인증 (read-only 권한) | NextAuth.js GitHubProvider, scope: "read:user repo" |
| 로그인 후 저장소 목록 표시 (3초 이내) | /api/repositories에서 GitHub API 병렬 호출, Skeleton UI로 즉시 렌더 |
| 저장소 선택으로 검증 화면 이동 | RepositoryCard onSelect → router.push('/dashboard/[repoId]') |
| 세션 24시간 자동 만료 | NextAuthOptions.session.maxAge = 86400 |

---

### 기능 2: SDD 스펙 문서 업로드 및 연결 → 구현 명세

> PRD 매핑: 기능 2 - PRD.md, TECH_SPEC.md를 업로드하거나 저장소 경로로 연결한다

**파일**: `src/components/specs/SpecUploader.tsx`, `src/components/specs/SpecPathInput.tsx`, `src/components/specs/SpecStatusBadge.tsx`, `src/app/api/specs/route.ts`

**타입 인터페이스**:
```typescript
// src/types/spec.ts

type SpecType = "PRD" | "TECH_SPEC";
type SpecSource = "upload" | "repo_path";
type SpecStatus = "registered" | "unregistered";

interface SpecDocument {
  id: string;
  userId: string;
  repositoryId: string;
  specType: SpecType;
  source: SpecSource;
  fileName: string;
  content: string;          // 파싱된 마크다운 텍스트
  fileSizeBytes: number;
  repoPath: string | null;  // 저장소 경로 지정 시
  createdAt: Date;
  updatedAt: Date;
}

interface SpecUploaderProps {
  repositoryId: string;
  specType: SpecType;
  currentSpec: SpecDocument | null;
  onSuccess: (spec: SpecDocument) => void;
}

interface SpecStatusBadgeProps {
  status: SpecStatus;
  specType: SpecType;
}

interface SpecPathInputProps {
  repositoryFullName: string;  // "owner/repo"
  specType: SpecType;
  onConfirm: (path: string) => void;
}
```

**핵심 함수**:
```typescript
// src/hooks/useSpecUpload.ts

function useSpecUpload(): {
  uploadFile: (file: File, repositoryId: string, specType: SpecType) => Promise<SpecDocument>;
  linkRepoPath: (path: string, repositoryId: string, specType: SpecType) => Promise<SpecDocument>;
  isUploading: boolean;
  error: string | null;
}
```

```typescript
// src/app/api/specs/route.ts (Route Handler)

// POST /api/specs
// Content-Type: multipart/form-data
async function POST(request: Request): Promise<Response>
// 1. FormData에서 file, repositoryId, specType 추출
// 2. 파일명 확장자 .md 검증
// 3. 파일 크기 1MB(1,048,576 bytes) 초과 시 400 반환
// 4. 텍스트 content 추출 후 DB 저장
// 5. 생성된 SpecDocument 반환
```

**수용 기준 매핑**:
| PRD 수용 기준 | 구현 방법 |
|--------------|-----------|
| PRD.md, TECH_SPEC.md 파일 직접 업로드 | SpecUploader: input[type=file] + FormData POST /api/specs |
| 저장소 경로 지정 | SpecPathInput: 경로 입력 → GitHub API로 파일 내용 fetch 후 저장 |
| .md 파일만 허용 | API: file.name.endsWith('.md') 검증, 미통과 시 400 반환 |
| 1MB 제한 | API: file.size > 1_048_576 시 400 에러 반환 |
| 등록 상태 표시 | SpecStatusBadge: spec !== null → "등록됨"(green), null → "미등록"(gray) |

---

### 기능 3: SDD 준수 여부 검증 및 대시보드 시각화 → 구현 명세

> PRD 매핑: 기능 3 - 검증을 실행하고 준수율과 미준수 항목을 시각화한다

**파일**: `src/components/dashboard/ComplianceDashboard.tsx`, `src/components/dashboard/ComplianceGauge.tsx`, `src/components/dashboard/ComplianceItemList.tsx`, `src/components/dashboard/SpecCodeComparison.tsx`, `src/components/dashboard/ValidationTrigger.tsx`, `src/lib/validator.ts`, `src/lib/claude.ts`, `src/app/api/validations/route.ts`

**타입 인터페이스**:
```typescript
// src/types/validation.ts

type ValidationStatus = "pending" | "running" | "completed" | "failed";
type ItemStatus = "compliant" | "non_compliant" | "unverifiable";

interface ValidationResult {
  id: string;
  userId: string;
  repositoryId: string;
  prdSpecId: string | null;
  techSpecId: string | null;
  status: ValidationStatus;
  complianceRate: number;        // 0~100
  totalItems: number;
  compliantCount: number;
  nonCompliantCount: number;
  unverifiableCount: number;
  items: ValidationItem[];
  startedAt: Date;
  completedAt: Date | null;
  expiresAt: Date;               // 30일 후 자동 삭제
}

interface ValidationItem {
  id: string;
  validationId: string;
  specType: SpecType;
  specSection: string;           // 스펙 문서의 섹션명
  specContent: string;           // 스펙 원문 텍스트
  status: ItemStatus;
  relatedFilePath: string | null; // 관련 코드 파일 경로
  relatedCodeSnippet: string | null; // 관련 코드 스니펫
  reasoning: string;             // Claude API 판단 근거
}

interface ComplianceDashboardProps {
  validationResult: ValidationResult;
  onExport: (format: "pdf" | "json") => void;
}

interface ComplianceGaugeProps {
  rate: number;          // 0~100
  size?: "sm" | "md" | "lg";
}

interface ComplianceItemListProps {
  items: ValidationItem[];
  filter: ItemStatus | "all";
  onItemClick: (item: ValidationItem) => void;
}

interface SpecCodeComparisonProps {
  specContent: string;
  codeSnippet: string | null;
  filePath: string | null;
  reasoning: string;
  status: ItemStatus;
}

interface ValidationTriggerProps {
  repositoryId: string;
  hasRequiredSpecs: boolean;     // PRD.md 또는 TECH_SPEC.md 최소 1개
  onValidationStart: (validationId: string) => void;
}
```

**핵심 함수**:
```typescript
// src/lib/claude.ts

interface ClaudeValidationRequest {
  specContent: string;
  specType: SpecType;
  repositoryFiles: { path: string; content: string }[];
}

interface ClaudeValidationResponse {
  items: {
    specSection: string;
    specContent: string;
    status: ItemStatus;
    relatedFilePath: string | null;
    relatedCodeSnippet: string | null;
    reasoning: string;
  }[];
}

async function analyzeSpecCompliance(
  request: ClaudeValidationRequest
): Promise<ClaudeValidationResponse>
// Claude API claude-3-5-sonnet 호출
// system prompt: SDD 검증 전문가 역할 정의
// user message: 스펙 문서 + 코드 파일 목록 전달
// 응답: JSON 구조화 출력
```

```typescript
// src/lib/validator.ts

async function runValidation(
  validationId: string,
  repositoryFullName: string,
  accessToken: string,
  specs: SpecDocument[]
): Promise<void>
// 1. GitHub API로 저장소 파일 트리 fetch (기본 브랜치)
// 2. 주요 파일 내용 fetch (src/, app/, lib/ 디렉토리 우선)
// 3. 각 스펙 문서에 대해 analyzeSpecCompliance 호출
// 4. 결과 집계 후 DB validations 테이블 업데이트
// 5. complianceRate = (compliantCount / (totalItems - unverifiableCount)) * 100
```

```typescript
// src/hooks/useValidation.ts

function useValidation(repositoryId: string): {
  startValidation: () => Promise<string>;  // validationId 반환
  currentValidation: ValidationResult | null;
  isPolling: boolean;
  monthlyUsageCount: number;              // 월 10회 제한 표시
}
// POST /api/validations 호출 후 status가 completed/failed 될 때까지 3초 간격 폴링
```

**수용 기준 매핑**:
| PRD 수용 기준 | 구현 방법 |
|--------------|-----------|
| "검증 시작" 버튼으로 검증 실행 | ValidationTrigger → POST /api/validations → 백그라운드 runValidation() |
| 5분 이내 완료 | Vercel Serverless timeout 300초 설정, 파일 fetch 병렬 처리 |
| 전체 준수율 수치 + 게이지 | ComplianceGauge: SVG 원형 게이지, 중앙에 숫자 표시 |
| 항목별 준수/미준수/확인불가 분류 | ComplianceItemList: filter 탭(전체/준수/미준수/확인불가) |
| 미준수 항목 클릭 시 스펙 vs 코드 비교 | ComplianceItemCard onClick → Dialog → SpecCodeComparison |
| PDF/JSON 내보내기 | ExportMenu → GET /api/export/[validationId]?format=pdf|json |
| 월 10회 검증 제한 | validations 테이블 월별 count 쿼리, 초과 시 429 반환 |
| 검증 결과 30일 보관 | ValidationResult.expiresAt = createdAt + 30일, cron job으로 삭제 |
| 대시보드 로딩 2초 이내 | 검증 결과 DB 조회 (Claude API 재호출 없음), 정적 렌더링 활용 |

---

## 4. 데이터베이스 스키마 (Prisma)

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id            String         @id @default(cuid())
  githubId      String         @unique
  login         String
  name          String?
  email         String?
  avatarUrl     String?
  createdAt     DateTime       @default(now())
  updatedAt     DateTime       @updatedAt

  specs         SpecDocument[]
  validations   Validation[]
}

model SpecDocument {
  id             String      @id @default(cuid())
  userId         String
  repositoryId   String      // GitHub repo fullName (owner/repo)
  specType       SpecType
  source         SpecSource
  fileName       String
  content        String      @db.Text
  fileSizeBytes  Int
  repoPath       String?
  createdAt      DateTime    @default(now())
  updatedAt      DateTime    @updatedAt

  user                 User         @relation(fields: [userId], references: [id])
  validationsAsPrd     Validation[] @relation("PrdSpec")
  validationsAsTech    Validation[] @relation("TechSpec")

  @@unique([userId, repositoryId, specType])
  @@index([userId, repositoryId])
}

model Validation {
  id                 String           @id @default(cuid())
  userId             String
  repositoryId       String
  prdSpecId          String?
  techSpecId         String?
  status             ValidationStatus @default(PENDING)
  complianceRate     Float?
  totalItems         Int              @default(0)
  compliantCount     Int              @default(0)
  nonCompliantCount  Int              @default(0)
  unverifiableCount  Int              @default(0)
  startedAt          DateTime         @default(now())
  completedAt        DateTime?
  expiresAt          DateTime         // startedAt + 30일

  user               User             @relation(fields: [userId], references: [id])
  prdSpec            SpecDocument?    @relation("PrdSpec", fields: [prdSpecId], references: [id])
  techSpec           SpecDocument?    @relation("TechSpec", fields: [techSpecId], references: [id])
  items              ValidationItem[]

  @@index([userId, repositoryId])
  @@index([expiresAt])
}

model ValidationItem {
  id                  String      @id @default(cuid())
  validationId        String
  specType            SpecType
  specSection         String
  specContent         String      @db.Text
  status              ItemStatus
  relatedFilePath     String?
  relatedCodeSnippet  String?     @db.Text
  reasoning           String      @db.Text

  validation          Validation  @relation(fields: [validationId], references: [id], onDelete: Cascade)

  @@index([validationId, status])
}

enum SpecType {
  PRD
  TECH_SPEC
}

enum SpecSource {
  UPLOAD
  REPO_PATH
}

enum ValidationStatus {
  PENDING
  RUNNING
  COMPLETED
  FAILED
}

enum ItemStatus {
  COMPLIANT
  NON_COMPLIANT
  UNVERIFIABLE
}
```

---

## 5. API 명세

| Method | Endpoint | 설명 | Request | Response |
|--------|----------|------|---------|----------|
| GET | /api/repositories | GitHub 저장소 목록 조회 | - (세션 토큰) | `GitHubRepository[]` |
| POST | /api/specs | 스펙 문서 업로드 | `FormData { file, repositoryId, specType }` | `SpecDocument` |
| GET | /api/specs?repositoryId= | 저장소의 스펙 목록 | Query: repositoryId | `SpecDocument[]` |
| DELETE | /api/specs/[specId] | 스펙 문서 삭제 | - | `{ success: true }` |
| POST | /api/validations | 검증 시작 | `{ repositoryId: string }` | `{ validationId: string }` |
| GET | /api/validations/[validationId] | 검증 결과 조회 | - | `ValidationResult` |
| GET | /api/validations?repositoryId= | 저장소 검증 이력 | Query: repositoryId | `ValidationResult[]` |
| GET | /api/export/[validationId] | 결과 내보내기 | Query: `format=pdf\|json` | `Blob (PDF)` 또는 `JSON` |

**에러 응답 형식**:
```typescript
interface ApiError {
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
```

**주요 상태 코드**:
- `401` UNAUTHORIZED: 세션 없음 또는 만료
- `400` BAD_REQUEST: 파일 크기 초과, 잘못된 파일 형식
- `404` NOT_FOUND: 리소스 없음
- `429` TOO_MANY_REQUESTS: 월 10회 검증 제한 초과

---

## 6. Claude API 검증 로직

```typescript
// src/lib/claude.ts - 시스템 프롬프트

const SYSTEM_PROMPT = `
당신은 SDD(Spec-Driven Development) 준수 검증 전문가입니다.
주어진 스펙 문서(PRD.md 또는 TECH_SPEC.md)의 각 요구사항이
실제 코드에서 구현되었는지 분석합니다.

각 스펙 항목에 대해 다음 중 하나로 분류하세요:
- COMPLIANT: 코드에서 해당 스펙이 명확히 구현됨
- NON_COMPLIANT: 코드에서 해당 스펙이 미구현되거나 다르게 구현됨
- UNVERIFIABLE: 코드만으로 준수 여부를 판단할 수 없음

응답은 반드시 JSON 형식으로만 반환하세요.
`;

// 호출 방식: anthropic.messages.create, model: "claude-3-5-sonnet-20241022"
// 입력 토큰 제한: 스펙 문서 + 코드 파일 합산 최대 180,000 토큰
// 코드 파일 우선순위: src/, app/, lib/ 디렉토리 내 .ts, .tsx, .js, .py 파일
// max_tokens: 8096 (구조화된 JSON 응답)
```

---

## 7. 환경 변수

```bash
# .env.local

# NextAuth.js
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=<random-secret>

# GitHub OAuth App
GITHUB_CLIENT_ID=<github-oauth-app-id>
GITHUB_CLIENT_SECRET=<github-oauth-app-secret>

# Database
DATABASE_URL=postgresql://user:password@host:5432/sdd_dashboard

# Claude API
ANTHROPIC_API_KEY=<anthropic-api-key>
```

---

## 8. 검증 매트릭스

| PRD 기능 | TECH_SPEC 구현 | 파일 | 테스트 기준 |
|----------|---------------|------|------------|
| GitHub OAuth 인증 (read-only) | NextAuth GitHubProvider + scope 설정 | `src/lib/auth.ts` | GitHub 로그인 후 accessToken 세션 저장 확인 |
| 저장소 목록 3초 이내 표시 | /api/repositories + Skeleton UI | `src/app/api/repositories/route.ts`, `src/components/repositories/RepositoryList.tsx` | Network 탭에서 응답 시간 3초 이내 확인 |
| 저장소 선택으로 검증 화면 이동 | RepositoryCard onSelect + router.push | `src/components/repositories/RepositoryCard.tsx` | 클릭 시 /dashboard/[repoId] 라우팅 확인 |
| 세션 24시간 자동 만료 | NextAuth maxAge: 86400 | `src/lib/auth.ts` | 만료 후 /api/* 호출 시 401 반환 확인 |
| PRD.md 파일 업로드 | POST /api/specs + FormData 처리 | `src/app/api/specs/route.ts` | .md 파일 정상 업로드, .pdf 파일 거절 확인 |
| TECH_SPEC.md 저장소 경로 지정 | SpecPathInput + GitHub API 파일 fetch | `src/components/specs/SpecPathInput.tsx`, `src/lib/github.ts` | 유효한 경로 입력 시 파일 내용 fetch 확인 |
| .md 파일만 허용 + 1MB 제한 | API 유효성 검사 | `src/app/api/specs/route.ts` | 1.1MB 파일, .txt 파일 업로드 시 400 에러 확인 |
| 등록 상태 표시 | SpecStatusBadge | `src/components/specs/SpecStatusBadge.tsx` | spec 존재 시 green "등록됨", 없을 때 gray "미등록" 확인 |
| 검증 시작 버튼 + 5분 이내 완료 | ValidationTrigger + runValidation() | `src/components/dashboard/ValidationTrigger.tsx`, `src/lib/validator.ts` | 검증 시작 후 300초 이내 COMPLETED 상태 전환 확인 |
| 전체 준수율 수치 + 게이지 | ComplianceGauge (SVG 원형) | `src/components/dashboard/ComplianceGauge.tsx` | 0%, 50%, 100% 각 케이스 렌더링 확인 |
| 항목별 준수/미준수/확인불가 분류 | ComplianceItemList + filter 탭 | `src/components/dashboard/ComplianceItemList.tsx` | 필터 탭 클릭 시 해당 status 항목만 표시 확인 |
| 미준수 항목 클릭 시 비교 뷰 | SpecCodeComparison Dialog | `src/components/dashboard/SpecCodeComparison.tsx` | 미준수 항목 클릭 시 스펙 원문 + 코드 스니펫 표시 확인 |
| PDF/JSON 내보내기 | ExportMenu + /api/export | `src/components/export/ExportMenu.tsx`, `src/app/api/export/[validationId]/route.ts` | 각 포맷 다운로드 파일 내용 정합성 확인 |
| 월 10회 검증 제한 | DB count 쿼리 + 429 응답 | `src/app/api/validations/route.ts` | 11번째 검증 시도 시 429 에러 확인 |
| 검증 결과 30일 보관 | expiresAt 필드 + cron 삭제 | `prisma/schema.prisma` | expiresAt 이후 GET 시 404 반환 확인 |
| 반응형 1280px+ / 768px+ | Tailwind 반응형 클래스 | 모든 레이아웃 컴포넌트 | 각 브레이크포인트에서 레이아웃 깨짐 없음 확인 |

---

> 작성일: 2026-04-09
> 대상 PRD: SDD Compliance Dashboard
> PRD 기능 3개 매핑 완료 (기능 1 GitHub OAuth + 저장소 선택, 기능 2 스펙 업로드, 기능 3 검증 및 대시보드)
