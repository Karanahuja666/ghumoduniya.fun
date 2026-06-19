/* ═══════════════════════════════════════════════════════════
   ADMIN.JS – GhumoDuniya Admin Panel Logic
   ═══════════════════════════════════════════════════════════ */

/* ── Storage helpers ── */
const STORAGE_KEY = 'gd_packages';

function loadPackages() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch(e) {}
  // Seed from data.js if available
  if (typeof ALL_PACKAGES !== 'undefined') {
    savePackages([...ALL_PACKAGES]);
    return [...ALL_PACKAGES];
  }
  return [];
}

function savePackages(pkgs) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(pkgs));
}

let packages = loadPackages();

/* ── Login ── */
const CREDS = { user: 'admin', pass: 'admin123' };

function doLogin() {
  const u = document.getElementById('lgUser').value.trim();
  const p = document.getElementById('lgPass').value.trim();
  const err = document.getElementById('loginErr');
  if (u === CREDS.user && p === CREDS.pass) {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('adminApp').style.display = 'block';
    initAdmin();
  } else {
    err.style.display = 'block';
    setTimeout(() => err.style.display = 'none', 3000);
  }
}

document.getElementById('lgPass').addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
document.getElementById('lgUser').addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });

function doLogout() {
  document.getElementById('adminApp').style.display = 'none';
  document.getElementById('loginScreen').style.display = 'flex';
  document.getElementById('lgPass').value = '';
}

/* ── Navigation ── */
const PAGE_TITLES = {
  dashboard:   '<i class="fas fa-th-large" style="color:var(--blue);margin-right:8px"></i>Dashboard',
  packages:    '<i class="fas fa-suitcase-rolling" style="color:var(--blue);margin-right:8px"></i>All Packages',
  destinations:'<i class="fas fa-map-marked-alt" style="color:var(--blue);margin-right:8px"></i>Destinations',
  addPackage:  '<i class="fas fa-plus-circle" style="color:var(--blue);margin-right:8px"></i>Add Package',
  enquiries:   '<i class="fas fa-envelope" style="color:var(--blue);margin-right:8px"></i>Enquiries',
  settings:    '<i class="fas fa-cog" style="color:var(--blue);margin-right:8px"></i>Settings',
  hotlocations:'<i class="fas fa-map-pin" style="color:var(--primary);margin-right:8px"></i>Hot Locations',
};

function goto(page, linkEl) {
  // Hide all pages
  document.querySelectorAll('.admin-page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');

  // Update sidebar active
  if (linkEl) {
    document.querySelectorAll('.s-link').forEach(l => l.classList.remove('active'));
    linkEl.classList.add('active');
  }

  document.getElementById('pageTitle').innerHTML = PAGE_TITLES[page] || page;

  // Page-specific init
  if (page === 'packages') renderPackagesTable();
  if (page === 'destinations') renderDestinations();
  if (page === 'addPackage' && !document.getElementById('editId').value) resetForm();
}

/* ── Init ── */
function initAdmin() {
  updateCounts();
  renderPackagesTable();
  renderDestinations();
  initDefaultIncludes();
}

function updateCounts() {
  const c = packages.length;
  document.getElementById('statPkgs').textContent = c;
  document.getElementById('pkgCount').textContent = c;
}

/* ══════════════════════════════════════════════════════
   PACKAGES TABLE
   ══════════════════════════════════════════════════════ */
function renderPackagesTable(list) {
  const data = list || packages;
  const tbody = document.getElementById('pkgsTableBody');
  tbody.innerHTML = '';

  if (!data.length) {
    tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><i class="fas fa-box-open"></i><p>No packages found. Add your first package!</p></div></td></tr>`;
    return;
  }

  data.forEach(pkg => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><img class="td-img" src="${pkg.image}" alt="${pkg.title}" onerror="this.src='https://images.unsplash.com/photo-1488085061387-422e29b40080?w=200&q=60'"/></td>
      <td>
        <div class="td-title">${pkg.title}</div>
        <div style="font-size:11px;color:var(--text3);margin-top:2px">${pkg.reviews || 0} reviews</div>
      </td>
      <td>${pkg.country || '–'}</td>
      <td><span class="td-badge ${pkg.category}">${pkg.category}</span></td>
      <td style="color:var(--text)">${pkg.duration}</td>
      <td class="td-price">$${Number(pkg.price).toLocaleString()}</td>
      <td>
        <span style="color:var(--gold)">★</span>
        <span style="color:var(--text)">${pkg.rating}</span>
      </td>
      <td>
        <div class="td-actions">
          <button class="td-btn edit" onclick="editPackage('${pkg.id}')"><i class="fas fa-edit"></i> Edit</button>
          <button class="td-btn del"  onclick="confirmDelete('${pkg.id}')"><i class="fas fa-trash"></i> Del</button>
        </div>
      </td>`;
    tbody.appendChild(tr);
  });
}

