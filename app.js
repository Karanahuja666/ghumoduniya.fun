/* ═══════════════════════════════════════════════════════════
   APP.JS – GhumoDuniya main logic
   ═══════════════════════════════════════════════════════════ */

/* ── Navbar ── */
window.addEventListener('scroll',()=>document.getElementById('navbar').classList.toggle('scrolled',scrollY>50));
document.getElementById('hamburger').addEventListener('click',()=>document.getElementById('navLinks').classList.toggle('open'));

/* ── BG Particles ── */
(function(){
  const c=document.getElementById('bgParticles');
  for(let i=0;i<35;i++){
    const p=document.createElement('div'); p.className='bg-particle';
    const sz=Math.random()*5+1;
    p.style.cssText=`width:${sz}px;height:${sz}px;left:${Math.random()*100}%;background:rgba(255,140,66,${Math.random()*.12+.03});animation-duration:${Math.random()*18+12}s;animation-delay:${Math.random()*8}s`;
    c.appendChild(p);
  }
})();

/* ── Country Drawer ── */
function openDrawer(){
  document.getElementById('countryDrawer').classList.add('open');
  document.getElementById('drawerBackdrop').classList.add('show');
  document.getElementById('globeBrand')?.classList.add('hidden');
  document.querySelector('.globe-stats-float')?.classList.add('hidden');
}
function closeDrawer(){
  document.getElementById('countryDrawer').classList.remove('open');
  document.getElementById('drawerBackdrop').classList.remove('show');
  document.getElementById('globeBrand')?.classList.remove('hidden');
  document.querySelector('.globe-stats-float')?.classList.remove('hidden');
  /* reset to chip default view */
  const def=document.getElementById('cpDefault');
  const detail=document.getElementById('cpCountry');
  if(def) def.style.display='';
  if(detail) detail.style.display='none';
}

/* ── Counter ── */
function animateCounters(){
  document.querySelectorAll('.glp-stat-num').forEach(el=>{
    const target=+el.dataset.target; let cur=0;
    const step=target/70, t=setInterval(()=>{ cur+=step; if(cur>=target){cur=target;clearInterval(t);} el.textContent=Math.floor(cur).toLocaleString(); },18);
  });
}
new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ animateCounters(); } }),{threshold:.2}).observe(document.querySelector('.glp-stats')||document.body);

/* ── Ticker ── */
(function(){
  const items=['France – 6 Days from $1,899','Japan – Cherry Blossom Special','Maldives – Overwater Villa from $4,500','Italy – Amalfi Coast Luxury','USA – National Parks Road Trip','India – Golden Triangle Tour','Australia – Great Barrier Reef','Dubai – Ultra Luxury Experience','Thailand – Island Hopping Tour','Greece – Island Cruise Package','Switzerland – Alpine Adventure','New Zealand – Lord of the Rings Trek'];
  const el=document.getElementById('tickerInner');
  if(!el)return;
  const all=[...items,...items].map(t=>`<div class="ticker-item"><i class="fas fa-plane-departure"></i>${t}</div>`).join('');
  el.innerHTML=all+all;
})();

/* ── Intersection reveal ── */
const revObs=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting&&e.target.classList.add('visible')),{threshold:.1});
function setupReveal(){ document.querySelectorAll('.pkg-card,.testi-card,.wf-item,.why-card,.ci-card').forEach(el=>{ el.classList.add('reveal'); revObs.observe(el); }); }

/* ═══════════════════════════════════════════════════════════
   PACKAGES GRID
   ═══════════════════════════════════════════════════════════ */
let filterActive='all', shown=6;
let wishlist=new Set(JSON.parse(localStorage.getItem('hv_wishlist')||'[]'));

function saveWishlist(){ localStorage.setItem('hv_wishlist',JSON.stringify([...wishlist])); }

function getPackages(){
  return typeof ALL_PACKAGES!=='undefined' ? ALL_PACKAGES : [];
}

