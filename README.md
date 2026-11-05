# AI SRE Platform Showcase

여러 Kubernetes 클러스터의 상태를 통합 관찰하고, 필요한 근거를 직접 조회하는 AI Agent가 장애 원인과 대응 절차를 제시하는 SRE 운영 플랫폼의 공개용 showcase입니다.

이 저장소는 포트폴리오를 위한 익명화된 축소본입니다. 실제 운영 클러스터, 회사·고객 정보, 인증정보와 원본 애플리케이션 코드는 포함하지 않습니다.

## 해결하려는 문제

Kubernetes 장애의 원인은 Pod 하나만 확인해서 찾기 어렵습니다. 운영자는 Event와 로그뿐 아니라 Service selector, targetPort, Node 상태, PVC와 StorageClass 같은 연관 정보를 함께 조사해야 합니다. 클러스터가 여러 개면 대상 전환과 권한 통제까지 필요합니다.

이 플랫폼은 다음 흐름을 하나로 연결합니다.

1. 여러 Kubernetes 클러스터 등록 및 통합 조회
2. API와 Metrics API 기반 이상 상태 감지
3. 장애 유형에 따라 필요한 정보만 조회하는 AI Agent 분석
4. Runbook 검색을 통한 환경별 운영 지식 결합
5. 근거·원인 후보·권장 조치 제시
6. 사람 승인 이후에만 제한된 복구 조치 실행

## 공개 데모

