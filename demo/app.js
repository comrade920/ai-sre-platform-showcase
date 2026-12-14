/*
 * AI SRE Platform 익명화 데모.
 * 실제 화면 구성을 따라 만든 정적 페이지이며, 모든 클러스터·네임스페이스·Pod·IP·분석 결과는 가상 값이다.
 * 서버와 통신하지 않는다. 버튼을 누르면 미리 준비한 응답을 보여 준다.
 */

// ------------------------------------------------------------------ icons

const ICON = {
  dashboard: '<path d="M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z"/>',
  clusters: '<rect x="3" y="4" width="18" height="6" rx="1"/><rect x="3" y="14" width="18" height="6" rx="1"/><path d="M7 7h.01M7 17h.01"/>',
  robot: '<rect x="4" y="8" width="16" height="11" rx="2"/><path d="M12 4v4M9 13h.01M15 13h.01M9 16h6M2 13v2M22 13v2"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0"/>',
  warning: '<path d="M12 3 2 20h20zM12 10v4M12 17h.01"/>',
  doc: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 6"/>',
  tune: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
  flask: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M7.5 15h9"/>',
  inbox: '<path d="M4 4h16v16H4zM4 14h4l1 2h6l1-2h4"/>',
  send: '<path d="M3 20 21 12 3 4l2 8zM5 12h8"/>',
  trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  restart: '<path d="M4 12a8 8 0 1 0 2.3-5.7M4 4v5h5"/>',
};

function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name]}</svg>`;
}

function esc(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const NO_METRICS_HINT = '이 클러스터에는 Metrics Server 가 없어 CPU·메모리 사용량을 알 수 없습니다. 0% 로 보이지 않도록 "메트릭 없음"으로 표시합니다.';

function daysAgo(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().slice(0, 10);
}

function nowTime(offsetMinutes = 0) {
  const date = new Date(Date.now() - offsetMinutes * 60000);
  return date.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
}

// ------------------------------------------------------------------ data (모두 가상 값)

const CLUSTERS = [
  { id: 'demo-cluster-a', version: 'v1.33.5', nodes: 6, pods: 142, cpu: 18.2, mem: 64.5, metrics: true, pod: [134, 3, 5] },
  { id: 'demo-cluster-b', version: 'v1.32.4', nodes: 4, pods: 87, cpu: 9.4, mem: 41.3, metrics: true, pod: [86, 0, 1] },
  { id: 'demo-cluster-c', version: 'v1.30.12', nodes: 3, pods: 58, metrics: false, pod: [58, 0, 0] },
];

const POD = {
  cluster: 'demo-cluster-a',
  ns: 'sample-app',
  name: 'sample-api-7d8c9f-2k4mz',
  node: 'worker-node-1',
  ip: '10.20.1.24',
  started: '2026. 12. 13. 오전 10:25:47',
};

const ALERT_GROUPS = [
  {
    id: 'g1', cluster: 'demo-cluster-a', sev: 'High', status: '발생 중', type: ['동일 유형', 'purple'],
    title: 'Pod CrashLoop 2건 · sample-app 네임스페이스', active: 2, total: 2,
    desc: 'sample-app 네임스페이스에서 같은 유형의 알림이 2건 발생했습니다.', ago: 4,
    items: [
      {
        target: 'sample-app/sample-api-7d8c9f-2k4mz', rule: 'Pod CrashLoop 의심', pod: true,
        msg: 'Pod 가 11회 재시작되어 CrashLoop 의심 상태입니다(상태: CrashLoopBackOff).',
        ai: '<b>자동 AI 분석 · HIGH</b>sample-db Service 의 selector(app=sample-db-v2)가 DB Pod 라벨(app=sample-db)과 달라 엔드포인트가 비어 있습니다. DB 연결 실패로 재시작을 반복합니다.',
      },
      {
        target: 'sample-app/sample-api-7d8c9f-x9q1t', rule: 'Pod CrashLoop 의심',
        msg: 'Pod 가 9회 재시작되어 CrashLoop 의심 상태입니다(상태: CrashLoopBackOff).',
        ai: '<b>자동 AI 분석 · HIGH</b>같은 Deployment 의 다른 복제본과 같은 원인입니다. 로그에 sample-db:5432 연결 거부가 반복됩니다.',
      },
    ],
  },
  {
    id: 'g2', cluster: 'demo-cluster-a', sev: 'High', status: '발생 중', type: ['워크로드', 'purple'],
    title: '워크로드 checkout/checkout-api', active: 1, total: 3,
    desc: '워크로드가 진행 중(PROGRESSING) 상태이고 소속 Pod 알림이 2건 있었습니다.', ago: 12,
    items: [
      {
        target: 'checkout/checkout-api-6f775d-hk2p9', rule: 'Pod 준비 안 됨',
        msg: '컨테이너가 Ready 상태가 아닙니다(Readiness probe failed: connection refused).',
        ai: '<b>자동 AI 분석 · MEDIUM</b>readiness probe 가 8080 포트를 확인하지만 컨테이너는 9090 에서 대기합니다(로그: listening on :9090). probe 포트를 맞춰야 합니다.',
      },
    ],
  },
  {
    id: 'g3', cluster: 'demo-cluster-a', sev: 'High', status: '발생 중', type: ['단일', 'default'],
    title: 'Pod 메모리 초과(OOMKilled) · analytics/batch-runner-0', active: 1, total: 1,
    desc: '컨테이너가 메모리 limit 를 넘어 종료되었습니다.', ago: 25,
    items: [
      {
        target: 'analytics/batch-runner-0', rule: 'Pod 메모리 초과(OOMKilled)',
        msg: "컨테이너 'runner' 가 OOMKilled 로 종료되었습니다(limit 512Mi, 최근 1시간 3회).",
        skip: '오늘 상용 AI 자동 분석 한도(50건)를 넘어 자동 분석을 건너뛰었습니다. "다시 분석"을 누르면 분석합니다.',
      },
    ],
  },
  {
    id: 'g4', cluster: 'demo-cluster-a', sev: 'High', status: '발생 중', type: ['단일', 'default'],
    title: 'Pod 시작 실패 · tools/image-worker-5658c-7xq2d', active: 1, total: 1,
    desc: '컨테이너가 시작하지 못하고 대기 중입니다.', ago: 31,
    items: [
      {
        target: 'tools/image-worker-5658c-7xq2d', rule: 'Pod 시작 실패',
        msg: "컨테이너 'worker' 가 시작하지 못하고 대기 중입니다(ImagePullBackOff).",
        ai: '<b>자동 AI 분석 · HIGH</b>이미지 레지스트리 registry.example.invalid 의 주소를 찾을 수 없습니다. 이미지 경로 오타 또는 사내 레지스트리 미러 설정을 확인하세요.',
      },
    ],
  },
  {
    id: 'g5', cluster: 'demo-cluster-a', sev: 'Medium', status: '발생 중', type: ['단일', 'default'],
    title: 'Pod 스케줄 대기 · reports/reports-worker-0', active: 1, total: 1,
    desc: 'Pod 가 노드에 배치되지 못하고 Pending 상태입니다.', ago: 47,
    items: [
      {
        target: 'reports/reports-worker-0', rule: 'Pod Pending',
        msg: 'Pod 가 10분 넘게 Pending 상태입니다(PVC reports-data 바인딩 대기).',
        ai: '<b>자동 AI 분석 · MEDIUM</b>PVC reports-data 가 존재하지 않는 StorageClass(premium-block)를 요청합니다. 클러스터의 StorageClass 는 standard-ssd, standard-hdd 뿐입니다.',
      },
    ],
  },
  {
    id: 'g6', cluster: 'demo-cluster-b', sev: 'Critical', status: '해결됨', type: ['노드 영향', 'blue'],
    title: '노드 worker-node-3 장애', active: 0, total: 5,
    desc: '노드가 Not Ready 상태였고(해결됨) 그동안 같은 노드의 영향 알림이 4건 있었습니다(Pod 4건).', ago: 300,
    items: [
      { target: 'worker-node-3', rule: '노드 Not Ready', msg: '노드가 Not Ready 상태였습니다(kubelet 응답 없음, 6분).', ai: '<b>자동 AI 분석 · CRITICAL</b>노드의 디스크 압박(DiskPressure)으로 kubelet 이 응답하지 않았습니다. 이미지 정리 후 복구되었습니다.' },
    ],
  },
  {
    id: 'g7', cluster: 'demo-cluster-b', sev: 'Medium', status: '해결됨', type: ['워크로드', 'purple'],
    title: '워크로드 monitoring/metrics-agent', active: 0, total: 2,
    desc: '워크로드가 진행 중(PROGRESSING) 상태였고(해결됨) 소속 Pod 알림이 1건 있었습니다.', ago: 420,
    items: [
      { target: 'monitoring/metrics-agent-p8s2', rule: 'Pod 준비 안 됨', msg: 'Liveness probe failed: timeout', ai: '<b>자동 AI 분석 · LOW</b>노드 재시작 직후 일시적인 probe 시간 초과입니다. 지금은 정상입니다.' },
    ],
  },
];

const EVENTS = [
  ['demo-cluster-a', 'BackOff', 'sample-app', 'Pod / sample-api-7d8c9f-2k4mz', 'Back-off restarting failed container sample-api', 11, 3],
  ['demo-cluster-a', 'Unhealthy', 'checkout', 'Pod / checkout-api-6f775d-hk2p9', 'Readiness probe failed: dial tcp 10.20.2.17:8080: connect: connection refused', 7, 6],
  ['demo-cluster-a', 'OOMKilling', 'analytics', 'Pod / batch-runner-0', 'Memory cgroup out of memory: Killed process 4121 (runner)', 3, 24],
  ['demo-cluster-a', 'Failed', 'tools', 'Pod / image-worker-5658c-7xq2d', 'Failed to pull image "registry.example.invalid/worker:2.1": no such host', 6, 30],
  ['demo-cluster-a', 'FailedScheduling', 'reports', 'Pod / reports-worker-0', 'pod has unbound immediate PersistentVolumeClaims', 4, 46],
  ['demo-cluster-a', 'ProvisioningFailed', 'reports', 'PVC / reports-data', 'storageclass.storage.k8s.io "premium-block" not found', 4, 46],
  ['demo-cluster-b', 'Unhealthy', 'monitoring', 'Pod / metrics-agent-p8s2', 'Liveness probe failed: timeout', 5, 410],
  ['demo-cluster-b', 'NodeNotReady', '-', 'Node / worker-node-3', 'Node worker-node-3 status is now: NodeNotReady', 1, 300],
];

const LOGS = [
  ['2026-12-14T02:41:07.112Z', 'INFO', 'Starting sample-api v1.4.2 (profile=prod)'],
  ['2026-12-14T02:41:07.840Z', 'INFO', 'Connecting to database sample-db:5432 ...'],
  ['2026-12-14T02:41:10.851Z', 'WARN', 'Connection attempt 1/3 failed, retrying in 3s'],
  ['2026-12-14T02:41:13.862Z', 'WARN', 'Connection attempt 2/3 failed, retrying in 3s'],
  ['2026-12-14T02:41:16.870Z', 'ERROR', 'could not connect to sample-db:5432: connection refused'],
  ['2026-12-14T02:41:16.871Z', 'ERROR', 'Application run failed: DataSource initialization error'],
  ['2026-12-14T02:41:16.902Z', 'INFO', 'Shutting down (exit code 1)'],
];

const AGENT_STEPS = [
  ['get_pod', 'sample-app/sample-api-7d8c9f-2k4mz', 'CrashLoopBackOff · 재시작 11회 · 마지막 종료 코드 1'],
  ['get_pod_logs', '이전 컨테이너(재시작 전) 로그 200줄', 'could not connect to sample-db:5432: connection refused'],
  ['get_service', 'sample-app/sample-db', 'selector app=sample-db-v2 · 엔드포인트 0개'],
  ['list_pods', 'sample-app · 라벨 app=sample-db*', 'sample-db-0 Running · 라벨 app=sample-db'],
  ['search_runbooks', '"database connection refused"', '런북 "DB 연결 실패 대응" 2개 문단'],
];

const PROVIDER_META = {
  OLLAMA: { name: 'Ollama', external: false, keyPage: '', models: ['qwen3.5:4b'] },
  ANTHROPIC: { name: 'Claude', external: true, keyPage: 'Claude Console(platform.claude.com)의 API Keys', models: ['claude-sonnet-5-5', 'claude-haiku-5-5', 'claude-opus-5-5'] },
  OPENAI: { name: 'ChatGPT', external: true, keyPage: 'OpenAI Platform(platform.openai.com)의 API keys', models: ['gpt-6.2-sol', 'gpt-6-luna'] },
  GEMINI: { name: 'Gemini', external: true, keyPage: 'Google AI Studio(aistudio.google.com)의 API 키', models: ['gemini-3.8-flash', 'gemini-flash-latest'] },
};

const state = {
  favorites: new Set(['pod:demo-cluster-a/sample-app/sample-api-7d8c9f-2k4mz', 'deploy:demo-cluster-a/checkout/checkout-api']),
  expanded: new Set(['g1']),
  alertStatus: '전체',
  alertView: '묶음',
  alertCluster: '',
  active: 'ANTHROPIC',
  providers: {
    OLLAMA: { model: 'qwen3.5:4b', keyHint: null, updated: '' },
    ANTHROPIC: { model: 'claude-sonnet-5-5', keyHint: '…7Qx2', updated: '26. 12. 14. 오전 9:12 · demo' },
    OPENAI: { model: '', keyHint: null, updated: '' },
    GEMINI: { model: 'gemini-3.8-flash', keyHint: '…c9Lm', updated: '26. 12. 11. 오후 4:14 · demo' },
  },
  tested: {},
  policy: { mode: 'ACTIVE', limit: 50, today: 50 },
  agentDone: false,
  podTab: 'logs',
  chat: null,
  chatBusy: false,
  analyzed: new Set(),
};

const MODE_HELP = {
  ACTIVE: '알림 자동 분석도 위에서 고른 AI 로 돌립니다. 상용 AI 면 아래 하루 한도를 넘으면 그날은 건너뜁니다.',
  OLLAMA: '알림 자동 분석은 로컬 Ollama 로 돌립니다(비용 없음). 직접 연 분석·채팅만 위에서 고른 AI 를 씁니다.',
  OFF: '알림 자동 분석을 하지 않습니다. 알림의 "다시 분석"이나 직접 연 분석은 그대로 됩니다.',
};

// ------------------------------------------------------------------ helpers

const $main = document.getElementById('main');
const $nav = document.getElementById('nav');

function cluster(id) {
  return CLUSTERS.find((c) => c.id === id);
}

function activeModel() {
  const meta = PROVIDER_META[state.active];
  return `${meta.name} · ${state.providers[state.active].model}`;
}

function ago(minutes) {
  if (minutes < 1) return '방금 전';
  if (minutes < 60) return `${minutes}분 전`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}시간 전`;
  return `${Math.floor(minutes / 1440)}일 전`;
}

