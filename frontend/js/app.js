// ============================================================
// APP.JS — Main Application Controller
// ============================================================

// ─── AUTH STATE ───
const auth = {
  user: JSON.parse(localStorage.getItem('fm_user') || 'null'),
  token: localStorage.getItem('fm_token'),

  isLoggedIn() { return !!this.token && !!this.user; },

  login(token, user) {
    this.token = token;
    this.user  = user;
    localStorage.setItem('fm_token', token);
    localStorage.setItem('fm_user', JSON.stringify(user));
  },

  logout() {
    this.token = null;
    this.user  = null;
    localStorage.removeItem('fm_token');
    localStorage.removeItem('fm_user');
    showPage('login-page');
    renderAuthNav();
  }
};

// ─── TOAST ───
function toast(msg, type = 'info') {
  const c = document.getElementById('toast-container');
  const t = document.createElement('div');
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  t.className = `toast ${type}`;
  t.innerHTML = `<span>${icons[type]}</span><span>${msg}</span>`;
  c.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transform = 'translateX(120px)'; t.style.transition = 'all .3s'; setTimeout(() => t.remove(), 300); }, 3500);
}

// ─── PAGE ROUTING ───
function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const pg = document.getElementById(pageId);
  if (pg) { pg.classList.add('active'); window.scrollTo(0,0); }
  // Update active nav
  document.querySelectorAll('.nav-item').forEach(n => {
    n.classList.toggle('active', n.dataset.page === pageId);
  });
}

// ─── MODAL HELPERS ───
function openModal(id) { document.getElementById(id)?.classList.add('open'); }
function closeModal(id) { document.getElementById(id)?.classList.remove('open'); }

// ─── STAR RATING ───
function initStarSelect(container, onSelect) {
  const stars = container.querySelectorAll('span');
  let current = 0;
  stars.forEach((s, i) => {
    s.addEventListener('mouseenter', () => stars.forEach((x,j) => x.classList.toggle('active', j <= i)));
    s.addEventListener('mouseleave', () => stars.forEach((x,j) => x.classList.toggle('active', j < current)));
    s.addEventListener('click', () => { current = i+1; onSelect(current); stars.forEach((x,j) => x.classList.toggle('active', j < current)); });
  });
}

// ─── RENDER AUTH NAV ───
function renderAuthNav() {
  const sidebar = document.getElementById('sidebar');
  const nav     = document.getElementById('sidebar-nav');
  const footer  = document.getElementById('sidebar-footer');
  const mainContent = document.getElementById('main-content');

  if (!auth.isLoggedIn()) {
    sidebar.style.display = 'none';
    mainContent.style.marginLeft = '0';
    mainContent.style.marginRight = '0';
    // FIX #14: hide topbar on auth pages
    const topbar = document.querySelector('.topbar');
    if (topbar) topbar.style.display = 'none';
    return;
  }

  // Show topbar when logged in
  const topbar = document.querySelector('.topbar');
  if (topbar) topbar.style.display = 'flex';

  sidebar.style.display = 'flex';
  mainContent.style.marginLeft = document.body.dir === 'rtl' ? '0' : '260px';
  mainContent.style.marginRight = document.body.dir === 'rtl' ? '260px' : '0';

  const role = auth.user.role;
  let navItems = [];

  if (role === 'admin') {
    navItems = [
      { icon: '📊', label: 'dashboard', page: 'admin-dash' },
      { icon: '👥', label: 'users',     page: 'admin-users' },
      { icon: '💼', label: 'jobs',      page: 'admin-jobs' },
      { icon: '💳', label: 'payments',  page: 'admin-payments' },
      { icon: '📈', label: 'analytics', page: 'admin-analytics' },
      { icon: '🤖', label: 'aiAssistant', page: 'ai-chat' },
    ];
  } else if (role === 'client') {
    navItems = [
      { icon: '📊', label: 'dashboard',      page: 'client-dash' },
      { icon: '💼', label: 'myJobs',         page: 'client-jobs' },
      { icon: '👥', label: 'freelancers',    page: 'browse-freelancers' },
      { icon: '📋', label: 'applications',   page: 'client-applications' },
      { icon: '💳', label: 'myPayments',     page: 'client-payments' },
    ];
  } else if (role === 'freelancer') {
    navItems = [
      { icon: '📊', label: 'dashboard',      page: 'freelancer-dash' },
      { icon: '🔍', label: 'jobs',           page: 'browse-jobs' },
      { icon: '📋', label: 'myApplications', page: 'freelancer-apps' },
      { icon: '⭐', label: 'ratings',        page: 'freelancer-ratings' },
      { icon: '🛠️', label: 'mySkills',      page: 'manage-skills' },
    ];
  }

  nav.innerHTML = `<div class="nav-section">
    <div class="nav-section-label">Main</div>
    ${navItems.map(item => `
      <button class="nav-item" data-page="${item.page}" onclick="showPage('${item.page}'); loadPage('${item.page}');">
        <span class="nav-icon">${item.icon}</span>
        <span data-i18n="${item.label}">${i18n.t(item.label)}</span>
      </button>`).join('')}
  </div>
  <div class="nav-section">
    <div class="nav-section-label">Account</div>
    <button class="nav-item" data-page="profile" onclick="showPage('profile'); loadProfile();">
      <span class="nav-icon">👤</span>
      <span data-i18n="profile">${i18n.t('profile')}</span>
    </button>
  </div>`;

  // User card in footer
  const u = auth.user;
  const initials = (u.first_name?.[0] || u.username[0]).toUpperCase();
  footer.innerHTML = `
    <div class="user-card" onclick="showPage('profile'); loadProfile();">
      <div class="user-avatar">${initials}</div>
      <div class="user-info">
        <div class="user-name">${u.first_name || u.username}</div>
        <div class="user-role">${u.role}</div>
      </div>
    </div>
    <button class="btn btn-secondary btn-sm" style="width:100%;margin-top:8px;justify-content:center;" onclick="auth.logout();">
      🚪 <span data-i18n="logout">${i18n.t('logout')}</span>
    </button>`;
}

// ─── PAGE LOADERS ───
async function loadPage(page) {
  const loaders = {
    'admin-dash':          loadAdminDash,
    'admin-users':         loadAdminUsers,
    'admin-jobs':          loadAdminJobsTable,
    'admin-payments':      loadAdminPayments,
    'admin-analytics':     loadAnalytics,
    'ai-chat':             initAiChat,
    'client-dash':         loadClientDash,
    'client-jobs':         loadClientJobs,
    'browse-freelancers':  loadFreelancers,
    'client-applications': loadClientApplicationsPage,
    'client-payments':     loadClientPayments,
    'freelancer-dash':     loadFreelancerDash,
    'browse-jobs':         loadBrowseJobs,
    'freelancer-apps':     loadMyApplications,
    'freelancer-ratings':  loadMyRatings,
    'manage-skills':       loadManageSkills,
    'profile':             loadProfile,
  };
  if (loaders[page]) loaders[page]();
}

