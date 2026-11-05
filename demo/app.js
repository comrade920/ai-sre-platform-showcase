const incidents = [
  {
    id: 'crashloop',
    severity: 'CRITICAL',
    cluster: 'demo-cluster-a',
    title: 'CrashLoopBackOff detected',
    target: 'sample-app / sample-api-7d8c9f-2k4mz',
    age: '4 minutes ago',
    confidence: 92,
    tools: [
      ['get_pod', 'state · events · logs'],
      ['search_runbooks', 'crashloop-general'],
      ['final_analysis', 'evidence grounded'],
    ],
    cause: '애플리케이션이 시작 과정에서 데이터베이스에 연결하지 못해 exit code 1로 종료되고, Kubernetes가 컨테이너를 반복 재시작하고 있습니다.',
    evidence: [
      '컨테이너 상태가 CrashLoopBackOff이고 restartCount는 11입니다.',
      '이전 컨테이너 로그에 “Connection refused: db.sample.internal:5432”가 기록됐습니다.',
      '마지막 종료 코드는 1이며 OOMKilled 또는 이미지 오류 근거는 없습니다.',
    ],
    recommendations: [
      '데이터베이스 Service·Endpoint와 네트워크 연결 상태를 확인합니다.',
      '애플리케이션의 DB 주소와 Secret 참조가 현재 환경과 일치하는지 확인합니다.',
      '의존성이 복구된 뒤 Pod가 정상화되는지 관찰하고, 재시작만 반복하지 않습니다.',
    ],
    action: '원인 확인 전 재시작은 제안하지 않았습니다. Kubernetes 리소스는 변경되지 않았습니다.',
  },
  {
    id: 'service',
    severity: 'HIGH',
    cluster: 'demo-cluster-b',
    title: 'Service has no endpoints',
    target: 'checkout / checkout-api-6f775d-x7p2q',
    age: '12 minutes ago',
    confidence: 96,
    tools: [
      ['get_pod', 'labels · ports'],
      ['find_services_for_pod', '0 matches'],
      ['list_services', 'checkout-api'],
      ['get_service', 'selector · endpoints'],
      ['final_analysis', 'mismatch found'],
    ],
    cause: 'Service selector가 app=checkout-api-v1을 요구하지만 대상 Pod label은 app=checkout-api입니다. selector 불일치로 Endpoint가 생성되지 않아 Service 트래픽이 Pod에 전달되지 않습니다.',
    evidence: [
      '대상 Pod는 Running이며 readiness 상태도 정상입니다.',
      'Service selector: app=checkout-api-v1',
      'Pod label: app=checkout-api, version=v2',
      'Service의 Endpoint 목록이 비어 있습니다.',
    ],
    recommendations: [
      'Service selector를 실제 Pod label과 일치시키거나 배포 label 정책을 통일합니다.',
      '변경 전에 다른 버전의 Pod가 해당 selector를 사용 중인지 확인합니다.',
      '변경 후 EndpointSlice에 대상 Pod IP가 추가되는지 검증합니다.',
    ],
    action: 'Service 수정은 자동 실행하지 않습니다. 변경안을 검토한 뒤 운영자가 적용해야 합니다.',
  },
  {
    id: 'pvc',
    severity: 'MEDIUM',
    cluster: 'demo-cluster-c',
    title: 'PVC remains Pending',
    target: 'reports / reports-worker-0',
    age: '27 minutes ago',
    confidence: 98,
    tools: [
      ['get_pod', 'pending · pvc ref'],
      ['get_pvc', 'class · events'],
      ['final_analysis', 'class not found'],
    ],
    cause: 'PVC reports-data가 존재하지 않는 StorageClass premium-block을 요청하고 있어 동적 프로비저닝이 시작되지 못했습니다. 이로 인해 Pod도 Pending 상태에 머물러 있습니다.',
    evidence: [
      'Pod가 reports-data PVC를 참조하고 있으며 phase는 Pending입니다.',
      'PVC storageClassName은 premium-block입니다.',
      '클러스터에 premium-block StorageClass가 존재하지 않습니다.',
      'Warning Event: storageclass.storage.k8s.io premium-block not found',
    ],
    recommendations: [
      '사용 가능한 StorageClass 목록과 기본 클래스를 확인합니다.',
      '의도한 클래스 이름으로 PVC를 다시 생성하거나 해당 StorageClass를 먼저 구성합니다.',
      '데이터가 있는 기존 PVC라면 삭제 전에 reclaimPolicy와 복구 절차를 확인합니다.',
    ],
    action: 'PVC 삭제·재생성은 데이터 손실 위험이 있어 자동 조치를 제안하지 않았습니다.',
  },
];

let selectedId = 'crashloop';
const list = document.querySelector('#incidentList');

function severityClass(value) {
  return value.toLowerCase();
}

function renderList() {
  list.innerHTML = incidents.map((item) => `
    <button class="incident-item ${item.id === selectedId ? 'selected' : ''}" data-id="${item.id}">
      <div class="row">
        <span class="mini-severity ${severityClass(item.severity)}">${item.severity}</span>
        <small>${item.age}</small>
      </div>
      <strong>${item.title}</strong>
      <p>${item.cluster}<br>${item.target}</p>
    </button>
  `).join('');

  list.querySelectorAll('.incident-item').forEach((button) => {
    button.addEventListener('click', () => {
      selectedId = button.dataset.id;
      renderList();
      renderAnalysis();
    });
  });
}

function renderAnalysis() {
  const item = incidents.find((entry) => entry.id === selectedId);
  const severity = document.querySelector('#severityTag');
  severity.textContent = item.severity;
  severity.className = `tag ${severityClass(item.severity)}`;
  document.querySelector('#clusterTag').textContent = item.cluster;
  document.querySelector('#analysisTitle').textContent = item.title;
  document.querySelector('#analysisTarget').textContent = item.target;
  document.querySelector('#confidence').textContent = `${item.confidence}% confidence`;
  document.querySelector('#cause').textContent = item.cause;
  document.querySelector('#evidence').innerHTML = item.evidence.map((text) => `<li>${text}</li>`).join('');
  document.querySelector('#recommendations').innerHTML = item.recommendations.map((text) => `<li>${text}</li>`).join('');
  document.querySelector('#actionText').textContent = item.action;
  document.querySelector('#toolTrace').innerHTML = item.tools.map(([name, description]) => `
    <li><b>✓</b><strong>${name}</strong><small>${description}</small></li>
  `).join('');
}

document.querySelector('#rerunButton').addEventListener('click', () => {
  const button = document.querySelector('#rerunButton');
  const state = document.querySelector('#analysisState');
  const trace = document.querySelector('#toolTrace');
  button.classList.add('running');
  button.innerHTML = '<span>✦</span> 분석 중';
  state.textContent = '● RUNNING';
  state.classList.add('running');
  trace.style.opacity = '.25';

  window.setTimeout(() => {
    button.classList.remove('running');
    button.innerHTML = '<span>✦</span> 다시 분석';
    state.textContent = '● ANALYSIS COMPLETE';
    state.classList.remove('running');
    trace.style.opacity = '1';
  }, 950);
});

renderList();
renderAnalysis();