/* Search filter */
function filterTable() {
  const q = document.getElementById('pkgSearch').value.toLowerCase();
  const filtered = packages.filter(p =>
    p.title.toLowerCase().includes(q) ||
    (p.country || '').toLowerCase().includes(q) ||
    (p.category || '').toLowerCase().includes(q)
  );
  renderPackagesTable(filtered);
}

/* ══════════════════════════════════════════════════════
   DESTINATIONS CARDS
   ══════════════════════════════════════════════════════ */
function renderDestinations() {
  const grid = document.getElementById('destGrid');
  grid.innerHTML = '';

  if (typeof COUNTRIES === 'undefined') {
    grid.innerHTML = '<p style="color:var(--text2)">Destination data unavailable.</p>';
    return;
  }

  const A2 = {france:'fr',japan:'jp',maldives:'mv',italy:'it',usa:'us',india:'in',australia:'au',dubai:'ae'};

  Object.entries(COUNTRIES).forEach(([key, data]) => {
    const pkgCount = (data.packages || []).length;
    const cc = A2[key] || 'un';
    const card = document.createElement('div');
    card.style.cssText = 'background:var(--card);border:1px solid var(--border);border-radius:var(--radius-lg);overflow:hidden;transition:var(--t)';
    card.onmouseenter = () => { card.style.borderColor = 'rgba(59,130,246,.4)'; card.style.transform = 'translateY(-4px)'; };
    card.onmouseleave = () => { card.style.borderColor = 'var(--border)'; card.style.transform = 'none'; };

    const pkg0 = data.packages?.[0];
    card.innerHTML = `
      <div style="position:relative;height:130px;overflow:hidden">
        <img src="${pkg0 ? pkg0.image : 'https://images.unsplash.com/photo-1488085061387-422e29b40080?w=400&q=70'}"
             style="width:100%;height:100%;object-fit:cover" alt="${data.name}"
             onerror="this.src='https://images.unsplash.com/photo-1488085061387-422e29b40080?w=400&q=70'"/>
        <div style="position:absolute;inset:0;background:linear-gradient(to top,rgba(7,11,20,.85),transparent)"></div>
        <img src="https://flagcdn.com/w40/${cc}.png" alt="${data.name}"
             style="position:absolute;bottom:10px;left:12px;width:32px;height:21px;border-radius:4px;object-fit:cover;border:1px solid rgba(255,255,255,.3)"/>
      </div>
      <div style="padding:16px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
          <strong style="font-size:15px;color:var(--text)">${data.name}</strong>
          <span style="background:rgba(59,130,246,.12);border:1px solid rgba(59,130,246,.25);color:var(--blue);padding:2px 8px;border-radius:10px;font-size:11px;font-weight:600">${pkgCount} pkg${pkgCount!==1?'s':''}</span>
        </div>
        <p style="font-size:12px;color:var(--text2);margin-bottom:12px;line-height:1.5">${data.tagline}</p>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px">
          <span style="font-size:11px;color:var(--text3)"><i class="fas fa-city" style="color:var(--blue);margin-right:3px"></i>${data.capital}</span>
          <span style="font-size:11px;color:var(--text3);margin:0 4px">·</span>
          <span style="font-size:11px;color:var(--text3)"><i class="fas fa-sun" style="color:var(--gold);margin-right:3px"></i>${data.bestTime}</span>
        </div>
        <div style="display:flex;gap:8px">
          <button onclick="editDestination('${key}')" style="flex:1;background:rgba(59,130,246,.1);border:1px solid rgba(59,130,246,.25);color:var(--blue);padding:7px;border-radius:var(--radius);font-size:12px;font-weight:600;cursor:pointer;transition:var(--t)" onmouseover="this.style.background='rgba(59,130,246,.2)'" onmouseout="this.style.background='rgba(59,130,246,.1)'"><i class="fas fa-edit"></i> Edit</button>
          <button onclick="window.location.href='country.html?country=${encodeURIComponent(data.name)}'" style="flex:1;background:rgba(0,212,255,.08);border:1px solid rgba(0,212,255,.2);color:var(--cyan);padding:7px;border-radius:var(--radius);font-size:12px;font-weight:600;cursor:pointer;transition:var(--t)" onmouseover="this.style.background='rgba(0,212,255,.15)'" onmouseout="this.style.background='rgba(0,212,255,.08)'"><i class="fas fa-map"></i> View</button>
        </div>
      </div>`;
    grid.appendChild(card);
  });
}