// ─── ADMIN DASHBOARD ───
async function loadAdminDash() {
  try {
    const d = await api.admin.analytics();
    const c = d.counts;
    document.getElementById('admin-kpis').innerHTML = `
      <div class="kpi-card"><div class="kpi-icon blue">👥</div><div class="kpi-body"><div class="kpi-value">${c.total_users}</div><div class="kpi-label" data-i18n="totalUsers">${i18n.t('totalUsers')}</div></div></div>
      <div class="kpi-card"><div class="kpi-icon green">💼</div><div class="kpi-body"><div class="kpi-value">${c.total_jobs}</div><div class="kpi-label" data-i18n="totalJobs">${i18n.t('totalJobs')}</div></div></div>
      <div class="kpi-card"><div class="kpi-icon purple">📋</div><div class="kpi-body"><div class="kpi-value">${c.total_applications}</div><div class="kpi-label" data-i18n="totalApplications">${i18n.t('totalApplications')}</div></div></div>
      <div class="kpi-card"><div class="kpi-icon pink">💰</div><div class="kpi-body"><div class="kpi-value">$${parseFloat(c.total_revenue||0).toLocaleString()}</div><div class="kpi-label" data-i18n="totalRevenue">${i18n.t('totalRevenue')}</div></div></div>
      <div class="kpi-card"><div class="kpi-icon cyan">🏆</div><div class="kpi-body"><div class="kpi-value">${parseFloat(c.avg_rating||0).toFixed(1)}</div><div class="kpi-label">Avg Rating</div></div></div>
      <div class="kpi-card"><div class="kpi-icon yellow">⭐</div><div class="kpi-body"><div class="kpi-value">${c.total_ratings}</div><div class="kpi-label" data-i18n="totalRatings">${i18n.t('totalRatings')}</div></div></div>`;

    // Job status donut
    renderDonut('jobs-donut', d.jobsByStatus);
    // Top skills bar
    renderSkillsBar('skills-bar', d.topSkills);
    // Revenue trend
    renderRevenueLine('revenue-line', d.monthlyRevenue);
    // Top freelancers
    renderTopFreelancers(d.topFreelancers);
  } catch(e) { toast(e.message, 'error'); }
}

function renderDonut(canvasId, data) {
  if (!data?.length) return;
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const colors = { open:'#3b82f6', in_progress:'#06b6d4', completed:'#10b981', cancelled:'#64748b' };
  const slices = data.map(d => ({ label: d.status, value: parseInt(d.count), color: colors[d.status] || '#8b5cf6' }));
  const total = slices.reduce((a,b) => a+b.value, 0);
  if (!total) return;
  let angle = -Math.PI/2;
  const cx = canvas.width/2, cy = canvas.height/2, r = Math.min(cx,cy) - 20;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  slices.forEach(s => {
    const sweep = (s.value/total) * Math.PI*2;
    ctx.beginPath(); ctx.moveTo(cx,cy); ctx.arc(cx,cy,r,angle,angle+sweep);
    ctx.closePath(); ctx.fillStyle = s.color; ctx.fill();
    ctx.beginPath(); ctx.arc(cx,cy,r*0.5,0,Math.PI*2); ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--surface').trim() || '#1a2035'; ctx.fill();
    angle += sweep;
  });
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--text').trim() || '#e2e8f0';
  ctx.font = `bold 18px Syne,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(total, cx, cy-8);
  ctx.font = '12px DM Sans,sans-serif'; ctx.fillText('Total', cx, cy+10);
}

function renderSkillsBar(divId, skills) {
  if (!skills?.length) return;
  const div = document.getElementById(divId);
  if (!div) return;
  const max = Math.max(...skills.map(s=>s.count));
  div.innerHTML = skills.map(s => `
    <div style="margin-bottom:10px;">
      <div style="display:flex;justify-content:space-between;margin-bottom:4px;font-size:12px;">
        <span>${s.skill}</span><span>${s.count}</span>
      </div>
      <div class="progress-bar"><div class="progress-fill purple" style="width:${(s.count/max*100).toFixed(0)}%"></div></div>
    </div>`).join('');
}

function renderRevenueLine(divId, data) {
  if (!data?.length) return;
  const div = document.getElementById(divId);
  if (!div) return;
  const max = Math.max(...data.map(d=>parseFloat(d.revenue)||0));
  div.innerHTML = `<div style="display:flex;align-items:flex-end;gap:8px;height:120px;padding-top:10px;">` +
    [...data].reverse().map(d => {
      const h = max ? ((parseFloat(d.revenue)||0)/max*100) : 10;
      return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;">
        <div style="flex:1;display:flex;align-items:flex-end;width:100%;">
          <div style="width:100%;height:${h}%;background:linear-gradient(180deg,#3b82f6,#8b5cf6);border-radius:4px 4px 0 0;min-height:4px;transition:height .6s ease;"></div>
        </div>
        <div style="font-size:9px;color:var(--text3);white-space:nowrap;">${d.month?.slice(5)||''}</div>
      </div>`;
    }).join('') + '</div>';
}

function renderTopFreelancers(data) {
  const div = document.getElementById('top-freelancers');
  if (!div) return;
  if (!data?.length) { div.innerHTML = '<div class="empty-state"><p>No ratings yet</p></div>'; return; }
  div.innerHTML = data.map((f,i) => `
    <div style="display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--border);">
      <div style="width:28px;height:28px;border-radius:50%;background:linear-gradient(135deg,#3b82f6,#8b5cf6);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;color:#fff;">${i+1}</div>
      <div style="flex:1;">
        <div style="font-weight:600;font-size:14px;">${f.first_name} ${f.last_name}</div>
        <div style="font-size:11px;color:var(--text3);">@${f.username}</div>
      </div>
      <div style="text-align:right;">
        <div style="color:#f59e0b;font-weight:700;">★ ${parseFloat(f.avg_stars).toFixed(1)}</div>
        <div style="font-size:11px;color:var(--text3);">${f.num_ratings} reviews</div>
      </div>
    </div>`).join('');
}

// ─── ADMIN USERS ───
async function loadAdminUsers() {
  const tbody = document.getElementById('users-tbody');
  try {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:30px;">Loading...</td></tr>';
    const users = await api.admin.users();
    if (!users.length) { tbody.innerHTML = '<tr><td colspan="6"><div class="empty-state"><p>No users found</p></div></td></tr>'; return; }
    tbody.innerHTML = users.map(u => `
      <tr>
        <td>${u.user_id}</td>
        <td><strong>${u.first_name} ${u.last_name}</strong><br><small class="text-muted">@${u.username}</small></td>
        <td>${u.email}</td>
        <td><span class="badge badge-${u.role}">${u.role}</span></td>
        <td>${u.nationality||'-'}</td>
        <td>
          ${u.role !== 'admin' ? `<button class="btn btn-danger btn-sm" onclick="deleteUser(${u.user_id})">🗑️</button>` : '<span class="text-muted">Protected</span>'}
        </td>
      </tr>`).join('');
  } catch(e) { toast(e.message,'error'); }
}

