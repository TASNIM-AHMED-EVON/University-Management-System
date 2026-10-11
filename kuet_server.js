/**
 * KUET Dummy Website Server
 * ─────────────────────────
 * A full working replica of kuet.ac.bd for RAG data ingestion.
 *
 * HTML pages:  GET  /                  → Home
 *              GET  /about             → About KUET
 *              GET  /administration    → Admin offices
 *              GET  /departments       → All departments
 *              GET  /dept/:slug        → Single department page
 *              GET  /institutes        → Institutes
 *              GET  /research          → Research
 *              GET  /library           → Library
 *              GET  /admission         → Admission info
 *              GET  /notices           → All notices
 *              GET  /halls             → Residential halls
 *              GET  /welfare           → Student welfare
 *              GET  /careers           → Job circulars
 *              GET  /faculty/:dept/:slug → Faculty profile
 *
 * JSON API:    GET  /api/about
 *              GET  /api/notices[?type=&dept=]
 *              GET  /api/departments
 *              GET  /api/departments/:slug
 *              GET  /api/institutes
 *              GET  /api/halls
 *              GET  /api/administration
 *              GET  /api/admission
 *              GET  /api/research
 *              GET  /api/library
 *              GET  /api/welfare
 *              GET  /api/faculty/:dept/:slug
 *              GET  /api/calendar
 *              GET  /api/sitemap       → Full site index for RAG crawling
 *              GET  /api/search?q=     → Full-text search across all data
 */

const express = require('express');
const cors    = require('cors');
const KUET    = require('./data/kuet');

const app  = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// ─────────────────────────────────────────────────────────────────
// HTML TEMPLATE HELPERS
// ─────────────────────────────────────────────────────────────────

const BRAND = `<a href="/" class="brand">🦉 KUET Campus</a>`;

const NAV = `
<nav>
  ${BRAND}
  <div class="nav-links">
    <a href="/about">About</a>
    <a href="/administration">Administration</a>
    <a href="/departments">Departments</a>
    <a href="/institutes">Institutes</a>
    <a href="/research">Research</a>
    <a href="/library">Library</a>
    <a href="/admission">Admission</a>
    <a href="/notices">Notices</a>
    <a href="/halls">Halls</a>
    <a href="/welfare">Student Life</a>
    <a href="/careers">Careers</a>
  </div>
</nav>`;

const CSS = `
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:system-ui,-apple-system,sans-serif;background:#f7f6f3;color:#1a1a18;font-size:15px;line-height:1.7}
nav{background:#003d7a;color:#fff;padding:0 32px;display:flex;align-items:center;justify-content:space-between;height:56px;position:sticky;top:0;z-index:100}
.brand{color:#fff;text-decoration:none;font-weight:700;font-size:1.1rem}
.nav-links{display:flex;gap:18px;flex-wrap:wrap}
.nav-links a{color:#c8ddf5;text-decoration:none;font-size:.88rem;transition:color .2s}
.nav-links a:hover{color:#fff}
.hero{background:linear-gradient(135deg,#003d7a,#0062cc);color:#fff;padding:56px 32px;text-align:center}
.hero h1{font-size:2.4rem;font-weight:800;margin-bottom:12px}
.hero p{font-size:1.05rem;opacity:.88;max-width:620px;margin:0 auto}
.container{max-width:1100px;margin:0 auto;padding:40px 24px}
h2{font-size:1.5rem;font-weight:700;margin:0 0 16px;color:#003d7a}
h3{font-size:1.1rem;font-weight:600;margin:16px 0 8px;color:#003d7a}
.card{background:#fff;border:1px solid #e2e0d8;border-radius:10px;padding:24px;margin-bottom:20px}
.card:hover{box-shadow:0 4px 18px rgba(0,61,122,.09);transition:.2s}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:18px}
.grid-2{display:grid;grid-template-columns:repeat(auto-fill,minmax(420px,1fr));gap:18px}
.badge{display:inline-block;padding:2px 10px;border-radius:20px;font-size:.78rem;font-weight:600;margin:2px}
.badge-blue{background:#dbeafe;color:#1d4ed8}
.badge-green{background:#dcfce7;color:#15803d}
.badge-amber{background:#fef3c7;color:#b45309}
.badge-red{background:#fee2e2;color:#b91c1c}
.table{width:100%;border-collapse:collapse;margin:12px 0}
.table th{background:#003d7a;color:#fff;padding:10px 14px;text-align:left;font-size:.85rem}
.table td{padding:9px 14px;border-bottom:1px solid #eee;font-size:.9rem}
.table tr:hover td{background:#f0f7ff}
.breadcrumb{font-size:.82rem;color:#6b6a65;margin-bottom:20px}
.breadcrumb a{color:#003d7a;text-decoration:none}
.tag{display:inline-block;background:#e8f0fe;color:#1a3c74;border-radius:4px;padding:2px 8px;font-size:.78rem;margin:2px}
.notice-item{border-left:4px solid #003d7a;padding:14px 18px;background:#fff;border-radius:0 8px 8px 0;margin-bottom:12px}
.notice-item.result{border-color:#16a34a}
.notice-item.schedule{border-color:#d97706}
.notice-item.circular{border-color:#7c3aed}
.notice-item.event{border-color:#0891b2}
.notice-date{font-size:.78rem;color:#6b6a65;margin-top:4px}
.notice-type{font-size:.72rem;text-transform:uppercase;font-weight:700;letter-spacing:.05em;color:#6b6a65}
.api-box{background:#1e293b;color:#93c5fd;padding:16px 20px;border-radius:8px;font-family:monospace;font-size:.82rem;margin:12px 0;overflow-x:auto}
.stat-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:14px;margin:20px 0}
.stat{background:#fff;border:1px solid #e2e0d8;border-radius:8px;padding:16px;text-align:center}
.stat-num{font-size:2rem;font-weight:800;color:#003d7a}
.stat-label{font-size:.78rem;color:#6b6a65;margin-top:4px}
footer{background:#1a2744;color:#94a3b8;text-align:center;padding:24px;margin-top:48px;font-size:.85rem}
a{color:#003d7a}
ul{padding-left:20px}
li{margin:4px 0}
</style>`;