function renderPackages(){
  const grid=document.getElementById('pkgsGrid'); if(!grid) return;
  const pkgs=getPackages();
  const list=filterActive==='all'?pkgs:pkgs.filter(p=>p.category===filterActive);
  const page=list.slice(0,shown);
  grid.innerHTML='';
  page.forEach((pkg,i)=>{
    const card=document.createElement('div');
    card.className='pkg-card reveal';
    card.innerHTML=`
      <div class="pkg-img-wrap">
        <img src="${pkg.image}" alt="${pkg.title}" loading="lazy"/>
        <span class="pkg-badge ${pkg.category}">${pkg.category[0].toUpperCase()+pkg.category.slice(1)}</span>
        <button class="pkg-wish ${wishlist.has(pkg.id)?'active':''}" onclick="toggleWish(event,'${pkg.id}')">
          <i class="${wishlist.has(pkg.id)?'fas':'far'} fa-heart"></i>
        </button>
      </div>
      <div class="pkg-body">
        <h3>${pkg.title}</h3>
        <div class="pkg-meta">
          <span><i class="fas fa-calendar-alt"></i>${pkg.duration}</span>
          <span><i class="fas fa-users"></i>${pkg.groupSize}</span>
          <span><i class="fas fa-map-marker-alt"></i>${pkg.country}</span>
        </div>
        <div class="pkg-footer">
          <div class="pkg-price">
            <div class="from">FROM</div>
            <span class="amount">$${pkg.price.toLocaleString()}</span><span class="pp">/person</span>
          </div>
          <div>
            <div class="pkg-stars">${'★'.repeat(5)}</div>
            <div class="pkg-revs">${pkg.rating} · ${pkg.reviews} reviews</div>
          </div>
          <button class="book-btn" onclick="openModal('${pkg.id}')">Details</button>
        </div>
      </div>`;
    card.addEventListener('click',e=>{ if(e.target.closest('.pkg-wish,.book-btn'))return; openModal(pkg.id); });
    grid.appendChild(card);
    setTimeout(()=>card.classList.add('visible'),i*60);
    revObs.observe(card);
  });
  const lb=document.querySelector('.outline-btn');
  if(lb) lb.style.display=list.length<=shown?'none':'inline-flex';
}

function loadMorePackages(){ shown+=3; renderPackages(); }

document.querySelectorAll('.flt').forEach(b=>b.addEventListener('click',()=>{
  document.querySelectorAll('.flt').forEach(x=>x.classList.remove('active'));
  b.classList.add('active'); filterActive=b.dataset.filter; shown=6; renderPackages();
}));

function toggleWish(e,id){
  e.stopPropagation();
  if(wishlist.has(id)) wishlist.delete(id); else wishlist.add(id);
  saveWishlist(); renderPackages();
  showToast(wishlist.has(id)?'❤ Added to wishlist':'Removed from wishlist');
}

/* ═══════════════════════════════════════════════════════════
   PACKAGE MODAL
   ═══════════════════════════════════════════════════════════ */
function findPkg(id){
  const found=getPackages().find(p=>p.id===id);
  if(found) return found;
  if(typeof COUNTRIES!=='undefined'){
    for(const c of Object.values(COUNTRIES)){
      const f=(c.packages||[]).find(p=>p.id===id);
      if(f) return f;
    }
  }
  return null;
}

function openModal(id){
  const pkg=findPkg(id); if(!pkg) return;
  document.getElementById('modalContent').innerHTML=buildModalHTML(pkg);
  document.getElementById('pkgModal').classList.add('active');
}

function openGenModal(pkg){
  document.getElementById('modalContent').innerHTML=buildModalHTML(pkg);
  document.getElementById('pkgModal').classList.add('active');
}

