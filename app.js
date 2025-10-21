
// ============ Data Layer ============
const STORAGE_KEY = 'financeDashboardData_v82';
const SETTINGS_KEY = 'financeDashboardSettings_v82';

function defaultData(){
  return { applications:[], training:[], tasks:[] };
}
function loadData(){
  try{
    const s = localStorage.getItem(STORAGE_KEY);
    return s ? JSON.parse(s) : defaultData();
  }catch(e){ console.error(e); return defaultData(); }
}
function saveData(data){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}
function loadSettings(){
  try{
    const s = localStorage.getItem(SETTINGS_KEY);
    return s ? JSON.parse(s) : { theme:'lover', mit:'', github:{owner:'',repo:'',branch:'main',path:'data.json',token:'',auto:false} };
  }catch(e){ return { theme:'lover', mit:'', github:{owner:'',repo:'',branch:'main',path:'data.json',token:'',auto:false} }; }
}
function saveSettings(cfg){
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(cfg));
}

// Apply theme
function applyThemeFromSettings(){
  const cfg = loadSettings();
  const body = document.body;
  body.classList.remove('theme-lover','theme-dark','theme-minimal','theme-ocean');
  body.classList.add('theme-' + (cfg.theme || 'lover'));
  const sel = document.getElementById('themeSelect');
  if(sel){ sel.value = cfg.theme || 'lover'; sel.onchange = () => {
    const s = loadSettings(); s.theme = sel.value; saveSettings(s); applyThemeFromSettings();
  };}
}

// ============ Quick Actions Palette ============
function buildQuickPalette(){
  if(document.getElementById('quickPalette')) return;
  const wrap = document.createElement('div');
  wrap.id = 'quickPalette';
  wrap.innerHTML = `
    <div class="qp-panel">
      <h3>Quick Actions</h3>
      <div class="qp-grid">
        <button data-action="newApp" class="btn">＋ New Application</button>
        <button data-action="newTrain" class="btn">＋ Log Training</button>
        <button data-action="newTask" class="btn">＋ New Task</button>
        <button data-action="goApps" class="btn">Go to Applications</button>
        <button data-action="goTrain" class="btn">Go to Training</button>
        <button data-action="goTasks" class="btn">Go to Tasks</button>
        <button data-action="goSettings" class="btn">Go to Settings</button>
        <button data-action="export" class="btn">Export JSON</button>
      </div>
    </div>`;
  document.body.appendChild(wrap);
  wrap.addEventListener('click', (e)=>{
    if(e.target===wrap) wrap.classList.remove('show');
  });
  wrap.querySelectorAll('button[data-action]').forEach(b=>{
    b.addEventListener('click', ()=>{
      const act = b.getAttribute('data-action');
      switch(act){
        case 'newApp': window.location.href = 'applications.html#new'; break;
        case 'newTrain': window.location.href = 'training.html#new'; break;
        case 'newTask': window.location.href = 'tasks.html#new'; break;
        case 'goApps': window.location.href = 'applications.html'; break;
        case 'goTrain': window.location.href = 'training.html'; break;
        case 'goTasks': window.location.href = 'tasks.html'; break;
        case 'goSettings': window.location.href = 'settings.html'; break;
        case 'export': exportJSON(); break;
      }
      wrap.classList.remove('show');
    });
  });
}

function openQuickPalette(){ document.getElementById('quickPalette').classList.add('show'); }

// ============ Dashboard ============
function initDashboard(){
  const cfg = loadSettings();
  const data = loadData();
  // KPIs
  const kpiWrap = document.getElementById('kpiWrap');
  if(kpiWrap){
    const applied = data.applications.length;
    const interviewing = data.applications.filter(a=>a.status==='Interview').length;
    const offers = data.applications.filter(a=>a.status==='Offer').length;
    kpiWrap.innerHTML = `
      <div class="kpi-pill">Applied: <b>${applied}</b></div>
      <div class="kpi-pill">Interview: <b>${interviewing}</b></div>
      <div class="kpi-pill">Offers: <b>${offers}</b></div>`;
  }
  // MIT
  const mitInput = document.getElementById('mitInput');
  const mitSaved = document.getElementById('mitSaved');
  const saveMit = document.getElementById('saveMit');
  if(mitInput){
    mitInput.value = cfg.mit || '';
    saveMit.onclick = () => {
      const s = loadSettings();
      s.mit = mitInput.value;
      saveSettings(s);
      mitSaved.textContent = "Saved.";
      setTimeout(()=>mitSaved.textContent='',1500);
    };
  }
  // Follow-ups soon
  const tb = document.getElementById('followTable')?.querySelector('tbody');
  if(tb){
    const upcoming = data.applications
      .filter(a=>a.follow && new Date(a.follow) >= new Date(Date.now()-86400000))
      .sort((a,b)=> new Date(a.follow)-new Date(b.follow))
      .slice(0,8);
    tb.innerHTML = upcoming.map(a=>`<tr>
      <td>${a.follow||''}</td>
      <td>${a.company||''}</td>
      <td>${a.role||''}</td>
      <td><a href="applications.html" class="btn">Open</a></td>
    </tr>`).join('') || '<tr><td colspan="4">No upcoming follow-ups.</td></tr>';
  }
}

