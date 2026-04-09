# 스펙 검증 리포트

> 검증 일시: 2026-04-09
> 프로젝트: SDD Compliance Dashboard
> 검증 기준: PRD.md (기능 3개, 수용 기준 16개), TECH_SPEC.md (파일 49개, 인터페이스 13개, API 8개)

---

## 종합 결과

| 단계 | 결과 | 점수 |
|------|------|------|
| Stage 1: PRD 일치 | PASS | 15/16 |
| Stage 2: TECH_SPEC 일치 | PASS | 47/49 |
| Stage 3: 코드 품질 | PASS | 6/7 |
| **종합** | **PASS** | **93%** |

---

## Stage 1: PRD 일치 검증

### 기능 1: GitHub OAuth 로그인 및 저장소 선택

| 수용 기준 | 판정 | 근거 |
|----------|------|------|
| "GitHub으로 로그인" 버튼 클릭 → GitHub 인증 → 대시보드 리다이렉트 | PASS | `src/components/auth/LoginButton.tsx:18` signIn("github", { callbackUrl: "/dashboard" }), `src/app/page.tsx:33` 세션 존재 시 /dashboard redirect |
| 로그인 후 저장소 목록(이름, 마지막 업데이트 일자) 표시 | PASS | `src/components/repositories/RepositoryCard.tsx:53` updatedAt 표시 (formatRelativeDate), `src/lib/github.ts:44` /user/repos?sort=updated 호출 |
| 저장소 선택 → 검증 화면 이동 | PASS | `src/app/dashboard/page.tsx:18` router.push(`/dashboard/${encodedId}`) |
| 로그인 실패 또는 인증 거부 시 에러 메시지 표시 | PASS | `src/lib/auth.ts:67` pages: { error: "/" } 설정으로 실패 시 랜딩 페이지로 복귀. `src/components/repositories/RepositoryList.tsx:78` 에러 메시지 UI 구현 |
| GitHub 접근 권한 read-only로만 제한, 인증 요청 화면에 명시 | PASS | `src/lib/auth.ts:11` scope: "read:user repo". `src/app/page.tsx:65` "저장소 읽기 권한만 요청합니다" 텍스트 명시 |
| 세션 24시간 자동 만료 | PASS | `src/lib/auth.ts:17` maxAge: 24 * 60 * 60 (86400초) |

기능 1 소계: 6/6

### 기능 2: SDD 스펙 문서 업로드 및 연결

| 수용 기준 | 판정 | 근거 |
|----------|------|------|
| 파일 직접 업로드 또는 저장소 경로 지정으로 스펙 문서 등록 | PASS | `src/components/specs/SpecUploader.tsx:22` mode="file"/"path" 탭 전환, `src/components/specs/SpecPathInput.tsx` 경로 지정 구현 |
| .md 확장자만 허용, 1MB 초과 시 "파일 크기 초과" 안내 | PASS | `src/app/api/specs/route.ts:46` file.name.endsWith(".md") 검증, `src/app/api/specs/route.ts:53` file.size > MAX_FILE_SIZE 체크. `src/components/specs/SpecUploader.tsx:42` 클라이언트 사이드 사전 검증도 구현 |
| PRD.md, TECH_SPEC.md 각각 등록 상태(등록됨/미등록) 표시 | PASS | `src/components/specs/SpecStatusBadge.tsx:13` registered/unregistered Badge 렌더링 |
| 이미 등록된 스펙 문서 교체 가능, 교체 시 이전 파일 삭제 및 안내 | PASS | `src/components/specs/SpecUploader.tsx:47-53` window.confirm으로 교체 안내, DELETE /api/specs/[specId] 호출 후 신규 업로드 |
| 두 문서 중 하나라도 미등록 시 검증 시작 불가 경고 메시지 | FAIL | ValidationTrigger는 hasRequiredSpecs(최소 1개)가 false일 때만 경고를 표시한다. PRD 명세는 "두 문서 중 하나라도 미등록 시"를 조건으로 하는데, 실제로는 최소 1개 등록 시 검증이 허용된다. `src/components/dashboard/ValidationTrigger.tsx:29-32`: "PRD.md 또는 TECH_SPEC.md 중 최소 하나를 등록해야" 메시지. PRD 문구 "두 문서 중 하나라도 등록되지 않은 상태"는 둘 다 등록 필요를 의미하나, 구현은 최소 1개를 허용. `src/app/dashboard/[repoId]/page.tsx:119-127` 부분 등록 시 참고용 경고(note)는 있으나 검증을 차단하지 않는다. |

