/* ═══════════════════════════════════════════════════════════
   GLOBE.JS – D3 Interactive Globe, dark theme
   ═══════════════════════════════════════════════════════════ */
(function(){
  const D3  = 'https://d3js.org/d3.v7.min.js';
  const TOPO= 'https://cdn.jsdelivr.net/npm/topojson-client@3/dist/topojson-client.min.js';
  const MAP = 'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json';

  const loadScript = src => new Promise(res=>{ const s=document.createElement('script'); s.src=src; s.onload=res; document.head.appendChild(s); });

  Promise.all([loadScript(D3), loadScript(TOPO)])
    .then(()=>fetch(MAP)).then(r=>r.json()).then(initGlobe)
    .catch(e=>console.error('Globe error',e));

  function initGlobe(world){
    const container = document.getElementById('globeContainer');
    const loading   = document.getElementById('globeLoading');

    let W = container.clientWidth, H = container.clientHeight;
    const scale = () => Math.min(W,H)/2.1;

    /* SVG */
    const svg = d3.select(container).append('svg')
      .attr('width','100%').attr('height','100%')
      .style('cursor','grab').style('display','block');

    /* Projection */
    let proj = d3.geoOrthographic()
      .scale(scale())
      .rotate([20,-20,0])
      .translate([W/2,H/2])
      .clipAngle(90);
    const path = d3.geoPath().projection(proj);

    /* Defs */
    const defs = svg.append('defs');

    // Ocean gradient
    const og = defs.append('radialGradient').attr('id','oceanGrad').attr('cx','35%').attr('cy','35%');
    og.append('stop').attr('offset','0%').attr('stop-color','#1a0d05');
    og.append('stop').attr('offset','100%').attr('stop-color','#060301');

    // Atmosphere
    const ag = defs.append('radialGradient').attr('id','atmGrad').attr('cx','50%').attr('cy','50%');
    ag.append('stop').attr('offset','78%').attr('stop-color','transparent');
    ag.append('stop').attr('offset','100%').attr('stop-color','#D4AF37').attr('stop-opacity','0.25');

    // Country highlight filter
    const fil = defs.append('filter').attr('id','halo');
    fil.append('feGaussianBlur').attr('stdDeviation','4').attr('result','blur');
    const fm = fil.append('feMerge');
    fm.append('feMergeNode').attr('in','blur');
    fm.append('feMergeNode').attr('in','SourceGraphic');

    /* Layers */
    const g = svg.append('g').attr('id','globeG');

    // Outer glow
    svg.append('circle').attr('id','atmCircle')
      .attr('cx',W/2).attr('cy',H/2).attr('r',scale()+22)
      .attr('fill','url(#atmGrad)').attr('pointer-events','none');

    // Ocean
    g.append('circle').attr('id','ocean')
      .attr('cx',W/2).attr('cy',H/2).attr('r',scale())
      .attr('fill','url(#oceanGrad)').attr('stroke','#2a1500').attr('stroke-width',1.5);

    // Graticule
    g.append('path').datum(d3.geoGraticule()())
      .attr('id','grat').attr('fill','none')
      .attr('stroke','rgba(212,175,55,0.10)').attr('stroke-width',0.5);

    // Countries
    const countries = topojson.feature(world, world.objects.countries);
    const cPaths = g.append('g').attr('id','countries');

    const paths = cPaths.selectAll('path')
      .data(countries.features).enter().append('path')
      .attr('fill', d => countryFill(d.id))
      .attr('stroke','#1a0a00').attr('stroke-width',0.6)
      .style('cursor','pointer')
      .style('transition','fill .15s');

    // Borders
    g.append('path')
      .datum(topojson.mesh(world, world.objects.countries,(a,b)=>a!==b))
      .attr('fill','none').attr('stroke','rgba(212,175,55,0.15)').attr('stroke-width',0.5)
      .attr('pointer-events','none');

    // Rim
    svg.append('circle').attr('id','rim')
      .attr('cx',W/2).attr('cy',H/2).attr('r',scale())
      .attr('fill','none').attr('stroke','rgba(255,140,66,0.2)').attr('stroke-width',2)
      .attr('pointer-events','none');

    /* Tooltip */
    const tip = d3.select(container).append('div')
      .style('position','absolute').style('pointer-events','none').style('opacity',0)
      .style('background','rgba(11,8,4,0.92)').style('color','#FFF4E6')
      .style('padding','7px 14px').style('border-radius','20px').style('font-size','13px')
      .style('font-weight','600').style('border','1px solid rgba(212,175,55,0.4)')
      .style('backdrop-filter','blur(10px)').style('z-index','50')
      .style('white-space','nowrap').style('font-family','Inter,sans-serif');

    /* Hover & Click */
    let selectedId = null;

    paths
      .on('mouseover', function(ev,d){
        if(d.id===selectedId) return;
        const name = isoName(d.id);
        if(!name) return;
        d3.select(this).attr('fill','#FF8C42').attr('stroke','#D4AF37').attr('stroke-width',1.2);
        tip.html(`<i style="color:#D4AF37;margin-right:6px">✈</i>${name}`)
           .style('opacity',1);
      })
      .on('mousemove',function(ev){
        const r=container.getBoundingClientRect();
        tip.style('left',(ev.clientX-r.left+14)+'px').style('top',(ev.clientY-r.top-38)+'px');
      })
      .on('mouseout',function(ev,d){
        if(d.id===selectedId) return;
        d3.select(this).attr('fill',countryFill(d.id)).attr('stroke','#1a0a00').attr('stroke-width',0.6);
        tip.style('opacity',0);
      })
      .on('click',function(ev,d){
        ev.stopPropagation();
        const name=isoName(d.id); if(!name) return;
        // Reset old
        if(selectedId){
          cPaths.selectAll('path').filter(c=>c.id===selectedId)
            .attr('fill',countryFill(selectedId)).attr('stroke','#1a0a00').attr('stroke-width',0.6);
        }
        selectedId=d.id;
        d3.select(this).attr('fill','#D4AF37').attr('stroke','#FFF4E6').attr('stroke-width',1.5);
        tip.style('opacity',0);
        const centroid=d3.geoCentroid(d);
        rotateTo(centroid,()=>showCountryInfo(name,d.id));
      });

    /* Auto-rotate */
    let autoRot=true, isDrag=false, rotTimer=null;
    let v0,r0,q0;

    const versor=(()=>{
      function cart(c){ if(!c)return[0,0,0]; const[l,p]=c.map(d=>d*Math.PI/180); return[Math.cos(p)*Math.cos(l),Math.cos(p)*Math.sin(l),Math.sin(p)]; }
      function delta(v0,v1){ const w=cross(v0,v1),l=Math.sqrt(dot(w,w)); if(!l)return[1,0,0,0]; const t=Math.atan2(l,dot(v0,v1))/2,s=Math.sin(t); return[Math.cos(t),s*w[0]/l,s*w[1]/l,s*w[2]/l]; }
      function mul(a,b){ return[a[0]*b[0]-a[1]*b[1]-a[2]*b[2]-a[3]*b[3],a[0]*b[1]+a[1]*b[0]+a[2]*b[3]-a[3]*b[2],a[0]*b[2]-a[1]*b[3]+a[2]*b[0]+a[3]*b[1],a[0]*b[3]+a[1]*b[2]-a[2]*b[1]+a[3]*b[0]]; }
      function rot(q){ return[Math.atan2(2*(q[0]*q[3]+q[1]*q[2]),1-2*(q[2]*q[2]+q[3]*q[3]))*180/Math.PI,Math.asin(Math.max(-1,Math.min(1,2*(q[0]*q[2]-q[3]*q[1]))))*180/Math.PI,Math.atan2(2*(q[0]*q[1]+q[2]*q[3]),1-2*(q[1]*q[1]+q[2]*q[2]))*180/Math.PI]; }
      function vfn(a){ const r=a.map(d=>d/2*Math.PI/180),c=r.map(Math.cos),s=r.map(Math.sin); return[c[0]*c[1]*c[2]+s[0]*s[1]*s[2],s[0]*c[1]*c[2]-c[0]*s[1]*s[2],c[0]*s[1]*c[2]+s[0]*c[1]*s[2],c[0]*c[1]*s[2]-s[0]*s[1]*c[2]]; }
      vfn.cartesian=cart; vfn.delta=delta; vfn.multiply=mul; vfn.rotation=rot; return vfn;
    })();
    function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
    function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}

    svg.call(d3.drag()
      .on('start',ev=>{
        isDrag=true; autoRot=false; clearTimeout(rotTimer); svg.style('cursor','grabbing');
        v0=versor.cartesian(proj.invert([ev.x,ev.y])); r0=proj.rotate(); q0=versor(r0);
      })
      .on('drag',ev=>{
        if(!v0)return;
        const v1=versor.cartesian(proj.rotate(r0).invert([ev.x,ev.y]));
        const q1=versor.multiply(q0,versor.delta(v0,v1));
        proj.rotate(versor.rotation(q1)); refresh();
      })
      .on('end',()=>{ isDrag=false; svg.style('cursor','grab'); rotTimer=setTimeout(()=>autoRot=true,5000); })
    );

    function refresh(){
      paths.attr('d',path);
      g.select('#grat').attr('d',path);
    }

    let angle=0;
    (function tick(){ requestAnimationFrame(tick);
      if(autoRot&&!isDrag){ angle+=0.1; proj.rotate([20+angle*.07,-20,0]); refresh(); }
    })();

    function rotateTo([lon,lat],cb){
      const r0=proj.rotate(), r1=[-lon,-lat,0];
      const interp=d3.interpolate(r0,r1);
      autoRot=false;
      d3.transition().duration(900).ease(d3.easeCubicInOut)
        .tween('r',()=>t=>{ proj.rotate(interp(t)); refresh(); })
        .on('end',()=>{ cb&&cb(); rotTimer=setTimeout(()=>autoRot=true,8000); });
    }

    /* Resize */
    new ResizeObserver(()=>{
      W=container.clientWidth; H=container.clientHeight;
      const s=scale();
      proj.scale(s).translate([W/2,H/2]);
      svg.select('#ocean').attr('cx',W/2).attr('cy',H/2).attr('r',s);
      svg.select('#rim').attr('cx',W/2).attr('cy',H/2).attr('r',s);
      svg.select('#atmCircle').attr('cx',W/2).attr('cy',H/2).attr('r',s+22);
      refresh();
    }).observe(container);

    /* Hide loading */
    setTimeout(()=>{ loading.style.transition='opacity .5s'; loading.style.opacity=0; setTimeout(()=>loading.style.display='none',500); },800);
  }

  function countryFill(id){
    const palette=['#1f0e04','#231205','#271506','#2b1807','#2f1b08','#331e09','#37210a','#3b240b'];
    return palette[(+id)%palette.length];
  }

  function isoName(id){ return ISO[String(id).padStart(3,'0')]||ISO[String(+id)]||null; }

  const ISO={
    '004':'Afghanistan','008':'Albania','012':'Algeria','024':'Angola','032':'Argentina',
    '036':'Australia','040':'Austria','050':'Bangladesh','056':'Belgium','068':'Bolivia',
    '076':'Brazil','100':'Bulgaria','104':'Myanmar','116':'Cambodia','120':'Cameroon',
    '124':'Canada','144':'Sri Lanka','152':'Chile','156':'China','170':'Colombia',
    '188':'Costa Rica','191':'Croatia','192':'Cuba','196':'Cyprus','203':'Czech Republic',
    '208':'Denmark','218':'Ecuador','818':'Egypt','231':'Ethiopia','246':'Finland',
    '250':'France','266':'Gabon','276':'Germany','288':'Ghana','300':'Greece',
    '320':'Guatemala','324':'Guinea','332':'Haiti','340':'Honduras','348':'Hungary',
    '356':'India','360':'Indonesia','364':'Iran','368':'Iraq','372':'Ireland',
    '376':'Israel','380':'Italy','388':'Jamaica','392':'Japan','400':'Jordan',
    '398':'Kazakhstan','404':'Kenya','410':'South Korea','408':'North Korea','414':'Kuwait',
    '418':'Laos','422':'Lebanon','430':'Liberia','434':'Libya','442':'Luxembourg',
    '484':'Mexico','504':'Morocco','508':'Mozambique','516':'Namibia','524':'Nepal',
    '528':'Netherlands','554':'New Zealand','558':'Nicaragua','566':'Nigeria','578':'Norway',
    '586':'Pakistan','591':'Panama','600':'Paraguay','604':'Peru','608':'Philippines',
    '616':'Poland','620':'Portugal','634':'Qatar','642':'Romania','643':'Russia',
    '646':'Rwanda','682':'Saudi Arabia','686':'Senegal','706':'Somalia','710':'South Africa',
    '724':'Spain','736':'Sudan','752':'Sweden','756':'Switzerland','760':'Syria',
    '158':'Taiwan','762':'Tajikistan','764':'Thailand','768':'Togo','788':'Tunisia',
    '792':'Turkey','800':'Uganda','804':'Ukraine','784':'United Arab Emirates',
    '826':'United Kingdom','840':'United States','858':'Uruguay','860':'Uzbekistan',
    '862':'Venezuela','704':'Vietnam','887':'Yemen','894':'Zambia','716':'Zimbabwe',
    '702':'Singapore','458':'Malaysia','462':'Maldives','496':'Mongolia','480':'Mauritius',
    '466':'Mali','562':'Niger','048':'Bahrain','064':'Bhutan','072':'Botswana',
    '112':'Belarus','233':'Estonia','428':'Latvia','440':'Lithuania','703':'Slovakia',
    '705':'Slovenia','688':'Serbia','499':'Montenegro','807':'North Macedonia',
    '070':'Bosnia and Herzegovina','498':'Moldova','020':'Andorra','050':'Bangladesh',
    '414':'Kuwait','512':'Oman','275':'Palestine','703':'Slovakia','096':'Brunei',
    '450':'Madagascar','454':'Malawi','478':'Mauritania','520':'Nauru',
    '174':'Comoros','174':'Comoros','388':'Jamaica',
    '052':'Barbados','084':'Belize','630':'Puerto Rico','740':'Suriname',
    '328':'Guyana','332':'Haiti','340':'Honduras','222':'El Salvador',
    '214':'Dominican Republic','192':'Cuba','188':'Costa Rica',
    '422':'Lebanon','760':'Syria','400':'Jordan','275':'Palestine',
    '760':'Syria','887':'Yemen','512':'Oman','682':'Saudi Arabia',
    '414':'Kuwait','048':'Bahrain','634':'Qatar','784':'United Arab Emirates',
    '372':'Ireland','756':'Switzerland','040':'Austria','528':'Netherlands',
    '056':'Belgium','208':'Denmark','578':'Norway','752':'Sweden',
    '246':'Finland','352':'Iceland','616':'Poland','203':'Czech Republic',
    '348':'Hungary','642':'Romania','100':'Bulgaria','300':'Greece',
    '191':'Croatia','705':'Slovenia','703':'Slovakia','807':'North Macedonia',
    '688':'Serbia','499':'Montenegro','070':'Bosnia and Herzegovina',
    '008':'Albania','498':'Moldova','804':'Ukraine','112':'Belarus',
    '233':'Estonia','428':'Latvia','440':'Lithuania',
    '792':'Turkey','268':'Georgia','031':'Azerbaijan','051':'Armenia',
    '398':'Kazakhstan','795':'Turkmenistan','860':'Uzbekistan','762':'Tajikistan','417':'Kyrgyzstan',
    '116':'Cambodia','418':'Laos','104':'Myanmar','764':'Thailand','704':'Vietnam',
    '458':'Malaysia','096':'Brunei','702':'Singapore','360':'Indonesia','608':'Philippines',
    '626':'Timor-Leste',
    '404':'Kenya','800':'Uganda','646':'Rwanda','108':'Burundi','706':'Somalia',
    '231':'Ethiopia','262':'Djibouti','232':'Eritrea',
    '288':'Ghana','566':'Nigeria','768':'Togo','204':'Benin','854':'Burkina Faso',
    '466':'Mali','562':'Niger','748':'Swaziland','426':'Lesotho','710':'South Africa',
    '516':'Namibia','072':'Botswana','894':'Zambia','716':'Zimbabwe',
    '508':'Mozambique','454':'Malawi','834':'Tanzania','144':'Sri Lanka',
    '524':'Nepal','064':'Bhutan','356':'India','586':'Pakistan','050':'Bangladesh',
    '598':'Papua New Guinea','242':'Fiji','090':'Solomon Islands',
    '584':'Marshall Islands','580':'Northern Mariana Islands',
    '520':'Nauru','585':'Palau','583':'Micronesia','882':'Samoa',
    '776':'Tonga','548':'Vanuatu',
  };

  window.isoToName = isoName;
})();
