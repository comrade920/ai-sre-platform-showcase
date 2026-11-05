const views=[...document.querySelectorAll('.view')];
const nav=[...document.querySelectorAll('[data-view]')];

function showView(id){
  views.forEach(view=>view.classList.toggle('active',view.id===id));
  document.querySelectorAll('nav [data-view]').forEach(button=>button.classList.toggle('active',button.dataset.view===id));
  history.replaceState(null,'',`#${id}`);
  window.scrollTo(0,0);
}

nav.forEach(button=>button.addEventListener('click',()=>showView(button.dataset.view)));

const eventData=[
  ['Unhealthy','sample-app','Pod / sample-api-7d8c9f','Readiness probe failed: HTTP probe returned statuscode 500','18','오전 11:29:42'],
  ['BackOff','sample-app','Pod / sample-api-7d8c9f','Back-off restarting failed container sample-api','11','오전 11:28:34'],
  ['FailedScheduling','reports','Pod / reports-worker-0','storageclass.storage.k8s.io premium-block not found','4','오전 11:26:10'],
  ['Unhealthy','checkout','Pod / checkout-api-6f775d','Readiness probe failed: connection refused','7','오전 11:24:03'],
  ['FailedMount','analytics','Pod / batch-runner-0','Unable to attach or mount volumes','3','오전 11:18:57'],
  ['ImagePullBackOff','tools','Pod / image-worker-5658','Back-off pulling image registry.example.invalid/worker','6','오전 11:12:21'],
  ['Unhealthy','monitoring','Pod / metrics-agent-p8s2','Liveness probe failed: timeout','5','오전 11:07:33'],
];
document.querySelector('#eventRows').innerHTML=eventData.map(row=>`<tr>${row.map(value=>`<td>${value}</td>`).join('')}</tr>`).join('');

document.querySelector('#runAgent').addEventListener('click',event=>{
  const button=event.currentTarget;
  button.textContent='✓ 조회하며 분석 중...';
  button.disabled=true;
  setTimeout(()=>{
    document.querySelector('#agentResult').classList.remove('hidden');
    button.textContent='✓ 다시 분석';
    button.disabled=false;
    document.querySelector('#agentResult').scrollIntoView({behavior:'smooth',block:'nearest'});
  },750);
});

const clusterModal=document.querySelector('#clusterModal');
document.querySelector('#registerCluster').addEventListener('click',()=>clusterModal.classList.remove('hidden'));
document.querySelector('#closeModal').addEventListener('click',()=>clusterModal.classList.add('hidden'));
document.querySelector('#cancelModal').addEventListener('click',()=>clusterModal.classList.add('hidden'));
clusterModal.addEventListener('click',event=>{if(event.target===clusterModal)clusterModal.classList.add('hidden')});

const initial=location.hash.slice(1);
showView(document.querySelector(`#${initial}`)?initial:'dashboard');