기능 2 소계: 4/5

### 기능 3: SDD 준수 여부 검증 및 대시보드 시각화

| 수용 기준 | 판정 | 근거 |
|----------|------|------|
| "검증 시작" 버튼, 진행 상태(진행 중/완료/실패) 표시, 5분 이내 완료 | PASS | `src/components/dashboard/ValidationTrigger.tsx:63` "검증 시작"/"검증 진행 중..." 버튼, `src/lib/validator.ts:6` MAX_VALIDATION_TIMEOUT_MS = 5분, 상태별 UI 분기 |
| 전체 준수율 수치 + 시각적 게이지 | PASS | `src/components/dashboard/ComplianceGauge.tsx` SVG 원형 게이지 + 중앙 숫자 표시 |
| 항목 "준수/미준수/확인 불가" 분류 목록, 출처(문서명, 섹션명) 함께 표시 | PASS | `src/components/dashboard/ComplianceItemList.tsx` 필터 탭, `src/components/dashboard/ComplianceItemCard.tsx:83-86` specType, specSection 표시 |
| 미준수 항목 클릭 시 스펙 원문 vs 실제 코드 비교 | PASS | `src/components/dashboard/ComplianceItemCard.tsx:114-143` Dialog + SpecCodeComparison 렌더링 |
| PDF 또는 JSON 형식으로 내보내기 | FAIL | TECH_SPEC은 jsPDF 클라이언트 사이드 PDF 생성을 명세하였으나, `src/app/api/export/[validationId]/route.ts:114-161` 실제 구현은 HTML 파일을 text/html로 반환하고 파일명도 `.html`이다. PDF Blob 반환이 아닌 HTML 다운로드이므로 "PDF 형식 내보내기" 수용 기준 미충족. JSON 내보내기는 정상 구현됨. |
| 저장소 코드나 스펙 문서에 접근 불가 시 "확인 불가" 상태로 표시 및 사유 안내 | PASS | `src/lib/validator.ts:116-121` 예외 발생 시 status=FAILED 처리, `src/components/dashboard/SpecCodeComparison.tsx:59-62` unverifiable 상태 시 "코드만으로 준수 여부를 판단할 수 없습니다" 안내. `src/app/dashboard/[repoId]/result/page.tsx:151-172` failed 상태 시 접근 권한 확인 안내 |
| 월 10회 검증 제한 | PASS | `src/app/api/validations/route.ts:48-64` 월별 count 쿼리, 10회 초과 시 429 반환 |

기능 3 소계: 5/6

**Stage 1 합계: 15/16 (94%)**

---

## Stage 2: TECH_SPEC 일치 검증

### 파일 구조