function page(title, body) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} — KUET</title>
${CSS}
</head>
<body>
${NAV}
${body}
<footer>
  <p>Khulna University of Engineering &amp; Technology (KUET) | Khulna-9203, Bangladesh</p>
  <p style="margin-top:6px">registrar@kuet.ac.bd | +880 41 769468-75 | <a href="/api/sitemap" style="color:#60a5fa">RAG API Sitemap</a></p>
</footer>
</body>
</html>`;
}

function breadcrumb(...parts) {
  const links = parts.map((p, i) =>
    i < parts.length - 1
      ? `<a href="${p[1]}">${p[0]}</a> / `
      : p[0]
  ).join('');
  return `<div class="breadcrumb">${links}</div>`;
}

// ─────────────────────────────────────────────────────────────────
// HOME
// ─────────────────────────────────────────────────────────────────

app.get('/', (req, res) => {
  const recentNotices = KUET.notices.slice(0, 4);
  const deptCount = KUET.departments.length;

  res.send(page('Home', `
<div class="hero">
  <h1>Khulna University of Engineering &amp; Technology</h1>
  <p>${KUET.about.motto}</p>
  <p style="margin-top:16px;font-size:.9rem;opacity:.75">Est. ${KUET.about.established} · Khulna, Bangladesh · ${KUET.about.campusArea} campus</p>
</div>
<div class="container">
  <div class="stat-grid">
    <div class="stat"><div class="stat-num">${KUET.about.totalStudents}+</div><div class="stat-label">Students</div></div>
    <div class="stat"><div class="stat-num">${KUET.about.totalFaculty}+</div><div class="stat-label">Faculty</div></div>
    <div class="stat"><div class="stat-num">${deptCount}</div><div class="stat-label">Departments</div></div>
    <div class="stat"><div class="stat-num">${KUET.about.totalInstitutes}</div><div class="stat-label">Institutes</div></div>
    <div class="stat"><div class="stat-num">${KUET.about.ugSeats}</div><div class="stat-label">UG Seats/Year</div></div>
    <div class="stat"><div class="stat-num">117</div><div class="stat-label">Acres Campus</div></div>
  </div>

  <h2>Latest Notices</h2>
  ${recentNotices.map(n => `
  <div class="notice-item ${n.type}">
    <div class="notice-type">${n.type}</div>
    <strong>${n.title}</strong>
    <div class="notice-date">${n.date}</div>
  </div>`).join('')}
  <p><a href="/notices">View all notices →</a></p>

  <h2 style="margin-top:36px">Departments</h2>
  <div class="grid">
    ${KUET.departments.slice(0,6).map(d => `
    <a href="/dept/${d.slug}" style="text-decoration:none">
    <div class="card">
      <strong>${d.name}</strong><br>
      <span class="badge badge-blue">${d.shortName}</span>
      ${d.ugSeats ? `<span class="badge badge-green">UG: ${d.ugSeats} seats</span>` : ''}
      ${d.hasPG ? `<span class="badge badge-amber">PG Available</span>` : ''}
      <p style="font-size:.85rem;color:#6b6a65;margin-top:8px">${d.faculty}</p>
    </div></a>`).join('')}
  </div>
  <p><a href="/departments">View all ${deptCount} departments →</a></p>

  <div class="api-box" style="margin-top:36px">
    💡 RAG Pipeline: Ingest structured data from <strong>/api/sitemap</strong> — lists all available API endpoints.
    Start with GET /api/about · /api/departments · /api/notices · /api/research
  </div>
</div>`));
});

// ─────────────────────────────────────────────────────────────────
// ABOUT
// ─────────────────────────────────────────────────────────────────

app.get('/about', (req, res) => {
  const a = KUET.about;
  res.send(page('About KUET', `
