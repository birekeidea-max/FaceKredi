const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const state = { members: [], selectedMemberId: null, livenessOk: false, livenessNonce: null, stream: null };

async function api(path, opts = {}) {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json', ...(opts.headers||{}) }, ...opts });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) throw new Error(data.error || data.details || `HTTP ${res.status}`);
  return data;
}

function fmt(n) { return Number(n||0).toLocaleString('fr-FR', { maximumFractionDigits: 2 }); }
function pill(text, cls='') { return `<span class="badge ${cls}">${text}</span>`; }

function setApiStatus(ok, text) {
  const el = $('#apiStatus'); el.textContent = text; el.className = `pill ${ok ? 'pill-ok' : 'pill-bad'}`;
}

function renderStats(dash) {
  const s = $('#stats'); s.innerHTML = '';
  const items = [
    ['Membres', dash.members], ['Épargne totale', `${fmt(dash.savings_total)} USD`],
    ['Prêts actifs', dash.active_loans], ['En attente', dash.pending_loans]
  ];
  for (const [label, value] of items) {
    const t = $('#statTpl').content.cloneNode(true);
    t.querySelector('.stat-label').textContent = label;
    t.querySelector('.stat-value').textContent = value;
    s.appendChild(t);
  }
}

function memberOption(m) { return `<option value="${m.member.id}">${m.member.full_name} (#${m.member.id})</option>`; }

function renderMembers(members) {
  state.members = members;
  const tbody = $('#membersTable tbody');
  if (!members.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="muted" style="padding:28px;text-align:center;">Aucun membre enregistré. Créez un nouveau membre pour commencer.</td></tr>`;
  } else {
    tbody.innerHTML = members.map(m => {
      const loans = m.loans || [];
      const active = loans.filter(l => ['active','approved','pending'].includes(l.status)).length;
      const loanBadges = loans.slice(0,3).map(l => pill(l.status, l.status==='repaid'||l.status==='active'?'ok':l.status==='pending'?'warn':'bad')).join(' ');
      return `<tr>
        <td><strong>${m.member.full_name}</strong><div class="muted small">${m.member.phone} · ${m.member.city||''}</div></td>
        <td>${pill(m.member.risk_profile, m.member.risk_profile==='bon_payeur'?'ok':m.member.risk_profile==='retard_recent'?'bad':'warn')}</td>
        <td>${fmt(m.savings_balance)} USD</td>
        <td>${active} actif(s)<div>${loanBadges||''}</div></td>
        <td>${m.has_face ? pill('Enrôlé','ok') : pill('Absent','warn')}</td>
        <td class="row">
          <button class="btn ghost" data-action="select" data-id="${m.member.id}">Sélectionner</button>
          ${loans.filter(l=>l.status==='pending').map(l=>`<button class="btn primary" data-action="approve" data-loan="${l.id}">Approuver #${l.id}</button>`).join('')}
          ${loans.filter(l=>['active','approved'].includes(l.status)).map(l=>`<button class="btn" data-action="repay" data-loan="${l.id}">Rembourser #${l.id}</button>`).join('')}
        </td>
      </tr>`;
    }).join('');
  }
  const opts = members.map(memberOption).join('');
  ['#memberSelect','#opMember','#historyMember'].forEach(id => { $(id).innerHTML = `<option value="">-- choisir --</option>` + opts; });
  if (state.selectedMemberId && members.some(m => m.member.id === state.selectedMemberId)) {
    ['#memberSelect','#opMember','#historyMember'].forEach(id => { $(id).value = String(state.selectedMemberId); });
  } else {
    state.selectedMemberId = null;
  }
}

function setAgent(id, title, body, tone='') {
  const el = $(`#agent-${id}`); el.querySelector('.agent-name').textContent = title;
  const b = el.querySelector('.agent-body'); b.textContent = body; b.style.color = tone==='bad'?'#fda4af':tone==='ok'?'#86efac':'#cfe0ff';
}

function showFaceResult(face, member, kyc) {
  const lines = [];
  if (face.best) lines.push(`Meilleur score: ${face.best.full_name} (#${face.best.member_id}) = ${(face.best.score*100).toFixed(1)}%`);
  if (face.second) lines.push(`Second: ${face.second.full_name} = ${(face.second.score*100).toFixed(1)}%`);
  lines.push(`Seuil: ${(face.threshold*100).toFixed(0)}% | Match: ${face.match ? 'oui' : 'non'} | Ambigu: ${face.ambiguous ? 'oui' : 'non'}`);
  if (member) lines.push(`Membre identifié: ${member.member.full_name} (${member.member.risk_profile})`);
  $('#faceResult').textContent = lines.join('\n') || 'Aucun résultat';
  if (kyc) {
    setAgent('kyc','Agent KYC', `${kyc.message}\nStatut: ${kyc.status}\nProchaine étape: ${kyc.next_step}\nMode: ${kyc.mode||'local'}`, kyc.status==='verifie'?'ok':kyc.status==='a_verifier'?'bad':'');
  }
}

async function refresh() {
  try {
    const d = await api('/api/dashboard');
    renderStats(d.data);
    renderMembers(d.members);
    setApiStatus(true, 'API connectée');
  } catch (e) {
    setApiStatus(false, 'API indisponible');
    console.error(e);
  }
}

async function startCamera() {
  try {
    if (state.stream) return state.stream;
    state.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 }, audio: false });
    $('#video').srcObject = state.stream;
    $('#livenessStatus').textContent = 'Caméra active. Faites le contrôle de présence.';
    return state.stream;
  } catch (e) {
    $('#livenessStatus').textContent = 'Caméra indisponible: ' + e.message;
    throw e;
  }
}