function editDestination(key) {
  aToast(`Editing ${key} destination – feature coming soon`, 'info');
}

/* ══════════════════════════════════════════════════════
   ADD / EDIT PACKAGE FORM
   ══════════════════════════════════════════════════════ */
function initDefaultIncludes() {
  const list = document.getElementById('includesList');
  if (list && !list.children.length) {
    ['Round-trip flights', 'Hotel accommodation', 'Airport transfers', 'Professional guide'].forEach(v => addIncludeRow(v));
  }
}

function addIncludeRow(value = '') {
  const list = document.getElementById('includesList');
  const row = document.createElement('div');
  row.className = 'include-row';
  row.innerHTML = `<input type="text" placeholder="e.g. Round-trip flights" value="${value}"/>
    <button class="rm-btn" onclick="this.parentElement.remove()"><i class="fas fa-times"></i></button>`;
  list.appendChild(row);
}

function previewImg() {
  const url = document.getElementById('fImage').value.trim();
  const img = document.getElementById('imgPreview');
  if (url) {
    img.src = url;
    img.style.display = 'block';
    img.onerror = () => img.style.display = 'none';
  } else {
    img.style.display = 'none';
  }
}

function resetForm() {
  document.getElementById('editId').value = '';
  document.getElementById('fTitle').value = '';
  document.getElementById('fCountry').value = '';
  document.getElementById('fCategory').value = '';
  document.getElementById('fDuration').value = '';
  document.getElementById('fGroup').value = '';
  document.getElementById('fPrice').value = '';
  document.getElementById('fRating').value = '';
  document.getElementById('fImage').value = '';
  document.getElementById('fDesc').value = '';
  document.getElementById('imgPreview').style.display = 'none';
  document.getElementById('includesList').innerHTML = '';
  document.getElementById('formModeLabel').textContent = 'Add New Package';
  document.getElementById('saveBtnLabel').textContent = 'Save Package';
  initDefaultIncludes();
}

function cancelEdit() {
  resetForm();
  goto('packages', document.querySelector('.s-link:nth-child(3)'));
}

function editPackage(id) {
  const pkg = packages.find(p => p.id === id);
  if (!pkg) return;

  document.getElementById('editId').value = id;
  document.getElementById('fTitle').value = pkg.title || '';
  document.getElementById('fCountry').value = pkg.country || '';
  document.getElementById('fCategory').value = pkg.category || '';
  document.getElementById('fDuration').value = pkg.duration || '';
  document.getElementById('fGroup').value = pkg.groupSize || '';
  document.getElementById('fPrice').value = pkg.price || '';
  document.getElementById('fRating').value = pkg.rating || '';
  document.getElementById('fImage').value = pkg.image || '';
  document.getElementById('fDesc').value = pkg.description || '';
  document.getElementById('formModeLabel').textContent = 'Edit Package';
  document.getElementById('saveBtnLabel').textContent = 'Update Package';

  // Includes
  const list = document.getElementById('includesList');
  list.innerHTML = '';
  (pkg.includes || []).forEach(v => addIncludeRow(v));

  previewImg();
  goto('addPackage', null);

  // Update sidebar active
  document.querySelectorAll('.s-link').forEach(l => l.classList.remove('active'));
  document.querySelectorAll('.s-link')[3].classList.add('active');
}