<div class="hero"><h1>About KUET</h1><p>History, vision, mission &amp; achievements</p></div>
<div class="container">
${breadcrumb(['Home','/'], ['About'])}
<div class="card">
  <h2>History</h2><p>${a.history}</p>
</div>
<div class="grid-2">
  <div class="card"><h2>Vision</h2><p>${a.vision}</p></div>
  <div class="card"><h2>Mission</h2><p>${a.mission}</p></div>
</div>
<div class="card">
  <h2>Location</h2><p>${a.location}</p>
</div>
<div class="card">
  <h2>Rankings</h2>
  <table class="table">
    <tr><th>Ranking Body</th><th>Year</th><th>Position</th></tr>
    ${a.rankings.map(r=>`<tr><td>${r.body}</td><td>${r.year}</td><td>${r.position}</td></tr>`).join('')}
  </table>
</div>
<div class="card">
  <h2>Key Achievements</h2>
  <ul>${a.achievements.map(x=>`<li>${x}</li>`).join('')}</ul>
</div>
</div>`));
});

app.get('/api/about', (req, res) => res.json(KUET.about));

// ─────────────────────────────────────────────────────────────────
// ADMINISTRATION
// ─────────────────────────────────────────────────────────────────

app.get('/administration', (req, res) => {
  const ad = KUET.administration;
  const offices = [ad.vc, ad.proVc, ad.registrar, ad.treasurer,
                   ad.controllerOfExaminations, ad.librarian, ad.chiefEngineer, ad.chiefMedicalOfficer];
  const dirs = [ad.dsw, ad.directorResearch, ad.directorPlanning, ad.iqac];

  res.send(page('Administration', `
<div class="hero"><h1>Administration</h1><p>Offices, authorities and governing bodies</p></div>
<div class="container">
${breadcrumb(['Home','/'], ['Administration'])}

<h2>Statutory Offices</h2>
<div class="grid">
${offices.map(o=>`<div class="card">
  <strong>${o.title}</strong><br>
  <span style="color:#003d7a;font-weight:600">${o.name}</span><br>
  <span style="font-size:.85rem;color:#6b6a65">${o.email}</span>
</div>`).join('')}
</div>

<h2 style="margin-top:32px">Directorates</h2>
<div class="grid">
${dirs.map(o=>`<div class="card">
  <strong>${o.title}</strong><br>
  <span style="color:#003d7a;font-weight:600">${o.name}</span><br>
  <span style="font-size:.85rem;color:#6b6a65">${o.email}</span>
</div>`).join('')}
</div>

<h2 style="margin-top:32px">Committees &amp; Authorities</h2>
<div class="card">
  <table class="table">
    <tr><th>Committee</th><th>Role</th></tr>
    ${ad.committees.map(c=>`<tr><td><strong>${c.name}</strong></td><td>${c.role}</td></tr>`).join('')}
  </table>
</div>
</div>`));
});

app.get('/api/administration', (req, res) => res.json(KUET.administration));

// ─────────────────────────────────────────────────────────────────
// DEPARTMENTS (listing)
// ─────────────────────────────────────────────────────────────────

app.get('/departments', (req, res) => {
  const faculties = [...new Set(KUET.departments.map(d => d.faculty))];
  res.send(page('Departments', `
<div class="hero"><h1>Departments</h1><p>${KUET.departments.length} departments across 4 faculties</p></div>
<div class="container">
${breadcrumb(['Home','/'], ['Departments'])}
${faculties.map(fac => {
  const depts = KUET.departments.filter(d => d.faculty === fac);
  return `<h2>${fac}</h2>
  <div class="grid">
  ${depts.map(d=>`
  <a href="/dept/${d.slug}" style="text-decoration:none">
  <div class="card">
    <span class="badge badge-blue">${d.shortName}</span>
    ${d.ugSeats ? `<span class="badge badge-green">UG: ${d.ugSeats}</span>` : ''}
    ${d.hasPG ? `<span class="badge badge-amber">PG</span>` : ''}
    <h3 style="margin-top:10px">${d.name}</h3>
    <p style="font-size:.84rem;color:#6b6a65">Est. ${d.established || '—'} · Head: ${d.head || '—'}</p>
  </div></a>`).join('')}
  </div>`;
}).join('')}
</div>`));
});

app.get('/api/departments', (req, res) => res.json(KUET.departments));

// ─────────────────────────────────────────────────────────────────
// SINGLE DEPARTMENT PAGE
// ─────────────────────────────────────────────────────────────────

app.get('/dept/:slug', (req, res) => {
  const dept = KUET.departments.find(d => d.slug === req.params.slug);
  if (!dept) return res.status(404).send(page('Not Found', '<div class="container"><h2>Department not found</h2><a href="/departments">← Back</a></div>'));

  const facultyInDept = KUET.facultyProfiles.filter(f => f.dept === dept.slug);

  res.send(page(dept.name, `