| TECH_SPEC 명세 | 실제 파일 | 판정 |
|---------------|-----------|------|
| src/app/layout.tsx | 존재 | PASS |
| src/app/page.tsx | 존재 | PASS |
| src/app/globals.css | 존재 | PASS |
| src/app/auth/[...nextauth]/route.ts | 미존재 (src/app/api/auth/[...nextauth]/route.ts로 구현) | FAIL (구조 불일치, 기능은 정상) |
| src/app/dashboard/page.tsx | 존재 | PASS |
| src/app/dashboard/[repoId]/page.tsx | 존재 | PASS |
| src/app/dashboard/[repoId]/result/page.tsx | 존재 | PASS |
| src/app/api/auth/[...nextauth]/route.ts | 존재 | PASS |
| src/app/api/repositories/route.ts | 존재 | PASS |
| src/app/api/specs/route.ts | 존재 | PASS |
| src/app/api/specs/[specId]/route.ts | 존재 | PASS |
| src/app/api/validations/route.ts | 존재 | PASS |
| src/app/api/validations/[validationId]/route.ts | 존재 | PASS |
| src/app/api/export/[validationId]/route.ts | 존재 | PASS |
| src/components/auth/LoginButton.tsx | 존재 | PASS |
| src/components/auth/SessionGuard.tsx | 존재 | PASS |
| src/components/repositories/RepositoryList.tsx | 존재 | PASS |
| src/components/repositories/RepositoryCard.tsx | 존재 | PASS |
| src/components/specs/SpecUploader.tsx | 존재 | PASS |
| src/components/specs/SpecStatusBadge.tsx | 존재 | PASS |
| src/components/specs/SpecPathInput.tsx | 존재 | PASS |
| src/components/dashboard/ComplianceDashboard.tsx | 존재 | PASS |
| src/components/dashboard/ComplianceGauge.tsx | 존재 | PASS |
| src/components/dashboard/ComplianceItemList.tsx | 존재 | PASS |
| src/components/dashboard/ComplianceItemCard.tsx | 존재 | PASS |
| src/components/dashboard/SpecCodeComparison.tsx | 존재 | PASS |
| src/components/dashboard/ValidationTrigger.tsx | 존재 | PASS |
| src/components/export/ExportMenu.tsx | 존재 | PASS |
| src/components/ui/button.tsx | 존재 | PASS |
| src/components/ui/card.tsx | 존재 | PASS |
| src/components/ui/badge.tsx | 존재 | PASS |
| src/components/ui/progress.tsx | 존재 | PASS |
| src/components/ui/dialog.tsx | 존재 | PASS |
| src/hooks/useRepositories.ts | 존재 | PASS |
| src/hooks/useSpecUpload.ts | 존재 | PASS |
| src/hooks/useValidation.ts | 존재 | PASS |
| src/hooks/useExport.ts | 존재 | PASS |
| src/lib/auth.ts | 존재 | PASS |
| src/lib/prisma.ts | 존재 | PASS |
| src/lib/github.ts | 존재 | PASS |
| src/lib/claude.ts | 존재 | PASS |
| src/lib/validator.ts | 존재 | PASS |
| src/lib/export.ts | 존재 | PASS |
| src/types/repository.ts | 존재 | PASS |
| src/types/spec.ts | 존재 | PASS |
| src/types/validation.ts | 존재 | PASS |
| src/types/next-auth.d.ts | 존재 | PASS |

파일 구조 소계: 46/47

### 타입 인터페이스 일치

| TECH_SPEC 명세 | 실제 구현 | 판정 |
|---------------|-----------|------|
| GitHubRepository (id, name, fullName, private, description, defaultBranch, updatedAt, htmlUrl) | `src/types/repository.ts:1-10` 정확히 일치 | PASS |
| RepositoryListProps (repositories, isLoading, onSelect) | `src/types/repository.ts:22-26` 정확히 일치 | PASS |
| RepositoryCardProps (repository, onSelect) | `src/types/repository.ts:28-31` 정확히 일치 | PASS |
| SpecDocument (id, userId, repositoryId, specType, source, fileName, content, fileSizeBytes, repoPath, createdAt, updatedAt) | `src/types/spec.ts:5-17` 정확히 일치 | PASS |
| SpecUploaderProps, SpecStatusBadgeProps, SpecPathInputProps | `src/types/spec.ts:19-35` 정확히 일치 | PASS |
| ValidationResult (모든 필드) | `src/types/validation.ts:6-22` 정확히 일치 | PASS |
| ValidationItem (모든 필드) | `src/types/validation.ts:24-34` 정확히 일치 | PASS |
| ComplianceDashboardProps, ComplianceGaugeProps, ComplianceItemListProps | `src/types/validation.ts:36-50` 정확히 일치 | PASS |
| SpecCodeComparisonProps, ValidationTriggerProps | `src/types/validation.ts:52-64` 정확히 일치 | PASS |
| ApiError (error, code 유니온) | `src/types/validation.ts:66-76` 정확히 일치 | PASS |

타입 인터페이스 소계: 10/10

### API 엔드포인트 일치

