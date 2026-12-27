/* ===== Settings: edit these ===== */
const CONFIG = {
  // Optional: a form endpoint (e.g. https://formspree.io/f/xxxx).
  // Leave empty and the form copies the message so visitors can paste it into Discord.
  // If you set one: also add its origin to connect-src in the Content-Security-Policy
  // tag at the top of index.html, or the browser will block the request.
  // Never paste a Discord webhook URL here: this file is public, and anyone who reads
  // the URL can post to (or delete) that webhook.
  formEndpoint: ""
};

const GAMES = [
  {u:8585667092,  p:84994213239994,  n:"A Monorail Ride",              g:"Obby",          v:1378289, f:4884, s:"A-Monorail-Ride"},
  {u:9916557889,  p:86053795421622,  n:"Hunt a Brainrot",              g:"Simulator",     v:184735,  f:297,  s:"Hunt-A-Brainrot"},
  {u:10319306193, p:139648596178872, n:"Merge a TNT",                  g:"Merge & Idle",  v:142277,  f:416,  s:"Merge-a-TNT"},
  {u:10782162466, p:113885513346886, n:"SkyPvP",                       g:"Combat",        v:62481,   f:114,  s:"SkyPvP", badge:"New"},
  {u:10774546125, p:75588506525233,  n:"Eat the Giant Cheese",         g:"Simulator",     v:41328,   f:272,  s:"Eat-the-Giant-Cheese"},
  {u:10769628175, p:75222146541912,  n:"Pinocchio",                    g:"Horror",        v:31288,   f:820,  s:"PINOCCHIO", badge:"New"},
  {u:10768504535, p:110792173847365, n:"Verity Backrooms: No Escape",  g:"Horror",        v:30889,   f:84,   s:"Verity-Backrooms-No-Escape"},
  {u:10770538710, p:127463583969828, n:"Glove Battles",                g:"Combat",        v:26228,   f:70,   s:"Glove-Battles"},
  {u:10619460800, p:133710219148575, n:"Idle Pong Balls",              g:"Merge & Idle",  v:13870,   f:49,   s:"Idle-Pong-Balls"},
  {u:10766831071, p:128411887206110, n:"Build & Destroy",              g:"Simulator",     v:12392,   f:59,   s:"Build-Destroy"},
  {u:9378596381,  p:125925064997115, n:"Countries",                    g:"Obby",          v:11546,   f:65,   s:"Countries"},
  {u:10764652629, p:93988446378800,  n:"Slime Defense",                g:"Tower Defense", v:9890,    f:210,  s:"Slime-Defense"},
  {u:10773640095, p:112130395459413, n:"Shred a Million",              g:"Simulator",     v:3154,    f:22,   s:"Shred-a-Million", badge:"New"},
  {u:10769914290, p:78992008733421,  n:"Destroy the Squishy",          g:"Simulator",     v:2386,    f:15,   s:"Destroy-the-Squishy", badge:"Beta"}
];

const fmt = n => n>=1e6 ? (n/1e6).toFixed(n>=1e7?0:2).replace(/\.?0+$/,'')+'M' : n>=1e3 ? (n/1e3).toFixed(n>=1e4?0:1).replace(/\.0$/,'')+'K' : String(n);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s,el=document)=>el.querySelector(s), $$ = (s,el=document)=>[...el.querySelectorAll(s)];

/* ----- games grid ----- */
const grid = $('#gameGrid');
grid.innerHTML = GAMES.map(g=>`
  <a class="game reveal" data-genre="${g.g}" href="https://www.roblox.com/games/${g.p}/${g.s}" target="_blank" rel="noopener" aria-label="Play ${g.n} on Roblox">
    <div class="thumb"><img src="assets/games/${g.u}-thumb.webp" alt="" loading="lazy"></div>
    <span class="play"><svg><use href="#play"/></svg></span>
    <div class="info">
      <img class="icon" src="assets/games/${g.u}-icon.webp" alt="" loading="lazy">
      <div><div class="genre">${g.g}${g.badge?' · '+g.badge:''}</div><h3>${g.n}</h3><div class="sub"><span><svg><use href="#eye"/></svg><span data-visits="${g.u}">${fmt(g.v)}</span> visits</span><span><svg><use href="#heart"/></svg><span data-favs="${g.u}">${fmt(g.f)}</span></span><span class="ccu"><i class="live"></i><span data-ccu="${g.u}">–</span> CCU</span></div></div>
    </div>
  </a>`).join('');

/* ----- live stats ----- */
/* Live numbers come from our Cloudflare Worker (worker/stats-worker.js); data/stats.json
   (written every few hours by GitHub Actions) is the backup. */