function savePackage() {
  const title    = document.getElementById('fTitle').value.trim();
  const country  = document.getElementById('fCountry').value.trim();
  const category = document.getElementById('fCategory').value;
  const duration = document.getElementById('fDuration').value.trim();
  const group    = document.getElementById('fGroup').value.trim();
  const price    = parseFloat(document.getElementById('fPrice').value);
  const rating   = parseFloat(document.getElementById('fRating').value) || 4.5;
  const image    = document.getElementById('fImage').value.trim();
  const desc     = document.getElementById('fDesc').value.trim();
  const editId   = document.getElementById('editId').value;

  // Validation
  if (!title)    { aToast('Package title is required', 'error'); return; }
  if (!country)  { aToast('Country is required', 'error'); return; }
  if (!category) { aToast('Please select a category', 'error'); return; }
  if (!duration) { aToast('Duration is required', 'error'); return; }
  if (!price || price <= 0) { aToast('Please enter a valid price', 'error'); return; }
  if (!image)    { aToast('Image URL is required', 'error'); return; }
  if (!desc)     { aToast('Description is required', 'error'); return; }

  // Collect includes
  const includes = [...document.querySelectorAll('#includesList .include-row input')]
    .map(i => i.value.trim()).filter(Boolean);

  if (editId) {
    // Update existing
    const idx = packages.findIndex(p => p.id === editId);
    if (idx !== -1) {
      packages[idx] = { ...packages[idx], title, country, category, duration, groupSize: group || 'Up to 15', price, rating, image, description: desc, includes };
      savePackages(packages);
      updateCounts();
      aToast('Package updated successfully!', 'success');
      setTimeout(() => { resetForm(); goto('packages', null); }, 800);
    }
  } else {
    // Add new
    const newPkg = {
      id: 'pkg_' + Date.now(),
      title, country, category,
      duration,
      groupSize: group || 'Up to 15',
      price, rating,
      reviews: 0,
      image, description: desc, includes,
    };
    packages.unshift(newPkg);
    savePackages(packages);
    updateCounts();
    aToast('Package added successfully!', 'success');
    setTimeout(() => { resetForm(); goto('packages', null); }, 800);
  }
}

/* ── Delete ── */
let pendingDeleteId = null;

function confirmDelete(id) {
  const pkg = packages.find(p => p.id === id);
  if (!pkg) return;
  pendingDeleteId = id;
  document.getElementById('delPkgName').textContent = pkg.title;
  document.getElementById('delModal').classList.add('active');

  document.getElementById('confirmDelBtn').onclick = () => {
    packages = packages.filter(p => p.id !== pendingDeleteId);
    savePackages(packages);
    updateCounts();
    renderPackagesTable();
    document.getElementById('delModal').classList.remove('active');
    aToast('Package deleted.', 'info');
    pendingDeleteId = null;
  };
}

/* ── Toast ── */
function aToast(msg, type = 'success') {
  const t = document.getElementById('aToast');
  const icons = { success: 'fa-check-circle', error: 'fa-exclamation-circle', info: 'fa-info-circle' };
  t.className = `a-toast ${type}`;
  t.querySelector('i').className = `fas ${icons[type] || icons.success}`;
  document.getElementById('aToastMsg').textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3200);
}

/* ══════════════════════════════════════════════════════
   HOT LOCATIONS
   ══════════════════════════════════════════════════════ */
const LOC_KEY = 'gd_hot_locations';

function loadLocations() {
  try { return JSON.parse(localStorage.getItem(LOC_KEY)) || {}; } catch { return {}; }
}
function saveLocations(data) {
  localStorage.setItem(LOC_KEY, JSON.stringify(data));
}

/* state */
let locWorld = null, locProj = null, locGrp = null, locSvgD3 = null, locZoomB = null;
let locCurrentCountry = '';

const LOC_COLORS = { heritage:'#FF8C42', beach:'#06b6d4', nature:'#22c55e', city:'#D4AF37', food:'#a855f7', adventure:'#ef4444' };
const LOC_EMOJI  = { heritage:'🏛', beach:'🏖', nature:'🌿', city:'🌆', food:'🍜', adventure:'⛰' };