// ============ Applications ============
function initApplications(){
  const data = loadData();
  const tbody = document.getElementById('appsTable').querySelector('tbody');
  const modal = document.getElementById('appModal');
  const addBtn = document.getElementById('addAppBtn');
  const saveBtn = document.getElementById('appSave');
  const cancelBtn = document.getElementById('appCancel');
  const search = document.getElementById('searchApps');

  function render(){
    const q = (search.value||'').toLowerCase();
    const rows = data.applications.filter(a=>{
      const s = `${a.date} ${a.company} ${a.role} ${a.status}`.toLowerCase();
      return s.includes(q);
    }).map((a,i)=>`<tr>
      <td>${a.date||''}</td><td>${a.company||''}</td><td>${a.role||''}</td>
      <td>${a.status||''}</td><td>${a.follow||''}</td>
      <td>
        <button class="btn" data-edit="${i}">Edit</button>
        <button class="btn" data-del="${i}">Delete</button>
      </td>
    </tr>`).join('');
    tbody.innerHTML = rows || '<tr><td colspan="6">No applications yet.</td></tr>';
  }
  render();

  function openModal(prefill){
    modal.classList.add('show');
    document.getElementById('appDate').value = prefill?.date || new Date().toISOString().slice(0,10);
    document.getElementById('appCompany').value = prefill?.company || '';
    document.getElementById('appRole').value = prefill?.role || '';
    document.getElementById('appStatus').value = prefill?.status || 'Applied';
    document.getElementById('appFollow').value = prefill?.follow || '';
    saveBtn.dataset.editing = prefill?.__idx ?? '';
  }
  function closeModal(){ modal.classList.remove('show'); }

  addBtn.onclick = ()=> openModal();
  cancelBtn.onclick = closeModal;
  modal.addEventListener('click', (e)=>{ if(e.target===modal) closeModal(); });

  saveBtn.onclick = ()=>{
    const item = {
      date: document.getElementById('appDate').value,
      company: document.getElementById('appCompany').value,
      role: document.getElementById('appRole').value,
      status: document.getElementById('appStatus').value,
      follow: document.getElementById('appFollow').value
    };
    const idx = saveBtn.dataset.editing;
    if(idx!==''){
      data.applications[parseInt(idx)] = item;
    }else{
      data.applications.push(item);
    }
    saveData(data); render(); closeModal();
  };

  tbody.addEventListener('click', (e)=>{
    const t = e.target;
    if(t.dataset.edit){
      const i = parseInt(t.dataset.edit);
      const pre = {...data.applications[i], __idx:i};
      openModal(pre);
    }else if(t.dataset.del){
      const i = parseInt(t.dataset.del);
      if(confirm('Delete this application?')){
        data.applications.splice(i,1);
        saveData(data); render();
      }
    }
  });

  // deep link to new
  if(location.hash === '#new') addBtn.click();

  search.oninput = render;
}

// ============ Training ============
function initTraining(){
  const data = loadData();
  const tbody = document.getElementById('trainTable').querySelector('tbody');
  const modal = document.getElementById('trainModal');
  const addBtn = document.getElementById('addTrainBtn');
  const saveBtn = document.getElementById('trSave');
  const cancelBtn = document.getElementById('trCancel');

  function render(){
    tbody.innerHTML = data.training.map((t,i)=>`<tr>
      <td>${t.date||''}</td><td>${t.course||''}</td><td>${t.source||''}</td>
      <td>${t.hours||''}</td><td>${t.done||'No'}</td>
      <td><button class="btn" data-del="${i}">Delete</button></td>
    </tr>`).join('') || '<tr><td colspan="6">No training logged.</td></tr>';
  }
  render();

  function openModal(){ modal.classList.add('show');
    document.getElementById('trDate').value = new Date().toISOString().slice(0,10);
    document.getElementById('trCourse').value='';
    document.getElementById('trSource').value='';
    document.getElementById('trHours').value='1';
    document.getElementById('trDone').value='No';
  }
  function closeModal(){ modal.classList.remove('show'); }

  addBtn.onclick = openModal;
  cancelBtn.onclick = closeModal;
  modal.addEventListener('click', (e)=>{ if(e.target===modal) closeModal(); });

  saveBtn.onclick = ()=>{
    data.training.push({
      date: document.getElementById('trDate').value,
      course: document.getElementById('trCourse').value,
      source: document.getElementById('trSource').value,
      hours: document.getElementById('trHours').value,
      done: document.getElementById('trDone').value
    });
    saveData(data); render(); closeModal();
  };

  tbody.addEventListener('click', (e)=>{
    if(e.target.dataset.del){
      const i = parseInt(e.target.dataset.del);
      if(confirm('Delete this entry?')){
        data.training.splice(i,1);
        saveData(data); render();
      }
    }
  });

  if(location.hash === '#new') addBtn.click();
}