<div class="hero">
  <h1>Department of ${dept.name}</h1>
  <p>${dept.faculty}</p>
</div>
<div class="container">
${breadcrumb(['Home','/'], ['Departments','/departments'], [dept.shortName])}

<div class="grid-2">
  <div class="card">
    <h2>Overview</h2>
    <table class="table">
      <tr><td><strong>Short Name</strong></td><td>${dept.shortName}</td></tr>
      <tr><td><strong>Faculty</strong></td><td>${dept.faculty}</td></tr>
      <tr><td><strong>Established</strong></td><td>${dept.established || '—'}</td></tr>
      <tr><td><strong>Head of Department</strong></td><td>${dept.head || '—'}</td></tr>
      <tr><td><strong>Email</strong></td><td>${dept.email || '—'}</td></tr>
      <tr><td><strong>Phone</strong></td><td>${dept.phone || '—'}</td></tr>
      <tr><td><strong>UG Seats</strong></td><td>${dept.ugSeats || 'No UG program'}</td></tr>
      <tr><td><strong>PG Program</strong></td><td>${dept.hasPG ? 'Yes' : 'No'}</td></tr>
    </table>
  </div>
  <div>
    ${dept.ugProgram ? `<div class="card"><h2>UG Program</h2><p>${dept.ugProgram}</p></div>` : ''}
    ${dept.pgProgram ? `<div class="card"><h2>PG Program</h2><p>${dept.pgProgram}</p></div>` : ''}
    ${dept.description ? `<div class="card"><p>${dept.description}</p></div>` : ''}
  </div>
</div>

${dept.labs ? `<div class="card"><h2>Laboratories</h2><div>${dept.labs.map(l=>`<span class="tag">${l}</span>`).join('')}</div></div>` : ''}

${dept.researchAreas ? `<div class="card"><h2>Research Areas</h2><div>${dept.researchAreas.map(r=>`<span class="tag">${r}</span>`).join('')}</div></div>` : ''}

${facultyInDept.length ? `
<h2>Faculty Members</h2>
<div class="grid">
${facultyInDept.map(f=>`<div class="card">
  <strong><a href="/faculty/${dept.slug}/${f.slug}">${f.name}</a></strong><br>
  <span style="font-size:.85rem;color:#6b6a65">${f.designation}</span><br>
  <span style="font-size:.82rem">${f.email}</span>
  ${f.researchInterests ? `<div style="margin-top:8px">${f.researchInterests.map(r=>`<span class="tag">${r}</span>`).join('')}</div>` : ''}
</div>`).join('')}
</div>` : ''}

<div class="card" style="margin-top:24px">
  <h2>Contact</h2>
  <p>Address: ${dept.address || `Department of ${dept.name}, KUET, Khulna-9203, Bangladesh`}</p>
  ${dept.email ? `<p>Email: <a href="mailto:${dept.email}">${dept.email}</a></p>` : ''}
  ${dept.phone ? `<p>Phone: ${dept.phone}</p>` : ''}
</div>
</div>`));
});

app.get('/api/departments/:slug', (req, res) => {
  const dept = KUET.departments.find(d => d.slug === req.params.slug);
  if (!dept) return res.status(404).json({ error: 'Not found' });
  res.json(dept);
});

// ─────────────────────────────────────────────────────────────────
// FACULTY PROFILES
// ─────────────────────────────────────────────────────────────────

app.get('/faculty/:dept/:slug', (req, res) => {
  const profile = KUET.facultyProfiles.find(f => f.dept === req.params.dept && f.slug === req.params.slug);
  if (!profile) return res.status(404).send(page('Not Found', '<div class="container"><h2>Profile not found</h2></div>'));
  const dept = KUET.departments.find(d => d.slug === req.params.dept);

  res.send(page(profile.name, `
<div class="hero"><h1>${profile.name}</h1><p>${profile.designation} · Department of ${dept?.name || req.params.dept}</p></div>
<div class="container">
${breadcrumb(['Home','/'], ['Departments','/departments'], [dept?.shortName||req.params.dept, `/dept/${req.params.dept}`], [profile.name])}
<div class="card">
  <table class="table">
    <tr><td><strong>Name</strong></td><td>${profile.name}</td></tr>
    <tr><td><strong>Designation</strong></td><td>${profile.designation}</td></tr>
    <tr><td><strong>Department</strong></td><td><a href="/dept/${req.params.dept}">${dept?.name||req.params.dept}</a></td></tr>
    <tr><td><strong>Email</strong></td><td>${profile.email}</td></tr>
    ${profile.publications ? `<tr><td><strong>Publications</strong></td><td>${profile.publications}</td></tr>` : ''}
    ${profile.hIndex ? `<tr><td><strong>h-Index</strong></td><td>${profile.hIndex}</td></tr>` : ''}
  </table>
  ${profile.researchInterests ? `<h3>Research Interests</h3><div>${profile.researchInterests.map(r=>`<span class="tag">${r}</span>`).join('')}</div>` : ''}