function buildModalHTML(pkg){
  return `<img class="modal-img" src="${pkg.image}" alt="${pkg.title}" onerror="this.src='https://images.unsplash.com/photo-1488085061387-422e29b40080?w=600&q=80'"/>
  <div class="modal-body">
    <h2>${pkg.title}</h2>
    <div class="modal-loc"><i class="fas fa-map-marker-alt"></i>${pkg.country||''} &nbsp;·&nbsp; <i class="fas fa-tag"></i>${pkg.category}</div>
    <div class="modal-pills">
      <div class="modal-pill"><i class="fas fa-calendar-alt"></i>${pkg.duration}</div>
      <div class="modal-pill"><i class="fas fa-users"></i>${pkg.groupSize}</div>
      <div class="modal-pill"><i class="fas fa-star" style="color:#f59e0b"></i>${pkg.rating} (${pkg.reviews} reviews)</div>
    </div>
    <p class="modal-desc">${pkg.description}</p>
    <div class="modal-includes">
      <h4><i class="fas fa-check-circle" style="color:#3b82f6;margin-right:7px"></i>What's Included</h4>
      <ul>${pkg.includes.map(x=>`<li><i class="fas fa-check"></i>${x}</li>`).join('')}</ul>
    </div>
    <div class="modal-foot">
      <div class="m-price"><div class="from">From</div><span class="amount">$${pkg.price.toLocaleString()}</span><span class="pp"> /person</span></div>
      <button class="m-book" onclick="bookNow('${pkg.title}')"><i class="fas fa-plane-departure"></i> Book This Trip</button>
    </div>
  </div>`;
}

function closePkgModal(e){ if(e.target===document.getElementById('pkgModal')) document.getElementById('pkgModal').classList.remove('active'); }
function bookNow(title){ document.getElementById('pkgModal').classList.remove('active'); document.getElementById('contact').scrollIntoView({behavior:'smooth'}); showToast(`Great! Let's plan your "${title}" trip.`); }

/* ═══════════════════════════════════════════════════════════
   COUNTRY INFO – Globe sidebar + country page link
   ═══════════════════════════════════════════════════════════ */
const NAME_MAP={
  'france':'france','japan':'japan','maldives':'maldives','italy':'italy',
  'united states':'usa','usa':'usa','india':'india','australia':'australia',
  'united arab emirates':'dubai','dubai':'dubai',
};