function captureDescriptor() {
  const video = $('#video');
  if (!video.videoWidth) throw new Error('Caméra non prête');
  const w=64,h=64; const c=document.createElement('canvas'); c.width=w; c.height=h; const ctx=c.getContext('2d');
  ctx.drawImage(video,0,0,w,h);
  const img=ctx.getImageData(0,0,w,h).data;
  const desc=[]; // simple grayscale downsample + local contrast
  for(let y=0;y<h;y+=4){
    for(let x=0;x<w;x+=4){
      let sum=0,count=0;
      for(let yy=0;yy<4;yy++) for(let xx=0;xx<4;xx++){ const i=((y+yy)*w+(x+xx))*4; sum += (img[i]*0.299+img[i+1]*0.587+img[i+2]*0.114); count++; }
      desc.push(sum/count/255);
    }
  }
  // normalize
  const mean=desc.reduce((a,b)=>a+b,0)/desc.length;
  const variance=desc.reduce((a,b)=>a+(b-mean)*(b-mean),0)/desc.length || 1;
  const std=Math.sqrt(variance);
  return { descriptor: desc.map(v => (v-mean)/std), quality: Math.max(0, Math.min(1, 1 - variance)) };
}

function captureFaceImage() {
  const video = $('#video');
  if (!video.videoWidth) throw new Error('Caméra non prête');
  const width = Math.min(640, video.videoWidth);
  const height = Math.round(width * video.videoHeight / video.videoWidth);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d').drawImage(video, 0, 0, width, height);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
  return { image_base64: dataUrl.split(',')[1], mime_type: 'image/jpeg' };
}

async function livenessCheck() {
  const a=captureDescriptor();
  $('#livenessStatus').textContent = 'Présence étape 1/2 capturée. Bougez légèrement la tête...';
  await new Promise(r=>setTimeout(r,900));
  const b=captureDescriptor();
  // distance should be similar but not identical; very identical can indicate static image; very different = moved too much
  let dot=0,na=0,nb=0; for(let i=0;i<a.descriptor.length;i++){dot+=a.descriptor[i]*b.descriptor[i];na+=a.descriptor[i]*a.descriptor[i];nb+=b.descriptor[i]*b.descriptor[i]}
  const sim = dot/(Math.sqrt(na)*Math.sqrt(nb)||1);
  state.livenessOk = sim > 0.75 && sim < 0.9995;
  state.livenessNonce = Date.now().toString();
  $('#livenessStatus').textContent = state.livenessOk ? `Présence vérifiée (similarité ${sim.toFixed(3)}).` : `Présence insuffisante (similarité ${sim.toFixed(3)}). Recommencez.`;
  return state.livenessOk;
}

async function identifyFace() {
  try {
    if (!state.livenessOk) await livenessCheck();
    const cap=captureDescriptor();
    const img=captureFaceImage();
    $('#faceResult').textContent = 'Analyse faciale en cours...';
    const res=await api('/api/face/identify',{method:'POST', body: JSON.stringify({descriptor:cap.descriptor, quality:cap.quality, liveness_ok: state.livenessOk, ...img})});
    showFaceResult(res.data.face, res.data.member, res.data.agents?.kyc);
    if (res.data.member) { state.selectedMemberId = res.data.member.member.id; ['#memberSelect','#opMember','#historyMember'].forEach(id=>$(id).value=String(state.selectedMemberId)); loadHistory(state.selectedMemberId); }
    await refresh();
  } catch(e) { $('#faceResult').textContent = 'Erreur identification: ' + e.message; setAgent('kyc','Agent KYC','Erreur: '+e.message,'bad'); }
}