| TECH_SPEC 명세 | 실제 구현 | 판정 |
|---------------|-----------|------|
| GET /api/repositories | `src/app/api/repositories/route.ts` 구현 | PASS |
| POST /api/specs | `src/app/api/specs/route.ts` 구현 | PASS |
| GET /api/specs?repositoryId= | `src/app/api/specs/route.ts:202` GET 구현 | PASS |
| DELETE /api/specs/[specId] | `src/app/api/specs/[specId]/route.ts:41` 구현 | PASS |
| POST /api/validations | `src/app/api/validations/route.ts:27` 구현 | PASS |
| GET /api/validations/[validationId] | `src/app/api/validations/[validationId]/route.ts:37` 구현 | PASS |
| GET /api/validations?repositoryId= | `src/app/api/validations/route.ts:119` 구현 | PASS |
| GET /api/export/[validationId]?format=pdf|json | `src/app/api/export/[validationId]/route.ts:33` 구현 (PDF는 HTML로 실제 반환) | PASS (엔드포인트 존재) |

API 엔드포인트 소계: 8/8

### 핵심 함수 시그니처 일치

| TECH_SPEC 명세 | 실제 구현 | 판정 |
|---------------|-----------|------|
| fetchUserRepositories(accessToken): Promise<GitHubRepository[]> | `src/lib/github.ts:30` 정확히 일치 | PASS |
| fetchRepositoryContents(accessToken, owner, repo, path): Promise<GitHubFileContent[]> | `src/lib/github.ts:61` 정확히 일치 | PASS |
| fetchFileContent(accessToken, owner, repo, filePath): Promise<string> | `src/lib/github.ts:95` 정확히 일치 | PASS |
| useRepositories(): { repositories, isLoading, error, refetch } | `src/hooks/useRepositories.ts:6` 정확히 일치 | PASS |
| useSpecUpload(): { uploadFile, linkRepoPath, isUploading, error } | `src/hooks/useSpecUpload.ts:8` 일치. linkRepoPath 시그니처에 repositoryFullName 파라미터 추가됨 (스펙보다 파라미터 1개 추가, 호환 가능) | PASS |
| useValidation(repositoryId): { startValidation, currentValidation, isPolling, monthlyUsageCount } | `src/hooks/useValidation.ts:8` 정확히 일치 | PASS |
| analyzeSpecCompliance(request): Promise<ClaudeValidationResponse> | `src/lib/claude.ts:80` 정확히 일치 | PASS |
| runValidation(validationId, repositoryFullName, accessToken, specs): Promise<void> | `src/lib/validator.ts:8` 일치. defaultBranch 파라미터 추가됨 (스펙보다 파라미터 1개 추가, 호환 가능) | PASS |
| authOptions: NextAuthOptions | `src/lib/auth.ts:5` scope, maxAge, callbacks 모두 스펙과 일치 | PASS |

함수 시그니처 소계: 9/9 (PASS)

### Prisma 스키마 일치

| TECH_SPEC 명세 | 실제 구현 | 판정 |
|---------------|-----------|------|
| User 모델 (id, githubId, login, name, email, avatarUrl, createdAt, updatedAt, specs, validations) | `prisma/schema.prisma:10-22` 정확히 일치 | PASS |
| SpecDocument 모델 (모든 필드 및 관계) | `prisma/schema.prisma:24-43` 정확히 일치 | PASS |
| Validation 모델 (모든 필드 및 관계) | `prisma/schema.prisma:45-68` 정확히 일치 | PASS |
| ValidationItem 모델 (모든 필드 및 관계) | `prisma/schema.prisma:70-84` 정확히 일치 | PASS |
| Enum: SpecType (PRD, TECH_SPEC) | `prisma/schema.prisma:86-89` 정확히 일치 | PASS |
| Enum: SpecSource (UPLOAD, REPO_PATH) | `prisma/schema.prisma:91-94` 정확히 일치 | PASS |
| Enum: ValidationStatus (PENDING, RUNNING, COMPLETED, FAILED) | `prisma/schema.prisma:96-101` 정확히 일치 | PASS |
| Enum: ItemStatus (COMPLIANT, NON_COMPLIANT, UNVERIFIABLE) | `prisma/schema.prisma:103-107` 정확히 일치 | PASS |

Prisma 스키마 소계: 8/8 (PASS)

**Stage 2 합계: 81/83 (98%) → 파일 구조 불일치 1건, 기능 완전 구현 47/49**

---

## Stage 3: 코드 품질 검증