function showCountryInfo(name, isoId){
  const key=NAME_MAP[name.toLowerCase()]||name.toLowerCase();
  const data=typeof COUNTRIES!=='undefined'?COUNTRIES[key]:null;

  /* Open the drawer */
  openDrawer();

  /* Toggle views inside drawer */
  document.getElementById('cpDefault').style.display='none';
  const panel=document.getElementById('cpCountry');
  panel.style.display='flex'; panel.style.flexDirection='column';

  const cc=getAlpha2(name);
  document.getElementById('cpFlag').src=cc?`https://flagcdn.com/w80/${cc}.png`:'https://flagcdn.com/w80/un.png';

  if(data){
    document.getElementById('cpName').textContent=data.name;
    document.getElementById('cpTagline').textContent=data.tagline;
    document.getElementById('cpMeta').innerHTML=
      `<div class="cp-meta-item"><div class="cp-meta-label">Capital</div><div class="cp-meta-value">${data.capital}</div></div>
       <div class="cp-meta-item"><div class="cp-meta-label">Currency</div><div class="cp-meta-value">${data.currency}</div></div>
       <div class="cp-meta-item"><div class="cp-meta-label">Language</div><div class="cp-meta-value">${data.language}</div></div>
       <div class="cp-meta-item"><div class="cp-meta-label">Best Time</div><div class="cp-meta-value">${data.bestTime}</div></div>`;
    const pe=document.getElementById('cpPkgs');
    pe.innerHTML='';
    data.packages.forEach(pkg=>{
      const c=document.createElement('div'); c.className='cp-pkg-card';
      c.innerHTML=`<img class="cp-pkg-img" src="${pkg.image}" alt="${pkg.title}" loading="lazy"/>
        <div class="cp-pkg-body"><h5>${pkg.title}</h5>
          <div class="cp-pkg-meta"><span><i class="fas fa-calendar-alt" style="color:var(--primary);margin-right:3px"></i>${pkg.duration}</span><span class="cp-pkg-price">$${pkg.price.toLocaleString()}</span></div>
        </div>`;
      c.addEventListener('click',()=>openModal(pkg.id));
      pe.appendChild(c);
    });
  } else {
    const info=getGenInfo(name);
    document.getElementById('cpName').textContent=name;
    document.getElementById('cpTagline').textContent=`Discover the wonders of ${name}`;
    document.getElementById('cpMeta').innerHTML=
      `<div class="cp-meta-item"><div class="cp-meta-label">Capital</div><div class="cp-meta-value">${info.capital}</div></div>
       <div class="cp-meta-item"><div class="cp-meta-label">Currency</div><div class="cp-meta-value">${info.currency}</div></div>
       <div class="cp-meta-item"><div class="cp-meta-label">Best Time</div><div class="cp-meta-value">${info.bestTime}</div></div>
       <div class="cp-meta-item"><div class="cp-meta-label">Visa</div><div class="cp-meta-value">${info.visa}</div></div>`;
    const pe=document.getElementById('cpPkgs');
    pe.innerHTML='';
    genPackages(name).forEach(pkg=>{
      const c=document.createElement('div'); c.className='cp-pkg-card';
      c.innerHTML=`<img class="cp-pkg-img" src="${pkg.image}" alt="${pkg.title}" loading="lazy" onerror="this.src='https://images.unsplash.com/photo-1488085061387-422e29b40080?w=600&q=80'"/>
        <div class="cp-pkg-body"><h5>${pkg.title}</h5>
          <div class="cp-pkg-meta"><span><i class="fas fa-calendar-alt" style="color:var(--primary);margin-right:3px"></i>${pkg.duration}</span><span class="cp-pkg-price">$${pkg.price.toLocaleString()}</span></div>
        </div>`;
      c.addEventListener('click',()=>openGenModal(pkg));
      pe.appendChild(c);
    });
  }

  /* Full Map button */
  document.getElementById('cpExploreBtn').onclick=()=>{
    window.location.href=`country.html?country=${encodeURIComponent(name)}&iso=${isoId||''}`;
  };
}

function genPackages(country){
  const imgs=['https://images.unsplash.com/photo-1488085061387-422e29b40080?w=600&q=80','https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=600&q=80','https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=600&q=80'];
  return[
    {id:`g_${country}_0`,title:`${country} Classic Tour`,country,image:imgs[0],duration:'7 Days',groupSize:'Up to 15',price:1299,rating:4.6,reviews:Math.floor(80+Math.random()*300),category:'culture',description:`Explore the best of ${country} on this 7-day curated cultural journey. Discover iconic landmarks, local cuisine, and hidden gems guided by expert locals.`,includes:['Return flights','Hotel (6 nights)','Airport transfers','Professional guide','City tours','Daily breakfast','Travel insurance','24/7 support']},
    {id:`g_${country}_1`,title:`${country} Adventure Pack`,country,image:imgs[1],duration:'9 Days',groupSize:'Up to 12',price:1799,rating:4.7,reviews:Math.floor(80+Math.random()*300),category:'adventure',description:`An action-packed 9-day adventure through ${country}'s most breathtaking landscapes. Hiking, wildlife encounters, and outdoor thrills.`,includes:['Flights included','Lodge accommodation','All activities','Gear & equipment','Expert adventure guide','Meals included','Insurance','Support team']},
    {id:`g_${country}_2`,title:`${country} Luxury Escape`,country,image:imgs[2],duration:'5 Days',groupSize:'2 People',price:2499,rating:4.9,reviews:Math.floor(80+Math.random()*300),category:'luxury',description:`An ultra-luxurious 5-day retreat in ${country}. 5-star hotels, private dining, VIP experiences and personalised butler service throughout.`,includes:['Business flights','5-star hotel','Private transfers','Personal butler','Gourmet dining','Spa access','VIP tours','Concierge 24/7']},
  ];
}