/* ISO map for finding D3 country features */
const LOC_ISO = {
  '004':'Afghanistan','008':'Albania','012':'Algeria','024':'Angola','032':'Argentina',
  '036':'Australia','040':'Austria','050':'Bangladesh','056':'Belgium','068':'Bolivia',
  '076':'Brazil','100':'Bulgaria','104':'Myanmar','116':'Cambodia','120':'Cameroon',
  '124':'Canada','144':'Sri Lanka','152':'Chile','156':'China','170':'Colombia',
  '191':'Croatia','192':'Cuba','203':'Czech Republic','208':'Denmark','218':'Ecuador',
  '818':'Egypt','231':'Ethiopia','246':'Finland','250':'France','276':'Germany',
  '288':'Ghana','300':'Greece','348':'Hungary','356':'India','360':'Indonesia',
  '364':'Iran','368':'Iraq','372':'Ireland','376':'Israel','380':'Italy',
  '392':'Japan','400':'Jordan','398':'Kazakhstan','404':'Kenya','410':'South Korea',
  '414':'Kuwait','418':'Laos','422':'Lebanon','442':'Luxembourg','484':'Mexico',
  '504':'Morocco','524':'Nepal','528':'Netherlands','554':'New Zealand','566':'Nigeria',
  '578':'Norway','586':'Pakistan','604':'Peru','608':'Philippines','616':'Poland',
  '620':'Portugal','634':'Qatar','642':'Romania','643':'Russia','682':'Saudi Arabia',
  '710':'South Africa','724':'Spain','752':'Sweden','756':'Switzerland','764':'Thailand',
  '792':'Turkey','804':'Ukraine','784':'United Arab Emirates','826':'United Kingdom',
  '840':'United States','704':'Vietnam','887':'Yemen','716':'Zimbabwe',
  '702':'Singapore','458':'Malaysia','462':'Maldives','480':'Mauritius',
  '064':'Bhutan','072':'Botswana','096':'Brunei','188':'Costa Rica',
  '233':'Estonia','268':'Georgia','320':'Guatemala','332':'Haiti',
  '352':'Iceland','428':'Latvia','440':'Lithuania','496':'Mongolia',
  '499':'Montenegro','512':'Oman','591':'Panama','600':'Paraguay',
  '630':'Puerto Rico','646':'Rwanda','688':'Serbia','703':'Slovakia',
  '705':'Slovenia','740':'Suriname','800':'Uganda','858':'Uruguay',
  '860':'Uzbekistan','862':'Venezuela','894':'Zambia','834':'Tanzania',
  '508':'Mozambique','516':'Namibia','454':'Malawi','694':'Sierra Leone',
  '706':'Somalia','729':'Sudan','760':'Syria','158':'Taiwan',
};

function findISOFeature(countryName, features) {
  const lower = countryName.toLowerCase();
  /* exact name match */
  let match = Object.entries(LOC_ISO).find(([,n]) => n.toLowerCase() === lower);
  /* fuzzy match */
  if (!match) match = Object.entries(LOC_ISO).find(([,n]) => n.toLowerCase().includes(lower) || lower.includes(n.toLowerCase()));
  if (match) return features.find(f => +f.id === +match[0]) || null;
  return null;
}

function loadLocMap() {
  const inp = document.getElementById('locCountryInput');
  const country = inp.value.trim();
  if (!country) { aToast('Enter a country name first', 'error'); return; }
  locCurrentCountry = country;
  document.getElementById('locMapTitle').textContent = country + ' — click to add pins';
  document.getElementById('locMapStatus').textContent = 'Loading libraries…';
  document.getElementById('locMapLoading').style.display = 'flex';

  const ensureLibs = () => {
    if (window.d3 && window.topojson) return Promise.resolve();
    const load = src => new Promise(r => { const s = document.createElement('script'); s.src = src; s.onload = r; document.head.appendChild(s); });
    return Promise.all([
      load('https://d3js.org/d3.v7.min.js'),
      load('https://cdn.jsdelivr.net/npm/topojson-client@3/dist/topojson-client.min.js'),
    ]);
  };

  ensureLibs()
    .then(() => {
      if (locWorld) { renderLocMap(); return; }
      document.getElementById('locMapStatus').textContent = 'Fetching map data…';
      return fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json')
        .then(r => r.json())
        .then(w => { locWorld = w; renderLocMap(); });
    })
    .catch(() => { document.getElementById('locMapStatus').textContent = 'Failed to load — check connection'; });
}