// ============ Tasks ============
function initTasks(){
  const data = loadData();
  const tbody = document.getElementById('tasksTable').querySelector('tbody');
  const modal = document.getElementById('taskModal');
  const addBtn = document.getElementById('addTaskBtn');
  const saveBtn = document.getElementById('tkSave');
  const cancelBtn = document.getElementById('tkCancel');

  function render(){
    tbody.innerHTML = data.tasks.map((t,i)=>`<tr>
      <td>${t.title||''}</td><td>${t.due||''}</td><td>${t.priority||''}</td><td>${t.status||''}</td>
      <td><button class="btn" data-del="${i}">Delete</button></td>
    </tr>`).join('') || '<tr><td colspan="5">No tasks yet.</td></tr>';
  }
  render();

  function openModal(){
    modal.classList.add('show');
    document.getElementById('tkTitle').value='';
    document.getElementById('tkDue').value='';
    document.getElementById('tkPri').value='Normal';
    document.getElementById('tkStat').value='To Do';
  }
  function closeModal(){ modal.classList.remove('show'); }

  addBtn.onclick = openModal;
  cancelBtn.onclick = closeModal;
  modal.addEventListener('click', (e)=>{ if(e.target===modal) closeModal(); });

  saveBtn.onclick = ()=>{
    data.tasks.push({
      title: document.getElementById('tkTitle').value,
      due: document.getElementById('tkDue').value,
      priority: document.getElementById('tkPri').value,
      status: document.getElementById('tkStat').value
    });
    saveData(data); render(); closeModal();
  };

  tbody.addEventListener('click', (e)=>{
    if(e.target.dataset.del){
      const i = parseInt(e.target.dataset.del);
      if(confirm('Delete this task?')){
        data.tasks.splice(i,1);
        saveData(data); render();
      }
    }
  });

  if(location.hash === '#new') addBtn.click();
}