async function deleteUser(id) {
  if (!confirm('Delete this user?')) return;
  try { await api.admin.deleteUser(id); toast('User deleted','success'); loadAdminUsers(); }
  catch(e) { toast(e.message,'error'); }
}

// ─── ADMIN JOBS TABLE ───
async function loadAdminJobsTable() {
  const tbody = document.getElementById('admin-jobs-tbody');
  try {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:30px;">Loading...</td></tr>';
    const jobs = await api.admin.jobs();
    tbody.innerHTML = jobs.map(j => `
      <tr>
        <td>${j.job_id}</td>
        <td><strong>${j.job_title}</strong></td>
        <td>${j.first_name} ${j.last_name}</td>
        <td><span class="badge badge-${j.status==='in_progress'?'inprogress':j.status}">${statusLabel(j.status)}</span></td>
        <td>$${parseFloat(j.budget||0).toLocaleString()}</td>
        <td>${j.deadline||'-'}</td>
      </tr>`).join('');
  } catch(e) { toast(e.message,'error'); }
}

// ─── ADMIN PAYMENTS ───
async function loadAdminPayments() {
  const tbody = document.getElementById('admin-pay-tbody');
  try {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:30px;">Loading...</td></tr>';
    const pays = await api.admin.payments();
    tbody.innerHTML = pays.map(p => `
      <tr>
        <td>${p.pay_id}</td>
        <td>${p.job_title||'-'}</td>
        <td>${p.client_first||''} ${p.client_last||''}</td>
        <td>${p.f_first||''} ${p.f_last||''}</td>
        <td>$${parseFloat(p.amount||0).toLocaleString()}</td>
        <td>$${parseFloat(p.comm_amount||0).toLocaleString()}</td>
        <td><span class="badge badge-${p.p_status}">${p.p_status}</span></td>
      </tr>`).join('');
  } catch(e) { toast(e.message,'error'); }
}

// ─── ANALYTICS ───
async function loadAnalytics() {
  try {
    const d = await api.admin.analytics();
    const c = d.counts;
    document.getElementById('analytics-kpis').innerHTML = `
      <div class="kpi-card"><div class="kpi-icon blue">👤</div><div class="kpi-body"><div class="kpi-value">${c.total_clients}</div><div class="kpi-label" data-i18n="totalClients">${i18n.t('totalClients')}</div></div></div>
      <div class="kpi-card"><div class="kpi-icon green">🧑‍💻</div><div class="kpi-body"><div class="kpi-value">${c.total_freelancers}</div><div class="kpi-label" data-i18n="totalFreelancers">${i18n.t('totalFreelancers')}</div></div></div>
      <div class="kpi-card"><div class="kpi-icon purple">✅</div><div class="kpi-body"><div class="kpi-value">${c.completed_jobs}</div><div class="kpi-label" data-i18n="completedJobs">${i18n.t('completedJobs')}</div></div></div>
      <div class="kpi-card"><div class="kpi-icon pink">💎</div><div class="kpi-body"><div class="kpi-value">$${parseFloat(c.total_commission||0).toLocaleString()}</div><div class="kpi-label" data-i18n="totalCommission">${i18n.t('totalCommission')}</div></div></div>`;
    renderSkillsBar('analytics-skills', d.topSkills);
    renderRevenueLine('analytics-revenue', d.monthlyRevenue);
  } catch(e) { toast(e.message,'error'); }
}

// ─── CLIENT DASHBOARD ───
async function loadClientDash() {
  try {
    const jobs = await api.jobs.my();
    const open = jobs.filter(j=>j.status==='open').length;
    const ip   = jobs.filter(j=>j.status==='in_progress').length;
    const done = jobs.filter(j=>j.status==='completed').length;
    document.getElementById('client-kpis').innerHTML = `
      <div class="kpi-card"><div class="kpi-icon blue">💼</div><div class="kpi-body"><div class="kpi-value">${jobs.length}</div><div class="kpi-label" data-i18n="totalJobs">${i18n.t('totalJobs')}</div></div></div>
      <div class="kpi-card"><div class="kpi-icon green">🟢</div><div class="kpi-body"><div class="kpi-value">${open}</div><div class="kpi-label" data-i18n="openJobs">${i18n.t('openJobs')}</div></div></div>
      <div class="kpi-card"><div class="kpi-icon cyan">⚡</div><div class="kpi-body"><div class="kpi-value">${ip}</div><div class="kpi-label">In Progress</div></div></div>
      <div class="kpi-card"><div class="kpi-icon purple">✅</div><div class="kpi-body"><div class="kpi-value">${done}</div><div class="kpi-label" data-i18n="completedJobs">${i18n.t('completedJobs')}</div></div></div>`;
    // Recent jobs preview
    const recent = document.getElementById('client-recent-jobs');
    if (recent) {
      recent.innerHTML = jobs.slice(0,5).map(j => `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid var(--border);">
          <div><div style="font-weight:600;font-size:14px;">${j.job_title}</div><div style="font-size:12px;color:var(--text3);">$${j.budget||0} • ${j.deadline||'No deadline'}</div></div>
          <span class="badge badge-${j.status==='in_progress'?'inprogress':j.status}">${statusLabel(j.status)}</span>
        </div>`).join('') || '<div class="empty-state"><p>No jobs yet</p></div>';
    }
  } catch(e) { toast(e.message,'error'); }
}

// ─── CLIENT JOBS ───
async function loadClientJobs() {
  const container = document.getElementById('client-jobs-list');
  try {
    container.innerHTML = '<div class="skeleton" style="height:120px;margin-bottom:12px;"></div>'.repeat(3);
    const jobs = await api.jobs.my();
    if (!jobs.length) { container.innerHTML = `<div class="empty-state"><div class="icon">💼</div><h3>${i18n.t('noJobs')}</h3><p>Post your first job to get started</p></div>`; return; }
    container.innerHTML = jobs.map(j => `
      <div class="job-card" style="margin-bottom:12px;">
        <div class="job-card-header">
          <div><div class="job-title">${j.job_title}</div></div>
          <span class="badge badge-${j.status==='in_progress'?'inprogress':j.status}">${statusLabel(j.status)}</span>
        </div>
        <div class="job-desc">${j.description||'No description'}</div>
        <div class="job-meta">
          <span>💰 $${parseFloat(j.budget||0).toLocaleString()}</span>
          <span>📅 ${j.deadline||'No deadline'}</span>
        </div>
        <div class="skills-wrap">${(j.skills||[]).map(s=>`<span class="skill-tag">${s}</span>`).join('')}</div>
        <div style="display:flex;gap:8px;margin-top:14px;">
          <button class="btn btn-secondary btn-sm" onclick="viewJobApplications(${j.job_id},'${j.job_title}')">📋 Applications</button>
          <button class="btn btn-secondary btn-sm" onclick="openEditJob(${j.job_id})">✏️</button>
          <button class="btn btn-danger btn-sm" onclick="doDeleteJob(${j.job_id})">🗑️</button>
          ${j.status==='completed'?`<button class="btn btn-success btn-sm" onclick="openPayment(${j.job_id})">💳 Pay</button>`:''}
        </div>
      </div>`).join('');
  } catch(e) { toast(e.message,'error'); }
}