function getGenInfo(name){
  const db={'Germany':{capital:'Berlin',currency:'Euro (€)',bestTime:'May–Sep',visa:'Schengen'},'Spain':{capital:'Madrid',currency:'Euro (€)',bestTime:'Apr–Jun',visa:'Schengen'},'Brazil':{capital:'Brasília',currency:'Real (BRL)',bestTime:'Dec–Mar',visa:'On Arrival'},'Canada':{capital:'Ottawa',currency:'CAD ($)',bestTime:'Jun–Sep',visa:'ETA'},'China':{capital:'Beijing',currency:'Yuan (¥)',bestTime:'Apr–Oct',visa:'Tourist Visa'},'Russia':{capital:'Moscow',currency:'Ruble (₽)',bestTime:'May–Sep',visa:'Tourist Visa'},'South Africa':{capital:'Pretoria',currency:'Rand (ZAR)',bestTime:'May–Sep',visa:'On Arrival'},'Kenya':{capital:'Nairobi',currency:'Shilling (KES)',bestTime:'Jun–Oct',visa:'E-Visa'},'Turkey':{capital:'Ankara',currency:'Lira (TRY)',bestTime:'Apr–Oct',visa:'E-Visa'},'Greece':{capital:'Athens',currency:'Euro (€)',bestTime:'May–Oct',visa:'Schengen'},'Portugal':{capital:'Lisbon',currency:'Euro (€)',bestTime:'Apr–Oct',visa:'Schengen'},'Egypt':{capital:'Cairo',currency:'Pound (EGP)',bestTime:'Oct–Apr',visa:'On Arrival'},'Morocco':{capital:'Rabat',currency:'Dirham (MAD)',bestTime:'Mar–May',visa:'Visa Free'},'Thailand':{capital:'Bangkok',currency:'Baht (THB)',bestTime:'Nov–Apr',visa:'On Arrival'},'Indonesia':{capital:'Jakarta',currency:'Rupiah (IDR)',bestTime:'Apr–Oct',visa:'On Arrival'},'Vietnam':{capital:'Hanoi',currency:'Dong (VND)',bestTime:'Nov–Apr',visa:'E-Visa'},'Singapore':{capital:'Singapore',currency:'SGD ($)',bestTime:'Year Round',visa:'Visa Free'},'Malaysia':{capital:'Kuala Lumpur',currency:'Ringgit (MYR)',bestTime:'Mar–Oct',visa:'Visa Free'},'Mexico':{capital:'Mexico City',currency:'Peso (MXN)',bestTime:'Dec–Apr',visa:'Visa Free'},'Peru':{capital:'Lima',currency:'Sol (PEN)',bestTime:'May–Oct',visa:'Visa Free'},'Iceland':{capital:'Reykjavik',currency:'Krona (ISK)',bestTime:'Jun–Aug',visa:'Schengen'},'Norway':{capital:'Oslo',currency:'Krone (NOK)',bestTime:'May–Sep',visa:'Schengen'},'Switzerland':{capital:'Bern',currency:'Franc (CHF)',bestTime:'Jun–Sep',visa:'Schengen'},'Netherlands':{capital:'Amsterdam',currency:'Euro (€)',bestTime:'Apr–Oct',visa:'Schengen'},'New Zealand':{capital:'Wellington',currency:'Dollar (NZD)',bestTime:'Dec–Feb',visa:'NZeTA'},'Argentina':{capital:'Buenos Aires',currency:'Peso (ARS)',bestTime:'Dec–Feb',visa:'Visa Free'},'Colombia':{capital:'Bogotá',currency:'Peso (COP)',bestTime:'Dec–Mar',visa:'Visa Free'},'Philippines':{capital:'Manila',currency:'Peso (PHP)',bestTime:'Nov–May',visa:'Visa Free'},'South Korea':{capital:'Seoul',currency:'Won (KRW)',bestTime:'Apr–Jun',visa:'Visa Free'},'Nepal':{capital:'Kathmandu',currency:'Rupee (NPR)',bestTime:'Oct–May',visa:'On Arrival'},'Sri Lanka':{capital:'Colombo',currency:'Rupee (LKR)',bestTime:'Dec–Mar',visa:'E-Visa'},'Jordan':{capital:'Amman',currency:'Dinar (JOD)',bestTime:'Mar–May',visa:'On Arrival'},'Saudi Arabia':{capital:'Riyadh',currency:'Riyal (SAR)',bestTime:'Nov–Feb',visa:'Tourist Visa'},'Cuba':{capital:'Havana',currency:'Peso (CUP)',bestTime:'Nov–Apr',visa:'Tourist Card'},'Tanzania':{capital:'Dodoma',currency:'Shilling (TZS)',bestTime:'Jun–Oct',visa:'On Arrival'},'Ethiopia':{capital:'Addis Ababa',currency:'Birr (ETB)',bestTime:'Oct–May',visa:'On Arrival'},'Nigeria':{capital:'Abuja',currency:'Naira (NGN)',bestTime:'Nov–Mar',visa:'Tourist Visa'},'Ghana':{capital:'Accra',currency:'Cedi (GHS)',bestTime:'Nov–Mar',visa:'On Arrival'},'Pakistan':{capital:'Islamabad',currency:'Rupee (PKR)',bestTime:'Oct–Mar',visa:'Tourist Visa'},'Ukraine':{capital:'Kyiv',currency:'Hryvnia (UAH)',bestTime:'May–Sep',visa:'Visa Free'}};
  return db[name]||{capital:'See brochure',currency:'Local currency',bestTime:'Contact us',visa:'Contact us'};
}

