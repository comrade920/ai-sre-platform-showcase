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
7. 로컬 LLM(Ollama)과 상용 AI(Claude·ChatGPT·Gemini) 중 선택, 자동 분석 비용 상한 관리

## 공개 데모

[축소 인터랙티브 데모 열기](https://comrade920.github.io/ai-sre-platform-showcase/demo/)

데모는 실제 프로젝트의 화면 구성을 재현한 익명화된 운영 콘솔입니다.

- '지금 확인할 것' 중심 대시보드(활성 알림, 즐겨찾기, 클러스터별 사용률)
- 클러스터 전환과 리소스별 화면(개요·노드·Pod·워크로드·네트워크·스토리지·Helm·CRD 등)
- Pod 상세의 도구 호출 AI Agent 분석(조회 단계와 근거 표시)
- 같은 원인의 알림 묶음, 알림별 자동 AI 분석, 묶음 단위 AI 분석
- Kubernetes 상태를 질의하는 AI 장애분석 채팅(마크다운 답변)
- AI 공급자 설정(Ollama·Claude·ChatGPT·Gemini)과 자동 분석 비용 관리
- Metrics Server 가 없는 클러스터의 "메트릭 없음" 표시, 다크 모드

사이드바와 오른쪽 아래 안내 버튼으로 화면을 전환할 수 있습니다. 서버 없이 동작하는 정적 페이지이며, 클러스터, Namespace, Pod, IP와 장애·분석 데이터는 모두 가상 값입니다.

![대시보드](screenshots/dashboard.jpg)

![클러스터 개요](screenshots/cluster-overview.jpg)

![Pod AI 에이전트 분석](screenshots/pod-agent-analysis.jpg)

![알림 묶음과 자동 AI 분석](screenshots/alerts.jpg)

![알림 묶음 AI 분석](screenshots/alert-group-analysis.jpg)

![AI 장애분석 채팅](screenshots/ai-chat.jpg)

![AI 공급자 설정](screenshots/ai-settings.jpg)

![자동 분석 비용 관리와 사용량](screenshots/ai-usage.jpg)

![멀티클러스터 관리](screenshots/cluster-management.jpg)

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
    AGENT --> GW["LLM Gateway"]
    GW --> LLM["Ollama (로컬)"]
    GW -.->|"선택 시"| CLOUD["Claude / ChatGPT / Gemini"]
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

장애 YAML을 로컬 Kubernetes에 배포하고 동일한 시나리오를 반복 실행합니다. 상태 식별, 근본 원인, 결론 문장을 따로 채점해 Agent 변경 전후의 회귀를 비교합니다. AI 공급자만 바꿔 같은 시나리오를 돌리면 정답률·지연·토큰·추정 비용을 한 표로 비교할 수 있습니다.

### 5. 데이터 경계와 비용은 운영자가 고른다

기본은 로컬 Ollama 이고, 관리자가 API 키를 등록하면 Claude·ChatGPT·Gemini 로 바꿀 수 있습니다. 한 번에 하나만 쓰며, 외부 서비스로 바꿀 때는 전송되는 데이터 범위를 확인받습니다. API 키는 암호화해 저장하고 다시 보여 주지 않습니다.

사람이 누르지 않아도 알림마다 도는 자동 분석은 비용이 쌓이기 쉬워 따로 다룹니다. 자동 분석만 로컬 Ollama 로 돌리거나 끌 수 있고, 상용 AI 자동 분석에는 하루 건수 한도를 둡니다. 한도를 넘은 알림에는 사유를 남기고, 사람이 누른 "다시 분석"은 한도와 상관없이 실행합니다. 모든 호출의 토큰 수는 날짜·공급자·모델·자동 여부별로 기록합니다.

자세한 판단과 트레이드오프는 [설계 결정](docs/design-decisions.md), 평가 방식은 [평가 문서](docs/evaluation.md)를 참고하세요.

## 지원 범위

- 멀티클러스터 등록과 요청별 컨텍스트 분리
- Node, Pod, Workload, Job, Event
- Service, Ingress
- ConfigMap, Secret
- PVC, PV, StorageClass
- Helm Release, CRD
- Helm 리비전 비교, CRD 스키마 필드 트리
- 규칙 기반 이상 감지(CrashLoop, OOMKilled, 시작 실패, 워크로드 정체, Job 실패, Node NotReady 등) 및 Alert lifecycle
- 같은 노드·워크로드·유형의 Alert 묶음과 묶음 단위 AI 분석(SSE 진행 표시)
- 새 Alert 자동 AI 분석, 실패·건너뛴 분석의 재분석
- AI Chat(마크다운 답변), Pod 단위 분석, Tool-calling Agent와 Runbook RAG
- AI 공급자 선택(Ollama·Claude·ChatGPT·Gemini), 자동 분석 정책·하루 한도·토큰 사용량
- 승인 기반 Pod 재시작 제안
- 리소스 즐겨찾기, Metrics Server 미설치 클러스터의 "메트릭 없음" 표시
- 역할 기반 권한과 민감정보 마스킹

## 기술 스택

| 영역 | 기술 |
|---|---|
| Backend | Java 25, Spring Boot 4, Spring Security, JPA, Flyway |
| Kubernetes | Fabric8 Kubernetes Client |
| Frontend | React 19, TypeScript, Vite, MUI |
| State | TanStack Query, Zustand |
| AI | Ollama, Claude·OpenAI·Gemini API(공급자별 어댑터), tool-calling Agent, embedding RAG |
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

최근 회귀 평가에서는 로컬 4B 모델(qwen3.5:4b)로 Agent 분석을 17개 시나리오 × 3회 실행해 `51/51`을 기록했습니다. 직전 평가(`48/51`)에서는 readiness probe 시나리오 3회가 근거에는 실제 원인(probe 가 확인하는 파일 없음)을 적고도 결론에는 포트 불일치를 추측해 틀렸고, 결론에 근거의 구체적인 값을 쓰도록 Agent 지시를 고친 뒤 다시 평가했습니다.

분석 1건은 평균 2.3회 LLM 을 호출하고 입력 약 6,600 / 출력 약 420 토큰을 썼으며, 평균 약 29초가 걸렸습니다. 이 토큰 수에 공급자 단가를 곱하면 상용 AI 를 쓸 때의 비용 규모를 미리 가늠할 수 있습니다. 평가 스크립트는 공급자를 바꿔 같은 시나리오를 돌릴 수 있고, 상용 AI 로 돌릴 때는 예산 상한을 반드시 지정해야 합니다.

이 수치는 해당 시나리오와 키워드 기반 채점에서의 결과이며, 모든 Kubernetes 장애에 대한 일반화된 정확도를 의미하지 않습니다.

## 안전 설계

- AI가 사용하는 진단 도구는 읽기 전용
- Secret, YAML과 로그의 민감값 마스킹(AI 로 보내기 전에도 적용)
- 상용 AI API 키는 AES-GCM 으로 암호화 저장, 화면에는 끝 4자리만 표시
- 외부 AI 로 전환할 때 전송 데이터 범위 확인, 자동 분석 하루 한도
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

- Metrics API 중심이며 장기 시계열 분석은 별도 확장이 필요합니다. Metrics Server 가 없는 클러스터는 사용률을 보여 주지 않습니다.
- 단일 노드 로컬 평가 환경에서는 실제 Node 장애 재현에 제약이 있습니다.
- AI 조치 실행 범위는 제한적이며 완전 자율복구 시스템이 아닙니다.
- 키워드 기반 자동 채점은 의미적 정확도를 완전히 평가하지 못합니다.

## 문서

- [시스템 아키텍처](docs/architecture.md)
- [핵심 설계 결정](docs/design-decisions.md)
- [AI Agent 평가 방법](docs/evaluation.md)

## License

이 공개용 showcase의 라이선스는 저장소 공개 전에 결정합니다. 원본 애플리케이션의 소유권과 라이선스는 이 showcase와 별개입니다.