async function doDeleteJob(id) {
  if (!confirm('Delete this job?')) return;
  try { await api.jobs.delete(id); toast('Job deleted','success'); loadClientJobs(); }
  catch(e) { toast(e.message,'error'); }
}

async function openEditJob(id) {
  const job = await api.jobs.get(id);
  document.getElementById('edit-job-id').value = id;
  document.getElementById('edit-job-title').value = job.job_title;
  document.getElementById('edit-job-desc').value = job.description||'';
  document.getElementById('edit-job-budget').value = job.budget||'';
  document.getElementById('edit-job-deadline').value = job.deadline||'';
  document.getElementById('edit-job-status').value = job.status;
  document.getElementById('edit-job-skills').value = (job.skills||[]).join(', ');
  openModal('edit-job-modal');
}

async function submitEditJob() {
  const id = document.getElementById('edit-job-id').value;
  const d = {
    job_title: document.getElementById('edit-job-title').value,
    description: document.getElementById('edit-job-desc').value,
    budget: document.getElementById('edit-job-budget').value,
    deadline: document.getElementById('edit-job-deadline').value,
    status: document.getElementById('edit-job-status').value,
    skills: document.getElementById('edit-job-skills').value.split(',').map(s=>s.trim()).filter(Boolean)
  };
  try { await api.jobs.update(id, d); toast('Job updated','success'); closeModal('edit-job-modal'); loadClientJobs(); }
  catch(e) { toast(e.message,'error'); }
}

async function submitNewJob() {
  const d = {
    job_title: document.getElementById('new-job-title').value,
    description: document.getElementById('new-job-desc').value,
    budget: document.getElementById('new-job-budget').value,
    deadline: document.getElementById('new-job-deadline').value,
    skills: document.getElementById('new-job-skills').value.split(',').map(s=>s.trim()).filter(Boolean)
  };
  try { await api.jobs.create(d); toast('Job posted!','success'); closeModal('post-job-modal'); loadClientJobs(); }
  catch(e) { toast(e.message,'error'); }
}

// ─── VIEW JOB APPLICATIONS (CLIENT) ───
async function viewJobApplications(jobId, jobTitle) {
  document.getElementById('app-modal-title').textContent = `Applications for "${jobTitle}"`;
  const list = document.getElementById('app-modal-list');
  list.innerHTML = '<p style="text-align:center">Loading...</p>';
  openModal('applications-modal');
  try {
    const apps = await api.applications.forJob(jobId);
    if (!apps.length) { list.innerHTML = `<div class="empty-state"><p>${i18n.t('noApplications')}</p></div>`; return; }
    list.innerHTML = apps.map(a => `
      <div class="card mb-4">
        <div style="display:flex;align-items:center;gap:14px;margin-bottom:12px;">
          <div class="fl-avatar" style="width:42px;height:42px;font-size:16px;">${a.first_name[0].toUpperCase()}</div>
          <div style="flex:1;">
            <div style="font-weight:700;">${a.first_name} ${a.last_name}</div>
            <div style="font-size:12px;color:var(--text3);">@${a.username} • ★ ${parseFloat(a.avg_rating||0).toFixed(1)}</div>
          </div>
          <span class="badge badge-${a.status}">${a.status}</span>
        </div>
        <div style="font-size:13px;color:var(--text2);margin-bottom:10px;">${a.experience||'No bio provided'}</div>
        <div class="skills-wrap" style="margin-bottom:12px;">${(a.skills||[]).map(s=>`<span class="skill-tag">${s}</span>`).join('')}</div>
        ${a.status==='pending' ? `
          <div style="display:flex;gap:8px;">
            <button class="btn btn-success btn-sm" onclick="setAppStatus(${a.application_id},'accepted')">✅ ${i18n.t('accept')}</button>
            <button class="btn btn-danger btn-sm" onclick="setAppStatus(${a.application_id},'rejected')">❌ ${i18n.t('reject')}</button>
          </div>` : ''}
      </div>`).join('');
  } catch(e) { list.innerHTML = `<p style="color:var(--red)">${e.message}</p>`; }
}

async function setAppStatus(id, status) {
  try { await api.applications.setStatus(id, status); toast(`Application ${status}`,'success'); document.getElementById('applications-modal').classList.remove('open'); loadClientJobs(); }
  catch(e) { toast(e.message,'error'); }
}

// ─── CLIENT APPLICATIONS PAGE ───
async function loadClientApplicationsPage() {
  const jobs = await api.jobs.my();
  const div = document.getElementById('client-apps-content');
  div.innerHTML = '<p>Loading...</p>';
  let html = '';
  for (const j of jobs) {
    try {
      const apps = await api.applications.forJob(j.job_id);
      if (!apps.length) continue;
      html += `<div class="card mb-6"><div class="card-header"><div class="card-title">${j.job_title}</div><span class="badge badge-${j.status==='in_progress'?'inprogress':j.status}">${statusLabel(j.status)}</span></div>` +
        apps.map(a => `<div style="display:flex;align-items:center;gap:14px;padding:12px 0;border-bottom:1px solid var(--border);">
          <div class="fl-avatar" style="width:38px;height:38px;font-size:14px;">${a.first_name[0].toUpperCase()}</div>
          <div style="flex:1;"><div style="font-weight:600;font-size:14px;">${a.first_name} ${a.last_name}</div><div style="font-size:12px;color:var(--text3);">★ ${parseFloat(a.avg_rating||0).toFixed(1)}</div></div>
          <span class="badge badge-${a.status}">${a.status}</span>
          ${a.status==='pending'?`<button class="btn btn-success btn-sm" onclick="setAppStatus(${a.application_id},'accepted')">Accept</button><button class="btn btn-danger btn-sm" onclick="setAppStatus(${a.application_id},'rejected')">Reject</button>`:''}
        </div>`).join('') + '</div>';
    } catch {}
  }
  div.innerHTML = html || `<div class="empty-state"><div class="icon">📋</div><h3>No applications yet</h3></div>`;
}

// ─── CLIENT PAYMENTS ───
async function loadClientPayments() {
  const tbody = document.getElementById('client-pay-tbody');
  try {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:30px;">Loading...</td></tr>';
    const pays = await api.payments.my();
    tbody.innerHTML = pays.length ? pays.map(p=>`
      <tr>
        <td>${p.job_title}</td>
        <td>${p.f_first} ${p.f_last}</td>
        <td>$${parseFloat(p.amount||0).toLocaleString()}</td>
        <td>${p.pay_method}</td>
        <td><span class="badge badge-${p.p_status}">${p.p_status}</span></td>
      </tr>`).join('') : '<tr><td colspan="5"><div class="empty-state"><p>No payments yet</p></div></td></tr>';
  } catch(e) { toast(e.message,'error'); }
}