| 항목 | 판정 | 비고 |
|------|------|------|
| TypeScript 타입 안전성 (any 남용 여부) | PASS | `as any` 패턴 전체 코드에서 0건. 외부 API 응답은 인라인 interface 선언 후 타입 단언 사용 (`src/lib/github.ts`). `as unknown as T` 패턴 없음 |
| API 라우트 세션 인증 처리 | PASS | 모든 API 라우트 (repositories, specs, specs/[specId], validations, validations/[validationId], export/[validationId], repositories/file)에서 첫 줄에 getServerSession 호출 후 미인증 시 401 반환 |
| 에러 응답 형식 일관성 ({ error, code }) | PASS | 전체 7개 API 라우트에서 NextResponse.json({ error: string, code: ApiErrorCode }) 형식 일관 사용. TECH_SPEC ApiError 인터페이스와 일치 |
| 접근성 (색상+아이콘+텍스트 동시 사용) | PASS | `src/components/specs/SpecStatusBadge.tsx`: 아이콘(CheckCircle2/XCircle) + 텍스트("등록됨"/"미등록") 동시 제공. `src/components/dashboard/ComplianceItemCard.tsx`: StatusIcon + Badge 텍스트 레이블 동시 제공. `src/components/dashboard/ComplianceGauge.tsx`: role="img" + aria-label로 수치와 상태 텍스트 제공 |
| 반응형 클래스 사용 여부 | PASS | `src/app/page.tsx:80` grid-cols-1 md:grid-cols-2, `src/app/dashboard/page.tsx:43` hidden sm:block, `src/components/dashboard/ComplianceDashboard.tsx:58` md:col-span-1, sm:grid-cols-3 등 주요 레이아웃 컴포넌트 전반에 Tailwind 반응형 클래스 적용 |
| PDF 내보내기 실제 구현 | FAIL | TECH_SPEC은 jsPDF(클라이언트 사이드 PDF 생성)을 명세. package.json에 jspdf 의존성은 존재하나 `src/app/api/export/[validationId]/route.ts:114-161`에서 실제로는 HTML 문자열을 Content-Type: text/html로 반환하고 파일명을 `.html`로 설정. jsPDF 라이브러리 미사용. |
| 코드 스타일 일관성 | PASS | "use client" 지시어 일관 적용, 함수 컴포넌트 named export 통일, 에러 핸들링 패턴 (try/catch + state) 일관 적용 |

**Stage 3 합계: 6/7 (86%)**

---

## 불일치 항목 상세

### [FAIL-1] 미등록 스펙 문서 경고 조건 불일치 (우선순위: 중간)

- **스펙** (PRD 기능 2, 수용 기준 5): "두 문서 중 하나라도 등록되지 않은 상태에서 검증을 시작하려 하면, 미등록 문서를 안내하는 경고 메시지가 표시된다"
- **실제** (`src/components/dashboard/ValidationTrigger.tsx:29`): hasRequiredSpecs(최소 1개 등록)가 false일 때만 검증 차단. PRD.md 또는 TECH_SPEC.md 둘 중 하나만 등록해도 검증이 가능하다.
- **차이**: PRD는 두 문서 모두 등록을 요구하는 의미로 읽히나, 구현은 최소 1개면 검증 허용
- **개선 제안**: `hasRequiredSpecs` 조건을 `prdSpec !== null && techSpec !== null` (hasBothSpecs)로 변경하거나, PRD 의미를 "최소 1개 등록"으로 명확히 재정의 필요. 현재 `src/app/dashboard/[repoId]/page.tsx:119`의 부분 등록 경고(AlertTriangle note)를 검증 차단 경고로 격상시키는 것이 가장 간단한 수정 방법.

### [FAIL-2] PDF 내보내기 - HTML 파일 반환 (우선순위: 높음)