[축소 인터랙티브 데모 열기](https://comrade920.github.io/ai-sre-platform-showcase/demo/)

데모는 실제 프로젝트의 화면 구성을 재현한 익명화된 운영 콘솔입니다.

- 멀티클러스터 상태와 자원 사용률 대시보드
- Kubernetes 상태를 질의하는 AI 장애분석 채팅
- Warning Event 통합 조회
- Pod 상세 화면의 도구 호출 AI Agent 분석

사이드바와 오른쪽 아래 안내 버튼으로 화면을 전환할 수 있습니다. 데모에 표시되는 클러스터, Namespace, Pod, IP와 장애 데이터는 모두 가상 값입니다.

![익명화된 클러스터 대시보드](screenshots/dashboard.jpg)

![멀티클러스터 관리](screenshots/cluster-management.jpg)

![Pod AI 에이전트 분석](screenshots/pod-agent-analysis.jpg)

## 아키텍처

```mermaid
flowchart LR
    U["운영자"] --> UI["React 운영 콘솔"]
    UI -->|"REST / SSE"| API["Spring Boot API"]

    subgraph Platform["AI SRE Platform"]
        API --> REG["Cluster Registry"]
        API --> OBS["상태·이벤트 수집"]
        API --> ALERT["Alert Engine"]
        API --> AGENT["Diagnostic Agent"]
        AGENT --> TOOLS["Read-only Tools"]
        AGENT --> RAG["Runbook RAG"]
        AGENT --> HITL["Action Proposal"]
    end

    REG --> K1["Cluster A"]
    REG --> K2["Cluster B"]
    REG --> KN["Cluster N"]
    TOOLS --> K1
    TOOLS --> K2
    AGENT --> LLM["Local LLM"]
    API --> DB[("MariaDB")]
    HITL -->|"사람 승인 후"| REG
```

자세한 내용은 [아키텍처 문서](docs/architecture.md)를 참고하세요.

## 핵심 설계

### 1. 전체 컨텍스트 주입 대신 선택적 도구 호출

Agent는 먼저 대상 Pod를 조회한 뒤 증상과 상태에 따라 Service, Node, PVC, Event 또는 Runbook을 추가 조회합니다. 관련 없는 클러스터 데이터를 무작정 프롬프트에 넣지 않아 근거 추적과 컨텍스트 제어가 쉬워집니다.

### 2. 사실과 추론의 분리

분석 결과는 실제 조회된 근거와 AI의 원인 후보를 구분합니다. 확인하지 못한 내용은 단정하지 않도록 프롬프트와 응답 구조를 제한합니다.

### 3. 분석과 실행의 분리

Agent 도구는 읽기 전용입니다. 복구가 필요하면 조치 제안만 생성하며, 권한을 가진 사용자가 승인한 뒤 대상과 read-only 상태를 다시 검증하고 실행합니다.

### 4. 재현 가능한 평가

장애 YAML을 로컬 Kubernetes에 배포하고 동일한 시나리오를 반복 실행합니다. 상태 식별과 근본 원인 키워드를 별도로 채점해 Agent 변경 전후의 회귀를 비교합니다.

자세한 판단과 트레이드오프는 [설계 결정](docs/design-decisions.md), 평가 방식은 [평가 문서](docs/evaluation.md)를 참고하세요.

## 지원 범위

- 멀티클러스터 등록과 요청별 컨텍스트 분리
- Node, Pod, Workload, Job, Event
- Service, Ingress
- ConfigMap, Secret
- PVC, PV, StorageClass
- Helm Release, CRD
- 규칙 기반 이상 감지 및 Alert lifecycle
- AI Chat, Pod 단위 분석, Alert 그룹 분석
- Tool-calling Agent와 Runbook RAG
- 승인 기반 Pod 재시작 제안
- 역할 기반 권한과 민감정보 마스킹

## 기술 스택

| 영역 | 기술 |
|---|---|
| Backend | Java 21, Spring Boot, Spring Security, JPA |
| Kubernetes | Fabric8 Kubernetes Client |
| Frontend | React, TypeScript, Vite, Ant Design |
| State | TanStack Query, Zustand |
| AI | Ollama, tool-calling Agent, embedding RAG |
| Database | MariaDB |
| Deployment | Docker, Kubernetes, Kustomize |
| Evaluation | Python 기반 장애 재현·반복 평가 |

## 샘플 장애 시나리오

| 시나리오 | 관찰 상태 | Agent가 확인할 핵심 근거 |
|---|---|---|
| CrashLoop | CrashLoopBackOff | 이전 컨테이너 로그의 DB 연결 실패 |
| Service mismatch | Pod는 Running이나 접속 실패 | Service selector와 Pod label 불일치 |
| PVC Pending | Pod Pending | PVC의 StorageClass 존재 여부와 Event |

YAML과 기대 분석 내용은 [`scenarios/`](scenarios/)에 있습니다.

## 평가 결과 해석

최근 내부 회귀 평가에서는 Pending 계열 4개 시나리오를 각 5회 실행해 상태와 근본 원인 식별 `20/20`을 기록했습니다. 이 수치는 해당 시나리오와 키워드 기반 채점에서의 결과이며, 모든 Kubernetes 장애에 대한 일반화된 정확도를 의미하지 않습니다.

로컬 4B 모델 기준 분석 시간은 사례에 따라 수십 초가 걸립니다. 결과 품질뿐 아니라 지연시간과 불필요한 도구 호출 여부도 함께 측정합니다.

## 안전 설계

- AI가 사용하는 진단 도구는 읽기 전용
- Secret, YAML과 로그의 민감값 마스킹
- VIEWER / OPERATOR / ADMIN 역할 분리
- 클러스터별 read-only guard
- 조치 제안 만료 및 중복 승인 방지
- 실행 직전 대상과 권한 재검증
- 승인자와 실행 결과 감사 이력

## 공개본의 범위

이 showcase에는 다음이 포함됩니다.

- 프로젝트 개요와 아키텍처
- 설계 판단과 평가 방식
- 익명화된 장애 시나리오 3개
- 실제 분석 흐름을 재현한 정적 인터랙티브 데모

다음 항목은 포함하지 않습니다.

- 실제 운영 데이터와 로그
- kubeconfig, 계정, 토큰과 Secret
- 회사·고객·내부 시스템 식별정보
- 원본 애플리케이션 전체 코드

## 현재 한계

- Metrics API 중심이며 장기 시계열 분석은 별도 확장이 필요합니다.
- 단일 노드 로컬 평가 환경에서는 실제 Node 장애 재현에 제약이 있습니다.
- AI 조치 실행 범위는 제한적이며 완전 자율복구 시스템이 아닙니다.
- 키워드 기반 자동 채점은 의미적 정확도를 완전히 평가하지 못합니다.

## 문서

- [시스템 아키텍처](docs/architecture.md)
- [핵심 설계 결정](docs/design-decisions.md)
- [AI Agent 평가 방법](docs/evaluation.md)

## License

이 공개용 showcase의 라이선스는 저장소 공개 전에 결정합니다. 원본 애플리케이션의 소유권과 라이선스는 이 showcase와 별개입니다.