</div>
</div>`));
});

app.get('/api/faculty/:dept/:slug', (req, res) => {
  const p = KUET.facultyProfiles.find(f => f.dept === req.params.dept && f.slug === req.params.slug);
  if (!p) return res.status(404).json({ error: 'Not found' });
  res.json(p);
});

// ─────────────────────────────────────────────────────────────────
// INSTITUTES
// ─────────────────────────────────────────────────────────────────

app.get('/institutes', (req, res) => {
  res.send(page('Institutes', `
<div class="hero"><h1>Institutes</h1><p>Advanced research institutes at KUET</p></div>
<div class="container">
${breadcrumb(['Home','/'], ['Institutes'])}
<div class="grid">
${KUET.institutes.map(inst=>`<div class="card">
  <span class="badge badge-blue">${inst.shortName}</span>
  <h3>${inst.name}</h3>
  <p style="font-size:.85rem;color:#6b6a65">Est. ${inst.established}</p>
  <p style="margin-top:8px;font-size:.9rem">${inst.description}</p>
  <h3>Programs</h3>
  <ul>${inst.programs.map(p=>`<li>${p}</li>`).join('')}</ul>
  <p style="margin-top:10px;font-size:.85rem">Director: <strong>${inst.director}</strong></p>
  <p style="font-size:.85rem">Email: <a href="mailto:${inst.email}">${inst.email}</a></p>
</div>`).join('')}
</div>
</div>`));
});

app.get('/api/institutes', (req, res) => res.json(KUET.institutes));

// ─────────────────────────────────────────────────────────────────
// NOTICES
// ─────────────────────────────────────────────────────────────────

app.get('/notices', (req, res) => {
  const { type, dept } = req.query;
  let notices = KUET.notices;
  if (type)  notices = notices.filter(n => n.type  === type);
  if (dept)  notices = notices.filter(n => n.department === dept || n.department === 'General');

  res.send(page('Notices', `
<div class="hero"><h1>Notices &amp; Circulars</h1><p>Official announcements from KUET</p></div>
<div class="container">
${breadcrumb(['Home','/'], ['Notices'])}
<div style="margin-bottom:16px">
  Filter by type:
  <a class="badge badge-blue" href="/notices">All</a>
  <a class="badge badge-blue" href="/notices?type=notice">Notice</a>
  <a class="badge badge-green" href="/notices?type=result">Result</a>
  <a class="badge badge-amber" href="/notices?type=schedule">Schedule</a>
  <a class="badge badge-red" href="/notices?type=circular">Circular</a>
  <a class="badge badge-blue" href="/notices?type=event">Event</a>
</div>
${notices.map(n=>`<div class="notice-item ${n.type}">
  <div class="notice-type">${n.type} · ${n.department}</div>
  <strong>${n.title}</strong>
  <p style="margin-top:6px;font-size:.9rem">${n.content}</p>
  <div class="notice-date">${n.date}</div>
</div>`).join('')}
</div>`));
});

app.get('/api/notices', (req, res) => {
  const { type, dept } = req.query;
  let notices = KUET.notices;
  if (type)  notices = notices.filter(n => n.type  === type);
  if (dept)  notices = notices.filter(n => n.department === dept || n.department === 'General');
  res.json(notices);
});

// ─────────────────────────────────────────────────────────────────
// ADMISSION
// ─────────────────────────────────────────────────────────────────

app.get('/admission', (req, res) => {
  const adm = KUET.admission;
  res.send(page('Admission', `
<div class="hero"><h1>Admission</h1><p>Undergraduate &amp; Postgraduate programs</p></div>
<div class="container">
${breadcrumb(['Home','/'], ['Admission'])}
<div class="card">
  <h2>Undergraduate Admission</h2>
  <p>${adm.ug.description}</p>
  <h3>Eligibility</h3><p>${adm.ug.eligibility}</p>
  <h3>Process</h3>
  <ol style="padding-left:20px">${adm.ug.process.map(s=>`<li>${s}</li>`).join('')}</ol>
  <h3>Exam</h3><p>${adm.ug.examDate}</p>
  <h3>Seats by Department</h3>
  <table class="table">
    <tr><th>Department</th><th>Seats</th></tr>
    ${Object.entries(adm.ug.seats).map(([k,v])=>`<tr><td>${k}</td><td>${v}</td></tr>`).join('')}
  </table>
</div>
<div class="card">
  <h2>Postgraduate Admission</h2>
  <p>${adm.pg.description}</p>
  <h3>Eligibility</h3><p>${adm.pg.eligibility}</p>
  <h3>Process</h3>
  <ol style="padding-left:20px">${adm.pg.process.map(s=>`<li>${s}</li>`).join('')}</ol>
  <p><strong>Sessions:</strong> ${adm.pg.sessions.join(', ')}</p>