// ============ Settings (Export/Import + GitHub Sync) ============
function exportJSON(){
  const data = loadData();
  const blob = new Blob([JSON.stringify(data,null,2)], {type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'finance_dashboard_data.json';
  a.click();
  URL.revokeObjectURL(a.href);
}

async function githubGetSHA(owner, repo, path, branch, token){
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${encodeURIComponent(path)}?ref=${encodeURIComponent(branch)}`;
  const res = await fetch(url, { headers: { 'Authorization': token ? `Bearer ${token}` : undefined, 'Accept':'application/vnd.github+json' } });
  if(res.status===404) return null;
  if(!res.ok) throw new Error('GET SHA failed: ' + res.status);
  const j = await res.json();
  return j.sha;
}
async function githubPut(owner, repo, path, branch, token, contentBase64, shaIfAny){
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${encodeURIComponent(path)}`;
  const body = {
    message: `Update ${path} via Finance Dashboard`,
    content: contentBase64,
    branch: branch
  };
  if(shaIfAny) body.sha = shaIfAny;
  const res = await fetch(url, {
    method:'PUT',
    headers:{
      'Authorization': token ? `Bearer ${token}` : undefined,
      'Accept':'application/vnd.github+json',
      'Content-Type':'application/json'
    },
    body: JSON.stringify(body)
  });
  if(!res.ok) throw new Error('PUT failed: ' + res.status + ' ' + (await res.text()));
  return await res.json();
}
async function githubGet(owner, repo, path, branch, token){
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${encodeURIComponent(path)}?ref=${encodeURIComponent(branch)}`;
  const res = await fetch(url, { headers: { 'Authorization': token ? `Bearer ${token}` : undefined, 'Accept':'application/vnd.github+json' } });
  if(!res.ok) throw new Error('GET content failed: ' + res.status + ' ' + (await res.text()));
  const j = await res.json();
  return atob(j.content.replace(/\n/g,''));
}

async function doPushGh(msgEl){
  const cfg = loadSettings().github;
  if(!cfg.owner || !cfg.repo || !cfg.branch || !cfg.path || !cfg.token){
    msgEl.textContent = 'Missing GitHub settings.'; return;
  }
  msgEl.textContent = 'Pushing...';
  try{
    const data = loadData();
    const content = btoa(unescape(encodeURIComponent(JSON.stringify(data))));
    const sha = await githubGetSHA(cfg.owner,cfg.repo,cfg.path,cfg.branch,cfg.token);
    await githubPut(cfg.owner,cfg.repo,cfg.path,cfg.branch,cfg.token, content, sha);
    msgEl.textContent = 'Pushed successfully ✅';
  }catch(e){
    console.error(e); msgEl.textContent = 'Push failed: ' + e.message;
  }
}
async function doPullGh(msgEl){
  const cfg = loadSettings().github;
  if(!cfg.owner || !cfg.repo || !cfg.branch || !cfg.path || !cfg.token){
    msgEl.textContent = 'Missing GitHub settings.'; return;
  }
  msgEl.textContent = 'Pulling...';
  try{
    const txt = await githubGet(cfg.owner,cfg.repo,cfg.path,cfg.branch,cfg.token);
    const obj = JSON.parse(txt);
    saveData(obj);
    msgEl.textContent = 'Pulled & loaded ✅';
    // refresh simple tables if present
    if(document.getElementById('appsTable')) initApplications();
    if(document.getElementById('trainTable')) initTraining();
    if(document.getElementById('tasksTable')) initTasks();
    if(document.getElementById('kpiWrap')) initDashboard();
  }catch(e){
    console.error(e); msgEl.textContent = 'Pull failed: ' + e.message;
  }
}

// ============ Page Boot ============
function boot(){
  applyThemeFromSettings();
  buildQuickPalette();
  const quick = document.getElementById('quickBtn');
  if(quick){ quick.onclick = openQuickPalette; }
  document.addEventListener('keydown', (e)=>{
    if((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='k'){
      e.preventDefault(); openQuickPalette();
    }
  });

  // Determine page by presence of elements
  if(document.getElementById('kpiWrap')) initDashboard();
  if(document.getElementById('appsTable')) initApplications();
  if(document.getElementById('trainTable')) initTraining();
  if(document.getElementById('tasksTable')) initTasks();

  // Settings wiring
  const exportBtn = document.getElementById('exportBtn');
  if(exportBtn) exportBtn.onclick = exportJSON;
  const importFile = document.getElementById('importFile');
  if(importFile){
    importFile.onchange = async ()=>{
      const f = importFile.files[0]; if(!f) return;
      const txt = await f.text();
      const obj = JSON.parse(txt);
      saveData(obj);
      alert('Imported ✅');
      if(document.getElementById('appsTable')) initApplications();
      if(document.getElementById('trainTable')) initTraining();
      if(document.getElementById('tasksTable')) initTasks();
      if(document.getElementById('kpiWrap')) initDashboard();
    };
  }

  // GitHub settings
  const ghOwner = document.getElementById('ghOwner');
  if(ghOwner){
    const s = loadSettings();
    ghOwner.value = s.github.owner || '';
    document.getElementById('ghRepo').value = s.github.repo || '';
    document.getElementById('ghBranch').value = s.github.branch || 'main';
    document.getElementById('ghPath').value = s.github.path || 'data.json';
    document.getElementById('ghToken').value = s.github.token || '';
    document.getElementById('ghAuto').checked = !!s.github.auto;

    document.getElementById('ghSave').onclick = ()=>{
      const cfg = loadSettings();
      cfg.github = {
        owner: ghOwner.value.trim(),
        repo: document.getElementById('ghRepo').value.trim(),
        branch: document.getElementById('ghBranch').value.trim() || 'main',
        path: document.getElementById('ghPath').value.trim() || 'data.json',
        token: document.getElementById('ghToken').value.trim(),
        auto: document.getElementById('ghAuto').checked
      };
      saveSettings(cfg);
      document.getElementById('ghMsg').textContent = 'Saved.';
      setTimeout(()=>document.getElementById('ghMsg').textContent='',1500);
    };
    document.getElementById('ghPush').onclick = ()=> doPushGh(document.getElementById('ghMsg'));
    document.getElementById('ghPull').onclick = ()=> doPullGh(document.getElementById('ghMsg'));

    // Auto pull on load
    if(s.github.auto){
      doPullGh(document.getElementById('ghMsg'));
      // Auto push on page hide/close
      window.addEventListener('pagehide', ()=>{
        doPushGh(document.getElementById('ghMsg'));
      });
    }
  }
}

document.addEventListener('DOMContentLoaded', boot);