function renderLocMap() {
  const svgEl = document.getElementById('locMapSvg');
  const body  = document.getElementById('locMapBody');
  const W = body.clientWidth  || 600;
  const H = body.clientHeight || 500;

  /* clear previous render */
  while (svgEl.firstChild) svgEl.removeChild(svgEl.firstChild);

  const svg = d3.select(svgEl).attr('width', W).attr('height', H);
  locSvgD3 = svg;

  /* ocean bg */
  const defs = svg.append('defs');
  const og = defs.append('radialGradient').attr('id','locOg').attr('cx','40%').attr('cy','40%');
  og.append('stop').attr('offset','0%').attr('stop-color','#1a0d05');
  og.append('stop').attr('offset','100%').attr('stop-color','#060301');
  svg.append('rect').attr('width', W).attr('height', H).attr('fill','url(#locOg)');

  const g = svg.append('g');
  locGrp = g;

  const countries = topojson.feature(locWorld, locWorld.objects.countries);
  const target    = findISOFeature(locCurrentCountry, countries.features);

  /* projection */
  let proj;
  if (target) {
    try { proj = d3.geoNaturalEarth1().fitExtent([[30,30],[W-30,H-30]], target); }
    catch { proj = d3.geoMercator().fitExtent([[30,30],[W-30,H-30]], target); }
  } else {
    proj = d3.geoNaturalEarth1().fitExtent([[20,20],[W-20,H-20]], {type:'Sphere'});
  }
  locProj = proj;

  const path = d3.geoPath().projection(proj);

  /* draw all countries */
  g.selectAll('.lcp').data(countries.features).enter().append('path').attr('class','lcp')
    .attr('d', d => { try { return path(d); } catch { return ''; } })
    .attr('fill', d => target && +d.id === +target.id ? 'rgba(255,140,66,0.45)' : '#1f0e04')
    .attr('stroke','#2a1500').attr('stroke-width', 0.5);

  /* border mesh */
  g.append('path')
    .datum(topojson.mesh(locWorld, locWorld.objects.countries, (a,b) => a !== b))
    .attr('fill','none').attr('stroke','rgba(212,175,55,0.12)').attr('stroke-width', 0.5);

  /* target country outline */
  if (target) {
    g.append('path').datum(target)
      .attr('d', d => { try { return path(d); } catch { return ''; } })
      .attr('fill','none').attr('stroke','#FF8C42').attr('stroke-width', 1.5)
      .attr('filter','drop-shadow(0 0 4px rgba(255,140,66,0.5))');
  }

  /* zoom */
  locZoomB = d3.zoom().scaleExtent([0.5, 20])
    .on('zoom', ev => g.attr('transform', ev.transform));
  svg.call(locZoomB).on('dblclick.zoom', null);

  /* click-to-pin */
  svg.on('click', function(ev) {
    if (ev.defaultPrevented) return;
    const transform = d3.zoomTransform(svgEl);
    const [mx, my]  = d3.pointer(ev, svgEl);
    const ix = (mx - transform.x) / transform.k;
    const iy = (my - transform.y) / transform.k;
    const coords = locProj.invert([ix, iy]);
    if (!coords || !isFinite(coords[0]) || !isFinite(coords[1])) return;
    showLocPopup(mx, my, coords[0], coords[1]);
  });

  /* render existing pins */
  renderLocPins();

  /* hide loader */
  document.getElementById('locMapLoading').style.display = 'none';
  renderLocList();

  if (!target) aToast(`Country "${locCurrentCountry}" not found in map data — pins still saveable`, 'info');
}

function renderLocPins() {
  if (!locGrp || !locProj) return;
  locGrp.selectAll('.loc-pin').remove();

  const all  = loadLocations();
  const locs = all[locCurrentCountry] || [];

  locs.forEach(loc => {
    try {
      const [sx, sy] = locProj([loc.lon, loc.lat]);
      if (!isFinite(sx) || !isFinite(sy)) return;
      const col = LOC_COLORS[loc.type] || '#FF8C42';
      const em  = LOC_EMOJI[loc.type]  || '📍';

      const pg = locGrp.append('g').attr('class','loc-pin')
        .attr('transform', `translate(${sx},${sy})`).style('cursor','pointer');

      pg.append('circle').attr('r', 13).attr('fill', col).attr('opacity', 0.18);
      pg.append('circle').attr('r',  9).attr('fill', col).attr('stroke','#fff').attr('stroke-width', 1.5)
        .attr('filter', `drop-shadow(0 0 5px ${col}99)`);
      pg.append('text').attr('text-anchor','middle').attr('dominant-baseline','central')
        .attr('font-size','9').attr('pointer-events','none').text(em);
      pg.append('text').attr('x',0).attr('y',18).attr('text-anchor','middle')
        .attr('font-size','10').attr('font-weight','700').attr('fill','#FFF4E6')
        .attr('pointer-events','none')
        .attr('filter','drop-shadow(0 1px 3px rgba(0,0,0,.9))').text(loc.name);
    } catch {}
  });
}