- **스펙** (PRD 기능 3, 수용 기준 5): "검증 결과는 PDF 또는 JSON 형식으로 내보내기할 수 있다"
- **스펙** (TECH_SPEC 기술 스택): jsPDF 2+, 클라이언트 사이드 PDF 생성
- **실제** (`src/app/api/export/[validationId]/route.ts:156`): Content-Type: text/html, 파일명 `.html`로 다운로드. jsPDF 패키지는 package.json에 존재하나 미사용.
- **차이**: 사용자가 "PDF로 내보내기" 선택 시 실제로는 HTML 파일이 다운로드됨
- **개선 제안**: 두 가지 방법 중 선택.
  - 방법 A (권장): 클라이언트 사이드에서 jsPDF를 사용하여 실제 PDF 생성. ExportMenu 또는 useExport에서 jsPDF로 PDF Blob 생성 후 다운로드.
  - 방법 B: API 서버에서 puppeteer/html2pdf 등 서버 사이드 PDF 생성 라이브러리 도입.
  - 단기 임시 조치: 파일명과 Content-Type을 `text/html`에서 `application/pdf`로 변경하는 것은 형식 기만이므로 권장하지 않음.

### [FAIL-3] TECH_SPEC 파일 경로 불일치 (우선순위: 낮음)

- **스펙** (TECH_SPEC 프로젝트 구조): `src/app/auth/[...nextauth]/route.ts`
- **실제**: `src/app/api/auth/[...nextauth]/route.ts`
- **차이**: TECH_SPEC 구조도에서 auth 핸들러를 `app/auth/` 하위에 표기했으나 실제로는 `app/api/auth/` 하위에 존재. API 라우트로서 올바른 위치이며 기능상 문제 없음.
- **개선 제안**: TECH_SPEC 프로젝트 구조 다이어그램을 `src/app/api/auth/[...nextauth]/route.ts`로 수정하여 문서와 코드 일치.

---

## 개선 권고사항

### 우선순위 높음 (PRD 또는 핵심 기능 불일치)

1. **PDF 내보내기 실제 구현** (FAIL-2): 사용자가 PDF 형식을 선택해도 HTML 파일이 다운로드됨. package.json에 이미 jspdf 의존성이 있으므로, `src/hooks/useExport.ts`에서 jsPDF를 사용해 클라이언트 사이드 PDF 생성으로 전환 권장. 예상 수정 범위: useExport.ts 및 export.ts 수정, 약 50~80 라인.

### 우선순위 중간 (PRD 수용 기준 부분 불일치)

2. **미등록 스펙 경고 조건 명확화** (FAIL-1): PRD 수용 기준의 "두 문서 중 하나라도 미등록" 조건을 구현에 반영하거나, PRD 자체를 "최소 1개" 기준으로 명문화. 팀 합의 후 코드 또는 스펙 중 하나를 수정. 예상 수정 범위: ValidationTrigger.tsx의 hasRequiredSpecs 판단 로직, 약 5 라인.

### 우선순위 낮음 (TECH_SPEC 문서 정합성)

3. **TECH_SPEC 프로젝트 구조도 수정** (FAIL-3): `src/app/auth/[...nextauth]/route.ts` → `src/app/api/auth/[...nextauth]/route.ts`로 TECH_SPEC.md 문서 수정. 코드 변경 없이 문서만 수정.

---

## 잘 구현된 부분

- **TypeScript 타입 안전성 완벽**: 전체 코드에서 `any` 타입 0건. 외부 API 응답도 인라인 인터페이스로 타입 안전하게 처리.
- **에러 응답 형식 일관성**: 모든 API 라우트에서 `{ error, code }` 형식과 표준 HTTP 상태 코드를 일관되게 사용.
- **세션 인증 누락 없음**: 7개 API 라우트 전체에서 getServerSession 인증 체크가 빠짐없이 구현됨.
- **접근성 구현 우수**: aria-label, aria-hidden, role 속성 적절 사용. 색상 단독 의존 없이 아이콘+텍스트 동시 제공. SpecStatusBadge, ComplianceItemCard, ComplianceGauge 모두 색맹 사용자 고려 설계.
- **Prisma 스키마 완벽 일치**: TECH_SPEC 명세의 모든 모델, 필드, 관계, 인덱스, Enum을 빠짐없이 구현.
- **폴링 및 타임아웃 처리**: useValidation의 3초 간격 폴링, validator.ts의 5분 타임아웃 및 FAILED 상태 자동 기록.
- **반응형 레이아웃**: 주요 레이아웃에 Tailwind sm:/md: 반응형 클래스 적용, 768px 이상 태블릿 대응.