async function enrollFaceForMember(memberId) {
  if (!state.livenessOk) await livenessCheck();
  const cap = captureDescriptor();
  const img = captureFaceImage();
  await api('/api/face/enroll', {method:'POST', body: JSON.stringify({member_id: memberId, descriptor: cap.descriptor, quality: cap.quality, liveness_ok: state.livenessOk, ...img})});
  return cap;
}

async function enrollFace() {
  try {
    const memberId = Number($('#memberSelect').value);
    if (!memberId) throw new Error('Sélectionnez un membre');
    $('#faceResult').textContent = 'Enrôlement Face ID en cours...';
    await enrollFaceForMember(memberId);
    $('#faceResult').textContent = `Visage enrôlé pour le membre #${memberId}.`;
    $('#enrollFaceStatus').textContent = `Face ID: membre #${memberId} enrôlé.`;
    await refresh();
  } catch(e) { $('#faceResult').textContent = 'Erreur enrôlement: ' + e.message; }
}

async function createMember(e){
  e.preventDefault();
  const fd=new FormData(e.target); const body=Object.fromEntries(fd.entries());
  const btn = $('#createMemberBtn');
  btn.disabled = true;
  $('#memberMsg').textContent = 'Création du membre en cours...';
  try{
    if (!state.stream) await startCamera();
    $('#enrollFaceStatus').textContent = 'Face ID: contrôle de présence en cours...';
    if (!state.livenessOk) await livenessCheck();
    $('#enrollFaceStatus').textContent = 'Face ID: capture en cours...';

    const r=await api('/api/members',{method:'POST',body:JSON.stringify(body)});
    const memberId = r.data.member.id;
    $('#memberMsg').textContent = `Membre créé (#${memberId}). Enregistrement Face ID...`;

    await enrollFaceForMember(memberId);
    $('#enrollFaceStatus').textContent = `Face ID enregistré pour ${r.data.member.full_name} (#${memberId}).`;
    $('#memberMsg').textContent = `Membre créé avec Face ID: ${r.data.member.full_name} (#${memberId}).`;
    $('#faceResult').textContent = `Enrôlement terminé: ${r.data.member.full_name} (#${memberId}) peut être identifié par Face ID.`;

    e.target.reset();
    state.livenessOk = false;
    await refresh();
    ['#memberSelect','#opMember','#historyMember'].forEach(id => { const el=$(id); if(el) el.value=String(memberId); });
    state.selectedMemberId = memberId;
  }catch(err){
    console.error(err);
    $('#memberMsg').textContent='Erreur: '+ (err.message || 'Échec de création/enrôlement');
    $('#enrollFaceStatus').textContent = 'Face ID: échec. Vérifiez caméra, présence et connexion API.';
  } finally {
    btn.disabled = false;
  }
}

async function deposit(){
  try{
    const member_id=Number($('#opMember').value); const amount=Number($('#depositAmount').value);
    if(!member_id) throw new Error('Choisir un membre');
    const r=await api('/api/transactions/deposit',{method:'POST',body:JSON.stringify({member_id,amount,note:'Dépôt guichet'})});
    $('#opMsg').textContent=`Dépôt enregistré. Nouveau solde: ${fmt(r.data.savings_balance)} USD`;
    if(r.agents?.ops) setAgent('ops','Agent Opérationnel & Relance', `${r.agents.ops.summary}\n\nMessage client:\n${r.agents.ops.client_message}\n\nMode: ${r.agents.ops.mode||'local'}`,'ok');
    await refresh(); if(state.selectedMemberId) loadHistory(state.selectedMemberId);
  }catch(e){ $('#opMsg').textContent='Erreur: '+e.message; }
}

async function simulateLoan(){
  try{
    const member_id=Number($('#opMember').value); const amount=Number($('#loanAmount').value); const duration_months=Number($('#loanDuration').value);
    if(!member_id) throw new Error('Choisir un membre');
    const r=await api('/api/loans/simulate',{method:'POST',body:JSON.stringify({member_id,amount,duration_months})});
    const s=r.data.simulation, c=r.agents.credit;
    setAgent('credit','Agent Crédit & Risque', `Recommandation: ${c.recommendation}\nRisque: ${c.risk_level} (${c.risk_score}/100)\nMontant suggéré: ${fmt(c.suggested_amount)} USD\nTaux: ${c.interest_rate}% | Mensualité: ${fmt(s.monthly_payment)} USD\n\nExplication:\n- ${(c.explanation||[]).join('\n- ')}\n\nAttention:\n- ${(c.attention_points||[]).join('\n- ')}\n\nMode: ${c.mode||'local'}`, c.risk_level==='eleve'?'bad':'ok');
    $('#opMsg').textContent = `Simulation: total dû ${fmt(s.total_due)} USD, mensualité ${fmt(s.monthly_payment)} USD. Validation humaine requise.`;
  }catch(e){ $('#opMsg').textContent='Erreur: '+e.message; setAgent('credit','Agent Crédit & Risque','Erreur: '+e.message,'bad'); }
}