</div>
</div>`));
});

app.get('/api/admission', (req, res) => res.json(KUET.admission));

// ─────────────────────────────────────────────────────────────────
// RESEARCH
// ─────────────────────────────────────────────────────────────────

app.get('/research', (req, res) => {
  const r = KUET.research;
  res.send(page('Research', `
<div class="hero"><h1>Research</h1><p>Publications, journals, funded projects &amp; CRTS</p></div>
<div class="container">
${breadcrumb(['Home','/'], ['Research'])}
<div class="card">
  <h2>Journal of Engineering Science (JES)</h2>
  ${r.journals.map(j=>`<table class="table">
    <tr><td><strong>ISSN</strong></td><td>${j.issn}</td></tr>
    <tr><td><strong>Frequency</strong></td><td>${j.frequency}</td></tr>
    <tr><td><strong>Publisher</strong></td><td>${j.publisher}</td></tr>
    <tr><td><strong>Scope</strong></td><td>${j.scope}</td></tr>
  </table>`).join('')}
</div>
<div class="card">
  <h2>Recent Publications</h2>
  <table class="table">
    <tr><th>Title</th><th>Authors</th><th>Year</th></tr>
    ${r.recentPublications.map(p=>`<tr><td>${p.title}</td><td>${p.authors}</td><td>${p.year}</td></tr>`).join('')}
  </table>
</div>
<div class="card">
  <h2>CRTS — Consultancy, Research &amp; Testing Service</h2>
  <p>${r.crts.name} | Est. ${r.crts.established}</p>
  <p>Director: ${r.crts.director} · <a href="mailto:${r.crts.email}">${r.crts.email}</a></p>
  <h3>Services</h3>
  <div>${r.crts.services.map(s=>`<span class="tag">${s}</span>`).join('')}</div>
</div>
<div class="card">
  <h2>Funded Research Projects</h2>
  <table class="table">
    <tr><th>Title</th><th>PI</th><th>Year</th><th>Amount</th></tr>
    ${r.fundedProjects.map(p=>`<tr><td>${p.title}</td><td>${p.pi}</td><td>${p.year}</td><td>${p.amount}</td></tr>`).join('')}
  </table>
</div>
</div>`));
});

app.get('/api/research', (req, res) => res.json(KUET.research));

// ─────────────────────────────────────────────────────────────────
// LIBRARY
// ─────────────────────────────────────────────────────────────────

app.get('/library', (req, res) => {
  const lib = KUET.library;
  res.send(page('Library', `
<div class="hero"><h1>KUET Central Library</h1><p>Knowledge resources for the KUET community</p></div>
<div class="container">
${breadcrumb(['Home','/'], ['Library'])}
<div class="card">
  <table class="table">
    <tr><td><strong>Email</strong></td><td>${lib.email}</td></tr>
    <tr><td><strong>Phone</strong></td><td>${lib.phone}</td></tr>
    <tr><td><strong>UG Borrowing Limit</strong></td><td>${lib.ugBorrowLimit} volumes for ${lib.borrowPeriod}</td></tr>
    <tr><td><strong>E-Library</strong></td><td>${lib.eLibraryAccess}</td></tr>
  </table>
</div>
<div class="grid-2">
<div class="card"><h2>Collections</h2><ul>${lib.collections.map(c=>`<li>${c}</li>`).join('')}</ul></div>
<div class="card"><h2>Special Sections</h2><ul>${lib.specialSections.map(s=>`<li>${s}</li>`).join('')}</ul></div>
</div>
<div class="card">
  <h2>Borrowing Rules</h2>
  <table class="table">
    ${Object.entries(lib.borrowCategories).map(([k,v])=>`<tr><td><strong>${k}</strong></td><td>${v}</td></tr>`).join('')}
  </table>
</div>
<div class="card">
  <h2>Online Journal Access</h2>
  <p>${lib.onlineAccess}</p>
</div>
</div>`));
});

app.get('/api/library', (req, res) => res.json(KUET.library));

// ─────────────────────────────────────────────────────────────────
// HALLS
// ─────────────────────────────────────────────────────────────────

app.get('/halls', (req, res) => {
  res.send(page('Halls of Residence', `
<div class="hero"><h1>Halls of Residence</h1><p>${KUET.halls.length} residential halls for students</p></div>
<div class="container">
${breadcrumb(['Home','/'], ['Halls'])}
<div class="grid">
${KUET.halls.map(h=>`<div class="card">
  <span class="badge ${h.type==='Male'?'badge-blue':'badge-red'}">${h.type}</span>
  <h3>${h.name}</h3>
  <table class="table">
    <tr><td>Capacity</td><td>${h.capacity} students</td></tr>
    <tr><td>Provost</td><td>${h.provost}</td></tr>
    <tr><td>Email</td><td>${h.email}</td></tr>
    <tr><td>Phone</td><td>${h.phone}</td></tr>
  </table>
  ${h.facilities ? `<div style="margin-top:8px">${h.facilities.map(f=>`<span class="tag">${f}</span>`).join('')}</div>` : ''}
</div>`).join('')}
</div>
</div>`));
});

app.get('/api/halls', (req, res) => res.json(KUET.halls));

// ─────────────────────────────────────────────────────────────────
// STUDENT WELFARE
// ─────────────────────────────────────────────────────────────────

app.get('/welfare', (req, res) => {
  const sw = KUET.studentWelfare;
  res.send(page('Student Life', `
