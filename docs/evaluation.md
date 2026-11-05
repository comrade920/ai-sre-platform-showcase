# AI Agent 평가 방법

## 목적

프롬프트나 Agent 도구가 바뀔 때 장애 식별 능력이 퇴행하지 않았는지 같은 조건에서 비교합니다. 이 평가는 LLM의 일반 지능을 측정하는 벤치마크가 아니라 제품 개발을 위한 회귀 평가입니다.

## 평가 흐름

```mermaid
flowchart LR
    YAML["장애 YAML"] --> APPLY["로컬 Kubernetes 배포"]
    APPLY --> WAIT["기대 상태 대기"]
    WAIT --> CALL["분석 API 반복 호출"]
    CALL --> SCORE["상태 / 근본 원인 채점"]
    SCORE --> REPORT["JSON + Markdown 보고서"]
    REPORT --> CLEAN["테스트 Namespace 정리"]
```

## 시나리오 예시

- 메모리 limit 초과로 인한 OOMKilled
- DB 연결 실패 로그를 남기는 CrashLoopBackOff
- 존재하지 않는 이미지 registry
- 누락된 ConfigMap 참조
- 비현실적인 CPU·메모리 request로 인한 Pending
- nodeSelector 불일치
- Service selector 불일치
- Service targetPort 불일치
- readiness probe 실패
- 존재하지 않는 StorageClass로 인한 PVC Pending

## 채점

분석 응답의 요약, 원인, 근거와 권장 조치를 결합한 뒤 시나리오별 키워드 그룹을 검사합니다.

- `identify`: 장애 상태를 식별했는가
- `root`: 근본 원인을 식별했는가
- 두 조건을 모두 만족해야 해당 실행을 정답으로 처리

추가로 다음을 관찰합니다.

- 모델 응답 또는 규칙형 fallback 여부
- 분석 지연시간
- 호출한 도구와 횟수
- 관련 없는 Node·Service 도구를 불필요하게 호출했는지
- 재시작으로 해결되지 않는 문제에 잘못된 재시작을 제안했는지

## 결과 예시

최근 Pending 계열 회귀 실행에서는 다음 네 시나리오를 각각 5회 평가했습니다.

| 시나리오 | 상태+원인 식별 | 평균 지연 |
|---|---:|---:|
| Memory request Pending | 5/5 | 35.3초 |
| CPU request Pending | 5/5 | 33.5초 |
| nodeSelector mismatch | 5/5 | 36.8초 |
| PVC Pending | 5/5 | 48.1초 |

총 결과는 `20/20`이었고, 재시작으로 해결되지 않는 시나리오이므로 재시작 제안은 `0/20`이었습니다.

## 한계

- 키워드 포함 여부는 문장의 의미를 완전히 평가하지 못합니다.
- Docker Desktop 단일 노드 환경에서는 실제 Node NotReady, taint와 리소스 압박을 충분히 재현하기 어렵습니다.
- 특정 시나리오의 결과를 전체 Kubernetes 장애 정확도로 일반화할 수 없습니다.
- 운영 환경의 로그 다양성과 장기 시계열 상관관계는 별도 평가가 필요합니다.

## 개선 방향

- 구조화된 응답 필드별 채점
- 부정문과 상충 근거 검증
- 사람이 평가한 정답 세트 추가
- 멀티노드 테스트 클러스터 구성
- 동일 장애의 표현·리소스 이름·순서를 바꾼 변형 테스트
- 분석 품질과 지연시간을 함께 보는 회귀 기준