function getAlpha2(name){
  const m={'Afghanistan':'af','Albania':'al','Algeria':'dz','Angola':'ao','Argentina':'ar','Australia':'au','Austria':'at','Bangladesh':'bd','Belgium':'be','Bolivia':'bo','Brazil':'br','Bulgaria':'bg','Myanmar':'mm','Cambodia':'kh','Cameroon':'cm','Canada':'ca','Sri Lanka':'lk','Chile':'cl','China':'cn','Colombia':'co','Croatia':'hr','Cuba':'cu','Czech Republic':'cz','Denmark':'dk','Ecuador':'ec','Egypt':'eg','Ethiopia':'et','Finland':'fi','France':'fr','Germany':'de','Ghana':'gh','Greece':'gr','Hungary':'hu','India':'in','Indonesia':'id','Iran':'ir','Iraq':'iq','Ireland':'ie','Israel':'il','Italy':'it','Japan':'jp','Jordan':'jo','Kazakhstan':'kz','Kenya':'ke','South Korea':'kr','Kuwait':'kw','Laos':'la','Lebanon':'lb','Libya':'ly','Mexico':'mx','Morocco':'ma','Nepal':'np','Netherlands':'nl','New Zealand':'nz','Nigeria':'ng','Norway':'no','Pakistan':'pk','Peru':'pe','Philippines':'ph','Poland':'pl','Portugal':'pt','Qatar':'qa','Romania':'ro','Russia':'ru','Saudi Arabia':'sa','Singapore':'sg','Somalia':'so','South Africa':'za','Spain':'es','Sweden':'se','Switzerland':'ch','Taiwan':'tw','Thailand':'th','Turkey':'tr','Uganda':'ug','Ukraine':'ua','United Arab Emirates':'ae','United Kingdom':'gb','United States':'us','Uruguay':'uy','Venezuela':'ve','Vietnam':'vn','Yemen':'ye','Zambia':'zm','Zimbabwe':'zw','Malaysia':'my','Maldives':'mv','Iceland':'is','Tanzania':'tz','Colombia':'co','Argentina':'ar','Bolivia':'bo','Chile':'cl','Ecuador':'ec','Cuba':'cu','Jamaica':'jm','Dominican Republic':'do','Haiti':'ht','Guatemala':'gt','Honduras':'hn','El Salvador':'sv','Nicaragua':'ni','Costa Rica':'cr','Panama':'pa','Trinidad and Tobago':'tt','Barbados':'bb','Bahamas':'bs','Belize':'bz','Guyana':'gy','Suriname':'sr','Paraguay':'py','Gabon':'ga','Senegal':'sn','Ivory Coast':'ci','Burkina Faso':'bf','Niger':'ne','Mali':'ml','Guinea':'gn','Sierra Leone':'sl','Liberia':'lr','Togo':'tg','Benin':'bj','Cameroon':'cm','Chad':'td','Madagascar':'mg','Malawi':'mw','Mozambique':'mz','Namibia':'na','Botswana':'bw','Rwanda':'rw','Burundi':'bi','Djibouti':'dj','Eritrea':'er','Georgia':'ge','Azerbaijan':'az','Armenia':'am','Kyrgyzstan':'kg','Tajikistan':'tj','Turkmenistan':'tm','Uzbekistan':'uz','Mongolia':'mn','North Korea':'kp','Bhutan':'bt','Myanmar':'mm','Brunei':'bn','Papua New Guinea':'pg','Fiji':'fj','Samoa':'ws','Tonga':'to','Vanuatu':'vu','North Macedonia':'mk','Serbia':'rs','Montenegro':'me','Bosnia and Herzegovina':'ba','Albania':'al','Moldova':'md','Belarus':'by','Estonia':'ee','Latvia':'lv','Lithuania':'lt','Slovakia':'sk','Slovenia':'si','Croatia':'hr','Kosovo':'xk','Oman':'om','Bahrain':'bh','Nepal':'np','Jordan':'jo','Palestine':'ps','Syria':'sy','Libya':'ly','Tunisia':'tn','Sudan':'sd'};
  return m[name]||null;
}