<div class="hero"><h1>Student Life &amp; Welfare</h1><p>Facilities, transport, and scholarships</p></div>
<div class="container">
${breadcrumb(['Home','/'], ['Student Life'])}
<h2>Welfare Centre Facilities</h2>
<div class="grid">
${sw.facilities.map(f=>`<div class="card"><h3>${f.name}</h3><p style="font-size:.9rem">${f.description}</p></div>`).join('')}
</div>
<div class="card" style="margin-top:24px">
  <h2>Bus Schedule</h2>
  <table class="table">
    <tr><th>Route</th><th>Departures</th></tr>
    ${sw.busSchedule.map(b=>`<tr><td>${b.route}</td><td>${b.departure.join(' · ')}</td></tr>`).join('')}
  </table>
</div>
<div class="card">
  <h2>Scholarships</h2>
  <table class="table">
    <tr><th>Scholarship</th><th>Eligibility</th><th>Amount</th></tr>
    ${sw.scholarships.map(s=>`<tr><td>${s.name}</td><td>${s.eligibility}</td><td>${s.amount}</td></tr>`).join('')}
  </table>
</div>
</div>`));
});

app.get('/api/welfare', (req, res) => res.json(KUET.studentWelfare));

// ─────────────────────────────────────────────────────────────────
// CAREERS
// ─────────────────────────────────────────────────────────────────

app.get('/careers', (req, res) => {
  const jobNotices = KUET.notices.filter(n => n.type === 'circular');
  res.send(page('Careers', `
<div class="hero"><h1>Careers at KUET</h1><p>Faculty and staff recruitment circulars</p></div>
<div class="container">
${breadcrumb(['Home','/'], ['Careers'])}
<h2>Job Circulars</h2>
${jobNotices.map(n=>`<div class="notice-item circular">
  <strong>${n.title}</strong>
  <p style="font-size:.9rem;margin-top:6px">${n.content}</p>
  <div class="notice-date">${n.date}</div>
</div>`).join('')}
<div class="card" style="margin-top:24px">
  <h2>Application Forms</h2>
  <table class="table">
    <tr><th>#</th><th>Form</th></tr>
    <tr><td>1</td><td>Application Form (Associate Professor &amp; Professor) — PDF</td></tr>
    <tr><td>2</td><td>Application Form (Lecturer &amp; Assistant Professor) — PDF</td></tr>
  </table>
</div>
</div>`));
});

// ─────────────────────────────────────────────────────────────────
// ACADEMIC CALENDAR
// ─────────────────────────────────────────────────────────────────

app.get('/calendar', (req, res) => {
  const cal = KUET.academicCalendar;
  res.send(page('Academic Calendar', `
<div class="hero"><h1>Academic Calendar ${cal.session}</h1></div>
<div class="container">
${breadcrumb(['Home','/'], ['Calendar'])}
<div class="card">
  <table class="table">
    <tr><th>Event</th><th>Date</th></tr>
    ${cal.ugCalendar.map(e=>`<tr><td>${e.event}</td><td>${e.date}</td></tr>`).join('')}
  </table>