async function requestLoan(){
  try{
    const member_id=Number($('#opMember').value); const amount=Number($('#loanAmount').value); const duration_months=Number($('#loanDuration').value);
    const r=await api('/api/loans/request',{method:'POST',body:JSON.stringify({member_id,amount,duration_months,reason:'Demande via FaceKredi'})});
    const c=r.agents.credit, o=r.agents.ops;
    setAgent('credit','Agent Crédit & Risque', `Demande #${r.data.request.loan_id}\nRecommandation: ${c.recommendation}\nRisque: ${c.risk_level} (${c.risk_score}/100)\nMontant suggéré: ${fmt(c.suggested_amount)} USD\n- ${(c.explanation||[]).join('\n- ')}\n\nValidation finale: opérateur humain.`, c.risk_level==='eleve'?'bad':'ok');
    setAgent('ops','Agent Opérationnel & Relance', `${o.summary}\n\nMessage client:\n${o.client_message}\n\nMode: ${o.mode||'local'}`,'ok');
    $('#opMsg').textContent = `Demande de prêt #${r.data.request.loan_id} créée (en attente).`;
    await refresh();
  }catch(e){ $('#opMsg').textContent='Erreur: '+e.message; }
}

async function loadHistory(memberId){
  memberId = Number(memberId || $('#historyMember').value || state.selectedMemberId);
  if(!memberId) return;
  state.selectedMemberId = memberId;
  const r=await api(`/api/members/${memberId}/history`);
  const d=r.data;
  const items=[];
  items.push(`<div class="history-item"><div class="meta">Profil</div><strong>${d.member.full_name}</strong> — ${d.member.phone} — ${d.member.city||''} — risque ${d.member.risk_profile}</div>`);
  d.transactions.forEach(t=>{ items.push(`<div class="history-item"><div class="meta">${t.created_at} · ${t.kind} · ${t.status}</div><div>${t.details||''}</div>${t.amount!=null?`<div><strong>${fmt(t.amount)} USD</strong></div>`:''}</div>`); });
  $('#historyBox').innerHTML = items.join('') || '<div class="muted">Aucun historique.</div>';
}

document.addEventListener('click', async (e)=>{
  const btn=e.target.closest('button[data-action]'); if(!btn) return;
  const id=Number(btn.dataset.id); const loan=Number(btn.dataset.loan);
  if(btn.dataset.action==='select'){ state.selectedMemberId=id; ['#memberSelect','#opMember','#historyMember'].forEach(s=>$(s).value=String(id)); await loadHistory(id); }
  if(btn.dataset.action==='approve'){
    const r=await api(`/api/loans/${loan}/approve`,{method:'POST',body:JSON.stringify({approve:true,operator:'operateur_demo'})});
    if(r.agents?.ops) setAgent('ops','Agent Opérationnel & Relance', `${r.agents.ops.summary}\n\n${r.agents.ops.client_message}`,'ok');
    await refresh(); loadHistory(state.selectedMemberId);
  }
  if(btn.dataset.action==='repay'){
    const amount=Number(prompt('Montant du remboursement', '50')||0); if(!amount) return;
    const r=await api(`/api/loans/${loan}/repay`,{method:'POST',body:JSON.stringify({amount})});
    if(r.agents?.ops) setAgent('ops','Agent Opérationnel & Relance', `${r.agents.ops.summary}\n\n${r.agents.ops.client_message}`,'ok');
    await refresh(); loadHistory(state.selectedMemberId);
  }
});

$('#startCamBtn').addEventListener('click', startCamera);
$('#livenessBtn').addEventListener('click', livenessCheck);
$('#identifyBtn').addEventListener('click', identifyFace);
$('#enrollBtn').addEventListener('click', enrollFace);
$('#memberForm').addEventListener('submit', createMember);
$('#depositBtn').addEventListener('click', deposit);
$('#simulateBtn').addEventListener('click', simulateLoan);
$('#requestLoanBtn').addEventListener('click', requestLoan);
$('#refreshBtn').addEventListener('click', refresh);
$('#loadHistoryBtn').addEventListener('click', ()=>loadHistory());
['#memberSelect','#opMember','#historyMember'].forEach(id=>$(id).addEventListener('change',e=>{state.selectedMemberId=Number(e.target.value)||null;}));

refresh();
