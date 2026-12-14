# 시스템 아키텍처

## 전체 구조

AI SRE Platform은 하나의 Spring Boot 애플리케이션 안에서 도메인별 모듈을 분리한 모듈러 모놀리스 구조입니다. 운영 콘솔은 React SPA이며 REST API와 SSE로 백엔드에 연결됩니다.

```mermaid
flowchart TB
    subgraph Console["React 운영 콘솔"]
        DASH["Dashboard"]
        CLUSTER["Cluster / Resource Views"]
        ALERTUI["Alert Management"]
        ANALYSIS["AI Analysis"]
    end

    subgraph Backend["Spring Boot Backend"]
        AUTH["Auth / RBAC"]
        REGISTRY["Cluster Registry"]
        RESOURCE["Resource Query & Command"]
        ALERT["Alert Scanner"]
        AGENT["Diagnostic Agent"]
        RUNBOOK["Runbook RAG"]
        ACTION["HITL Action"]
        AUDIT["Audit History"]
    end

    Console --> AUTH
    AUTH --> RESOURCE
    AUTH --> ALERT
    AUTH --> AGENT
    RESOURCE --> REGISTRY
    ALERT --> REGISTRY
    AGENT --> REGISTRY
    AGENT --> RUNBOOK
    AGENT --> ACTION
    ACTION --> REGISTRY
    ACTION --> AUDIT

    REGISTRY --> KA["Kubernetes Cluster A"]
    REGISTRY --> KB["Kubernetes Cluster B"]
    REGISTRY --> KC["Kubernetes Cluster N"]
    Backend --> DB[("MariaDB")]
    AGENT --> GW["LLM Gateway"]
    GW --> LLM["Ollama (로컬)"]
    GW -.->|"관리자가 선택"| CLOUD["Claude / ChatGPT / Gemini"]
    RUNBOOK --> EMB["Embedding Model (Ollama)"]
```

## 멀티클러스터 경계

클러스터 등록정보는 ID, 표시 이름, kubeconfig 경로, context와 read-only 여부를 가집니다. 요청의 클러스터 ID를 컨텍스트에 설정하고, 리소스 서비스는 현재 컨텍스트의 Kubernetes Client를 사용합니다.

```text
HTTP request / scheduler task
        ↓
Cluster ID validation
        ↓
Request-scoped cluster context
        ↓
Cluster registry
        ↓
Cached Fabric8 Kubernetes Client
        ↓
Target Kubernetes API server
```

kubeconfig 인증정보는 애플리케이션 DB에 복사하지 않고 지정된 파일과 context를 참조합니다. 연결 실패 후에는 캐시된 client를 폐기해 VPN이나 터널 복구 이후 새 연결을 만들 수 있습니다.

## 장애 감지와 분석

Alert Scanner는 클러스터의 Pod, Node, Workload와 Job 상태를 주기적으로 평가합니다. 새로운 이상 상태는 Alert로 저장하고, 같은 조건이 계속되면 기존 Alert의 마지막 감지 시각을 갱신합니다. 더 이상 감지되지 않으면 자동으로 해결 상태로 전환합니다.

감지 규칙은 CrashLoop, OOMKilled, 컨테이너 시작 실패(이미지·설정 오류), 워크로드 정체, Job 실패, Node NotReady, 높은 자원 사용률입니다. 같은 노드·워크로드·규칙에서 나온 Alert는 화면과 AI 분석에서 하나의 묶음으로 다룹니다.

새 Alert는 자동 분석 정책을 통과하면 AI 분석을 붙입니다.

```mermaid
flowchart LR
    SCAN["Periodic Scan"] --> RULE["Rule Evaluation"]
    RULE --> DEDUP["Deduplicate"]
    DEDUP --> NEW{"New alert?"}
    NEW -->|"Yes"| SAVE["Create Alert"]
    NEW -->|"No"| TOUCH["Update last detected"]
    SAVE --> POLICY{"자동 분석 정책"}
    POLICY -->|"허용"| AI["AI Auto Analysis"]
    POLICY -->|"끔 / 하루 한도 초과"| SKIP["사유 기록, 사람이 '다시 분석' 가능"]
    RULE --> RESOLVE["Resolve disappeared alerts"]
```

자동 분석 정책은 관리자가 정합니다. 자동 분석에 쓸 AI(지금 사용 중인 AI / 로컬 Ollama / 끔)와 상용 AI 자동 분석의 하루 건수 한도를 두고, 제외할 네임스페이스를 지정할 수 있습니다.

## LLM Gateway

분석·채팅·Agent 코드는 공급자를 모릅니다. 공통 메시지 형식(대화, 도구 호출, 도구 결과)으로 Gateway 를 호출하고, Gateway 가 지금 설정된 공급자의 어댑터로 보냅니다.

```mermaid
flowchart LR
    CALLER["분석 / 채팅 / Agent"] --> GW["LLM Gateway"]
    GW --> CFG{"호출 종류"}
    CFG -->|"사람이 연 분석·채팅"| ACTIVE["사용 중인 공급자"]
    CFG -->|"알림 자동 분석"| BG["자동 분석용 공급자"]
    ACTIVE --> AD["공급자 어댑터<br/>Ollama · Anthropic · OpenAI 호환(OpenAI, Gemini)"]
    BG --> AD
    AD --> USAGE["토큰 사용량 기록<br/>날짜 · 공급자 · 모델 · 자동 여부"]
```

- 어댑터는 공급자별 도구 호출 형식, 구조화 출력(JSON 스키마), 스트리밍 차이를 공통 형식으로 맞춥니다.
- API 키는 AES-GCM 으로 암호화해 DB 에 두고, 암호화 키는 서버 비밀 설정에서만 읽습니다.
- 키 거절·모델 없음 같은 공급자 오류는 원문 대신 이해할 수 있는 메시지로 바꿔 보여 줍니다.
- 런북 검색용 임베딩은 공급자와 상관없이 로컬 Ollama 를 씁니다.

## AI Agent 분석 루프

Agent는 도구 목록과 조회 원칙을 전달받고, 필요한 도구를 반복 호출한 뒤 구조화된 최종 분석을 반환합니다.

```mermaid
flowchart TD
    START["대상 Pod + 관찰 증상"] --> POD["get_pod"]
    POD --> DECIDE{"상태만으로 설명 가능?"}
    DECIDE -->|"Yes"| FINAL["최종 분석"]
    DECIDE -->|"No"| TYPE{"의심 영역"}
    TYPE -->|"Traffic"| SVC["Service / selector / port"]
    TYPE -->|"Scheduling"| NODE["Node / taint / resource"]
    TYPE -->|"Storage"| PVC["PVC / StorageClass / event"]
    TYPE -->|"Configuration"| CFG["ConfigMap / Deployment"]
    SVC --> RUNBOOK["선택적 Runbook 검색"]
    NODE --> RUNBOOK
    PVC --> RUNBOOK
    CFG --> RUNBOOK
    RUNBOOK --> FINAL
```

## 변경 안전성

AI 분석 도구는 읽기 전용입니다. 변경 작업은 별도의 Action Proposal로 분리합니다.

1. AI가 재시작이 필요하다고 판단
2. 컨트롤러가 관리하는 Pod인지 확인
3. 만료시간이 있는 제안 저장
4. OPERATOR 이상 사용자가 승인 또는 거절
5. 실행 직전 제안 상태·만료·read-only·대상 관리 여부 재검증
6. Pod 재시작 실행
7. 실행 결과와 승인자 기록