/* ── Search ── */
function handleSearch(){
  const q=document.getElementById('searchInput').value.trim();
  if(!q) return;
  const key=NAME_MAP[q.toLowerCase()]||q.toLowerCase();
  const data=typeof COUNTRIES!=='undefined'?COUNTRIES[key]:null;
  if(data){ showCountryInfo(data.name); }
  else { showCountryInfo(q); }
}
document.getElementById('searchInput').addEventListener('keydown',e=>{ if(e.key==='Enter') handleSearch(); });

/* ── Newsletter ── */
function subscribeNewsletter(){
  const v=document.getElementById('nlEmail').value.trim();
  if(!v||!v.includes('@')){ showToast('Please enter a valid email.'); return; }
  showToast('Subscribed! Welcome to GhumoDuniya 🎉'); document.getElementById('nlEmail').value='';
}

/* ── Form ── */
function submitForm(e){ e.preventDefault(); showToast('Thank you! We\'ll contact you within 24 hours.'); e.target.reset(); }

/* ── Toast ── */
function showToast(msg){ const t=document.getElementById('toast'); t.textContent=msg; t.classList.add('show'); setTimeout(()=>t.classList.remove('show'),3500); }

/* ── Nav smooth scroll ── */
document.querySelectorAll('.nav-links a').forEach(a=>{ a.addEventListener('click',e=>{ const h=a.getAttribute('href'); if(h&&h.startsWith('#')){ e.preventDefault(); document.querySelector(h)?.scrollIntoView({behavior:'smooth'}); document.getElementById('navLinks').classList.remove('open'); } }); });

/* ── Init ── */
renderPackages();