function showLocPopup(mx, my, lon, lat) {
  document.querySelectorAll('.loc-popup').forEach(el => el.remove());

  const body   = document.getElementById('locMapBody');
  const bW     = body.clientWidth;
  const bH     = body.clientHeight;
  const pW     = 215, pH = 155;
  const left   = Math.min(mx + 12, bW - pW - 6);
  const top    = Math.min(my - 12, bH - pH - 6);

  const popup  = document.createElement('div');
  popup.className = 'loc-popup';
  popup.style.cssText = `left:${left}px;top:${Math.max(top,6)}px`;
  popup.innerHTML = `
    <h4><i class="fas fa-map-pin" style="color:var(--primary)"></i> Add Hot Location</h4>
    <input type="text" id="lpName" placeholder="e.g. Taj Mahal" autocomplete="off"/>
    <select id="lpType">
      <option value="heritage">🏛 Heritage</option>
      <option value="beach">🏖 Beach</option>
      <option value="nature">🌿 Nature</option>
      <option value="city">🌆 City</option>
      <option value="food">🍜 Food</option>
      <option value="adventure">⛰ Adventure</option>
    </select>
    <div class="loc-popup-row">
      <button class="loc-save-btn" onclick="saveLocPin(${lon},${lat})"><i class="fas fa-check"></i> Add Pin</button>
      <button class="loc-cancel-btn" onclick="this.closest('.loc-popup').remove()"><i class="fas fa-times"></i></button>
    </div>`;
  body.appendChild(popup);
  document.getElementById('lpName').focus();
}

function saveLocPin(lon, lat) {
  const name = (document.getElementById('lpName')?.value || '').trim();
  const type = document.getElementById('lpType')?.value || 'heritage';
  if (!name) { aToast('Enter a location name', 'error'); return; }

  const all = loadLocations();
  if (!all[locCurrentCountry]) all[locCurrentCountry] = [];
  all[locCurrentCountry].push({ id: 'loc_' + Date.now(), name, lat, lon, type });
  saveLocations(all);

  document.querySelectorAll('.loc-popup').forEach(el => el.remove());
  renderLocPins();
  renderLocList();
  aToast(`📍 "${name}" pinned to ${locCurrentCountry}`, 'success');
}

function renderLocList() {
  const body  = document.getElementById('locListBody');
  const badge = document.getElementById('locCountBadge');
  const all   = loadLocations();
  const locs  = all[locCurrentCountry] || [];
  badge.textContent = locs.length ? `${locs.length} pin${locs.length !== 1 ? 's' : ''}` : '';

  if (!locs.length) {
    body.innerHTML = `<div class="empty-state" style="padding:40px 20px"><i class="fas fa-map-pin" style="font-size:28px"></i><p style="font-size:13px;margin-top:10px">No pins yet</p></div>`;
    return;
  }

  body.innerHTML = locs.map(loc => `
    <div class="loc-item">
      <div class="loc-icon" style="background:${LOC_COLORS[loc.type]||'#FF8C42'}22;border:1px solid ${LOC_COLORS[loc.type]||'#FF8C42'}44">
        ${LOC_EMOJI[loc.type] || '📍'}
      </div>
      <div class="loc-info">
        <div class="loc-name">${loc.name}</div>
        <div class="loc-type">${loc.type}</div>
      </div>
      <button class="loc-del" onclick="deleteLocPin('${loc.id}')" title="Remove pin">
        <i class="fas fa-trash"></i>
      </button>
    </div>`).join('');
}

function deleteLocPin(id) {
  const all = loadLocations();
  if (all[locCurrentCountry]) {
    const removed = all[locCurrentCountry].find(l => l.id === id);
    all[locCurrentCountry] = all[locCurrentCountry].filter(l => l.id !== id);
    saveLocations(all);
    renderLocPins();
    renderLocList();
    if (removed) aToast(`"${removed.name}" removed`, 'info');
  }
}

function zoomLocIn()    { locSvgD3 && locSvgD3.transition().duration(300).call(locZoomB.scaleBy, 1.6); }
function zoomLocOut()   { locSvgD3 && locSvgD3.transition().duration(300).call(locZoomB.scaleBy, 0.625); }
function resetLocZoom() { locSvgD3 && locSvgD3.transition().duration(400).call(locZoomB.transform, d3.zoomIdentity); }

/* Close delete modal on overlay click */
document.getElementById('delModal').addEventListener('click', e => {
  if (e.target === document.getElementById('delModal'))
    document.getElementById('delModal').classList.remove('active');
});
