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
    AGENT --> LLM["Ollama LLM"]
    RUNBOOK --> EMB["Embedding Model"]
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

새 Alert는 유형에 따라 AI 자동분석을 시작할 수 있습니다.

```mermaid
flowchart LR
    SCAN["Periodic Scan"] --> RULE["Rule Evaluation"]
    RULE --> DEDUP["Deduplicate"]
    DEDUP --> NEW{"New alert?"}
    NEW -->|"Yes"| SAVE["Create Alert"]
    NEW -->|"No"| TOUCH["Update last detected"]
    SAVE --> AI["AI Auto Analysis"]
    RULE --> RESOLVE["Resolve disappeared alerts"]
```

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