function sevChip(sev) {
  const color = { Critical: 'red', High: 'orange', Medium: 'orange', Low: 'default' }[sev] || 'default';
  return `<span class="chip ${sev === 'High' ? 'red' : color}">${sev}</span>`;
}

function statusChip(status) {
  const color = /Running|정상|Ready|Bound|deployed|Active|Complete|활성/.test(status) ? 'green'
    : /Pending|Progressing|대기|발생 중/.test(status) ? 'orange'
      : /해결됨/.test(status) ? 'green' : 'red';
  return `<span class="chip ${color}">${status}</span>`;
}

function meter(value, metrics = true) {
  if (!metrics) return `<span class="no-metrics" title="${esc(NO_METRICS_HINT)}">메트릭 없음</span>`;
  return `<span class="meter"><i><b style="width:${value}%"></b></i><small>${value.toFixed(1)}%</small></span>`;
}

function refreshBtn(label = '새로고침') {
  return `<button class="btn" data-act="refresh">${icon('refresh')}${label}</button>`;
}

function emptyRow(cols, text) {
  return `<tr><td colspan="${cols}"><div class="empty">${icon('inbox')}${text}</div></td></tr>`;
}

function table(headers, rows, emptyText = '항목이 없습니다.') {
  const head = headers.map((h) => (typeof h === 'string' ? `<th>${h}</th>` : `<th class="${h.cls}">${h.t}</th>`)).join('');
  const body = rows.length ? rows.join('') : emptyRow(headers.length, emptyText);
  return `<div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

function card(title, body, extra = '', bodyClass = '') {
  return `<section class="card"><div class="card-head"><h2>${title}</h2>${extra}</div><div class="${bodyClass}">${body}</div></section>`;
}

function pageHead(title, subtitle, actions = '') {
  return `<div class="page-head"><div><h1>${title}</h1><p>${subtitle}</p></div><div class="actions">${actions}</div></div>`;
}

function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.classList.remove('hidden');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.add('hidden'), 2400);
}

function openModal(html, small = false) {
  const box = document.getElementById('modalBox');
  box.className = `modal-box${small ? ' small' : ''}`;
  box.innerHTML = html;
  document.getElementById('modal').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('modal').classList.add('hidden');
  clearInterval(openModal.timer);
}

function go(hash) {
  location.hash = hash;
}

function activeAlertItems() {
  return ALERT_GROUPS.filter((g) => g.status === '발생 중')
    .flatMap((g) => g.items.map((item) => ({ ...item, group: g })));
}

// ------------------------------------------------------------------ markdown (채팅 답변용 최소 구현)

function inline(text) {
  return esc(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}

function markdown(source) {
  const lines = source.split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.startsWith('```')) {
      const code = [];
      i += 1;
      while (i < lines.length && !lines[i].startsWith('```')) code.push(lines[i++]);
      i += 1;
      out.push(`<pre><code>${esc(code.join('\n'))}</code></pre>`);
    } else if (line.startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith('|')) rows.push(lines[i++]);
      const cells = (row) => row.split('|').slice(1, -1).map((c) => c.trim());
      const body = rows.slice(2).map((r) => `<tr>${cells(r).map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('');
      out.push(`<table><thead><tr>${cells(rows[0]).map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table>`);
    } else if (/^(- |\d+\. )/.test(line)) {
      const ordered = /^\d+\. /.test(line);
      const items = [];
      while (i < lines.length && /^(- |\d+\. )/.test(lines[i])) items.push(lines[i++].replace(/^(- |\d+\. )/, ''));
      const tag = ordered ? 'ol' : 'ul';
      out.push(`<${tag}>${items.map((t) => `<li>${inline(t)}</li>`).join('')}</${tag}>`);
    } else if (line.trim()) {
      out.push(`<p>${inline(line)}</p>`);
      i += 1;
    } else {
      i += 1;
    }
  }
  return out.join('') || '<p></p>';
}

const CHAT_ANSWERS = {
  '현재 문제가 있는 Pod를 찾아줘': `**demo-cluster-a** 에서 확인이 필요한 Pod 는 5개입니다.

| Pod | 상태 | 재시작 | 근거 |
|---|---|---|---|
| sample-app/sample-api-7d8c9f-2k4mz | CrashLoopBackOff | 11 | 로그: \`connection refused\` (sample-db:5432) |
| sample-app/sample-api-7d8c9f-x9q1t | CrashLoopBackOff | 9 | 같은 Deployment, 같은 로그 |
| analytics/batch-runner-0 | OOMKilled | 3 | 메모리 limit 512Mi |
| tools/image-worker-5658c-7xq2d | ImagePullBackOff | 0 | 레지스트리 주소를 찾을 수 없음 |
| reports/reports-worker-0 | Pending | 0 | PVC reports-data 바인딩 대기 |

**먼저 볼 것**: sample-api 두 복제본은 같은 원인으로 보입니다. Pod 상세의 **AI 에이전트 분석**으로 Service·엔드포인트까지 확인해 보세요.`,
  '재시작 횟수가 많은 Pod를 알려줘': `재시작 횟수 상위 Pod 입니다(최근 24시간).

1. **sample-app/sample-api-7d8c9f-2k4mz** — 11회, 마지막 종료 코드 1
2. **sample-app/sample-api-7d8c9f-x9q1t** — 9회, 마지막 종료 코드 1
3. **analytics/batch-runner-0** — 3회, OOMKilled

두 sample-api Pod 는 시작 직후 DB 연결에 실패하고 종료합니다. 재시작으로는 해결되지 않으니 연결 대상(Service \`sample-db\`)부터 확인하세요.

\`\`\`
kubectl -n sample-app get endpoints sample-db
\`\`\``,
  '메모리 사용률이 높은 워크로드를 분석해줘': `메모리 limit 대비 사용률이 높은 워크로드입니다.

| 워크로드 | 사용 / limit | 비고 |
|---|---|---|
| analytics/batch-runner | 512Mi / 512Mi | OOMKilled 3회 |
| sample-app/sample-api | 476Mi / 768Mi (62%) | 재시작 반복 중이라 참고값 |
| monitoring/metrics-agent | 180Mi / 256Mi (70%) | 정상 범위 |

**batch-runner** 는 limit 에 닿아 종료되고 있습니다. 처리량에 맞춰 limit 를 늘리거나, 배치 크기를 줄이는 것을 권장합니다. demo-cluster-c 는 Metrics Server 가 없어 사용량을 알 수 없습니다.`,
};

function chatAnswerFor(question) {
  return CHAT_ANSWERS[question] || `이 데모는 서버 없이 동작해 미리 준비한 질문에만 답합니다.

실제 플랫폼에서는 질문에 맞춰 **Pod·이벤트·로그·Service** 등을 조회하는 도구를 AI 가 직접 고른 뒤, 조회한 사실을 근거로 답합니다. 아래 추천 질문을 눌러 보세요.`;
}

// ------------------------------------------------------------------ navigation

function renderNav(route) {
  if (route.cluster) {
    const sections = [
      ['클러스터', [['overview', '개요'], ['nodes', '노드'], ['namespaces', 'Namespace']]],
      ['워크로드', [['pods', 'Pod'], ['workloads', '워크로드'], ['jobs', '작업']]],
      ['네트워크 · 스토리지', [['network', '네트워크'], ['storage', '스토리지']]],
      ['설정 · 확장', [['config', '설정'], ['helm', 'Helm'], ['crds', 'CRD']]],
      ['모니터링', [['alerts', '알림']]],
    ];
    const activeAlerts = ALERT_GROUPS.filter((g) => g.cluster === route.cluster && g.status === '발생 중')
      .reduce((n, g) => n + g.active, 0);
    $nav.innerHTML = `
      <button class="back-link" data-go="#/clusters">${icon('back').replace('<svg', '<svg width="14" height="14"')}전체 클러스터</button>
      <div class="cluster-select"><select id="clusterSwitch" aria-label="클러스터 전환">
        ${CLUSTERS.map((c) => `<option value="${c.id}"${c.id === route.cluster ? ' selected' : ''}>${c.id}</option>`).join('')}
      </select></div>
      ${sections.map(([group, items]) => {
        const on = items.some(([key]) => key === route.section);
        return `<div class="nav-group${on ? ' active' : ''}">${group}</div>${items.map(([key, label]) => `
          <button class="nav-item sub${key === route.section ? ' active' : ''}" data-go="#/clusters/${route.cluster}/${key}">${label}
          ${key === 'alerts' && activeAlerts ? `<span class="badge">${activeAlerts}</span>` : ''}</button>`).join('')}`;
      }).join('')}`;
    document.getElementById('clusterSwitch').addEventListener('change', (e) => go(`#/clusters/${e.target.value}/${route.section === 'pod' ? 'pods' : route.section}`));
    return;
  }
  const activeCount = ALERT_GROUPS.filter((g) => g.status === '발생 중').reduce((n, g) => n + g.active, 0);
  const items = [
    ['dashboard', '#/', '대시보드'],
    ['clusters', '#/clusters', '클러스터 관리'],
    ['robot', '#/ai-chat', 'AI 장애 분석'],
    ['bell', '#/alerts', '알림 관리', activeCount],
    ['warning', '#/events', '이벤트 모니터링'],
    ['doc', '', '운영 문서'],
    ['users', '#/users', '사용자 관리'],
    ['tune', '#/ai-settings', 'AI 설정'],
  ];
  $nav.innerHTML = items.map(([ic, hash, label, badge]) => `
    <button class="nav-item${route.page === hash ? ' active' : ''}" ${hash ? `data-go="${hash}"` : 'disabled title="공개 데모에서는 제외했습니다."'}>
      ${icon(ic)}<span>${label}</span>${badge ? `<span class="badge">${badge}</span>` : ''}</button>`).join('');
}

// ------------------------------------------------------------------ pages

function dashboardPage() {
  const items = activeAlertItems();
  const totalNodes = CLUSTERS.reduce((n, c) => n + c.nodes, 0);
  const totalPods = CLUSTERS.reduce((n, c) => n + c.pods, 0);
  const favorites = [...state.favorites].map((key) => {
    const [kind, path] = key.split(':');
    const [cl, ns, name] = path.split('/');
    const link = kind === 'pod' ? `#/clusters/${cl}/pods/${ns}/${name}` : `#/clusters/${cl}/workloads`;
    return `<tr><td><span class="chip blue">${kind === 'pod' ? 'Pod' : 'Deployment'}</span></td><td><a href="${link}">${name}</a></td><td>${ns}</td><td>${cl}</td></tr>`;
  });
  return `
    ${pageHead('대시보드', '모든 클러스터의 상태와 지금 확인이 필요한 항목을 보여 줍니다.', refreshBtn())}
    <div class="stats">
      <div><span>클러스터</span><strong>${CLUSTERS.length}</strong><small>정상 ${CLUSTERS.length} · 경고 0 · 오류 0</small></div>
      <div><span>노드</span><strong>${totalNodes}</strong></div>
      <div><span>Pod</span><strong>${totalPods}</strong></div>
      <div><span>활성 알림</span><strong class="warn-num">${items.length}</strong><small>전체 클러스터</small></div>
      <div><div class="head"><span>AI 분석 엔진</span><a data-go="#/ai-settings">확인</a></div>
        <strong style="font-size:18px;margin-top:8px;display:flex;align-items:center;gap:8px"><span class="dot"></span> 정상</strong><small>${activeModel()} · 응답 412ms</small></div>
    </div>
    ${card('즐겨찾기', favorites.length
      ? table(['종류', '이름', 'Namespace', '클러스터'], favorites)
      : `<div class="empty">${icon('inbox')}리소스 상세에서 별(☆)을 누르면 여기에 모입니다.</div>`)}
    ${card('확인이 필요한 항목', table(['심각도', '클러스터', '대상', '종류', '내용', '최근 감지'],
      items.map((it) => `<tr><td>${sevChip(it.group.sev)}</td><td>${it.group.cluster}</td>
        <td class="ellipsis">${it.pod ? `<a href="#/clusters/${POD.cluster}/pods/${POD.ns}/${POD.name}">${it.target}</a>` : it.target}</td>
        <td>${it.rule}</td><td class="ellipsis">${it.msg}</td><td>${ago(it.group.ago)}</td></tr>`)),
      '<a data-go="#/alerts">알림 관리로</a>')}
    ${card('클러스터', table(['클러스터', '상태', '활성 알림', '공급자 · 버전', { t: '노드', cls: 'num' }, { t: 'Pod', cls: 'num' }, 'CPU', '메모리', '최근 확인'],
      CLUSTERS.map((c) => {
        const alerts = ALERT_GROUPS.filter((g) => g.cluster === c.id && g.status === '발생 중').reduce((n, g) => n + g.active, 0);
        return `<tr><td><a href="#/clusters/${c.id}/overview">${c.id}</a></td><td>${statusChip('정상')}</td>
          <td class="${alerts ? 'warn-num' : ''}">${alerts}</td><td>On-Premise · ${c.version}</td><td class="num">${c.nodes}</td><td class="num">${c.pods}</td>
          <td>${meter(c.cpu, c.metrics)}</td><td>${meter(c.mem, c.metrics)}</td><td>방금 전</td></tr>`;
      })), '<a data-go="#/clusters">클러스터 관리로</a>')}`;
}

function clustersPage() {
  return `
    ${pageHead('클러스터 관리', '로컬/원격 Kubernetes 클러스터를 등록하고 상태와 자원 사용률을 확인합니다.',
      `${refreshBtn()}<button class="btn primary" data-act="register">${icon('plus')}클러스터 등록</button>`)}
    ${card('등록된 클러스터', table(['클러스터명', '상태', '공급자', '버전', { t: '노드', cls: 'num' }, { t: 'Pod', cls: 'num' }, 'CPU 사용률', '메모리 사용률', '쓰기 권한', '최근 확인'],
      CLUSTERS.map((c, i) => `<tr><td><a href="#/clusters/${c.id}/overview">${c.id}</a></td><td>${statusChip('정상')}</td><td>On-Premise</td><td>${c.version}</td>
        <td class="num">${c.nodes}</td><td class="num">${c.pods}</td><td>${meter(c.cpu, c.metrics)}</td><td>${meter(c.mem, c.metrics)}</td>
        <td>${i === 0 ? '<span class="chip blue">허용</span>' : '<span class="chip">읽기 전용</span>'}</td><td>방금 전</td></tr>`))
      + `<div class="card-foot">총 ${CLUSTERS.length}개 · 읽기 전용 클러스터에는 재시작 같은 변경 조치를 실행하지 않습니다.</div>`)}
    <p class="anon">공개 데모용 가상 클러스터입니다. 실제 kubeconfig, API 주소와 인증정보는 포함하지 않습니다.</p>`;
}

function clusterHead(c, section) {
  const labels = { overview: '개요', nodes: '노드', namespaces: 'Namespace', pods: 'Pod', workloads: '워크로드', jobs: '작업', network: '네트워크', storage: '스토리지', config: '설정', helm: 'Helm', crds: 'CRD', alerts: '알림', pod: 'Pod' };
  return `<div class="crumb"><a data-go="#/clusters">클러스터</a> / <a data-go="#/clusters/${c.id}/overview">${c.id}</a> / <b>${labels[section]}</b></div>
    ${pageHead(`${c.id} <span class="chip green">정상</span>`, `On-Premise · Kubernetes ${c.version}`, refreshBtn('상태 새로고침'))}`;
}

function gauge(title, value, metrics, foot) {
  if (!metrics) {
    return `<section class="card gauge-card"><div class="card-head"><h2>${title}</h2></div><div class="card-body">
      <div class="gauge off"><b>메트릭 없음</b></div><p class="hint">Metrics Server 가 없어 사용량을 알 수 없습니다.</p></div></section>`;
  }
  return `<section class="card gauge-card"><div class="card-head"><h2>${title}</h2></div><div class="card-body">
    <div class="gauge" style="--p:${value}"><b>${value.toFixed(1)}%</b></div><p>${foot}</p></div></section>`;
}

function overviewSection(c) {
  const [run, pend, fail] = c.pod;
  const total = run + pend + fail;
  const a = (run / total) * 100;
  const b = a + (pend / total) * 100;
  const events = EVENTS.filter((e) => e[0] === c.id);
  return `
    <div class="grid g3">
      ${gauge('CPU 사용률', c.cpu, c.metrics, `노드 ${c.nodes}/${c.nodes} Ready`)}
      ${gauge('메모리 사용률', c.mem, c.metrics, `Pod ${c.pods}개`)}
      <section class="card gauge-card"><div class="card-head"><h2>Pod 상태 (${total})</h2></div><div class="card-body">
        <div class="donut-row"><div class="donut" style="--a:${a}%;--b:${b}%"></div>
        <div class="legend"><span><i style="background:var(--green)"></i>Running ${run}</span>${pend ? `<span><i style="background:var(--orange)"></i>Pending ${pend}</span>` : ''}${fail ? `<span><i style="background:var(--red)"></i>Failed/CrashLoop ${fail}</span>` : ''}</div></div>
        <p>${fail ? `문제 있는 Pod ${fail + pend}개` : '모든 Pod 정상'}</p></div></section>
    </div>
    ${card('최근 Warning 이벤트', table(['시각', 'Namespace', '대상', '이유', '메시지', { t: '횟수', cls: 'num' }],
      events.map((e) => `<tr><td>${nowTime(e[6])}</td><td>${e[2]}</td><td>${e[3]}</td><td>${e[1]}</td><td class="ellipsis">${e[4]}</td><td class="num">${e[5]}</td></tr>`),
      '최근 Warning 이벤트가 없습니다.'), '<a data-go="#/events">전체 보기</a>')}
    ${card('클러스터 정보', `<div class="card-body info-grid">
      <div><span>클러스터명</span><b>${c.id}</b></div><div><span>공급자</span><b>On-Premise</b></div><div><span>플랫폼</span><b>Kubernetes</b></div>
      <div><span>버전</span><b>${c.version}</b></div><div><span>API Server</span><b>https://api.${c.id}.example.internal:6443</b></div>
      <div><span>Metrics Server</span><b>${c.metrics ? '사용 가능' : '없음 (사용량 "메트릭 없음" 표시)'}</b></div></div>`)}`;
}

function nodeRows(c) {
  const rows = [];
  for (let i = 1; i <= c.nodes; i += 1) {
    const cp = i === 1;
    const cpu = c.metrics ? 8 + ((i * 7) % 30) : 0;
    const mem = c.metrics ? 35 + ((i * 11) % 40) : 0;
    rows.push(`<tr><td>${cp ? 'control-plane-1' : `worker-node-${i - 1}`}</td><td>${statusChip('Ready')}</td><td>${cp ? 'control-plane' : 'worker'}</td>
      <td>${c.version}</td><td>10.10.${c.id.slice(-1).charCodeAt(0) - 96}.${10 + i}</td><td>${meter(cpu, c.metrics)}</td><td>${meter(mem, c.metrics)}</td><td class="num">${Math.round(c.pods / c.nodes)}</td></tr>`);
  }
  return rows;
}

const DEMO_PODS = [
  ['sample-app', 'sample-api-7d8c9f-2k4mz', 'CrashLoopBackOff', 11, '120m', '476Mi', 'worker-node-1'],
  ['sample-app', 'sample-api-7d8c9f-x9q1t', 'CrashLoopBackOff', 9, '96m', '410Mi', 'worker-node-2'],
  ['sample-app', 'sample-db-0', 'Running', 0, '210m', '890Mi', 'worker-node-3'],
  ['checkout', 'checkout-api-6f775d-hk2p9', 'Running', 0, '45m', '230Mi', 'worker-node-2'],
  ['checkout', 'checkout-api-6f775d-q8d4n', 'Running', 0, '52m', '241Mi', 'worker-node-4'],
  ['analytics', 'batch-runner-0', 'OOMKilled', 3, '310m', '512Mi', 'worker-node-5'],
  ['tools', 'image-worker-5658c-7xq2d', 'ImagePullBackOff', 0, '-', '-', 'worker-node-1'],
  ['reports', 'reports-worker-0', 'Pending', 0, '-', '-', '-'],
  ['monitoring', 'metrics-agent-p8s2', 'Running', 1, '38m', '180Mi', 'worker-node-3'],
  ['ingress', 'ingress-controller-7c5f9-2lmt8', 'Running', 0, '64m', '150Mi', 'worker-node-4'],
];

function podsSection(c) {
  const pods = c.id === POD.cluster ? DEMO_PODS : [
    ['web', 'web-frontend-5d9f7-8kq2m', 'Running', 0, '35m', '120Mi', 'worker-node-1'],
    ['web', 'web-frontend-5d9f7-p2x7c', 'Running', 0, '33m', '118Mi', 'worker-node-2'],
    ['monitoring', 'metrics-agent-l2k8d', 'Running', 1, '40m', '176Mi', 'worker-node-1'],
    ['batch', 'cleanup-28912040-7wq9z', 'Completed', 0, '-', '-', 'worker-node-2'],
  ];
  const metricCell = (v) => (c.metrics ? v : '<span class="no-metrics" title="Metrics Server 없음">-</span>');
  return card('Pod', `<div class="card-body">
    <div class="filters"><select class="field"><option>전체 네임스페이스</option></select>
    <input class="field" placeholder="Pod/네임스페이스/노드 검색" style="width:260px"/><select class="field"><option>상태 필터</option></select>
    <span class="count">${pods.length} / ${pods.length}개</span></div>
    ${table(['Namespace', 'Pod', '상태', { t: '재시작', cls: 'num' }, { t: 'CPU', cls: 'num' }, { t: '메모리', cls: 'num' }, '노드'],
      pods.map(([ns, name, st, rs, cpu, mem, node]) => `<tr><td>${ns}</td>
        <td>${name === POD.name ? `<a href="#/clusters/${c.id}/pods/${ns}/${name}">${name}</a>` : `<a data-act="pod-other">${name}</a>`}</td>
        <td>${statusChip(st)}</td><td class="num ${rs > 2 ? 'warn-num' : ''}">${rs}</td><td class="num">${metricCell(cpu)}</td><td class="num">${metricCell(mem)}</td><td>${node}</td></tr>`))}
  </div>`);
}

function simpleSection(c, section) {
  const a = c.id === POD.cluster;
  const S = {
    namespaces: ['Namespace', table(['이름', '상태', { t: 'Pod', cls: 'num' }, '생성'],
      (a ? [['sample-app', 3], ['checkout', 2], ['analytics', 1], ['tools', 1], ['reports', 1], ['monitoring', 6], ['ingress', 2], ['kube-system', 18]]
        : [['web', 2], ['monitoring', 4], ['batch', 1], ['kube-system', 14]])
        .map(([n, p]) => `<tr><td>${n}</td><td>${statusChip('Active')}</td><td class="num">${p}</td><td>${n === 'kube-system' ? '412일 전' : '38일 전'}</td></tr>`))],
    workloads: ['워크로드', table(['종류', 'Namespace', '이름', '준비', '상태', '이미지'],
      (a ? [['Deployment', 'sample-app', 'sample-api', '0/2', 'Progressing', 'registry.example.com/sample-api:1.4.2'],
        ['StatefulSet', 'sample-app', 'sample-db', '1/1', 'Ready', 'mariadb:11.4'],
        ['Deployment', 'checkout', 'checkout-api', '1/2', 'Progressing', 'registry.example.com/checkout-api:3.0.1'],
        ['StatefulSet', 'analytics', 'batch-runner', '0/1', 'Progressing', 'registry.example.com/batch-runner:0.9.0'],
        ['Deployment', 'tools', 'image-worker', '0/1', 'Progressing', 'registry.example.invalid/worker:2.1'],
        ['DaemonSet', 'monitoring', 'metrics-agent', '6/6', 'Ready', 'metrics-agent:2.8.0']]
        : [['Deployment', 'web', 'web-frontend', '2/2', 'Ready', 'registry.example.com/web:5.2.0'], ['DaemonSet', 'monitoring', 'metrics-agent', `${c.nodes}/${c.nodes}`, 'Ready', 'metrics-agent:2.8.0']])
        .map(([k, ns, n, r, st, img]) => `<tr><td>${k}</td><td>${ns}</td><td>${n} ${state.favorites.has(`deploy:${c.id}/${ns}/${n}`) ? '★' : ''}</td><td>${r}</td><td>${statusChip(st)}</td><td><span class="code-tag">${img}</span></td></tr>`))],
    jobs: ['작업', table(['종류', 'Namespace', '이름', '상태', '최근 실행'],
      [['CronJob', a ? 'reports' : 'batch', 'nightly-report', 'Active', '6시간 전'], ['Job', a ? 'analytics' : 'batch', a ? 'batch-import-28912' : 'cleanup-28912040', a ? 'Failed' : 'Complete', '2시간 전']]
        .map(([k, ns, n, st, t]) => `<tr><td>${k}</td><td>${ns}</td><td>${n}</td><td>${statusChip(st)}</td><td>${t}</td></tr>`))],
    network: ['네트워크', table(['종류', 'Namespace', '이름', 'Selector / 규칙', '엔드포인트'],
      (a ? [['Service', 'sample-app', 'sample-db', 'app=sample-db-v2', '<span class="warn-num">0</span>'],
        ['Service', 'sample-app', 'sample-api', 'app=sample-api', '0'], ['Service', 'checkout', 'checkout-api', 'app=checkout-api → 8080', '1'],
        ['Ingress', 'checkout', 'checkout', 'shop.example.com/checkout', '-']]
        : [['Service', 'web', 'web-frontend', 'app=web-frontend', '2'], ['Ingress', 'web', 'web', 'www.example.com', '-']])
        .map((r) => `<tr>${r.map((v) => `<td>${v}</td>`).join('')}</tr>`))],
    storage: ['스토리지', table(['종류', 'Namespace', '이름', '상태', 'StorageClass', '용량'],
      (a ? [['PVC', 'reports', 'reports-data', 'Pending', 'premium-block', '50Gi'], ['PVC', 'sample-app', 'data-sample-db-0', 'Bound', 'standard-ssd', '20Gi'],
        ['StorageClass', '-', 'standard-ssd (기본)', 'Active', '-', '-'], ['StorageClass', '-', 'standard-hdd', 'Active', '-', '-']]
        : [['PVC', 'monitoring', 'metrics-data', 'Bound', 'standard-ssd', '10Gi'], ['StorageClass', '-', 'standard-ssd (기본)', 'Active', '-', '-']])
        .map(([k, ns, n, st, sc, cap]) => `<tr><td>${k}</td><td>${ns}</td><td>${n}</td><td>${statusChip(st)}</td><td>${sc}</td><td>${cap}</td></tr>`))],
    config: ['설정', table(['종류', 'Namespace', '이름', '키', '비고'],
      [['ConfigMap', a ? 'sample-app' : 'web', a ? 'sample-api-config' : 'web-config', 'application.yaml', '-'],
        ['Secret', a ? 'sample-app' : 'web', a ? 'sample-db-credentials' : 'web-tls', a ? 'username, password' : 'tls.crt, tls.key', '값은 화면에서 가림(******)']]
        .map((r) => `<tr>${r.map((v) => `<td>${v}</td>`).join('')}</tr>`))],
    helm: ['Helm', table(['릴리스', 'Namespace', '차트', '리비전', '상태', '변경'],
      [[a ? 'sample-app' : 'web', a ? 'sample-app' : 'web', a ? 'sample-app-1.4.2' : 'web-5.2.0', 7, 'deployed'], ['monitoring', 'monitoring', 'metrics-stack-2.8.0', 3, 'deployed']]
        .map(([r, ns, ch, rev, st]) => `<tr><td>${r}</td><td>${ns}</td><td>${ch}</td><td>${rev}</td><td>${statusChip(st)}</td><td><a data-act="helm-diff">리비전 비교</a></td></tr>`))],
    crds: ['CRD', table(['이름', '그룹', '범위', '버전', ''],
      [['certificates.cert.example.io', 'cert.example.io', 'Namespaced', 'v1'], ['backups.backup.example.io', 'backup.example.io', 'Namespaced', 'v1beta1']]
        .map(([n, g, s, v]) => `<tr><td>${n}</td><td>${g}</td><td>${s}</td><td>${v}</td><td><a data-act="crd-schema">스키마 보기</a></td></tr>`))],
  };
  const [title, body] = S[section];
  return card(title, `<div class="card-body">${body}</div>`);
}

function clusterAlertsSection(c) {
  const groups = ALERT_GROUPS.filter((g) => g.cluster === c.id);
  return card('알림', `<div class="card-body">${groups.length ? groups.map(groupHtml).join('') : `<div class="empty">${icon('inbox')}이 클러스터의 알림이 없습니다.</div>`}</div>`);
}

function clusterPage(route) {
  const c = cluster(route.cluster);
  if (!c) return notFound();
  if (route.section === 'pod') return podPage(c, route);
  let body;
  if (route.section === 'overview') body = overviewSection(c);
  else if (route.section === 'nodes') {
    body = card('노드', `<div class="card-body">${table(['이름', '상태', '역할', '버전', '내부 IP', 'CPU', '메모리', { t: 'Pod', cls: 'num' }], nodeRows(c))}</div>`);
  } else if (route.section === 'pods') body = podsSection(c);
  else if (route.section === 'alerts') body = clusterAlertsSection(c);
  else body = simpleSection(c, route.section);
  return clusterHead(c, route.section) + body;
}

function podPage(c, route) {
  if (route.pod !== POD.name || c.id !== POD.cluster) {
    return `${clusterHead(c, 'pod')}<div class="notice"><span class="i">i</span><div>데모에서는 <a href="#/clusters/${POD.cluster}/pods/${POD.ns}/${POD.name}">${POD.name}</a> Pod 상세만 준비되어 있습니다.</div></div>`;
  }
  const favKey = `pod:${c.id}/${POD.ns}/${POD.name}`;
  const fav = state.favorites.has(favKey);
  const tabs = { logs: '로그', containers: '컨테이너 (1)', volumes: '볼륨', events: '이벤트 (3)' };
  let tabBody = '';
  if (state.podTab === 'logs') {
    tabBody = `<div class="filters"><select class="field"><option>sample-api</option></select>
      <div class="segmented"><button>현재</button><button class="on">이전(재시작 전)</button></div>
      <div class="segmented"><button class="on">전체</button><button>WARN+</button><button>ERROR</button></div>
      <input class="field" placeholder="로그 검색" style="width:220px"/></div>
      <div class="log-box">${LOGS.map(([ts, lv, msg]) => `<span class="ts">${ts}</span> <span class="${lv === 'ERROR' ? 'err' : lv === 'WARN' ? 'warn' : ''}">${lv.padEnd(5)} ${esc(msg)}</span>`).join('\n')}</div>
      <p class="anon" style="margin:8px 0 0">${LOGS.length}줄 표시 · 레벨은 줄 안의 ERROR/WARN 같은 단어로 추정합니다.</p>`;
  } else if (state.podTab === 'containers') {
    tabBody = table(['이름', '이미지', '상태', '재시작', '마지막 종료'], [`<tr><td>sample-api</td><td><span class="code-tag">registry.example.com/sample-api:1.4.2</span></td><td>${statusChip('CrashLoopBackOff')}</td><td class="warn-num">11</td><td>Error (exit 1) · 3분 전</td></tr>`]);
  } else if (state.podTab === 'volumes') {
    tabBody = table(['이름', '종류', '대상'], ['<tr><td>config</td><td>ConfigMap</td><td>sample-api-config</td></tr>', '<tr><td>db-credentials</td><td>Secret</td><td>sample-db-credentials</td></tr>']);
  } else {
    tabBody = table(['시각', '이유', '메시지', '횟수'], [
      `<tr><td>${nowTime(3)}</td><td>BackOff</td><td>Back-off restarting failed container sample-api</td><td>11</td></tr>`,
      `<tr><td>${nowTime(4)}</td><td>Pulled</td><td>Container image already present on machine</td><td>12</td></tr>`,
      `<tr><td>${nowTime(4)}</td><td>Started</td><td>Started container sample-api</td><td>12</td></tr>`]);
  }
  return `${clusterHead(c, 'pod')}
    <div class="page-head" style="margin-bottom:16px"><div>
      <div class="pod-title"><button class="back-arrow" data-go="#/clusters/${c.id}/pods" aria-label="뒤로">←</button><h1>${POD.name}</h1>
        <button class="star${fav ? ' on' : ''}" data-act="fav" data-key="${favKey}" aria-label="즐겨찾기">${fav ? '★' : '☆'}</button>${statusChip('CrashLoopBackOff')}</div>
      <p style="margin:4px 0 0 34px">${POD.ns} · ${c.id}</p></div>
      <div class="actions"><button class="btn" data-act="yaml">YAML</button>${refreshBtn()}<button class="btn primary" data-act="scroll-agent">${icon('robot')}AI 장애 분석</button>
      <button class="btn danger" data-act="restart">${icon('restart')}재시작</button></div></div>
    <div class="grid g2">
      <section class="card metric-card"><div class="card-body"><span>재시작</span><br><strong class="warn-num">⚠ 11</strong></div></section>
      <section class="card"><div class="card-head"><h2>CPU 사용률</h2></div><div class="card-body"><div class="bar"><i><b style="width:12%"></b></i><small>12%</small></div>120m / 1000m</div></section>
      <section class="card"><div class="card-head"><h2>메모리 사용률</h2></div><div class="card-body"><div class="bar"><i><b style="width:62%"></b></i><small>62%</small></div>476MiB / 768MiB</div></section>
      <section class="card metric-card"><div class="card-body"><span>컨테이너</span><br><strong>1</strong></div></section>
    </div>
    ${card('Pod 정보', `<div class="card-body info-grid"><div><span>Namespace</span><b>${POD.ns}</b></div><div><span>Node</span><b>${POD.node}</b></div>
      <div><span>Pod IP</span><b>${POD.ip}</b></div><div><span>시작 시각</span><b>${POD.started}</b></div><div><span>소유자</span><b>ReplicaSet sample-api-7d8c9f</b></div></div>`)}
    <section class="card" id="agentCard"><div class="card-head"><h2>${icon('flask').replace('<svg', '<svg width="18" height="18"')} AI 에이전트 분석 <span class="chip purple">실험 기능</span></h2></div>
      <div class="card-body">
        <p class="agent-intro">AI가 필요한 정보(Pod, Service, ConfigMap, 이벤트 등)를 직접 조회하며 원인을 찾습니다. 조회만 수행해 클러스터를 직접 변경하지 않으며,
        Pod 재시작이 필요하다고 판단하면 제안만 하고 사람이 승인해야 실행됩니다.</p>
        <textarea class="field" id="symptom" maxlength="300" placeholder="관찰된 증상(선택). 예: 이 Pod로 접속이 되지 않습니다."></textarea>
        <div class="char-count"><span id="symptomCount">0</span> / 300</div>
        <button class="btn primary" id="runAgent" data-act="agent">${icon('flask')}${state.agentDone ? '다시 분석' : '에이전트로 분석'}</button>
        <div id="agentOut">${state.agentDone ? agentResultHtml(AGENT_STEPS.length) : ''}</div>
      </div></section>
    ${card('분석 이력', table(['분석 시각', '심각도', '분석 방식', '모델', '요약'], [
      ...(state.agentDone ? [`<tr><td>방금 전</td><td><span class="chip red">HIGH</span></td><td><span class="chip blue">에이전트</span></td><td><span class="code-tag">${state.providers[state.active].model}</span></td><td class="ellipsis">sample-db Service selector 불일치로 DB 연결 실패, 재시작 반복</td></tr>`] : []),
      `<tr><td>2시간 전</td><td><span class="chip red">HIGH</span></td><td><span class="chip blue">AI 분석</span></td><td><span class="code-tag">qwen3.5:4b</span></td><td class="ellipsis">DB 연결 실패로 애플리케이션이 시작 직후 종료되고 재시작을 반복합니다.</td></tr>`,
      `<tr><td>1일 전</td><td><span class="chip">LOW</span></td><td><span class="chip blue">AI 분석</span></td><td><span class="code-tag">gemini-3.8-flash</span></td><td class="ellipsis">배포 직후 일시적인 readiness 실패였고 지금은 정상입니다.</td></tr>`]),
      refreshBtn())}
    <section class="card"><div class="card-body">
      <div class="tabs">${Object.entries(tabs).map(([k, v]) => `<button class="${state.podTab === k ? 'on' : ''}" data-act="tab" data-tab="${k}">${v}</button>`).join('')}</div>
      ${tabBody}</div></section>`;
}

function agentStepsHtml(done, running) {
  return `<div class="steps">${AGENT_STEPS.slice(0, done + (running ? 1 : 0)).map(([tool, arg, res], i) => `
    <div class="step${i === done ? ' run' : ''}"><span class="ico">${i === done ? '' : '✓'}</span><code>${tool}</code><span>${arg}</span>
    ${i < done ? `<small>→ ${res}</small>` : '<small>조회 중...</small>'}</div>`).join('')}</div>`;
}

function agentResultHtml(done) {
  return `${agentStepsHtml(done, false)}
    <div class="result">
      <h3><span class="chip red">HIGH</span> DB Service 의 selector 불일치로 연결 실패, 재시작 반복</h3>
      <p style="margin:0">sample-db Service 의 selector(<code class="code-tag">app=sample-db-v2</code>)가 실제 DB Pod 라벨(<code class="code-tag">app=sample-db</code>)과 달라 엔드포인트가 비어 있습니다.
      그래서 sample-api 가 시작할 때 DB 에 연결하지 못하고 종료(exit 1)를 반복합니다.</p>
      <h4>근거 (조회한 사실)</h4>
      <ul>
        <li><span class="fact">로그</span>could not connect to sample-db:5432: connection refused (재시작 전 컨테이너)</li>
        <li><span class="fact">Service</span>sample-db selector app=sample-db-v2, 엔드포인트 0개</li>
        <li><span class="fact">Pod</span>sample-db-0 은 Running 이고 라벨은 app=sample-db</li>
        <li><span class="fact">런북</span>"DB 연결 실패 대응": 엔드포인트가 비어 있으면 selector 와 라벨부터 비교</li>
      </ul>
      <h4>권장 조치</h4>
      <ol>
        <li>Service selector 를 <code class="code-tag">app=sample-db</code> 로 고치거나, 의도한 라벨로 DB Pod 를 다시 배포합니다.</li>
        <li><code class="code-tag">kubectl -n sample-app get endpoints sample-db</code> 로 엔드포인트가 생겼는지 확인합니다.</li>
        <li>원인이 해결되기 전에는 Pod 를 재시작해도 같은 오류가 반복되므로 재시작은 제안하지 않습니다.</li>
      </ol>
      <div class="meta"><span>모델 ${state.providers[state.active].model}</span><span>· 도구 호출 ${AGENT_STEPS.length}회</span><span>· 23.4초</span><span>· 재시작 제안 없음</span></div>
    </div>`;
}

function runAgent() {
  const button = document.getElementById('runAgent');
  const out = document.getElementById('agentOut');
  button.disabled = true;
  button.innerHTML = `${icon('flask')}조회하며 분석 중...`;
  let done = 0;
  out.innerHTML = agentStepsHtml(0, true);
  const timer = setInterval(() => {
    done += 1;
    if (!document.getElementById('agentOut')) return clearInterval(timer);
    if (done >= AGENT_STEPS.length) {
      clearInterval(timer);
      state.agentDone = true;
      render();
      document.getElementById('agentCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
      return undefined;
    }
    out.innerHTML = agentStepsHtml(done, true);
    return undefined;
  }, 650);
}

// ------------------------------------------------------------------ alerts

function groupHtml(g) {
  const open = state.expanded.has(g.id);
  const resolved = g.status === '해결됨';
  return `<div class="group">
    <div class="group-head">
      <button class="toggle" data-act="toggle" data-id="${g.id}" aria-label="펼치기">${open ? '▾' : '▸'}</button>
      <div class="body">
        <div class="line1">${sevChip(g.sev)}<b>${g.title}</b><span class="chip ${g.type[1]}">${g.type[0]}</span>${statusChip(g.status)}
          <span>발생 중 ${g.active} / 전체 ${g.total}건</span></div>
        <div class="line2">${g.desc} · ${g.cluster} · 최근 감지 ${ago(g.ago)}</div>
      </div>
      <div class="acts"><button class="btn small" data-act="group-ai" data-id="${g.id}">AI 분석</button>
        <button class="btn small" ${resolved ? 'disabled' : ''} data-act="ack" data-id="${g.id}">묶음 확인</button></div>
    </div>
    ${open ? `<div class="group-items">${g.items.map((it, i) => {
      const key = `${g.id}-${i}`;
      const analyzed = state.analyzed.has(key);
      const box = it.skip && !analyzed
        ? `<div class="ai-box skip">${it.skip}</div>`
        : `<div class="ai-box">${analyzed ? '<b>다시 분석 · HIGH</b>배치 입력 크기가 늘면서 메모리 사용량이 limit(512Mi)에 닿았습니다. 최근 3회 모두 같은 단계에서 종료됩니다. limit 를 1Gi 로 늘리거나 배치 크기를 줄이세요.' : it.ai}</div>`;
      return `<div class="alert-item"><div class="t"><b>${it.rule}</b><span>${it.pod ? `<a href="#/clusters/${POD.cluster}/pods/${POD.ns}/${POD.name}">${it.target}</a>` : it.target}</span>
        ${it.skip && !analyzed ? `<button class="btn small" data-act="reanalyze" data-key="${key}">다시 분석</button>` : ''}</div>
        <div>${it.msg}</div>${box}</div>`;
    }).join('')}</div>` : ''}
  </div>`;
}

function alertsPage() {
  let groups = ALERT_GROUPS.filter((g) => !state.alertCluster || g.cluster === state.alertCluster);
  if (state.alertStatus !== '전체') groups = groups.filter((g) => g.status === state.alertStatus);
  const statuses = ['전체', '발생 중', '확인됨', '해결됨'];
  let body;
  if (state.alertView === '묶음') {
    body = groups.length ? groups.map(groupHtml).join('') : `<div class="empty">${icon('inbox')}조건에 맞는 알림이 없습니다.</div>`;
  } else {
    body = table(['심각도', '클러스터', '대상', '규칙', '내용', '상태', '최근 감지'],
      groups.flatMap((g) => g.items.map((it) => `<tr><td>${sevChip(g.sev)}</td><td>${g.cluster}</td><td>${it.target}</td><td>${it.rule}</td><td class="ellipsis">${it.msg}</td><td>${statusChip(g.status)}</td><td>${ago(g.ago)}</td></tr>`)),
      '조건에 맞는 알림이 없습니다.');
  }
  return `${pageHead('알림 관리', '모든 클러스터의 알림을 한 곳에서 확인합니다. 새 알림은 자동으로 AI 분석을 붙입니다.', refreshBtn())}
    <section class="card"><div class="card-body">
      <div class="filters"><select class="field" id="alertCluster"><option value="">전체 클러스터</option>${CLUSTERS.map((c) => `<option${state.alertCluster === c.id ? ' selected' : ''}>${c.id}</option>`).join('')}</select>
        <div class="segmented">${statuses.map((s) => `<button class="${state.alertStatus === s ? 'on' : ''}" data-act="alert-status" data-v="${s}">${s}</button>`).join('')}</div>
        <div class="segmented"><button class="${state.alertView === '묶음' ? 'on' : ''}" data-act="alert-view" data-v="묶음">묶음 보기</button><button class="${state.alertView === '목록' ? 'on' : ''}" data-act="alert-view" data-v="목록">전체 목록</button></div></div>
      ${body}
      <p class="anon" style="margin:12px 0 0">같은 노드·워크로드·유형의 알림은 하나로 묶고, 묶음 단위로 공통 원인을 AI 로 분석할 수 있습니다.</p>
    </div></section>`;
}

const GROUP_STEPS = ['묶인 알림과 대상 리소스 수집', '관련 Pod 상태·이벤트·로그 조회', '공통 원인과 영향 범위 분석'];

function groupAnalysis(id) {
  const g = ALERT_GROUPS.find((x) => x.id === id);
  const result = id === 'g1'
    ? { summary: 'sample-api 복제본 2개가 같은 원인(DB 연결 실패)으로 재시작을 반복합니다.', cause: 'sample-db Service 의 selector 가 DB Pod 라벨과 달라 엔드포인트가 비어 있습니다.', scope: 'sample-app 네임스페이스의 sample-api Deployment 전체(복제본 2개). 다른 네임스페이스 영향 없음.', actions: ['sample-db Service selector 를 app=sample-db 로 수정', '엔드포인트 생성 확인 후 sample-api 가 스스로 회복하는지 확인', '재발 방지: Service·라벨을 같은 Helm 값에서 관리'] }
    : { summary: `${g.title} 의 알림 ${g.total}건을 함께 분석했습니다.`, cause: g.items[0].ai ? g.items[0].ai.replace(/<b>.*?<\/b>/, '') : '자동 분석 결과가 없어 리소스 상태로 판단했습니다. 메모리 limit 초과입니다.', scope: `${g.cluster} · ${g.items.map((i) => i.target).join(', ')}`, actions: ['원인 리소스의 설정을 수정', '수정 후 알림이 해소되는지 확인'] };
  openModal(`<div class="modal-head"><h2>묶음 AI 분석 · ${g.title}</h2><button data-act="close" aria-label="닫기">×</button></div>
    <div class="modal-body" id="groupBody"></div>`);
  let step = 0;
  const draw = () => {
    const el = document.getElementById('groupBody');
    if (!el) return;
    const steps = `<div class="steps">${GROUP_STEPS.map((s, i) => (i <= step ? `<div class="step${i === step && step < GROUP_STEPS.length ? ' run' : ''}"><span class="ico">${i < step ? '✓' : ''}</span><span>${s}</span></div>` : '')).join('')}</div>`;
    el.innerHTML = step < GROUP_STEPS.length ? `${steps}<p class="anon" style="margin:0">진행 상황은 SSE 로 받아 표시합니다.</p>` : `${steps}
      <div class="result"><h3>${sevChip(g.sev)} ${result.summary}</h3>
        <h4>근본 원인</h4><p style="margin:0">${result.cause}</p>
        <h4>영향 범위</h4><p style="margin:0">${result.scope}</p>
        <h4>권장 조치</h4><ol>${result.actions.map((a) => `<li>${a}</li>`).join('')}</ol>
        <div class="meta"><span>모델 ${state.providers[state.active].model}</span><span>· 결과는 잠시 캐시되어 다시 열면 바로 보입니다.</span></div></div>`;
  };
  draw();
  clearInterval(openModal.timer);
  openModal.timer = setInterval(() => {
    step += 1;
    draw();
    if (step >= GROUP_STEPS.length) clearInterval(openModal.timer);
  }, 700);
}

// ------------------------------------------------------------------ events / users

function eventsPage() {
  return `${pageHead('이벤트 모니터링', `클러스터 전체의 Warning 이벤트를 한 곳에서 확인합니다. (전체 ${EVENTS.length}건)`, refreshBtn())}
    <section class="card"><div class="card-body">
      <div class="filters"><select class="field"><option>전체 클러스터</option>${CLUSTERS.map((c) => `<option>${c.id}</option>`).join('')}</select>
      <select class="field"><option>전체 네임스페이스</option></select><input class="field" placeholder="이유·메시지·리소스명 검색" style="width:260px"/></div>
      ${table(['클러스터', '이유', 'Namespace', '대상 리소스', '메시지', { t: '횟수', cls: 'num' }, '마지막 발생'],
        EVENTS.map((e) => `<tr><td>${e[0]}</td><td>${e[1]}</td><td>${e[2]}</td><td>${e[3]}</td><td class="ellipsis">${e[4]}</td><td class="num">${e[5]}</td><td>${ago(e[6])}</td></tr>`))}
    </div></section>`;
}

function usersPage() {
  return `${pageHead('사용자 관리', '플랫폼 사용자와 권한(관리자·운영자·조회자)을 관리합니다.', `<button class="btn primary" data-act="demo-only">${icon('plus')}사용자 추가</button>`)}
    ${card('사용자', table(['아이디', '이름', '권한', '상태', '마지막 로그인'], [
      ['demo', '데모 관리자', '<span class="chip red">관리자</span>', '활성', '방금 전'],
      ['operator1', '운영 담당', '<span class="chip blue">운영자</span>', '활성', '2시간 전'],
      ['viewer1', '조회 전용', '<span class="chip">조회자</span>', '활성', '3일 전'],
    ].map((r) => `<tr>${r.map((v, i) => `<td>${i === 3 ? statusChip(v) : v}</td>`).join('')}</tr>`))
      + '<div class="card-foot">조회자는 상태 조회·AI 분석만, 운영자는 승인된 조치 실행까지, 관리자는 클러스터·사용자·AI 설정까지 다룹니다.</div>')}`;
}

// ------------------------------------------------------------------ chat

function initialChat() {
  return [
    { role: 'ai', text: '안녕하세요. Kubernetes 클러스터와 워크로드 상태를 분석해 드립니다. 어떤 문제가 발생했나요?', time: nowTime(12) },
    { role: 'user', text: '현재 문제가 있는 Pod를 찾아줘', time: nowTime(11) },
    { role: 'ai', text: CHAT_ANSWERS['현재 문제가 있는 Pod를 찾아줘'], time: nowTime(11), tools: ['list_problem_pods', 'get_pod_logs', 'list_events'] },
  ];
}

function chatPage() {
  if (!state.chat) state.chat = initialChat();
  return `<div class="page-head"><div><h1>AI 장애 분석</h1><p>Kubernetes 상태, 로그 및 이벤트를 바탕으로 장애 원인을 분석합니다.</p></div>
    <div class="actions"><select class="field"><option>demo-cluster-a</option><option>demo-cluster-b</option><option>demo-cluster-c</option></select>
    <button class="btn" data-act="chat-reset">${icon('trash')}대화 초기화</button></div></div>
    <section class="card chat-card">
      <div class="chat-log" id="chatLog">${state.chat.map(messageHtml).join('')}</div>
      <div class="quick">${Object.keys(CHAT_ANSWERS).map((q) => `<button data-act="ask" data-q="${q}">${q}</button>`).join('')}</div>
      <div class="prompt"><textarea class="field" id="chatInput" placeholder="클러스터나 Pod 장애에 대해 질문해 보세요."></textarea>
        <button class="btn primary" data-act="send">${icon('send')}전송</button></div>
    </section>`;
}

function messageHtml(m, index) {
  const user = m.role === 'user';
  const streaming = m.streaming ? ' streaming' : '';
  const body = user ? `<p>${esc(m.text)}</p>` : markdown(m.text);
  return `<div class="msg ${user ? 'user' : 'ai'}" data-i="${index}"><div class="avatar">${icon(user ? 'users' : 'robot')}</div><div>
    <div class="who">${user ? 'demo' : 'AI SRE'}<small>${m.time}</small></div>
    <div class="bubble${streaming}">${body}</div>
    ${m.tools && !m.streaming ? `<div class="chat-tools">${m.tools.map((t) => `<span class="chip">조회: ${t}</span>`).join('')}</div>` : ''}</div></div>`;
}

function ask(question) {
  if (state.chatBusy || !question.trim()) return;
  state.chatBusy = true;
  state.chat.push({ role: 'user', text: question, time: nowTime() });
  const answer = chatAnswerFor(question);
  const message = { role: 'ai', text: '', time: nowTime(), streaming: true, tools: CHAT_ANSWERS[question] ? ['list_problem_pods', 'get_pod_logs'] : null };
  state.chat.push(message);
  render();
  let i = 0;
  const timer = setInterval(() => {
    const log = document.getElementById('chatLog');
    if (!log) {
      message.text = answer;
      message.streaming = false;
      state.chatBusy = false;
      clearInterval(timer);
      return;
    }
    i = Math.min(answer.length, i + 6);
    message.text = answer.slice(0, i);
    if (i >= answer.length) {
      message.streaming = false;
      state.chatBusy = false;
      clearInterval(timer);
    }
    const index = state.chat.length - 1;
    const node = log.querySelector(`[data-i="${index}"]`);
    node.outerHTML = messageHtml(message, index);
    log.scrollTop = log.scrollHeight;
  }, 18);
}

// ------------------------------------------------------------------ AI settings

function providerCard(id) {
  const meta = PROVIDER_META[id];
  const p = state.providers[id];
  const active = state.active === id;
  const keyMissing = meta.external && !p.keyHint;
  const tested = state.tested[id];
  return `<section class="card provider-card"><div class="card-head"><h2>${meta.name}
      ${active ? '<span class="chip green">사용 중</span>' : ''}<span class="chip ${meta.external ? 'orange' : ''}">${meta.external ? '외부 서비스' : '로컬/사내'}</span></h2></div>
    <div class="card-body">
      <label class="outlined"><span>모델</span><input class="field" list="models-${id}" value="${p.model}" placeholder="${meta.models[0]}" data-act="model" data-id="${id}"/>
        <datalist id="models-${id}">${meta.models.map((m) => `<option value="${m}">`).join('')}</datalist>
        <small>${meta.external ? '"연결 확인"을 누르면 이 키로 쓸 수 있는 모델 목록을 불러옵니다.' : 'Ollama 서버에 설치된 모델 이름'}</small></label>
      ${meta.external ? `<label class="outlined"><span>API 키</span><input class="field" type="password" autocomplete="off" placeholder="${p.keyHint ? `저장됨 (${p.keyHint}) - 바꿀 때만 입력` : 'API 키 입력'}" data-act="key" data-id="${id}"/>
        <small>${meta.keyPage}에서 발급합니다. 저장하면 암호화해 보관하고 다시 보여 주지 않습니다.</small></label>` : ''}
      <button class="link-btn" type="button" data-act="demo-only">API 주소 바꾸기</button>
      ${tested ? `<div class="notice inline ${tested.ok ? 'success' : 'warning'}"><span class="i">${tested.ok ? '✓' : '!'}</span><div>${tested.msg}<small>${tested.sub}</small></div></div>` : ''}
      <div class="btn-row">
        <button class="btn" data-act="test" data-id="${id}">연결 확인</button>
        <button class="btn" data-act="save" data-id="${id}" disabled id="save-${id}">저장</button>
        <button class="btn primary" data-act="activate" data-id="${id}" ${active || keyMissing || !p.model ? 'disabled' : ''}>이 AI 사용</button>
      </div>
      ${p.updated ? `<div class="meta">마지막 변경: ${p.updated}</div>` : ''}
    </div></section>`;
}

function settingsPage() {
  const meta = PROVIDER_META[state.active];
  const pol = state.policy;
  const usage = [
    [daysAgo(0), 'Claude · claude-sonnet-5-5', false, 18, 214560, 9870, 0],
    [daysAgo(0), 'Claude · claude-sonnet-5-5', true, 131, 1402300, 61200, 50],
    [daysAgo(1), 'Claude · claude-sonnet-5-5', true, 112, 1190400, 52310, 44],
    [daysAgo(1), 'Claude · claude-sonnet-5-5', false, 9, 98400, 4120, 0],
    [daysAgo(2), 'Ollama · qwen3.5:4b', true, 96, 702000, 47800, 38],
    [daysAgo(2), 'Gemini · gemini-3.8-flash', false, 14, 101200, 7300, 0],
  ];
  const fmt = new Intl.NumberFormat('ko-KR');
  return `${pageHead('AI 설정', 'AI 장애 분석·채팅·알림 자동 분석에 쓸 AI 를 고릅니다. 한 번에 하나만 사용합니다.')}
    <div class="notice"><span class="i">i</span><div>현재 사용 중: ${meta.name} · ${state.providers[state.active].model}
      ${meta.external ? '<small>분석 데이터가 외부 AI 서비스로 전송됩니다(비밀번호·토큰 형태의 값은 가린 뒤 보냄). 런북 검색용 임베딩은 계속 Ollama 를 씁니다.</small>' : ''}</div></div>
    <div class="grid g2">${Object.keys(PROVIDER_META).map(providerCard).join('')}</div>
    <section class="card"><div class="card-head"><h2>알림 자동 분석 · 사용량</h2></div><div class="card-body policy">
      <div><h3>알림 자동 분석에 쓸 AI</h3></div>
      <div class="segmented">${[['ACTIVE', '사용 중인 AI'], ['OLLAMA', '로컬 Ollama'], ['OFF', '끄기']].map(([v, l]) => `<button class="${pol.mode === v ? 'on' : ''}" data-act="mode" data-v="${v}">${l}</button>`).join('')}</div>
      <p>${MODE_HELP[pol.mode]}</p>
      <label class="outlined" style="max-width:320px;margin:6px 0 0"><span>상용 AI 자동 분석 하루 한도(건)</span>
        <input class="field" inputmode="numeric" value="${pol.limit}" ${pol.mode !== 'ACTIVE' ? 'disabled' : ''} data-act="limit"/>
        <small>0 이면 제한 없음. 오늘 상용 AI 로 ${pol.today}건 자동 분석했습니다.</small></label>
      <div><button class="btn primary" data-act="policy-save">저장</button></div>
      <div style="margin-top:8px"><h3>최근 7일 사용량</h3><p>공급자가 알려 준 토큰 수입니다. 요금은 각 서비스의 콘솔에서 확인해 주세요.</p></div>
      ${table(['날짜', 'AI', '구분', { t: '호출', cls: 'num' }, { t: '입력 토큰', cls: 'num' }, { t: '출력 토큰', cls: 'num' }, { t: '자동 분석', cls: 'num' }],
        usage.map(([d, ai, bg, calls, ti, to, auto]) => `<tr><td>${d}</td><td>${ai}</td><td><span class="chip ${bg ? 'orange' : 'blue'}">${bg ? '자동' : '사용자'}</span></td>
          <td class="num">${fmt.format(calls)}</td><td class="num">${fmt.format(ti)}</td><td class="num">${fmt.format(to)}</td><td class="num">${auto ? `${auto}건` : '-'}</td></tr>`))}
    </div></section>`;
}

function notFound() {
  return `${pageHead('페이지를 찾을 수 없습니다', '주소를 확인해 주세요.')}<a data-go="#/">대시보드로 이동</a>`;
}

// ------------------------------------------------------------------ router

function parse() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (!parts.length) return { page: '#/' };
  if (parts[0] === 'clusters') {
    if (!parts[1]) return { page: '#/clusters' };
    if (parts[2] === 'pods' && parts[4]) return { cluster: parts[1], section: 'pod', ns: parts[3], pod: parts[4] };
    return { cluster: parts[1], section: parts[2] || 'overview' };
  }
  return { page: `#/${parts[0]}` };
}

const PAGES = {
  '#/': [dashboardPage, '대시보드'],
  '#/clusters': [clustersPage, '클러스터 관리'],
  '#/ai-chat': [chatPage, 'AI 장애 분석'],
  '#/alerts': [alertsPage, '알림 관리'],
  '#/events': [eventsPage, '이벤트 모니터링'],
  '#/users': [usersPage, '사용자 관리'],
  '#/ai-settings': [settingsPage, 'AI 설정'],
};

function render() {
  const route = parse();
  renderNav(route);
  let title;
  if (route.cluster) {
    $main.innerHTML = clusterPage(route);
    title = route.section === 'pod' ? route.pod : route.cluster;
  } else {
    const [page, label] = PAGES[route.page] || [notFound, '없는 페이지'];
    $main.innerHTML = page();
    title = label;
  }
  document.title = `${title} · AI SRE 데모`;
  const log = document.getElementById('chatLog');
  if (log) log.scrollTop = log.scrollHeight;
}

let lastRoute = '';
window.addEventListener('hashchange', () => {
  closeModal();
  const key = location.hash.split('?')[0];
  if (key !== lastRoute) {
    lastRoute = key;
    state.podTab = 'logs';
    window.scrollTo(0, 0);
  }
  render();
});

// ------------------------------------------------------------------ events

document.addEventListener('click', (event) => {
  const goEl = event.target.closest('[data-go]');
  if (goEl) {
    event.preventDefault();
    go(goEl.dataset.go);
    return;
  }
  const el = event.target.closest('[data-act]');
  if (!el || el.disabled) {
    if (event.target.id === 'modal') closeModal();
    return;
  }
  const { act } = el.dataset;
  const actions = {
    refresh: () => toast('최신 상태를 불러왔습니다(데모).'),
    close: closeModal,
    register: () => openModal(`<div class="modal-head"><h2>클러스터 등록</h2><button data-act="close">×</button></div><div class="modal-body">
      <label class="outlined"><span>클러스터 ID</span><input class="field" value="demo-cluster-d"/></label>
      <label class="outlined"><span>kubeconfig 경로</span><input class="field" value="/path/to/example-kubeconfig"/></label>
      <label class="outlined"><span>Context</span><select class="field"><option>demo-context</option></select></label>
      <label class="outlined"><span>쓰기 권한</span><select class="field"><option>읽기 전용 (조치 실행 안 함)</option><option>허용</option></select></label></div>
      <div class="modal-actions"><button class="btn" data-act="close">취소</button><button class="btn primary" data-act="demo-only">연결 확인 후 등록</button></div>`),
    'demo-only': () => toast('공개 데모에서는 실행하지 않습니다.'),
    'pod-other': () => go(`#/clusters/${POD.cluster}/pods/${POD.ns}/${POD.name}`),
    'helm-diff': () => openModal(`<div class="modal-head"><h2>리비전 비교 · 6 → 7</h2><button data-act="close">×</button></div><div class="modal-body">
      <div class="log-box"><span class="err">-  image: registry.example.com/sample-api:1.4.1</span>\n<span style="color:#b9f6ca">+  image: registry.example.com/sample-api:1.4.2</span>\n   replicas: 2\n<span class="err">-  dbServiceSelector: app=sample-db</span>\n<span style="color:#b9f6ca">+  dbServiceSelector: app=sample-db-v2</span></div>
      <p class="anon" style="margin:10px 0 0">Helm 값 비교로 최근 배포에서 DB Service selector 가 바뀐 것을 확인할 수 있습니다.</p></div>`),
    'crd-schema': () => openModal(`<div class="modal-head"><h2>스키마 · backups.backup.example.io</h2><button data-act="close">×</button></div><div class="modal-body">
      <div class="log-box">spec\n├─ schedule      string   (필수) cron 형식\n├─ retention     integer  보관 개수\n└─ target\n   ├─ pvcName    string   (필수)\n   └─ namespace  string</div></div>`),
    yaml: () => openModal(`<div class="modal-head"><h2>YAML · ${POD.name}</h2><button data-act="close">×</button></div><div class="modal-body">
      <div class="log-box">apiVersion: v1\nkind: Pod\nmetadata:\n  name: ${POD.name}\n  namespace: ${POD.ns}\n  labels:\n    app: sample-api\nspec:\n  containers:\n  - name: sample-api\n    image: registry.example.com/sample-api:1.4.2\n    env:\n    - name: DB_PASSWORD\n      valueFrom:\n        secretKeyRef: { name: sample-db-credentials, key: password }  # 값은 표시하지 않음</div></div>`),
    restart: () => openModal(`<div class="modal-head"><h2>Pod 를 재시작할까요?</h2><button data-act="close">×</button></div><div class="modal-body">
      <p style="margin:0">운영자 이상만 실행할 수 있고, 실행 전에 대상과 쓰기 권한을 다시 확인합니다. 실행 내역은 감사 이력에 남습니다.</p></div>
      <div class="modal-actions"><button class="btn" data-act="close">취소</button><button class="btn danger" data-act="demo-only">재시작</button></div>`, true),
    'scroll-agent': () => document.getElementById('agentCard').scrollIntoView({ behavior: 'smooth' }),
    agent: runAgent,
    fav: () => {
      const { key } = el.dataset;
      if (state.favorites.has(key)) state.favorites.delete(key); else state.favorites.add(key);
      toast(state.favorites.has(key) ? '즐겨찾기에 추가했습니다.' : '즐겨찾기에서 뺐습니다.');
      render();
    },
    tab: () => { state.podTab = el.dataset.tab; render(); },
    toggle: () => {
      const { id } = el.dataset;
      if (state.expanded.has(id)) state.expanded.delete(id); else state.expanded.add(id);
      render();
    },
    'alert-status': () => { state.alertStatus = el.dataset.v; render(); },
    'alert-view': () => { state.alertView = el.dataset.v; render(); },
    'group-ai': () => groupAnalysis(el.dataset.id),
    ack: () => toast('묶음의 알림을 확인 처리했습니다(데모).'),
    reanalyze: () => {
      state.analyzed.add(el.dataset.key);
      toast('다시 분석했습니다. 사람이 누른 분석은 하루 한도에 포함하지 않습니다.');
      render();
    },
    ask: () => ask(el.dataset.q),
    send: () => {
      const input = document.getElementById('chatInput');
      const value = input.value;
      input.value = '';
      ask(value);
    },
    'chat-reset': () => { if (!state.chatBusy) { state.chat = [initialChat()[0]]; render(); } },
    test: () => {
      const { id } = el.dataset;
      const meta = PROVIDER_META[id];
      const p = state.providers[id];
      state.tested[id] = meta.external && !p.keyHint
        ? { ok: false, msg: 'API 키를 입력하거나 저장해 주세요.', sub: '키 없이 연결을 확인할 수 없습니다.' }
        : { ok: true, msg: `연결됨 · ${p.model || meta.models[0]} 응답 확인`, sub: `모델 ${meta.models.length + 6}개 확인 · ${meta.external ? 412 : 98}ms` };
      render();
    },
    save: () => toast('설정을 저장했습니다(데모).'),
    activate: () => {
      const { id } = el.dataset;
      const meta = PROVIDER_META[id];
      const apply = () => {
        state.active = id;
        closeModal();
        toast(`이제 AI 분석에 ${meta.name} 를 사용합니다.`);
        render();
      };
      if (!meta.external) { apply(); return; }
      openModal(`<div class="modal-head"><h2>AI 분석에 ${meta.name} 를 사용할까요?</h2><button data-act="close">×</button></div><div class="modal-body">
        <p style="margin:0">이후 AI 분석·채팅에서 Pod 로그, 이벤트, 리소스 상태 등 클러스터 정보가 ${meta.name} 서비스로 전송됩니다(비밀번호·토큰 형태의 값은 가린 뒤 보냅니다). 사용량만큼 요금이 부과됩니다.</p></div>
        <div class="modal-actions"><button class="btn" data-act="close">취소</button><button class="btn primary" id="confirmActivate">사용</button></div>`, true);
      document.getElementById('confirmActivate').addEventListener('click', apply);
    },
    mode: () => { state.policy.mode = el.dataset.v; render(); },
    'policy-save': () => toast('자동 분석 설정을 저장했습니다(데모).'),
  };
  if (actions[act]) actions[act]();
});

document.addEventListener('input', (event) => {
  const el = event.target;
  if (el.id === 'symptom') document.getElementById('symptomCount').textContent = el.value.length;
  if (el.dataset.act === 'model' || el.dataset.act === 'key') {
    const save = document.getElementById(`save-${el.dataset.id}`);
    if (save) save.disabled = false;
  }
  if (el.dataset.act === 'limit') {
    const n = Number(el.value);
    if (/^\d+$/.test(el.value) && n <= 10000) state.policy.limit = n;
  }
});

document.addEventListener('change', (event) => {
  if (event.target.id === 'alertCluster') {
    state.alertCluster = event.target.value;
    render();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.target.id === 'chatInput' && event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    const value = event.target.value;
    event.target.value = '';
    ask(value);
  }
  if (event.key === 'Escape') closeModal();
});

document.getElementById('themeToggle').addEventListener('click', () => {
  const dark = document.body.classList.toggle('dark');
  document.querySelector('#themeToggle span').textContent = dark ? '다크 모드' : '기본 모드';
});

document.getElementById('demoNote').addEventListener('click', () => {
  go(`#/clusters/${POD.cluster}/pods/${POD.ns}/${POD.name}`);
  setTimeout(() => document.getElementById('agentCard')?.scrollIntoView({ behavior: 'smooth' }), 60);
});

// 예전 데모 주소(#dashboard, #pod 등)도 열리게 한다.
const LEGACY = { '#dashboard': '#/', '#clusters': '#/clusters', '#chat': '#/ai-chat', '#alerts': '#/alerts', '#events': '#/events', '#pod': `#/clusters/${POD.cluster}/pods/${POD.ns}/${POD.name}` };
if (LEGACY[location.hash]) history.replaceState(null, '', LEGACY[location.hash]);
lastRoute = location.hash;
render();