// ─── PAYMENT MODAL ───
async function openPayment(jobId) {
  // Find accepted application
  try {
    const apps = await api.applications.forJob(jobId);
    const accepted = apps.find(a=>a.status==='accepted');
    if (!accepted) { toast('No accepted freelancer for this job','error'); return; }
    document.getElementById('pay-app-id').value = accepted.application_id;
    document.getElementById('pay-job-title').textContent = `Pay for: Job #${jobId}`;
    document.getElementById('pay-freelancer').textContent = `Freelancer: ${accepted.first_name} ${accepted.last_name}`;
    openModal('payment-modal');
  } catch(e) { toast(e.message,'error'); }
}

async function submitPayment() {
  const d = {
    application_id: document.getElementById('pay-app-id').value,
    pay_method: document.getElementById('pay-method').value,
    amount: document.getElementById('pay-amount').value
  };
  try { await api.payments.create(d); toast('Payment processed!','success'); closeModal('payment-modal'); loadClientJobs(); loadClientPayments(); }
  catch(e) { toast(e.message,'error'); }
}

// ─── BROWSE JOBS (FREELANCER) ───
async function loadBrowseJobs() {
  const container = document.getElementById('browse-jobs-grid');
  const s = document.getElementById('job-search')?.value||'';
  const st= document.getElementById('job-status-filter')?.value||'';
  try {
    container.innerHTML = '<div class="skeleton" style="height:200px;border-radius:12px;"></div>'.repeat(3);
    const jobs = await api.jobs.all({ search:s, status:st||'open' });
    if (!jobs.length) { container.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><div class="icon">🔍</div><h3>${i18n.t('noJobs')}</h3></div>`; return; }
    container.innerHTML = jobs.map(j => `
      <div class="job-card" onclick="openJobDetail(${j.job_id})">
        <div class="job-card-header">
          <div><div class="job-title">${j.job_title}</div><div class="job-client">By ${j.first_name} ${j.last_name}</div></div>
          <span class="badge badge-${j.status==='in_progress'?'inprogress':j.status}">${statusLabel(j.status)}</span>
        </div>
        <div class="job-desc">${j.description||'No description'}</div>
        <div class="job-meta">
          <span>💰 $${parseFloat(j.budget||0).toLocaleString()}</span>
          <span>📅 ${j.deadline||'Flexible'}</span>
        </div>
        <div class="skills-wrap">${(j.skills||[]).map(s=>`<span class="skill-tag">${s}</span>`).join('')}</div>
      </div>`).join('');
  } catch(e) { toast(e.message,'error'); }
}

async function openJobDetail(id) {
  try {
    const j = await api.jobs.get(id);
    document.getElementById('job-detail-title').textContent = j.job_title;
    document.getElementById('job-detail-body').innerHTML = `
      <div style="margin-bottom:16px;display:flex;gap:8px;align-items:center;">
        <span class="badge badge-${j.status==='in_progress'?'inprogress':j.status}">${statusLabel(j.status)}</span>
        <span style="font-size:13px;color:var(--text3)">By ${j.first_name} ${j.last_name}</span>
      </div>
      <div style="font-size:14px;color:var(--text2);margin-bottom:16px;">${j.description||'No description'}</div>
      <div class="job-meta" style="margin-bottom:16px;">
        <span>💰 $${parseFloat(j.budget||0).toLocaleString()}</span>
        <span>📅 ${j.deadline||'Flexible'}</span>
      </div>
      <div class="skills-wrap" style="margin-bottom:20px;">${(j.skills||[]).map(s=>`<span class="skill-tag">${s}</span>`).join('')}</div>
      ${j.status==='open' ? `<button class="btn btn-primary" onclick="applyToJob(${j.job_id})">🚀 ${i18n.t('apply')}</button>` : ''}`;
    openModal('job-detail-modal');
  } catch(e) { toast(e.message,'error'); }
}

async function applyToJob(jobId) {
  try { await api.applications.apply(jobId); toast('Application submitted!','success'); closeModal('job-detail-modal'); }
  catch(e) { toast(e.message,'error'); }
}

// ─── FREELANCER DASHBOARD ───
async function loadFreelancerDash() {
  try {
    const apps = await api.applications.mine();
    const me   = await api.freelancers.me();
    const pending  = apps.filter(a=>a.status==='pending').length;
    const accepted = apps.filter(a=>a.status==='accepted').length;
    document.getElementById('fl-kpis').innerHTML = `
      <div class="kpi-card"><div class="kpi-icon blue">📋</div><div class="kpi-body"><div class="kpi-value">${apps.length}</div><div class="kpi-label">Total Applications</div></div></div>
      <div class="kpi-card"><div class="kpi-icon yellow">⏳</div><div class="kpi-body"><div class="kpi-value">${pending}</div><div class="kpi-label">Pending</div></div></div>
      <div class="kpi-card"><div class="kpi-icon green">✅</div><div class="kpi-body"><div class="kpi-value">${accepted}</div><div class="kpi-label">Accepted</div></div></div>
      <div class="kpi-card"><div class="kpi-icon purple">⭐</div><div class="kpi-body"><div class="kpi-value">${parseFloat(me.avg_rating||0).toFixed(1)}</div><div class="kpi-label">Rating</div></div></div>`;
    // Recent apps
    const recent = document.getElementById('fl-recent-apps');
    if (recent) {
      recent.innerHTML = apps.slice(0,5).map(a => `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid var(--border);">
          <div><div style="font-weight:600;font-size:14px;">${a.job_title}</div><div style="font-size:12px;color:var(--text3);">By ${a.client_first} ${a.client_last}</div></div>
          <span class="badge badge-${a.status}">${a.status}</span>
        </div>`).join('') || '<div class="empty-state"><p>No applications yet</p></div>';
    }
  } catch(e) { toast(e.message,'error'); }
}

// ─── MY APPLICATIONS (FREELANCER) ───
async function loadMyApplications() {
  const tbody = document.getElementById('my-apps-tbody');
  try {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:30px;">Loading...</td></tr>';
    const apps = await api.applications.mine();
    tbody.innerHTML = apps.length ? apps.map(a=>`
      <tr>
        <td><strong>${a.job_title}</strong></td>
        <td>${a.client_first} ${a.client_last}</td>
        <td>$${parseFloat(a.budget||0).toLocaleString()}</td>
        <td>${a.deadline||'-'}</td>
        <td><span class="badge badge-${a.status}">${a.status}</span></td>
      </tr>`).join('') : `<tr><td colspan="5"><div class="empty-state"><p>${i18n.t('noApplications')}</p></div></td></tr>`;
  } catch(e) { toast(e.message,'error'); }
}

// ─── MY RATINGS ───
async function loadMyRatings() {
  const div = document.getElementById('my-ratings-list');
  try {
    const me = await api.freelancers.me();
    const rats = await api.freelancers.ratings(me.freelancer_id);
    const avg = rats.length ? (rats.reduce((a,r)=>a+r.stars,0)/rats.length).toFixed(1) : '0.0';
    document.getElementById('my-avg-rating').innerHTML = `<span style="font-size:48px;font-weight:800;color:#f59e0b;">${avg}</span><span style="font-size:24px;color:#f59e0b;margin-left:4px;">★</span><div style="font-size:13px;color:var(--text3)">${rats.length} reviews</div>`;
    div.innerHTML = rats.length ? rats.map(r=>`
      <div class="card mb-4">
        <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
          <strong>${r.first_name} ${r.last_name}</strong>
          <div style="color:#f59e0b;">${'★'.repeat(r.stars)}${'☆'.repeat(5-r.stars)}</div>
        </div>
        <div style="font-size:14px;color:var(--text2);">${r.comment||'No comment'}</div>
        <div style="font-size:11px;color:var(--text3);margin-top:8px;">${r.rating_date}</div>
      </div>`).join('') : `<div class="empty-state"><p>${i18n.t('noRatings')}</p></div>`;
  } catch(e) { toast(e.message,'error'); }
}

// ─── MANAGE SKILLS ───
let currentSkills = [];
async function loadManageSkills() {
  try {
    const me = await api.freelancers.me();
    currentSkills = me.skills || [];
    renderSkillsEdit();
    document.getElementById('skill-freelancer-id').value = me.freelancer_id;
  } catch(e) { toast(e.message,'error'); }
}

function renderSkillsEdit() {
  const div = document.getElementById('skills-editor');
  div.innerHTML = currentSkills.map((s,i) => `
    <div class="skill-tag" style="padding:6px 12px;display:inline-flex;align-items:center;gap:6px;margin:4px;">
      ${s}
      <button onclick="removeSkill(${i})" style="background:none;border:none;color:var(--red);cursor:pointer;font-size:14px;line-height:1;">×</button>
    </div>`).join('') || '<p style="color:var(--text3);font-size:13px;">No skills added yet</p>';
}

function removeSkill(i) { currentSkills.splice(i,1); renderSkillsEdit(); }
function addSkillInput() {
  const val = document.getElementById('new-skill-input').value.trim();
  if (!val) return;
  if (!currentSkills.includes(val)) { currentSkills.push(val); renderSkillsEdit(); }
  document.getElementById('new-skill-input').value = '';
}

async function saveSkills() {
  const id = document.getElementById('skill-freelancer-id').value;
  try { await api.freelancers.updateSkills(id, currentSkills); toast('Skills saved!','success'); }
  catch(e) { toast(e.message,'error'); }
}

// ─── BROWSE FREELANCERS ───
async function loadFreelancers() {
  const grid = document.getElementById('freelancers-grid');
  const s = document.getElementById('fl-search')?.value||'';
  const sk= document.getElementById('fl-skill-filter')?.value||'';
  try {
    grid.innerHTML = '<div class="skeleton" style="height:200px;border-radius:12px;"></div>'.repeat(3);
    const fls = await api.freelancers.all({ search:s, skill:sk });
    if (!fls.length) { grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1;"><div class="icon">👥</div><h3>No freelancers found</h3></div>'; return; }
    grid.innerHTML = fls.map(f => `
      <div class="freelancer-card">
        <div class="fl-header">
          <div class="fl-avatar">${f.first_name[0].toUpperCase()}</div>
          <div>
            <div class="fl-name">${f.first_name} ${f.last_name}</div>
            <div class="fl-username">@${f.username}</div>
            <div class="stars">★ ${parseFloat(f.avg_rating||0).toFixed(1)} <span style="color:var(--text3);font-size:11px;">(${f.total_ratings} reviews)</span></div>
          </div>
        </div>
        <div class="fl-exp">${f.experience||'No bio provided'}</div>
        <div class="skills-wrap" style="margin-bottom:12px;">${(f.skills||[]).map(s=>`<span class="skill-tag">${s}</span>`).join('')}</div>
        <button class="btn btn-secondary btn-sm" onclick="openRateModal(${f.freelancer_id},'${f.first_name} ${f.last_name}')">⭐ Rate</button>
      </div>`).join('');
  } catch(e) { toast(e.message,'error'); }
}

// ─── RATING MODAL ───
let rateStars = 0;
function openRateModal(flId, name) {
  document.getElementById('rate-fl-id').value = flId;
  document.getElementById('rate-modal-title').textContent = `Rate ${name}`;
  rateStars = 0;
  document.querySelectorAll('#rate-stars span').forEach(s=>s.classList.remove('active'));
  document.getElementById('rate-comment').value = '';
  openModal('rate-modal');
}

async function submitRating() {
  const flId = document.getElementById('rate-fl-id').value;
  const comment = document.getElementById('rate-comment').value;
  if (!rateStars) { toast('Please select stars','error'); return; }
  try { await api.ratings.create({ freelancer_id: flId, stars: rateStars, comment }); toast('Rating submitted!','success'); closeModal('rate-modal'); }
  catch(e) { toast(e.message,'error'); }
}

// ─── PROFILE ───
async function loadProfile() {
  try {
    const u = await api.auth.profile(auth.user.user_id);
    document.getElementById('profile-firstname').value = u.first_name||'';
    document.getElementById('profile-lastname').value  = u.last_name||'';
    document.getElementById('profile-email').value     = u.email||'';
    document.getElementById('profile-nationality').value = u.nationality||'';
    document.getElementById('profile-username').value  = u.username||'';
    document.getElementById('profile-role-badge').innerHTML = `<span class="badge badge-${u.role}">${u.role}</span>`;
    if (u.role==='freelancer') {
      const me = await api.freelancers.me();
      document.getElementById('profile-exp-group').style.display = 'block';
      document.getElementById('profile-exp').value = me.experience||'';
    }
  } catch(e) { toast(e.message,'error'); }
}

async function saveProfile() {
  const d = {
    first_name: document.getElementById('profile-firstname').value,
    last_name:  document.getElementById('profile-lastname').value,
    nationality:document.getElementById('profile-nationality').value,
  };
  if (auth.user.role==='freelancer') d.experience = document.getElementById('profile-exp').value;
  try { await api.auth.update(auth.user.user_id, d); toast('Profile saved!','success'); }
  catch(e) { toast(e.message,'error'); }
}

// ─── AI CHAT (SSE Streaming — Qwen2.5:7b via Ollama LOCAL) ───
let chatHistory    = [];
let _activeStream  = null;   // AbortController for in-flight request
let _chatMsgCount  = 0;      // unique IDs for chart containers

function initAiChat() {
  const wrap = document.getElementById('chat-messages');
  if (!wrap) return;
  if (!wrap.querySelector('.ai-greet')) {
    wrap.innerHTML = `
      <div class="chat-msg ai ai-greet">
        <div class="chat-bubble">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
            <div style="width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,#3b82f6,#8b5cf6);display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0;">🤖</div>
            <span style="font-weight:700;font-size:14px;">Qwen2.5 AI Assistant</span>
            <span style="font-size:10px;padding:2px 8px;border-radius:10px;background:rgba(16,185,129,.15);color:#10b981;border:1px solid rgba(16,185,129,.3);">LOCAL</span>
          </div>
          ${i18n.t('aiGreet')}
        </div>
      </div>`;
  }
  // Check Ollama status on open
  _checkOllamaStatus();
}

async function _checkOllamaStatus() {
  const badge = document.getElementById('ollama-status-badge');
  if (!badge) return;
  try {
    const s = await api.ai.status();
    badge.textContent  = s.ollama_online ? '🟢 Ollama Online' : '🔴 Ollama Offline';
    badge.style.color  = s.ollama_online ? 'var(--green)' : 'var(--red)';
    badge.title        = s.message || '';
  } catch { badge.textContent = '🔴 Offline'; badge.style.color = 'var(--red)'; }
}

function _escapeHtml(str) {
  return String(str)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

function _buildAIBubbleHTML(r, msgId) {
  const charts = r.charts || [];
  const chartContainers = echartsRenderer.buildChartContainers(charts, `ai-msg-${msgId}`);

  let html = `<div class="chat-bubble ai-response-bubble">`;

  // Model badge
  html += `<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
    <div style="width:26px;height:26px;border-radius:50%;background:linear-gradient(135deg,#3b82f6,#8b5cf6);display:flex;align-items:center;justify-content:center;font-size:13px;">🤖</div>
    <span style="font-size:11px;color:var(--text3);">Qwen2.5:7b</span>
  </div>`;

  // Summary
  if (r.summary) {
    html += `<div style="font-size:14px;line-height:1.6;margin-bottom:12px;">${_escapeHtml(r.summary)}</div>`;
  }

  // Insights
  if (r.insights?.length) {
    html += `<div style="margin-bottom:10px;">
      <div style="font-size:12px;font-weight:700;color:var(--cyan);margin-bottom:6px;text-transform:uppercase;letter-spacing:.05em;">💡 Insights</div>
      <ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:4px;">
        ${r.insights.map(x => `<li style="font-size:13px;">${_escapeHtml(x)}</li>`).join('')}
      </ul>
    </div>`;
  }

  // Anomalies
  if (r.anomalies?.length && r.anomalies.some(a => a.trim())) {
    html += `<div style="margin-bottom:10px;padding:10px;background:rgba(239,68,68,.08);border:1px solid rgba(239,68,68,.2);border-radius:8px;">
      <div style="font-size:12px;font-weight:700;color:var(--red);margin-bottom:6px;">⚠️ Anomalies</div>
      <ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:4px;">
        ${r.anomalies.map(x => `<li style="font-size:13px;">${_escapeHtml(x)}</li>`).join('')}
      </ul>
    </div>`;
  }

  // Recommendations
  if (r.recommendations?.length) {
    html += `<div style="margin-bottom:10px;">
      <div style="font-size:12px;font-weight:700;color:var(--green);margin-bottom:6px;text-transform:uppercase;letter-spacing:.05em;">✅ Recommendations</div>
      <ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:4px;">
        ${r.recommendations.map(x => `<li style="font-size:13px;">${_escapeHtml(x)}</li>`).join('')}
      </ul>
    </div>`;
  }

  // Chart containers (rendered after DOM insert)
  if (chartContainers) html += chartContainers;

  html += `</div>`;
  return { html, charts };
}

function sendChat() {
  const input = document.getElementById('chat-input');
  const msg   = input.value.trim();
  if (!msg) return;

  // Cancel any in-flight stream
  if (_activeStream) { _activeStream.abort(); _activeStream = null; }

  const wrap = document.getElementById('chat-messages');

  // 1. Append user bubble
  wrap.insertAdjacentHTML('beforeend', `
    <div class="chat-msg user">
      <div class="chat-bubble">${_escapeHtml(msg)}</div>
    </div>`);

  // 2. Append streaming AI bubble (typing indicator + live tokens)
  const msgId     = ++_chatMsgCount;
  const streamId  = `stream-bubble-${msgId}`;
  const tokenId   = `stream-tokens-${msgId}`;
  wrap.insertAdjacentHTML('beforeend', `
    <div class="chat-msg ai" id="${streamId}">
      <div class="chat-bubble" style="min-height:52px;">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
          <div style="width:26px;height:26px;border-radius:50%;background:linear-gradient(135deg,#3b82f6,#8b5cf6);display:flex;align-items:center;justify-content:center;font-size:13px;">🤖</div>
          <div class="typing-dots"><span></span><span></span><span></span></div>
          <span style="font-size:11px;color:var(--text3);">Qwen2.5 thinking...</span>
        </div>
        <div id="${tokenId}" style="font-size:13px;line-height:1.7;color:var(--text2);white-space:pre-wrap;word-break:break-word;"></div>
      </div>
    </div>`);

  wrap.scrollTop = wrap.scrollHeight;
  input.value = '';
  document.getElementById('chat-send-btn').disabled = true;

  // Track token accumulation for display
  let tokenBuffer = '';
  const tokenEl   = document.getElementById(tokenId);

  chatHistory.push({ role: 'user', content: msg });

  _activeStream = api.ai.chat(msg, chatHistory, {
    onStart: () => {
      if (tokenEl) tokenEl.style.display = 'block';
    },

    onToken: (token) => {
      // Show raw tokens as they stream in
      tokenBuffer += token;
      if (tokenEl) {
        // Only display non-JSON tokens (the model might stream raw text before JSON)
        // Show a truncated preview
        const display = tokenBuffer.length > 500
          ? '...' + tokenBuffer.slice(-400)
          : tokenBuffer;
        tokenEl.textContent = display;
        wrap.scrollTop = wrap.scrollHeight;
      }
    },

    onResponse: (r) => {
      // Full structured JSON arrived — replace streaming bubble with rich UI
      const streamBubble = document.getElementById(streamId);
      if (!streamBubble) return;

      const { html, charts } = _buildAIBubbleHTML(r, msgId);
      streamBubble.outerHTML = `<div class="chat-msg ai" style="animation:fadeIn .3s ease;">${html}</div>`;

      // Render ECharts after DOM update
      if (charts?.length && window.echartsRenderer) {
        requestAnimationFrame(() => {
          echartsRenderer.renderAICharts(charts, `ai-msg-${msgId}`);
        });
      }

      wrap.scrollTop = wrap.scrollHeight;
      chatHistory.push({ role: 'assistant', content: r.summary || '' });
    },

    onError: (err) => {
      const streamBubble = document.getElementById(streamId);
      if (streamBubble) {
        streamBubble.querySelector('.chat-bubble').innerHTML = `
          <div style="color:var(--red);font-size:13px;">
            ❌ <strong>Error:</strong> ${_escapeHtml(err.message)}<br>
            <span style="font-size:11px;color:var(--text3);margin-top:4px;display:block;">
              Make sure Ollama is running: <code>ollama serve</code>
            </span>
          </div>`;
      }
      toast(err.message, 'error');
      document.getElementById('chat-send-btn').disabled = false;
      _activeStream = null;
    },

    onDone: () => {
      document.getElementById('chat-send-btn').disabled = false;
      _activeStream = null;
      wrap.scrollTop = wrap.scrollHeight;
    },
  });
}

// ─── ANALYZE DATA (non-streaming, renders full ECharts panel) ───
async function runAIAnalysis() {
  const panel  = document.getElementById('ai-analysis');
  const btn    = document.getElementById('analyze-btn');
  if (!panel) return;

  panel.innerHTML = `
    <div style="text-align:center;padding:40px 20px;">
      <div class="typing-dots" style="justify-content:center;margin-bottom:16px;"><span></span><span></span><span></span></div>
      <div style="font-size:13px;color:var(--text3);">Qwen2.5 is analyzing platform data...</div>
    </div>`;
  if (btn) btn.disabled = true;

  try {
    const r = await api.ai.analyze();
    const msgId = ++_chatMsgCount;
    const { html, charts } = _buildAIBubbleHTML(r, msgId);

    panel.innerHTML = `
      <div style="padding:4px;">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px;">
          <span style="font-size:18px;">📊</span>
          <span style="font-family:var(--font-display);font-weight:700;font-size:16px;">AI Platform Analysis</span>
          <span style="font-size:10px;padding:2px 8px;border-radius:10px;background:rgba(16,185,129,.15);color:#10b981;border:1px solid rgba(16,185,129,.3);">Qwen2.5:7b LOCAL</span>
        </div>
        ${html}
      </div>`;

    if (charts?.length && window.echartsRenderer) {
      requestAnimationFrame(() => echartsRenderer.renderAICharts(charts, `ai-msg-${msgId}`));
    }
  } catch(e) {
    panel.innerHTML = `
      <div style="text-align:center;padding:40px 20px;color:var(--red);">
        <div style="font-size:40px;margin-bottom:12px;">⚠️</div>
        <strong>Ollama Offline</strong>
        <p style="font-size:13px;color:var(--text3);margin-top:8px;">Run: <code style="background:var(--bg2);padding:2px 6px;border-radius:4px;">ollama serve</code><br>Then: <code style="background:var(--bg2);padding:2px 6px;border-radius:4px;">ollama pull qwen2.5:7b</code></p>
      </div>`;
    toast(e.message, 'error');
  } finally {
    if (btn) btn.disabled = false;
  }
}

// ─── AUTH FORMS ───
async function submitLogin() {
  const email    = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  const btn = document.getElementById('login-btn');
  btn.disabled = true; btn.textContent = 'Logging in...';
  try {
    const res = await api.auth.login({ email, password });
    auth.login(res.token, res.user);
    toast('Welcome back, ' + (res.user.first_name||res.user.username) + '!', 'success');
    renderAuthNav();
    const defaultPages = { admin: 'admin-dash', client: 'client-dash', freelancer: 'freelancer-dash' };
    const pg = defaultPages[res.user.role];
    showPage(pg); loadPage(pg);
  } catch(e) {
    toast(e.message,'error');
    btn.disabled = false; btn.textContent = i18n.t('loginBtn');
  }
}

async function submitRegister() {
  const d = {
    first_name:  document.getElementById('reg-firstname').value,
    last_name:   document.getElementById('reg-lastname').value,
    email:       document.getElementById('reg-email').value,
    password:    document.getElementById('reg-password').value,
    username:    document.getElementById('reg-username').value,
    nationality: document.getElementById('reg-nationality').value,
    role:        document.getElementById('reg-role').value,
    experience:  document.getElementById('reg-experience').value,
  };
  try {
    const res = await api.auth.register(d);
    auth.login(res.token, res.user);
    toast('Account created! Welcome ' + (res.user.first_name || res.user.username) + '!', 'success');
    renderAuthNav();
    const defaultPages = { admin:'admin-dash', client:'client-dash', freelancer:'freelancer-dash' };
    const pg = defaultPages[res.user.role];  // FIX #13: was res.role (undefined)
    showPage(pg); loadPage(pg);
  } catch(e) { toast(e.message,'error'); }
}

// ─── HELPERS ───
function statusLabel(s) {
  const m = { open:'Open', in_progress:'In Progress', completed:'Completed', cancelled:'Cancelled' };
  return m[s] || s;
}

function toggleTheme() {
  const d = document.documentElement;
  const isLight = d.getAttribute('data-theme') === 'light';
  d.setAttribute('data-theme', isLight ? 'dark' : 'light');
  document.getElementById('theme-btn').textContent = isLight ? '🌙' : '☀️';
  localStorage.setItem('fm_theme', isLight ? 'dark' : 'light');
}

function toggleLang() {
  const newLang = i18n.lang === 'en' ? 'ar' : 'en';
  i18n.setLang(newLang);
  document.getElementById('lang-btn').textContent = newLang === 'ar' ? 'EN' : 'عربي';
  renderAuthNav();
  // Refresh sidebar margins
  const main = document.getElementById('main-content');
  if (auth.isLoggedIn()) {
    main.style.marginLeft = newLang === 'ar' ? '0' : '260px';
    main.style.marginRight = newLang === 'ar' ? '260px' : '0';
  }
}

function toggleMobile() {
  document.getElementById('sidebar').classList.toggle('open');
}

// ─── INIT ───
document.addEventListener('DOMContentLoaded', () => {
  // Restore theme
  const savedTheme = localStorage.getItem('fm_theme') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);
  const themeBtn = document.getElementById('theme-btn');
  if (themeBtn) themeBtn.textContent = savedTheme === 'light' ? '☀️' : '🌙';

  // Init i18n
  i18n.init();
  const langBtn = document.getElementById('lang-btn');
  if (langBtn) langBtn.textContent = i18n.lang === 'ar' ? 'EN' : 'عربي';

  // Render nav & route
  renderAuthNav();
  if (!auth.isLoggedIn()) {
    showPage('login-page');
  } else {
    const defaultPages = { admin:'admin-dash', client:'client-dash', freelancer:'freelancer-dash' };
    const pg = defaultPages[auth.user.role] || 'login-page';
    showPage(pg); loadPage(pg);
  }

  // Star rating init for rate modal
  const rateContainer = document.getElementById('rate-stars');
  if (rateContainer) initStarSelect(rateContainer, v => rateStars = v);

  // Enter to send chat (Shift+Enter = newline)
  document.getElementById('chat-input')?.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(); }
  });
});