async function getStats(){
  try{
    const r = await fetch('https://stats.tenfoldstudio.win/',{signal:AbortSignal.timeout(4000)});
    if(r.ok) return {...await r.json(), live:true};
  }catch(e){ /* use the backup below */ }
  return fetch('data/stats.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null);
}
async function loadStats(){
  try{
    const st = await getStats();
    let visits=0, favs=0, ccu=0;
    for(const g of GAMES){
      const s = st && st.games && st.games[g.u];
      if(s){ g.v=s.visits; g.f=s.favorites; ccu+=s.playing; const c=$(`[data-ccu="${g.u}"]`); c.textContent=fmt(s.playing); c.parentElement.classList.toggle('on',s.playing>0); }
      visits+=g.v; favs+=g.f;
      const f=$(`[data-favs="${g.u}"]`);
      $$(`[data-visits="${g.u}"]`).forEach(v=>v.textContent=fmt(g.v));
      if(f) f.textContent=fmt(g.f);
      if(g.u===8585667092){
        $('#kpiVisits').textContent=fmt(g.v); $('#kpiFavs').textContent=fmt(g.f);
        if(s) $('#kpiCcu').textContent=fmt(s.playing);
        if(s && s.upVotes+s.downVotes>0) $('#kpiRate').textContent=Math.round(100*s.upVotes/(s.upVotes+s.downVotes))+'%';
      }
    }
    const hv=$('[data-count][data-suffix="M+"]'), hf=$('[data-count][data-suffix="K+"]');
    if(hv) hv.dataset.count=(Math.floor(visits/1e5)/10).toFixed(1);
    if(hf) hf.dataset.count=(Math.floor(favs/100)/10).toFixed(1);
    if(st && st.updatedAt){
      $('#totalCcu').dataset.count=ccu;
      const d=new Date(st.updatedAt).toLocaleString('en-US',{month:'long',day:'numeric',hour:'numeric',minute:'2-digit'});
      $('#statsNote').textContent=`${st.live?'Live stats from Roblox, refreshed about every 5 minutes':'Stats from Roblox'} (last update ${d}). CCU = players in game at that moment.`;
    }
  }catch(e){ /* keep the built-in numbers */ }
}
$('#gamesShipped').dataset.count = GAMES.length;
const statsReady = loadStats();

const genres = ['All', ...new Set(GAMES.map(g=>g.g))];
const filters = $('#filters');
filters.innerHTML = genres.map((g,i)=>`<button class="chip${i?'':' active'}" role="tab" aria-selected="${!i}" data-g="${g}">${g}</button>`).join('');
filters.addEventListener('click', e=>{
  const b = e.target.closest('.chip'); if(!b) return;
  $$('.chip',filters).forEach(c=>{c.classList.toggle('active',c===b);c.setAttribute('aria-selected',c===b)});
  $$('.game',grid).forEach(card=>{
    const show = b.dataset.g==='All' || card.dataset.genre===b.dataset.g;
    card.classList.toggle('hide',!show);
    if(show){card.classList.add('in')}
  });
});

/* ----- process tabs ----- */
const steps=$$('.step'), panels=$$('.panel');
function setStep(i){
  steps.forEach((s,j)=>{s.classList.toggle('active',j===i);s.setAttribute('aria-selected',j===i)});
  panels.forEach((p,j)=>p.classList.toggle('active',j===i));
}
steps.forEach((s,i)=>s.addEventListener('click',()=>{setStep(i)}));

/* ----- reveal + counters ----- */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12,rootMargin:'0px 0px -40px 0px'});
$$('.reveal').forEach((el,i)=>{el.style.transitionDelay=(i%3)*70+'ms';io.observe(el)});

function count(el){
  const to=parseFloat(el.dataset.count), dec=+(el.dataset.dec||0), suf=el.dataset.suffix||'';
  if(reduce){el.textContent=to.toFixed(dec)+suf;return}
  const t0=performance.now(), dur=1600;
  (function tick(t){
    const k=Math.min(1,(t-t0)/dur), e=1-Math.pow(1-k,4);
    el.textContent=(to*e).toFixed(dec)+suf;
    if(k<1) requestAnimationFrame(tick);
  })(t0);
}
let counted=false;
Promise.race([statsReady, new Promise(r=>setTimeout(r,1200))]).then(()=>setTimeout(()=>{counted=true;$$('[data-count]').forEach(count)},200));
statsReady.then(()=>{ if(counted) $$('[data-count]').forEach(count) }); // slow connection: show the late numbers too

/* ----- nav ----- */
const nav=$('#nav'), menuBtn=$('#menuBtn');
menuBtn.addEventListener('click',()=>{const o=nav.classList.toggle('open');menuBtn.setAttribute('aria-expanded',o)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){nav.classList.remove('open');menuBtn.setAttribute('aria-expanded',false);menuBtn.focus()}});
$$('#mobileMenu a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');menuBtn.setAttribute('aria-expanded',false)}));

/* ----- copy discord + toast ----- */
const toast=$('#toast');
function showToast(t){toast.textContent=t;toast.classList.add('show');clearTimeout(toast._t);toast._t=setTimeout(()=>toast.classList.remove('show'),2600)}
async function copyText(t){try{await navigator.clipboard.writeText(t);return true}catch(e){return false}}
$$('[data-copy]').forEach(b=>b.addEventListener('click',async e=>{
  e.preventDefault();
  const ok=await copyText(b.dataset.copy);
  showToast(ok?`Copied "${b.dataset.copy}" · add us on Discord`:`Discord: ${b.dataset.copy}`);
}));

/* ----- contact form ----- */
$('#contactForm').addEventListener('submit',async e=>{
  e.preventDefault();
  const f=e.target, msg=$('#formMsg');
  if(!f.checkValidity()){msg.textContent='Please fill in your name, Discord and a message.';return}
  const data=Object.fromEntries(new FormData(f));
  if(CONFIG.formEndpoint){
    try{
      const r=await fetch(CONFIG.formEndpoint,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(data)});
      if(!r.ok) throw 0;
      msg.textContent='Thanks! We got your message and will reach out on Discord.'; f.reset(); return;
    }catch(_){ /* fall through to copy */ }
  }
  const text=`Hi Tenfold! I'm ${data.name} (Discord: ${data.discord}).\nTopic: ${data.topic}\n\n${data.message}`;
  const ok=await copyText(text);
  msg.textContent= ok ? 'Message copied. Paste it to cls_lux or roadkill_official on Discord.' : 'Send this to cls_lux or roadkill_official on Discord.';
});

$('#year').textContent=new Date().getFullYear();