</div>
</div>`));
});

app.get('/api/calendar', (req, res) => res.json(KUET.academicCalendar));

// ─────────────────────────────────────────────────────────────────
// FULL-TEXT SEARCH API
// ─────────────────────────────────────────────────────────────────

app.get('/api/search', (req, res) => {
  const q = (req.query.q || '').toLowerCase().trim();
  if (!q) return res.json({ results: [], query: '' });

  const results = [];

  // Search departments
  KUET.departments.forEach(d => {
    if ([d.name, d.shortName, d.faculty, ...(d.researchAreas||[]), ...(d.labs||[])].join(' ').toLowerCase().includes(q)) {
      results.push({ type: 'department', title: d.name, url: `/dept/${d.slug}`, snippet: `${d.faculty} · ${d.ugSeats || 'No UG'} UG seats` });
    }
  });

  // Search notices
  KUET.notices.forEach(n => {
    if ((n.title + ' ' + n.content).toLowerCase().includes(q)) {
      results.push({ type: 'notice', title: n.title, url: `/notices`, snippet: n.content.slice(0, 120), date: n.date });
    }
  });

  // Search faculty
  KUET.facultyProfiles.forEach(f => {
    if ((f.name + ' ' + (f.researchInterests||[]).join(' ')).toLowerCase().includes(q)) {
      results.push({ type: 'faculty', title: f.name, url: `/faculty/${f.dept}/${f.slug}`, snippet: `${f.designation} · Dept: ${f.dept.toUpperCase()}` });
    }
  });

  // Search halls
  KUET.halls.forEach(h => {
    if (h.name.toLowerCase().includes(q)) {
      results.push({ type: 'hall', title: h.name, url: `/halls`, snippet: `${h.type} · Capacity: ${h.capacity}` });
    }
  });

  // Search institutes
  KUET.institutes.forEach(i => {
    if ((i.name + ' ' + i.shortName + ' ' + i.description).toLowerCase().includes(q)) {
      results.push({ type: 'institute', title: i.name, url: `/institutes`, snippet: i.description });
    }
  });

  res.json({ results, query: q, count: results.length });
});

// ─────────────────────────────────────────────────────────────────
// SITEMAP — RAG CRAWLER ENTRYPOINT
// ─────────────────────────────────────────────────────────────────

app.get('/api/sitemap', (req, res) => {
  const base = `http://localhost:${PORT}`;
  const sitemap = {
    info: 'KUET Dummy Website — RAG Ingestion Sitemap',
    base,
    staticPages: [
      { url: `${base}/`, title: 'Home', description: 'University homepage with stats and latest notices' },
      { url: `${base}/about`, title: 'About KUET', description: 'History, vision, mission, rankings, achievements' },
      { url: `${base}/administration`, title: 'Administration', description: 'All offices, directorates, and committees' },
      { url: `${base}/departments`, title: 'Departments (listing)', description: 'All 20 departments grouped by faculty' },
      { url: `${base}/institutes`, title: 'Institutes', description: 'IICT, IDM, IEPT details and programs' },
      { url: `${base}/research`, title: 'Research', description: 'Publications, JES journal, CRTS, funded projects' },
      { url: `${base}/library`, title: 'Library', description: 'Collections, borrowing rules, e-library' },
      { url: `${base}/admission`, title: 'Admission', description: 'UG and PG admission process and seat breakdown' },
      { url: `${base}/notices`, title: 'Notices', description: 'All official notices and circulars' },
      { url: `${base}/halls`, title: 'Halls of Residence', description: 'All 7 halls — provosts, capacity, facilities' },
      { url: `${base}/welfare`, title: 'Student Life', description: 'Welfare facilities, bus schedule, scholarships' },
      { url: `${base}/careers`, title: 'Careers', description: 'Job circulars and application forms' },
      { url: `${base}/calendar`, title: 'Academic Calendar', description: 'Academic schedule for current session' },
    ],
    departmentPages: KUET.departments.map(d => ({
      url: `${base}/dept/${d.slug}`,
      title: `Department of ${d.name} (${d.shortName})`,
      description: `${d.faculty} · Est. ${d.established||'—'} · Head: ${d.head||'—'}`
    })),
    facultyPages: KUET.facultyProfiles.map(f => ({
      url: `${base}/faculty/${f.dept}/${f.slug}`,
      title: f.name,
      description: `${f.designation} · ${f.dept.toUpperCase()} · ${f.email}`
    })),
    apiEndpoints: [
      { url: `${base}/api/about`,              description: 'Full about KUET JSON' },
      { url: `${base}/api/administration`,     description: 'All offices, committees JSON' },
      { url: `${base}/api/departments`,        description: 'All 20 departments JSON array' },
      { url: `${base}/api/departments/:slug`,  description: 'Single department by slug (ce, eee, cse…)' },
      { url: `${base}/api/institutes`,         description: 'IICT, IDM, IEPT JSON' },
      { url: `${base}/api/notices`,            description: 'All notices; ?type=notice|result|schedule|circular|event &dept=CSE' },
      { url: `${base}/api/halls`,              description: 'All residential halls JSON' },
      { url: `${base}/api/admission`,          description: 'UG and PG admission info' },
      { url: `${base}/api/research`,           description: 'Research, publications, CRTS, funded projects' },
      { url: `${base}/api/library`,            description: 'Library info, collections, borrowing rules' },
      { url: `${base}/api/welfare`,            description: 'Student welfare facilities, bus schedule, scholarships' },
      { url: `${base}/api/calendar`,           description: 'Academic calendar for current session' },
      { url: `${base}/api/faculty/:dept/:slug`,description: 'Individual faculty profile JSON' },
      { url: `${base}/api/search?q=QUERY`,     description: 'Full-text search across all data' },
      { url: `${base}/api/sitemap`,            description: 'This sitemap — start here for RAG crawling' },
    ]
  };
  res.json(sitemap);
});

// ─────────────────────────────────────────────────────────────────
// START
// ─────────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`\n${'='.repeat(58)}`);
  console.log(`🦉  KUET Dummy Website running on http://localhost:${PORT}`);
  console.log(`📡  RAG Sitemap: http://localhost:${PORT}/api/sitemap`);
  console.log(`${'='.repeat(58)}\n`);
});
