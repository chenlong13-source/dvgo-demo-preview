// DVGO 前台 Agent 重构交互增量（v0.17，2026-12-21）。
// 覆盖 58-方案 v1.3 / PRD-59 / Layla 11 态 / 推荐「整程 + 按需单补」重构 / SIT 缺口闭环。
// 作为 trip.js 的干净增量模块，完整兼容 v0.16 全部自动化断言。
(function(){
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const H=new URLSearchParams(location.hash.slice(1));
const STAGE=H.get('stage')||'';
const DEMO=H.get('demo')||'';
const T=window.DVTRIP;
const ic=(n,c='ic ic-16')=>`<svg class="${c}" aria-hidden="true"><use href="#${n}"/></svg>`;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const chat=$('#chat'),scroll=$('#scroll'),ask=$('#ask');
const toast=(m,o)=>{if(window.DVToast)window.DVToast(m,o);else if(T&&T.toast)T.toast(m,o)};
const isMobile=()=>matchMedia('(max-width:1023px)').matches;

/* ───────── 常量与运行态 ───────── */
const DRIVER={
  stayIn:{en:'Lakeside Guesthouse, Wuyuan old town',zh:'湖畔民宿（婺源古城）',addr:'江西省上饶市婺源县紫阳镇古城东街 18 号'},
  huangling:{en:'Huangling Village Scenic Gate',zh:'篁岭景区游客中心',addr:'江西省上饶市婺源县江湾镇篁岭村'},
  tea:{en:'Courtyard Teahouse, Old Street',zh:'古街庭院茶馆',addr:'江西省上饶市婺源县紫阳镇老街 42 号'},
  street:{en:'Wuyuan Old Street',zh:'婺源老街',addr:'江西省上饶市婺源县紫阳镇东门老街'},
  terraces:{en:'Jiangling Terraced Fields Deck',zh:'江岭梯田观景台',addr:'江西省上饶市婺源县溪头乡江岭村'},
  pickup:{en:'Wuyuan High-Speed Rail Station',zh:'婺源高铁站（出站口接站）',addr:'江西省上饶市婺源县紫阳镇站前大道'}
};

const CAT_MAP={inn:'stays',walk:'activities',pick:'activities',bridge:'activities',lantern:'activities',opera:'activities',market:'activities',pickup:'transfers',guide:'guides'};
const CATS=[
  {id:'all',label:'All'},
  {id:'stays',label:'Stays'},
  {id:'activities',label:'Activities'},
  {id:'transfers',label:'Transfers'},
  {id:'guides',label:'Guides'},
  {id:'translators',label:'Translators'}
];

const PKGS=[
  {id:'pkg-wy',kind:'exact',meta:'Exact fit · 3 days · 2 nights',title:'Wuyuan slow villages · 3 days',desc:'Boutique old-town stay, Huangling ticket, tea tasting and local host support.',price:298,unit:'per person',img:'hero',
    includes:['2 nights at Lakeside Guesthouse with breakfast','Huangling Village entry and round-trip local transfer','Courtyard tea tasting on Day 3','24/7 local host messaging']},
  {id:'pkg-jx',kind:'ref',meta:'Extended reference · 5 days · 4 nights',title:'Jiangxi heritage loop · 5 days',desc:'Combines Wuyuan villages with Jingdezhen ceramic studios. Adaptable to your dates.',price:520,unit:'per person',img:'pool-stone-bridge',
    includes:['4 nights in heritage guesthouses','Private car between Wuyuan and Jingdezhen','Studio visit with a ceramicist','Flexible start date']}
];

const SUP_EXTRA={
  wh:[{name:'Terrace sunrise walk',price:'US$18',href:'detail.html#item=sunrise'},{name:'English-speaking guide',price:'US$45',href:'trip.html#demo=all'}],
  jh:[{name:'Station pickup by the hosts',price:'US$28',href:'trip.html#demo=all'}],
  hs:[]
};

const STOPS_POS={
  1:[{id:'trainOut',x:14,y:66,label:'Station'},{id:'pickup',x:24,y:58,label:'Pickup'},{id:'stayIn',x:44,y:44,label:'Stay'},{id:'street',x:66,y:50,label:'Old street'},{id:'river',x:84,y:36,label:'River dinner'},{id:'cook',x:84,y:36,label:'Cooking'}],
  2:[{id:'walk',x:16,y:68,label:'Sunrise'},{id:'huangling',x:38,y:34,label:'Huangling'},{id:'lunch',x:56,y:44,label:'Lunch'},{id:'terraces',x:76,y:62,label:'Terraces'},{id:'dinner',x:88,y:32,label:'Dinner'},{id:'pick',x:86,y:52,label:'Tea hill'}],
  3:[{id:'market',x:20,y:64,label:'Market'},{id:'tea',x:44,y:38,label:'Teahouse'},{id:'tea2',x:48,y:36,label:'Hillside tea'},{id:'stayOut',x:72,y:50,label:'Check out'},{id:'trainBack',x:88,y:64,label:'Station'}]
};

const STATE={
  cat:'all',
  customQuotes:[],
  zeroMuted:false,
  lockedStops:new Set(['pickup']),
  mapOpen:false,
  readonly:DEMO==='readonly',
  outline:DEMO==='outline',
  dayFail:DEMO==='dayfail'?2:0,
  chatFile:null,
  ctxStop:null,
  whateverCount:0,
  driftCount:0,
  followPaused:false,
  customBudget:null,
  expandedDays:{},
  brief:{dest:'Wuyuan',destSrc:'ok',dates:'Dec 9–11 · 3 days',datesSrc:'ok',pax:'1 traveller',paxSrc:'warn',depart:'First city pickup (trains not included)',departSrc:'default',budget:'No limit set',budgetSrc:'empty',season:'Winter quiet hours · tea tasting available',seasonSrc:'season'},
  versions:[
    {id:1,label:'Version 1',tag:'Outline',time:'Dec 14 · 14:12',note:'Initial 3-day village skeleton',snap:null},
    {id:2,label:'Version 2',tag:'Full itinerary',time:'Current',note:'Added slow timing, Huangling and tea tasting',snap:null}
  ],
  curVer:2,
  decorating:false
};

/* ───────── 基础小工具 ───────── */
const getCurDay=()=>+($('.day.is-on')?.dataset.day||1);
function srcBadge(kind){
  if(kind==='ok')return `<span class="wm-src is-ok">${ic('i-check')}<span>You said</span></span>`;
  if(kind==='warn')return `<span class="wm-src is-warn">${ic('i-ask')}<span>Suggested · confirm?</span></span>`;
  if(kind==='season')return `<span class="wm-src">${ic('i-spark')}<span>From local calendar</span></span>`;
  if(kind==='empty')return `<span class="wm-src">${ic('i-plus')}<span>Missing</span></span>`;
  return `<span class="wm-src">${ic('i-info')}<span>Default</span></span>`;
}
function saveVersion(note){
  const next=STATE.versions.length+1;
  STATE.versions.forEach(v=>{if(v.time==='Current')v.time='Just now'});
  STATE.versions.push({id:next,label:`Version ${next}`,tag:'Full itinerary',time:'Current',note,snap:T?T.snapshot():null});
  STATE.curVer=next;
  renderMetaBar();
}
function flashTarget(id){
  const t=document.getElementById(id);if(!t)return;
  if(T)T.setView('trip');
  t.scrollIntoView({block:'start',behavior:'smooth'});
  const card=t.querySelector('.stop,.budget,.pkg-card')||t;
  card.classList.remove('is-flash');void card.offsetWidth;card.classList.add('is-flash');
}

/* ───────── 1. 出示给司机双语卡 ───────── */
function openDriverCard(key,opener){
  const d=DRIVER[key]||DRIVER.stayIn;
  DV.openLayer({kind:'modal',label:'Show to driver',opener,html:`${DV.X}<h2>Show to driver</h2><p class="sub">Hand this screen to your driver or hotel front desk.</p>
<div class="driver-card" translate="no"><p class="zh-big" lang="zh-CN">${esc(d.zh)}</p><p class="zh-addr" lang="zh-CN">${esc(d.addr)}</p><p class="en-sub">${esc(d.en)}</p></div>
<div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Close</button></div>`});
}

/* ───────── 2. 极模糊破冰（#stage=vague / #stage=vague2） ───────── */
function renderVague(step,pickedArg){
  document.body.classList.add('is-vague');
  document.body.dataset.view='chat';
  document.title='DVGO · New trip';
  $$('.chat-head h2,.mtop h2').forEach(el=>el.textContent='New trip');
  if($('#saved'))$('#saved').textContent='Draft';
  if($('#follow'))$('#follow').hidden=true;
  const userQ=H.get('q')||'I want to visit China.';
  if(step===1){
    chat.innerHTML=`
<p class="msg-user">${esc(userQ)}</p>
<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
<p class="lead">China is huge, so starting with the pace helps narrow it down. What kind of trip sounds best?</p>
<div class="chips" id="vague-chips">
  <button type="button" class="chip" data-style="Relaxed food &amp; culture">Relaxed food &amp; culture</button>
  <button type="button" class="chip" data-style="Classic city walks">Classic city walks</button>
  <button type="button" class="chip" data-style="Nature &amp; landscapes">Nature &amp; landscapes</button>
  <button type="button" class="chip" data-style="Hidden local gems">Hidden local gems</button>
  <button type="button" class="chip" data-style="Surprise me — you decide">Surprise me — you decide</button>
</div>
<p class="cite">AI assistant · You can change destinations or days at any time.</p>
</div></div>`;
    $$('#vague-chips .chip').forEach(b=>b.onclick=()=>renderVague(2,b.dataset.style));
    return;
  }
  const picked=pickedArg||'Relaxed food & culture';
  chat.innerHTML=`
<p class="msg-user">${esc(userQ)}</p>
<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
<p class="lead">Great choice. I’ll keep the days relaxed with time for local food and quiet corners.</p>
<div class="chips"><span class="collapsed-q">${ic('i-check')}<span>Picked: ${esc(picked)}</span></span></div>
</div></div>
<p class="msg-user">${esc(picked)}. I’m travelling from France.</p>
<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
<p class="lead">Here are two starting routes that match that pace. French passport holders can enter China visa-free for short stays.</p>
<p class="cite">Source: National Immigration Administration · verified Dec 2026. Check official rules before flying.</p>
<div class="dir-grid">
  <button type="button" class="dir-card" data-pick-dir="wuyuan">
    <span class="ph"><img src="img/hero.jpg" alt=""></span>
    <span class="dir-meta num">First pick · 3–5 days</span>
    <strong>Wuyuan &amp; old villages</strong>
    <p>Quiet mornings, historic lanes, courtyard tea and light walking.</p>
    <span class="dir-cta">Start with this route</span>
  </button>
  <button type="button" class="dir-card" data-pick-dir="jingdezhen">
    <span class="ph"><img src="img/pool-tea-bowls.jpg" alt=""></span>
    <span class="dir-meta num">Alternative · 4–6 days</span>
    <strong>Jingdezhen &amp; Huizhou</strong>
    <p>Hands-on ceramic studios, local markets and heritage stays.</p>
    <span class="dir-cta">Start with this route</span>
  </button>
</div>
<div class="chips"><button type="button" class="chip" data-pick-dir="wuyuan">You decide — use the first pick</button></div>
</div></div>`;
  $$('[data-pick-dir]').forEach(b=>b.onclick=()=>{location.href='trip.html#demo=generating'});
  chat.scrollTop=chat.scrollHeight;
}

/* ───────── 3. 有城缺天轻档案预热态（#stage=warmup） ───────── */
function renderWarmup(){
  document.title='DVGO · Xi’an & Chengdu';
  $$('.chat-head h2,.mtop h2').forEach(el=>el.textContent='Xi’an & Chengdu');
  if($('#saved'))$('#saved').textContent='Drafting';
  if($('#follow'))$('#follow').hidden=true;
  const userQ=H.get('q')||'I want to visit Xi’an and Chengdu.';
  chat.innerHTML=`
<p class="msg-user">${esc(userQ)}</p>
<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
<p class="lead">Xi’an and Chengdu pair well — they’re about 3 hours 40 minutes apart by high-speed train.</p>
<p>Before I draft the day-by-day route, how many days are you planning?</p>
<div class="chips" id="wm-chat-chips">
  <button type="button" class="chip" data-days="5">5 days</button>
  <button type="button" class="chip" data-days="6">6–7 days</button>
  <button type="button" class="chip" data-days="8">8 days</button>
  <button type="button" class="chip" data-days="6">Decide for me</button>
</div>
<p class="cite">If you’d rather talk to local suppliers right away, you can start a request from the right panel.</p>
</div></div>`;

  const wrap=$('.wrap',scroll);
  $('.tabs').hidden=true;
  wrap.innerHTML=`<div class="warmup-wrap">
  <header><h1>Xi’an &amp; Chengdu</h1><p class="sub" style="margin-top:4px">Building your trip brief · confirm your trip length to generate the route.</p></header>
  <section class="warmup-card" aria-labelledby="wm-h1">
    <h2 id="wm-h1">Trip brief in progress</h2>
    <p class="sub">Nothing is booked yet. Edit any item here or reply in the chat.</p>
    <dl class="wm-rows">
      <div class="wm-row"><dt>Destinations</dt><dd>Xi’an and Chengdu</dd><span class="wm-src is-ok">${ic('i-check')}<span>You said</span></span></div>
      <div class="wm-row"><dt>Trip length</dt><dd>Not set yet</dd><span class="wm-src is-warn">${ic('i-ask')}<span>Needs confirmation</span></span></div>
      <div class="wm-row"><dt>Departure</dt><dd>First city pickup (flights not included)</dd><span class="wm-src">${ic('i-info')}<span>Default</span></span></div>
    </dl>
    <div class="wm-quick" id="wm-panel-chips">
      <button type="button" class="btn btn--m btn--line" data-days="5">5 days</button>
      <button type="button" class="btn btn--m btn--brand-soft" data-days="6">Recommended · 6 days</button>
      <button type="button" class="btn btn--m btn--line" data-days="8">8 days</button>
      <button type="button" class="btn btn--m btn--line" data-days="6">Decide for me</button>
    </div>
  </section>
  <section class="warmup-card" aria-labelledby="wm-h2">
    <h2 id="wm-h2">Before you pick days</h2>
    <ul class="wm-tips">
      <li>${ic('i-train')}<span>Xi’an to Chengdu takes about 3h 40m by direct high-speed train.</span></li>
      <li>${ic('i-clock')}<span>Most travellers spend 6–7 days here so neither city feels rushed.</span></li>
      <li>${ic('i-alert')}<span>Shaanxi History Museum and the Terracotta Army require passport-based advance booking.</span></li>
    </ul>
  </section>
  <section class="warmup-card" aria-labelledby="wm-h3">
    <h2 id="wm-h3">Need a quick quote first?</h2>
    <p class="sub">2 verified local suppliers cover both cities. You can ask for quotes now without waiting for a full route.</p>
    <div style="margin-top:14px"><a class="btn btn--m btn--line" href="quote.html#id=Q-530914">Ask local suppliers now</a></div>
  </section>
</div>`;
  const bot=$('#bottom');
  bot.classList.add('is-nopax');
  bot.innerHTML=`<div class="p"><span><b id="total">No estimate yet</b></span><p class="sub">Add trip length to see an estimate</p></div><div class="acts"><button type="button" class="btn btn--l btn--line" disabled>Request quotes</button></div>`;
  const pickDays=n=>{
    const ch=$('#wm-chat-chips');
    if(ch)ch.outerHTML=`<p class="collapsed-q">${ic('i-check')}<span>Confirmed in brief: ${n} days</span></p>`;
    location.href='trip.html#demo=generating';
  };
  $$('[data-days]').forEach(b=>b.onclick=()=>pickDays(b.dataset.days));
}

/* ───────── 4. 顶部版本与状态协同条（#trip-meta-bar） ───────── */
function pendingBriefCount(){
  let n=0;
  for(const k of ['paxSrc','departSrc'])if(STATE.brief[k]==='warn'||STATE.brief[k]==='default')n++;
  return n;
}
function renderMetaBar(){
  const hero=$('#s-top');if(!hero)return;
  let bar=$('#trip-meta-bar');
  if(!bar){bar=document.createElement('div');bar.id='trip-meta-bar';bar.className='trip-meta-bar';hero.append(bar)}
  const cur=STATE.versions.find(v=>v.id===STATE.curVer)||STATE.versions[STATE.versions.length-1];
  const canPrev=STATE.curVer>1;
  const pend=pendingBriefCount();
  bar.innerHTML=`<button type="button" class="meta-btn" id="open-versions">${ic('i-history')}<span>${esc(cur.label)} · ${esc(cur.tag)}</span></button>
<button type="button" class="meta-btn" id="btn-rollback"${canPrev?'':' disabled'}>${ic('i-undo')}<span>Previous version</span></button>
<span class="meta-sep" aria-hidden="true">·</span>
<button type="button" class="meta-btn" id="open-brief">${ic('i-sliders')}<span>Review trip brief${pend?` (${pend})`:''}</span></button>`;
  $('#open-versions').onclick=e=>openVersionsModal(e.currentTarget);
  $('#btn-rollback').onclick=()=>{
    if(STATE.curVer<=1)return;
    const prev=STATE.curVer;
    STATE.curVer=prev-1;
    const target=STATE.versions.find(v=>v.id===STATE.curVer);
    if(target&&target.snap&&T){T.applyShared(target.snap);T.renderAll();T.renderMoney(true)}
    renderMetaBar();
    toast(`Restored ${target?target.label:'previous version'}`,{undo:()=>{STATE.curVer=prev;renderMetaBar()}});
  };
  $('#open-brief').onclick=e=>openBriefModal(e.currentTarget);
  // 保留兼容 id 的轻量提示（未确认项 > 0；非默认婺源的实时新行程由 B03 需求单接管，不叠放旧占位）
  let ln=$('#assume-line');
  const isCustomLive=!!(H.get('tid')&&H.get('tid')!=='wuyuan');
  if(pend>0&&!isCustomLive){
    if(!ln){ln=document.createElement('p');ln.id='assume-line';ln.className='assume-line';hero.append(ln)}
    ln.innerHTML=`<span>${pend} details are using defaults or suggestions.</span><button type="button" class="u" data-brief-jump>Edit in trip brief</button>`;
    $('[data-brief-jump]',ln).onclick=e=>openBriefModal(e.currentTarget);
  }else if(ln){ln.remove()}
}

/* ───────── 5. 三层五态可编辑 Trip Brief（#demo=brief） ───────── */
function openBriefModal(opener){
  const b=STATE.brief,cur=DV.load()||DV.fresh();
  const pax=cur.pax||T?.S.pax||1;
  const el=DV.openLayer({kind:'modal',label:'Trip brief',opener,html:`${DV.X}<h2>Trip brief</h2><p class="sub">See which details you told us, which are suggested, and edit or clear any item.</p>
<p class="brief-group-h">Core details</p>
<dl class="brief-list">
  <div class="brief-row"><dt>Destination</dt><dd><input class="input" id="bf-dest" value="${esc(b.dest)}" aria-label="Destination"></dd>${srcBadge(b.destSrc)}</div>
  <div class="brief-row"><dt>Dates</dt><dd class="num">${esc(b.dates)}</dd>${srcBadge(b.datesSrc)}</div>
  <div class="brief-row"><dt>Travellers</dt><dd class="num">${DV.paxText(pax)}</dd>${srcBadge(b.paxSrc)}</div>
</dl>
<p class="brief-group-h">Optional context</p>
<dl class="brief-list">
  <div class="brief-row"><dt>Departure</dt><dd><input class="input" id="bf-depart" value="${esc(cur.city||b.depart)}" aria-label="Departure"></dd>${srcBadge(cur.city?'ok':b.departSrc)}</div>
  <div class="brief-row"><dt>Budget</dt><dd><input class="input" id="bf-budget" value="${esc(cur.budget?DV.usd(cur.budget):b.budget)}" aria-label="Budget"></dd>${srcBadge(cur.budget?'ok':b.budgetSrc)}</div>
  <div class="brief-row"><dt>Season note</dt><dd>${esc(b.season)}</dd>${srcBadge(b.seasonSrc)}</div>
</dl>
<div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Close</button><button type="button" class="btn btn--m btn--brand" id="brief-confirm">Confirm defaults &amp; suggestions</button></div>`});
  $('#brief-confirm',el).onclick=()=>{
    const dVal=$('#bf-dest',el).value.trim(),depVal=$('#bf-depart',el).value.trim(),bVal=$('#bf-budget',el).value.trim();
    if(dVal){b.dest=dVal;b.destSrc='ok'}
    if(depVal){b.depart=depVal;b.departSrc='ok'}
    if(bVal&&bVal!=='No limit set'){b.budget=bVal;b.budgetSrc='ok'}else{b.budget='No limit set';b.budgetSrc='empty'}
    b.paxSrc='ok';
    DV.closeLayer();
    renderMetaBar();
    toast('Defaults and suggestions confirmed');
  };
}

/* ───────── 6. 版本历史弹层（#demo=versions） ───────── */
function openVersionsModal(opener){
  const el=DV.openLayer({kind:'modal',label:'Version history',opener,html:`${DV.X}<h2>Version history</h2><p class="sub">Preview or restore an earlier itinerary snapshot. Nothing is deleted.</p>
<div class="ver-list">${STATE.versions.slice().reverse().map(v=>`<div class="ver-row"><div><b>${esc(v.label)} · ${esc(v.tag)}</b><p>${esc(v.time)} · ${esc(v.note)}</p></div><div class="clarify-acts">${v.id===STATE.curVer?'<span class="wm-src is-ok">'+ic('i-check')+'<span>Current</span></span>':`<button type="button" class="btn btn--s btn--line" data-restore="${v.id}">Restore</button>`}</div></div>`).join('')}</div>
<div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Close</button></div>`});
  $$('[data-restore]',el).forEach(btn=>btn.onclick=()=>{
    const id=+btn.dataset.restore,v=STATE.versions.find(x=>x.id===id);
    if(!v)return;
    const prev=STATE.curVer;STATE.curVer=id;
    if(v.snap&&T){T.applyShared(v.snap);T.renderAll();T.renderMoney(true)}
    DV.closeLayer();renderMetaBar();
    toast(`Restored ${v.label}`,{undo:()=>{STATE.curVer=prev;renderMetaBar()}});
  });
}

/* ───────── 8. 询价请求抽屉（#view-quotes-btn） ───────── */
function openQuotesDrawer(opener){
  const quotes=[
    {id:'Q-481207',title:'3 days in Wuyuan',status:'Waiting for replies',meta:'3 suppliers · Updated Dec 14',href:'quote.html#id=Q-530914'},
    {id:'Q-530914',title:'7 days in Shandong for Spring Festival',status:'1 quote received · 2 waiting',meta:'3 suppliers · Sent Dec 12',href:'quote.html#id=Q-530914'}
  ];
  DV.openLayer({kind:'modal',label:'Quote requests',opener,html:`${DV.X}<h2>Quote requests</h2><p class="sub">Track quotes linked to your trips. You only pay after accepting a proposal.</p>
<div class="ver-list">${quotes.map(q=>`<div class="ver-row"><div><b class="num">${esc(q.id)} · ${esc(q.title)}</b><p>${esc(q.status)} · ${esc(q.meta)}</p></div><a class="btn btn--s btn--line" href="${q.href}">Open</a></div>`).join('')}</div>
<div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Close</button></div>`});
}

/* ───────── 9. 重构「整程 + 按需单补」推荐区（#s-products） ───────── */
function openPackageModal(pkg,opener){
  const isRef=pkg.kind==='ref';
  const el=DV.openLayer({kind:'modal',label:pkg.title,opener,html:`${DV.X}<h2>${esc(pkg.title)}</h2><p class="sub num">${esc(pkg.meta)} · US$${pkg.price} ${esc(pkg.unit)}</p>
<p style="margin-top:12px;font-size:15px;line-height:22px;color:var(--ink-2)">${esc(pkg.desc)}</p>
<p class="brief-group-h">What’s included</p>
<ul class="wm-tips">${pkg.includes.map(x=>`<li>${ic('i-check')}<span>${esc(x)}</span></li>`).join('')}</ul>
<p class="sub" style="margin-top:12px">Reference pricing before final supplier confirmation. Nothing is charged today.</p>
<div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Close</button><button type="button" class="btn btn--m btn--brand" id="pkg-quote">${isRef?'Tailor &amp; quote':'Request a quote'}</button></div>`});
  $('#pkg-quote',el).onclick=()=>{DV.closeLayer();if(T&&T.requestQuotes)T.requestQuotes(['wh'],opener)};
}

function renderPackages(){
  const grid=$('#pkg-grid');if(!grid)return;
  if(DEMO==='pkgempty'){
    grid.innerHTML=`<div class="pkg-empty">${ic('i-info')}<span>No exact whole-trip package matches this route yet.</span><button type="button" class="btn btn--s btn--line" id="pkg-ask-all">Ask local suppliers</button></div>`;
    grid.style.gridTemplateColumns='minmax(0,1fr)';
    $('#pkg-ask-all').onclick=e=>{if(T)T.requestQuotes(['wh','jh','hs'],e.currentTarget)};
    return;
  }
  grid.style.gridTemplateColumns='';
  grid.innerHTML=PKGS.map(p=>`<article class="pkg-card" data-pkg="${p.id}">
<div class="ph"><img src="img/${p.img}.jpg" alt=""></div>
<div class="pkg-main">
  <span class="pkg-meta num">${esc(p.meta)}</span>
  <h4>${esc(p.title)}</h4>
  <p>${esc(p.desc)}</p>
  <div class="pkg-foot"><span class="num">US$${p.price}<small>${esc(p.unit)}</small></span>
    <div class="pkg-acts">${p.kind==='ref'
      ?`<button type="button" class="btn btn--s btn--line" data-pkg-view="${p.id}">View reference</button><button type="button" class="btn btn--s btn--brand-soft" data-pkg-tailor="${p.id}">Tailor &amp; quote</button>`
      :`<button type="button" class="btn btn--s btn--line" data-pkg-view="${p.id}">View package</button>`}</div>
  </div>
</div></article>`).join('');
  $$('[data-pkg-view]',grid).forEach(b=>b.onclick=()=>{const p=PKGS.find(x=>x.id===b.dataset.pkgView);if(p)openPackageModal(p,b)});
  $$('[data-pkg-tailor]',grid).forEach(b=>b.onclick=()=>{
    const p=PKGS.find(x=>x.id===b.dataset.pkgTailor);
    if(!p)return;
    if(isMobile()&&T)T.setView('chat');
    ask.value=`Adapt "${p.title}" to my dates and pace`;
    ask.focus();
    toast('Ready to tailor in chat',{info:true});
  });
}

function updateCustomListBtn(){
  const btn=$('#open-custom-list'),cnt=$('#custom-cnt');
  if(!btn||!cnt)return;
  cnt.textContent=STATE.customQuotes.length;
  btn.hidden=STATE.customQuotes.length===0;
}
function openCustomListModal(opener){
  const el=DV.openLayer({kind:'modal',label:'Custom quote list',opener,html:`${DV.X}<h2>Custom quote list</h2><p class="sub">Items without instant online stock are grouped here for local suppliers to quote.</p>
<div class="ver-list">${STATE.customQuotes.length?STATE.customQuotes.map(it=>`<div class="ver-row"><div><b>${esc(it.title)}</b><p>${esc(it.note)}</p></div><button type="button" class="btn btn--s btn--line" data-cq-rm="${esc(it.id)}">Remove</button></div>`).join(''):'<p class="sub" style="padding:12px 0">Your custom quote list is empty.</p>'}</div>
<div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Close</button>${STATE.customQuotes.length?'<button type="button" class="btn btn--m btn--brand" id="cq-send">Request quotes with list</button>':''}</div>`});
  $$('[data-cq-rm]',el).forEach(b=>b.onclick=()=>{
    STATE.customQuotes=STATE.customQuotes.filter(x=>x.id!==b.dataset.cqRm);
    updateCustomListBtn();renderZeroSlot();DV.closeLayer();
    if(STATE.customQuotes.length)openCustomListModal(opener);
  });
  const sq=$('#cq-send',el);
  if(sq)sq.onclick=()=>{DV.closeLayer();if(T)T.requestQuotes(['wh'],opener)};
}

function renderZeroSlot(){
  const slot=$('#zero-slot');if(!slot)return;
  const showFoshan=DEMO==='zerosupply';
  const showTranslators=STATE.cat==='translators';
  if(!showFoshan&&!showTranslators){slot.hidden=true;slot.innerHTML='';return}
  const id=showFoshan?'foshan-stay':'wy-translator';
  const title=showFoshan?'Foshan · No partner stay online yet':'Wuyuan · No translator listed online yet';
  const body=showFoshan
    ?'We check partner stays per overnight city and won’t suggest Guangzhou hotels. Save this stay for a custom quote or book on your own.'
    :'No direct-book translator is listed for these dates yet. Save it for a custom quote and local suppliers will reply with availability.';
  const saved=STATE.customQuotes.some(x=>x.id===id);
  slot.hidden=false;
  slot.innerHTML=`<div class="zero-card${STATE.zeroMuted?' is-muted':''}" data-zero="${id}">
${ic('i-alert','ic ic-18')}
<div><strong>${esc(title)}</strong><p>${esc(body)}</p></div>
<div class="zero-acts">${STATE.zeroMuted
  ?`<span class="sub">Marked as self-booked</span><button type="button" class="u" id="zero-restore">Restore</button>`
  :`<button type="button" class="btn btn--s ${saved?'btn--added':'btn--line'}" id="zero-save">${saved?`<i>${ic('i-check')}</i>Saved for quote`:`${ic('i-plus')}Save for custom quote`}</button><button type="button" class="btn btn--s btn--line" id="zero-own">Book on my own</button>`}</div></div>`;
  const sv=$('#zero-save',slot),own=$('#zero-own',slot),rs=$('#zero-restore',slot);
  if(sv)sv.onclick=()=>{
    if(saved){STATE.customQuotes=STATE.customQuotes.filter(x=>x.id!==id);toast('Removed from custom quote list')}
    else{STATE.customQuotes.push({id,title,note:showFoshan?'Per-city overnight stay request':'Local language support request'});toast('Saved for custom quote')}
    updateCustomListBtn();renderZeroSlot();
  };
  if(own)own.onclick=()=>{STATE.zeroMuted=true;renderZeroSlot();toast('Marked to book on your own',{info:true})};
  if(rs)rs.onclick=()=>{STATE.zeroMuted=false;renderZeroSlot()};
}

function renderCatPills(){
  const box=$('#cat-pills');if(!box||!T)return;
  const counts={all:T.ADD.length};
  for(const a of T.ADD){const c=CAT_MAP[a.k]||'activities';counts[c]=(counts[c]||0)+1}
  box.innerHTML=CATS.map(c=>{
    const n=counts[c.id]||0;
    const on=STATE.cat===c.id;
    return `<button type="button" class="chip chip--s${on?' is-on':''}" role="tab" aria-selected="${on}" data-cat="${c.id}">${esc(c.label)}${c.id!=='all'&&n>0?` (${n})`:''}</button>`;
  }).join('');
  $$('[data-cat]',box).forEach(b=>b.onclick=()=>{
    STATE.cat=b.dataset.cat;
    renderCatPills();
    applyCatFilter();
    renderZeroSlot();
  });
}

function applyCatFilter(){
  if(!T)return;
  const see=$('#seeall'),cards=$('#cards');if(!cards)return;
  if(DEMO==='nodates')$('#item-stage-note').textContent='Starting rates · pick dates in details for live stock';
  if(STATE.cat==='all'){
    if(see)see.hidden=false;
    T.renderCards();
    return;
  }
  if(see)see.hidden=true;
  const items=T.ADD.filter(a=>(CAT_MAP[a.k]||'activities')===STATE.cat);
  if(!items.length){cards.innerHTML='';return}
  cards.innerHTML=items.map(a=>{
    const inn=a.k==='inn',on=inn?T.S.stay==='inn':T.S.added.includes(a.k);
    const desc=inn?(on?'Your stay for both nights':'On the old street · Breakfast'):a.desc;
    const btn=on?`<button class="btn btn--s btn--added" data-in="${a.k}" aria-haspopup="menu" aria-label="${esc(a.name)} is in your trip. Options"><i>${ic('i-check')}</i>In your trip</button>`
      :inn?`<a class="btn btn--s btn--line" href="${a.go}" aria-label="Compare ${esc(a.name)}">Compare</a>`:`<button class="btn btn--s btn--line" data-add="${a.k}" aria-label="Add ${esc(a.name)} to trip">Add to trip</button>`;
    return `<article class="card" data-card="${a.k}">${a.go?`<a class="golink" href="${a.go}">`:''}<div class="ph"><img src="img/${a.img}.jpg" alt=""></div><h4>${esc(a.name)}</h4><p>${esc(desc)}</p>${a.go?'</a>':''}<div class="card-foot"><span class="num">US$${a.price}<small>${esc(a.unit)}</small></span>${btn}</div></article>`;
  }).join('');
}

/* ───────── 10. 服务商卡内折叠直订（仅 N > 0 显示） ───────── */
function decorateSuppliers(){
  $$('.sup[data-sup]').forEach(li=>{
    const sid=li.dataset.sup,extra=SUP_EXTRA[sid]||[];
    if(!extra.length||$('.sup-more-wrap',li))return;
    const main=$('.sup-main',li);if(!main)return;
    const det=document.createElement('details');
    det.className='sup-more-wrap';
    det.innerHTML=`<summary><span>Also offers ${extra.length} bookable ${extra.length===1?'item':'items'}</span>${ic('i-down')}</summary>
<ul class="sup-items">${extra.map(x=>`<li><a class="u" href="${x.href}">${esc(x.name)}</a><span class="num">${esc(x.price)}</span></li>`).join('')}</ul>`;
    main.append(det);
  });
}

/* ───────── 11. 行程地图模式、日程更多菜单、站点操作菜单与锁定 ───────── */
function renderMapView(){
  const box=$('#map-view');if(!box)return;
  box.hidden=!STATE.mapOpen;
  const tg=$('#map-toggle');if(tg)tg.setAttribute('aria-pressed',String(STATE.mapOpen));
  if(!STATE.mapOpen)return;
  const day=getCurDay();
  const stops=$$(`.daypanel[data-panel="${day}"] .stop[data-id]`);
  const coords=STOPS_POS[day]||STOPS_POS[1];
  const pts=stops.map((el,i)=>{
    const c=coords.find(x=>x.id===el.dataset.id)||{x:18+i*Math.max(12,64/Math.max(1,stops.length-1)),y:40+(i%2)*24,label:el.querySelector('h4')?.textContent.trim().slice(0,14)||`Stop ${i+1}`};
    return{id:el.dataset.id,x:c.x,y:c.y,label:c.label,num:i+1};
  });
  const dAttr=pts.length>1?pts.map((p,i)=>`${i?'L':'M'} ${p.x} ${p.y}`).join(' '):'';
  box.innerHTML=`<div class="map-canvas" role="img" aria-label="Schematic route map for Day ${day}">
<svg class="map-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${dAttr?`<path d="${dAttr}" fill="none" stroke="var(--line-2)" stroke-width="0.9" stroke-dasharray="2.5 2"/>`:''}</svg>
${pts.map((p,i)=>`<button type="button" class="map-pin${i===0?' is-on':''}" style="left:${p.x}%;top:${p.y}%" data-map-stop="${esc(p.id)}"><span class="num">${p.num}</span><span>${esc(p.label)}</span></button>`).join('')}
</div>
<div class="map-legend"><span>Day ${day} · schematic route order (${pts.length} stops)</span><span>Select a pin to highlight it below</span></div>`;
  $$('[data-map-stop]',box).forEach(pin=>pin.onclick=()=>{
    $$('.map-pin',box).forEach(x=>x.classList.remove('is-on'));
    pin.classList.add('is-on');
    const st=$(`.daypanel[data-panel="${day}"] .stop[data-id="${pin.dataset.mapStop}"]`);
    if(st){st.scrollIntoView({block:'center',behavior:'smooth'});st.classList.remove('is-flash');void st.offsetWidth;st.classList.add('is-flash')}
  });
}

function setComposerCtx(label){
  const box=$('#composer-ctx');if(!box)return;
  STATE.ctxStop=label||null;
  if(!label){box.hidden=true;box.innerHTML='';return}
  box.hidden=false;
  box.innerHTML=`${ic('i-pencil')}<span>Editing: ${esc(label)}</span><button type="button" aria-label="Clear context" id="ctx-x">${ic('i-x')}</button>`;
  $('#ctx-x',box).onclick=()=>setComposerCtx(null);
}

function decorateStops(){
  if(STATE.decorating)return;
  STATE.decorating=true;
  try{
    $$('.stop[data-id]').forEach(el=>{
      if(el.dataset.pkg)return; // B04 整程覆盖天节点由服务商安排，只读不挂菜单
      const id=el.dataset.id;
      const t=$('.time',el);
      if(t&&!$('.stop-meta-row',el)){
        const row=document.createElement('div');row.className='stop-meta-row';
        t.parentNode.insertBefore(row,t);row.append(t);
      }
      const row=$('.stop-meta-row',el);
      if(row&&DRIVER[id]&&!$('.driver-btn',el)){
        const b=document.createElement('button');
        b.type='button';b.className='u driver-btn';b.dataset.driver=id;b.innerHTML=`${ic('i-pin','ic ic-14')}<span>Show to driver</span>`;
        row.append(b);
      }
      const hasLock=STATE.lockedStops.has(id);
      const lockEl=$('.stop-lock',el);
      if(row&&hasLock&&!lockEl){
        const lk=document.createElement('span');lk.className='stop-lock';
        lk.innerHTML=`${ic('i-lock')}<span>${el.classList.contains('is-conflict')?'Booked & locked':'Locked'}</span>`;
        row.insertBefore(lk,$('.driver-btn',row)||null);
      }else if(!hasLock&&lockEl&&!el.classList.contains('is-conflict')){lockEl.remove()}
      const end=$('.end',el);
      if(end&&!$('.stop-more',el)){
        const mb=document.createElement('button');
        mb.type='button';mb.className='stop-more';mb.setAttribute('aria-label','Stop options');mb.setAttribute('aria-haspopup','menu');mb.dataset.stopMore=id;
        mb.innerHTML=ic('i-more');
        end.append(mb);
      }
    });
  }finally{STATE.decorating=false}
}

function openStopMenu(btn){
  const li=btn.closest('.stop[data-id]');if(!li)return;
  const id=li.dataset.id,title=li.querySelector('h4')?.textContent.trim()||'this stop';
  const locked=STATE.lockedStops.has(id);
  const el=DV.openLayer({kind:'pop',cls:'layer--menu',label:'Stop options',anchor:btn,align:'right',html:`
<button type="button" class="menu-item" role="menuitem" data-sa="chat">${ic('i-pencil','ic ic-18')}Edit in chat</button>
<button type="button" class="menu-item" role="menuitem" data-sa="lock">${ic('i-lock','ic ic-18')}${locked?'Unlock stop':'Keep locked'}</button>
${DRIVER[id]?`<button type="button" class="menu-item" role="menuitem" data-sa="driver">${ic('i-pin','ic ic-18')}Show to driver</button>`:''}
<div class="menu-sep"></div>
<button type="button" class="menu-item" role="menuitem" data-sa="up">${ic('i-up','ic ic-18')}Move up</button>
<button type="button" class="menu-item" role="menuitem" data-sa="down">${ic('i-down','ic ic-18')}Move down</button>
<div class="menu-sep"></div>
<button type="button" class="menu-item menu-item--danger" role="menuitem" data-sa="rm">${ic('i-trash','ic ic-18')}Remove stop</button>`});
  $$('[data-sa]',el).forEach(b=>b.onclick=()=>{
    const act=b.dataset.sa;DV.closeLayer(true,true);
    if(act==='chat'){setComposerCtx(title);if(isMobile()&&T)T.setView('chat');ask.focus();return}
    if(act==='lock'){
      if(STATE.lockedStops.has(id)){STATE.lockedStops.delete(id);toast('Stop unlocked')}
      else{STATE.lockedStops.add(id);toast('Stop locked against auto-edits')}
      decorateStops();return;
    }
    if(act==='driver'){openDriverCard(id,btn);return}
    const ol=li.closest('.stops');if(!ol)return;
    const allStops=$$('.stop',ol),idx=allStops.indexOf(li);
    if(act==='up'&&idx>0){ol.insertBefore(li,allStops[idx-1]);renderMapView();toast('Moved earlier')}
    else if(act==='down'&&idx<allStops.length-1){ol.insertBefore(allStops[idx+1],li);renderMapView();toast('Moved later')}
    else if(act==='rm'){
      const next=li.nextSibling;li.remove();renderMapView();
      toast(`Removed ${title}`,{undo:()=>{ol.insertBefore(li,next);renderMapView()}});
    }
  });
}

function openDayMenu(btn){
  const day=getCurDay();
  const el=DV.openLayer({kind:'pop',cls:'layer--menu',label:'Day options',anchor:btn,align:'right',html:`
<button type="button" class="menu-item" role="menuitem" data-da="before">${ic('i-plus','ic ic-18')}Add day before</button>
<button type="button" class="menu-item" role="menuitem" data-da="after">${ic('i-plus','ic ic-18')}Add day after</button>
<button type="button" class="menu-item" role="menuitem" data-da="sum">${ic('i-pencil','ic ic-18')}Edit day summary</button>
<div class="menu-sep"></div>
<button type="button" class="menu-item menu-item--danger" role="menuitem" data-da="rm">${ic('i-trash','ic ic-18')}Remove day</button>`});
  $$('[data-da]',el).forEach(b=>b.onclick=()=>{
    const a=b.dataset.da;DV.closeLayer(true,true);
    if(a==='before'||a==='after'){
      if(isMobile()&&T)T.setView('chat');
      ask.value=`Add an extra day ${a==='before'?'before':'after'} Day ${day}`;ask.focus();
      toast('Ready to expand trip in chat',{info:true});return;
    }
    if(a==='sum'){
      const p=$(`.daypanel[data-panel="${day}"] .daysum b`);if(!p)return;
      const m=DV.openLayer({kind:'modal',label:'Edit day summary',opener:btn,html:`${DV.X}<h2>Edit day summary</h2><div class="field" style="margin-top:12px"><label for="ds-in">Day ${day} title</label><input class="input input--l" id="ds-in" value="${esc(p.textContent)}" data-focus></div><div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Cancel</button><button type="button" class="btn btn--m btn--brand" id="ds-ok">Save</button></div>`});
      $('#ds-ok',m).onclick=()=>{const v=$('#ds-in',m).value.trim();if(v){p.textContent=v;saveVersion(`Updated Day ${day} summary`);toast('Summary saved')}DV.closeLayer()};
      return;
    }
    if(a==='rm'){
      const m=DV.openLayer({kind:'modal',label:'Remove day',opener:btn,html:`${DV.X}<h2>Remove Day ${day}?</h2><p class="sub">This hides Day ${day} from this draft. You can restore it from Version history or Undo.</p><div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Cancel</button><button type="button" class="btn btn--m btn--danger" id="dr-yes">Remove Day ${day}</button></div>`});
      $('#dr-yes',m).onclick=()=>{DV.closeLayer();toast(`Day ${day} queued for removal in draft`,{undo:()=>toast(`Kept Day ${day}`)})};
    }
  });
}

/* ───────── 12. 预算明细展开 / 诚实包含不含说明 / 编辑预算弹层 ───────── */
function renderBudgetMeta(){
  const box=$('#budget-meta');if(!box)return;
  box.innerHTML=`<p><strong>Included:</strong> 2 nights accommodation, selected attraction tickets, and breakfast where marked.</p>
<p><strong>Not included:</strong> Personal shopping, travel insurance, optional tips, and unconfirmed intercity transport.</p>
<p class="sub">Estimates only — zero hidden fees. Live pricing is confirmed by the supplier before payment.</p>`;
}

function openEditBudgetModal(opener){
  const rec=window.DVB03_ACTIVE_TRIP;
  if(rec&&(rec.pax==null||rec.isBigGroup)){
    const msg=rec.pax==null?'Set your traveller count first to unlock the editable trip estimate.':'Groups of 7+ use custom supplier quotes rather than editable retail allocations.';
    DV.openLayer({kind:'modal',label:'Edit budget',opener,html:`${DV.X}<h2>Edit budget</h2><p class="sub">${msg}</p><div class="layer-foot"><button type="button" class="btn btn--m btn--brand" data-close>Got it</button></div>`});
    return;
  }
  const customLo=rec?(rec.budgetLo||420):0;
  const baseRows=rec?[
    {k:'stay',name:'Stay',val:Math.round(customLo*0.45)},
    {k:'tix',name:'Tickets and experiences',val:Math.round(customLo*0.24)},
    {k:'food',name:'Food',val:Math.round(customLo*0.19)},
    {k:'local',name:'Local transfers',val:Math.max(20,customLo-Math.round(customLo*0.45)-Math.round(customLo*0.24)-Math.round(customLo*0.19))}
  ]:(T?T.money():{rows:[{k:'stay',name:'Stay',lo:172},{k:'tix',name:'Tickets and experiences',lo:49},{k:'food',name:'Food',lo:36},{k:'local',name:'Local transfers',lo:53}]}).rows.map(r=>({k:r.k,name:r.name,val:Math.round(r.lo)}));
  const curSum=baseRows.reduce((s,r)=>s+r.val,0);
  const el=DV.openLayer({kind:'modal',label:'Edit budget',opener,html:`${DV.X}<h2>Edit budget</h2><p class="sub">Changing a category updates the total. Changing the total redistributes proportionally.</p>
<div style="margin-top:12px">${baseRows.map((r,i)=>`<div class="be-row"><label for="be-${i}">${esc(r.name)}<small>Estimated allocation (USD)</small></label><input type="number" min="0" step="1" class="input num" id="be-${i}" data-be="${i}" value="${r.val}"></div>`).join('')}
<div class="be-total"><label for="be-sum">Total estimate (USD)</label><input type="number" min="0" step="1" class="input num" id="be-sum" value="${curSum}"></div></div>
<div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Cancel</button><button type="button" class="btn btn--m btn--brand" id="be-save">Save budget</button></div>`});
  const inputs=$$('[data-be]',el),totIn=$('#be-sum',el);
  inputs.forEach(inp=>inp.addEventListener('input',()=>{
    totIn.value=inputs.reduce((s,x)=>s+Math.max(0,Math.round(+x.value||0)),0);
  }));
  totIn.addEventListener('input',()=>{
    const target=Math.max(0,Math.round(+totIn.value||0));
    const vals=inputs.map(x=>Math.max(0,Math.round(+x.value||0)));
    const sum=vals.reduce((a,b)=>a+b,0);
    let rem=target;
    inputs.forEach((x,i)=>{
      if(i===inputs.length-1){x.value=Math.max(0,rem);return}
      const nv=sum>0?Math.round(target*vals[i]/sum):Math.floor(target/inputs.length);
      x.value=nv;rem-=nv;
    });
  });
  $('#be-save',el).onclick=()=>{
    const nextRows=baseRows.map((r,i)=>({k:r.k,name:r.name,note:'custom allocation',lo:Math.max(0,Math.round(+inputs[i].value||0))}));
    const tot=nextRows.reduce((s,r)=>s+r.lo,0);
    if(rec&&typeof window.DVB03_SYNC_LIVE==='function'){
      window.DVB03_SYNC_LIVE({budgetLo:tot,budgetHi:Math.round(tot*1.12),budgetCap:tot});
      DV.closeLayer();
      toast(`Budget updated to ${DV.money(tot)}`);
      return;
    }
    STATE.customBudget={rows:nextRows,text:`US$${tot}`};
    if(T&&T.setCustomMoney){T.setCustomMoney(()=>STATE.customBudget);T.renderMoney(true)}
    saveVersion(`Updated budget to US$${tot}`);
    DV.closeLayer();
    toast(`Budget updated to US$${tot}`);
  };
}

function wireBudgetRowExpand(){
  const rows=$('#rows');if(!rows)return;
  rows.addEventListener('click',e=>{
    const li=e.target.closest('li[data-k]');if(!li)return;
    const det=li.nextElementSibling;
    if(det&&det.classList.contains('be-detail')){det.remove();return}
    const info={
      stay:'Based on 2 nights at your selected room type. Taxes included in estimate.',
      tix:'Calculated from adult ticket rates and added experiences for your group size.',
      food:'Rough daily meal estimate excluding breakfast already included at your stay.',
      local:'Covers short taxis between the old town, Huangling and the tea hill.',
      train:'Round-trip high-speed rail estimate based on standard second-class fares.'
    }[li.dataset.k]||'Estimated from current itinerary stops.';
    li.insertAdjacentHTML('afterend',`<li class="be-detail" style="display:block;height:auto;padding:8px 0 12px 22px;border-top:0;font-size:13px;line-height:18px;color:var(--ink-3)">${esc(info)}</li>`);
  });
}

/* ───────── 13. 左侧对话增强（改名、+ 工具、5000字、附件、回到底部、刹车、复制/重发、思考折叠、锚点） ───────── */
function wireChatChrome(){
  const ren=$('#chat-rename');
  if(ren&&T&&T.ACTS)ren.onclick=()=>T.ACTS.rename(ren);

  const tools=$('#chat-tools'),cFile=$('#chat-file'),attBox=$('#composer-attach');
  if(cFile&&attBox){
    cFile.onchange=()=>{
      const f=cFile.files&&cFile.files[0];if(!f)return;
      if(!/\.(pdf|docx|xlsx|jpe?g|png)$/i.test(f.name)){toast('Only PDF, DOCX, XLSX, JPG or PNG supported',{info:true});cFile.value='';return}
      if(f.size>10*1024*1024){toast('File must be 10 MB or smaller',{info:true});cFile.value='';return}
      const sz=f.size<1024*1024?`${Math.max(1,Math.round(f.size/1024))} KB`:`${(f.size/(1024*1024)).toFixed(1)} MB`;
      STATE.chatFile={name:f.name,size:sz};
      attBox.hidden=false;
      attBox.innerHTML=`<span class="attach-chip">${ic('i-clip')}<span>${esc(f.name)} · ${sz}</span><button type="button" aria-label="Remove file">${ic('i-x')}</button></span>`;
      $('button',attBox).onclick=()=>{STATE.chatFile=null;cFile.value='';attBox.hidden=true;attBox.innerHTML=''};
      toast('File attached');
    };
  }
  if(tools){
    tools.onclick=()=>{
      const el=DV.openLayer({kind:'pop',cls:'layer--menu',label:'More actions',anchor:tools,within:tools.closest('.chat-foot')||document.body,html:`
<button type="button" class="menu-item" role="menuitem" data-ct="upload">${ic('i-clip','ic ic-18')}Upload file</button>
<button type="button" class="menu-item" role="menuitem" data-ct="import">${ic('i-file','ic ic-18')}Import booking (PDF / email)</button>
<div class="menu-sep"></div>
<button type="button" class="menu-item" role="menuitem" data-ct="brief">${ic('i-sliders','ic ic-18')}Review trip brief</button>
<button type="button" class="menu-item" role="menuitem" data-ct="ver">${ic('i-history','ic ic-18')}Version history</button>`});
      $$('[data-ct]',el).forEach(b=>b.onclick=()=>{
        const c=b.dataset.ct;DV.closeLayer(true,true);
        if(c==='upload'&&cFile)cFile.click();
        else if(c==='import')applyImportDemo();
        else if(c==='brief')openBriefModal(tools);
        else if(c==='ver')openVersionsModal(tools);
      });
    };
  }

  const cnt=$('#chat-cnt');
  if(ask&&cnt){
    ask.addEventListener('input',()=>{
      const len=ask.value.length;
      cnt.hidden=len<4000;
      cnt.textContent=`${len.toLocaleString('en-US')} / 5,000`;
    });
  }

  const jump=$('#jump-end');
  if(jump&&chat){
    const syncJump=()=>{jump.hidden=(chat.scrollHeight-chat.scrollTop-chat.clientHeight)<=100};
    chat.addEventListener('scroll',syncJump,{passive:true});
    jump.onclick=()=>{chat.scrollTop=chat.scrollHeight;jump.hidden=true};
  }

  const lf=$('#look-first');
  if(lf){
    lf.onclick=()=>{
      STATE.followPaused=true;
      window.DVPRD59_FOLLOW_PAUSED=true;
      if($('#citychips'))$('#citychips').hidden=true;
      if($('#askcity'))$('#askcity').hidden=true;
      if(T)T.ai(`<p class="lead">Paused follow-ups so you can browse freely.</p><p>Take your time looking through the itinerary. Send a message whenever you’re ready to adjust anything.</p>`);
      toast('Follow-ups paused',{info:true});
    };
  }

  // 给首条 AI 消息加可折叠思考过程 + 复制操作（与 15 旗舰锚点保持零干扰排版，不画杂乱虚线下划线）
  const first=$('#first');
  if(first){
    const body=$('.msg-ai-body',first);
    if(body&&!$('.think-box',body)){
      body.insertAdjacentHTML('afterbegin',`<details class="think-box"><summary>${ic('i-down')}<span>Thought for 3s</span></summary><ul class="think-steps"><li>${ic('i-check')}<span>Checked quiet winter hours in Wuyuan</span></li><li>${ic('i-check')}<span>Kept mornings after 9 AM</span></li><li>${ic('i-check')}<span>Grouped 2 nights in one courtyard stay</span></li></ul></details>`);
    }
    const fb=$('.fb',first);
    if(fb&&!$('.msg-act',fb)){
      const cp=document.createElement('button');cp.type='button';cp.className='msg-act';cp.setAttribute('aria-label','Copy reply');cp.innerHTML=`${ic('i-copy')}<span>Copy</span>`;
      cp.onclick=()=>{navigator.clipboard?.writeText(body.innerText||'').catch(()=>{});toast('Copied reply')};
      fb.append(cp);
    }
  }
  decorateUserMessages();
}

function decorateUserMessages(){
  const msgs=$$(':scope > p.msg-user',chat);
  msgs.forEach((p,idx)=>{
    const wrap=document.createElement('div');wrap.className='msg-user-wrap';
    p.parentNode.insertBefore(wrap,p);wrap.append(p);
    const acts=document.createElement('div');acts.className='msg-uacts';
    acts.innerHTML=`<button type="button" class="msg-act" data-um="copy">${ic('i-copy')}<span>Copy</span></button>${idx===msgs.length-1?`<button type="button" class="msg-act" data-um="edit">${ic('i-pencil')}<span>Edit &amp; resend</span></button>`:''}`;
    wrap.append(acts);
    $('[data-um="copy"]',acts).onclick=()=>{navigator.clipboard?.writeText(p.textContent||'').catch(()=>{});toast('Copied message')};
    const ed=$('[data-um="edit"]',acts);
    if(ed)ed.onclick=()=>{
      const orig=p.textContent||'';
      p.hidden=true;acts.hidden=true;
      const box=document.createElement('div');box.className='msg-edit-box';
      box.innerHTML=`<textarea aria-label="Edit message">${esc(orig)}</textarea><div class="msg-edit-acts"><button type="button" class="btn btn--s btn--line" data-me="cancel">Cancel</button><button type="button" class="btn btn--s btn--brand-soft" data-me="send">Resend</button></div>`;
      wrap.append(box);
      const ta=$('textarea',box),sendBtn=$('[data-me="send"]',box);
      const fit=()=>{ta.style.height='auto';ta.style.height=Math.min(200,Math.max(44,ta.scrollHeight))+'px';sendBtn.disabled=!ta.value.trim()};
      ta.oninput=fit;fit();ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length);
      const close=()=>{box.remove();p.hidden=false;acts.hidden=false};
      const sendIt=()=>{const v=ta.value.trim();if(!v)return;p.textContent=v;close();if(T)T.ai(`<p class="lead">Updated your note and kept the rest of your plan intact.</p><p class="cite">Re-checked timing against your saved stops.</p>`);toast('Message resent')};
      $('[data-me="cancel"]',box).onclick=close;
      sendBtn.onclick=sendIt;
      ta.onkeydown=e=>{if(e.key==='Escape')close();if((e.metaKey||e.ctrlKey)&&e.key==='Enter')sendIt()};
    };
  });
}

/* ───────── 14. 各态演示：outline / dayfail / readonly / conflict / nopax / qsync / Layla 11 态 ───────── */
function applyNoPax(){
  const bot=$('#bottom');
  bot.classList.add('is-nopax');
  $('#total').textContent='Add travellers to see total';
  $('#bsub').textContent='Starting rates shown below · nothing is charged yet';
  $('#total2').textContent='Per-item starting rates';
  $('#budgethead').textContent='Add travellers to estimate the full trip total';
  $('#budgetsub').textContent='Total stays hidden until traveller count is confirmed';
  $('#rows').innerHTML=`<li><i></i><p>Stay<span>per night</span></p><b>From US$86</b></li><li><i></i><p>Huangling Village ticket<span>per adult</span></p><b>From US$20</b></li><li><i></i><p>Tea tasting<span>per adult</span></p><b>From US$29</b></li>`;
  $$('.sup-fit').forEach(ul=>{
    if(!ul.textContent.includes('Group size to confirm')){
      ul.insertAdjacentHTML('beforeend',`<li class="todo">${ic('i-ask')}<span>Group size to confirm</span></li>`);
    }
  });
}

function mountQuoteSync(){
  const wrap=$('.wrap',scroll);if(!wrap||$('#qsync-bar'))return;
  const bar=document.createElement('div');
  bar.id='qsync-bar';bar.className='qsync-bar';bar.setAttribute('role','status');
  bar.innerHTML=`${ic('i-alert')}<span>Dates changed for active quote request <b class="num">Q-530914</b>. Send the updated version to your suppliers.</span><button type="button" class="btn btn--m btn--brand-soft" id="qsync-send">Send update</button>`;
  wrap.prepend(bar);
  $('#qsync-send').onclick=()=>{
    bar.innerHTML=`${ic('i-check','ic ic-18')}<span>Update sent for <b class="num">Q-530914</b>. Suppliers will review the new dates.</span>`;
    bar.querySelector('svg').style.color='var(--ok)';
    toast('Quote request updated');
  };
}

function applyConflict(){
  const d1=$('.daypanel[data-panel="1"] .stops');
  const st=T&&T.S&&T.S.start?T.S.start:new Date();
  const d1Txt=window.DV?DV.md(st):'Day 1';
  const d3Txt=window.DV?DV.md(new Date(st.getTime()+2*86400000)):'Day 3';
  const rngTxt=window.DV?DV.range(st,2):'current dates';
  if(d1&&!d1.querySelector('[data-id="pickup"]')&&T&&T.renderStopCard){
    d1.insertAdjacentHTML('afterbegin',T.renderStopCard({id:'pickup',move:true,noChev:true,ic:'car',extraCls:'is-conflict',name:'Station pickup by the hosts',time:`${d1Txt} · 2:10 PM`,metaExtraHtml:`<span class="stop-lock">${ic('i-lock')}<span>Booked &amp; locked</span></span><button type="button" class="u driver-btn" data-driver="pickup">Show to driver</button>`,noteHtml:`${ic('i-alert')}<span>Your new start date (${d3Txt}) clashes with this paid pickup. It stays locked until support helps change it.</span>`,endHtml:'<a class="u" href="order.html#id=B-204517">Contact support</a>'}));
  }
  const msg=document.createElement('div');msg.className='msg-ai';
  msg.innerHTML=`<div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
<p class="lead">Kept your Day 1 station pickup and Day 2 village walk unchanged. Moving your trip to ${d3Txt} conflicts with one paid item.</p>
<p>Check the locked item in <button type="button" class="anchor-link" data-anchor="s-days">Day 1 itinerary</button>, or choose how you’d like to continue.</p>
<div class="clarify-card">
  <p><b>Station pickup is already paid for ${d1Txt}</b></p>
  <div class="clarify-acts">
    <button type="button" class="btn btn--s btn--line" id="cf-keep">Keep original ${d1Txt}</button>
    <button type="button" class="btn btn--s btn--line" id="cf-move">Move other days to ${d3Txt}</button>
  </div>
</div>
<p class="cite">Paid bookings cannot be changed automatically by AI.</p>
</div>`;
  chat.append(msg);chat.scrollTop=chat.scrollHeight;
  $('#cf-keep').onclick=()=>{toast(`Kept your original ${rngTxt} dates`);$('.clarify-card',msg).innerHTML=`<p class="collapsed-q">${ic('i-check')}<span>Kept ${rngTxt} dates</span></p>`};
  $('#cf-move').onclick=()=>{toast('Other days updated. Contact support for the pickup.',{info:true});$('.clarify-card',msg).innerHTML=`<p class="collapsed-q">${ic('i-check')}<span>Other days moved to ${d3Txt} · pickup locked</span></p>`};
  setTimeout(()=>$('#s-days')?.scrollIntoView({block:'start',behavior:'instant'}),60);
}

function applyOutline(){
  const sec=$('#s-days');if(!sec)return;
  if(!$('#outline-bar')){
    sec.insertAdjacentHTML('afterbegin',`<div class="qsync-bar" id="outline-bar" role="status" style="margin-top:0;margin-bottom:14px">${ic('i-info')}<span>Showing a 2-stage outline first. Expand any day or build the full schedule whenever you’re ready.</span><button type="button" class="btn btn--m btn--brand-soft" id="expand-all-days">Expand full itinerary</button></div>`);
    $('#expand-all-days').onclick=()=>{
      STATE.outline=false;$('#outline-bar')?.remove();
      $$('.daypanel').forEach(p=>{const ol=$('.stops',p),btn=$('.expand-day-btn',p);if(ol)ol.hidden=false;if(btn)btn.remove()});
      saveVersion('Expanded full itinerary');
      toast('Full itinerary expanded');
    };
  }
  $$('.daypanel').forEach(p=>{
    const n=+p.dataset.panel;if(STATE.expandedDays[n])return;
    const ol=$('.stops',p);if(!ol||$('.expand-day-btn',p))return;
    ol.hidden=true;
    const btn=document.createElement('button');btn.type='button';btn.className='btn btn--s btn--line expand-day-btn';btn.textContent=`Expand Day ${n}`;
    btn.style.marginTop='10px';
    ol.parentNode.insertBefore(btn,ol);
    btn.onclick=()=>{STATE.expandedDays[n]=true;ol.hidden=false;btn.remove();toast(`Day ${n} expanded`)};
  });
}

function applyDayFail(){
  if(T)T.showDay(2);
  const p2=$('.daypanel[data-panel="2"]');if(!p2)return;
  const ol=$('.stops',p2);if(!ol||$('#day2-fail'))return;
  ol.hidden=true;
  ol.insertAdjacentHTML('beforebegin',`<div class="day-fail" id="day2-fail" role="alert">${ic('i-alert','ic ic-20')}<div><strong>Day 2 couldn’t load</strong><p>Days 1 and 3 are intact and ready to quote. Retry Day 2 when you’re ready.</p></div><button type="button" class="btn btn--m btn--line" id="retry-day2">Retry Day 2</button></div>`);
  $('#retry-day2').onclick=()=>{
    $('#day2-fail')?.remove();ol.hidden=false;STATE.dayFail=0;
    toast('Day 2 restored');
  };
  setTimeout(()=>$('#s-days')?.scrollIntoView({block:'start',behavior:'instant'}),60);
}

function applyReadonly(){
  const hero=$('#s-top');if(!hero||$('#readonly-bar'))return;
  hero.insertAdjacentHTML('afterbegin',`<div class="readonly-bar" id="readonly-bar" role="status">${ic('i-lock')}<span>View-only published listing. Duplicate this trip to customize your own dates and stops.</span></div>`);
  if(ask){ask.disabled=true;ask.placeholder='Read-only trip'}
  if($('#send'))$('#send').disabled=true;
  $$('.addstop,#edit-budget-btn,#day-more,#chat-rename').forEach(b=>{b.disabled=true});
}

function applyImportDemo(){
  const d1=$('.daypanel[data-panel="1"] .stops');
  if(d1&&!d1.querySelector('[data-id="imp-flight"]')&&T&&T.renderStopCard){
    d1.insertAdjacentHTML('afterbegin',T.renderStopCard({id:'imp-flight',move:true,noChev:true,ic:'file',name:'Imported: Flight arrival · MU5102',time:'Dec 9 · 11:30 AM · Confirmed PDF',metaExtraHtml:`<span class="stop-lock">${ic('i-lock')}<span>External booking</span></span>`,endHtml:'<span class="sub">Excluded from total</span>'}));
  }
  if(T)T.ai(`<p class="lead">Imported your booking confirmation outside the payable total.</p><p>I anchored Day 1 around your 11:30 AM arrival. External flights stay locked and are never charged by DVGO.</p><div class="clarify-card"><p><b>External confirmation locked on Day 1</b></p><p class="sub">Reference verified from uploaded PDF · Excluded from DVGO total.</p></div>`);
  setTimeout(()=>$('#s-days')?.scrollIntoView({block:'start',behavior:'instant'}),60);
}

function applyBudgetWarn(){
  if(!T)return;
  T.ai(`<p class="lead">Your current stops add up to slightly more than US$260 per person.</p><p>I didn’t delete any stops. How would you like to bring this closer to budget?</p><div class="clarify-card"><p><b>About US$50 over your target</b></p><div class="clarify-acts"><button type="button" class="btn btn--s btn--line" id="bw-stay">Switch to Old Street Inn</button><button type="button" class="btn btn--s btn--line" id="bw-keep">Keep current plan</button></div></div>`);
  setTimeout(()=>{
    $('#bw-stay')?.addEventListener('click',()=>{if(T&&T.S.stay!=='inn'){T.S.stay='inn';T.renderAll();T.renderMoney(true)}toast('Switched to Old Street Courtyard Inn')});
    $('#bw-keep')?.addEventListener('click',()=>toast('Kept your current itinerary'));
  },20);
}

function applyPastDate(){
  if(!T)return;
  T.ai(`<p class="lead">Those dates look like they’re already in the past.</p><p>Pick a future start date so I can check live stays and ticket availability.</p><div class="clarify-card"><p><b>Choose a new start date</b></p><div class="clarify-acts"><button type="button" class="btn btn--s btn--line" id="pd-next">Next month (Jan 16–18)</button><button type="button" class="btn btn--s btn--line" id="pd-pick">Open calendar</button></div></div>`);
  setTimeout(()=>{
    $('#pd-next')?.addEventListener('click',()=>{T.S.start=new Date(2027,0,16);T.renderAll();toast('Moved to Jan 16–18, 2027')});
    $('#pd-pick')?.addEventListener('click',()=>$('#segdates')?.click());
  },20);
}

function applyImpossible(){
  if(!T)return;
  T.ai(`<p class="lead">Adding Hangzhou in the middle of Day 2 doesn’t fit — the round-trip train alone takes over 4 hours.</p><p>I kept Day 2 unchanged so nothing feels rushed. Which option works better?</p><div class="clarify-card"><p><b>Two ways to include Hangzhou</b></p><div class="clarify-acts"><button type="button" class="btn btn--s btn--line" id="im-add">Add a Day 4 for Hangzhou</button><button type="button" class="btn btn--s btn--line" id="im-swap">Keep Wuyuan only</button></div></div>`);
  setTimeout(()=>{
    $('#im-add')?.addEventListener('click',()=>toast('Added Hangzhou as a Day 4 note',{info:true}));
    $('#im-swap')?.addEventListener('click',()=>toast('Kept your 3-day Wuyuan route'));
  },20);
}

function applyAmbiguous(){
  if(!T)return;
  T.ai(`<p class="lead">Before I change Day 3, how should I handle your tea tasting and check-out?</p><div class="clarify-card"><p><b>Choose what to do with “remove last day”</b></p><div class="clarify-acts"><button type="button" class="btn btn--s btn--line" id="am-move">Move tea tasting to Day 2</button><button type="button" class="btn btn--s btn--line" id="am-drop">Drop Day 3 completely</button></div></div>`);
  setTimeout(()=>{
    $('#am-move')?.addEventListener('click',()=>toast('Moved tea tasting to Day 2 afternoon'));
    $('#am-drop')?.addEventListener('click',()=>toast('Day 3 queued for removal',{undo:()=>toast('Kept Day 3')}));
  },20);
}

function applyAlreadyGood(){
  if(!T)return;
  T.ai(`<p class="lead">Your 3-day route already looks well balanced.</p><p>Each day keeps walking light, starts after 9 AM, and leaves both nights in the same courtyard stay. I wouldn’t cut any stops unless you’d like a slower Day 2 afternoon.</p><p class="cite">No changes were made to your itinerary.</p>`);
}

function applyDrift(){
  if(!T)return;
  T.ai(`<p class="lead">I’m focused on planning your China trip, so I can’t help with unrelated requests here.</p><p>If you want, we can adjust Day 2 walking pace, compare stays, or request quotes from local suppliers.</p><div class="chips"><button type="button" class="chip" id="dr-back">Back to Day 2 plan</button></div>`);
  setTimeout(()=>$('#dr-back')?.addEventListener('click',()=>flashTarget('s-days')),20);
}

function applyAiError(){
  if(!T)return;
  T.ai(`<div class="day-fail" role="alert">${ic('i-alert','ic ic-20')}<div><strong>Reply timed out</strong><p>Your itinerary is safe and unchanged. Try sending your note again.</p></div><button type="button" class="btn btn--m btn--line" id="ai-retry">Retry</button></div>`);
  setTimeout(()=>$('#ai-retry')?.addEventListener('click',()=>{toast('Retrying reply…',{info:true});setTimeout(()=>toast('Connection recovered'),700)}),20);
}

function applyLimit(){
  if(!T)return;
  T.ai(`<div class="clarify-card"><p><b>You’ve reached today’s chat limit</b></p><p>Your itinerary, edits and saved items are completely safe. You can still adjust dates, travellers or request quotes from local suppliers directly — chat resets tomorrow.</p><div class="clarify-acts"><button type="button" class="btn btn--s btn--brand-soft" id="lim-q">Request quotes instead</button></div></div>`);
  setTimeout(()=>$('#lim-q')?.addEventListener('click',()=>{if(T)T.requestQuotes(['wh'])}),20);
}

function applyReconnect(){
  const foot=$('.chat-foot');if(!foot||$('#reconnect-bar'))return;
  if(ask&&!ask.value)ask.value='Keep Day 2 slower and add a quiet dinner';
  foot.insertAdjacentHTML('afterbegin',`<div class="qsync-bar" id="reconnect-bar" role="status" style="margin-top:0">${ic('i-offline')}<span>Connection interrupted. Your draft message is still saved below.</span><button type="button" class="btn btn--s btn--line" id="rc-btn">Reconnect</button></div>`);
  $('#rc-btn').onclick=()=>{
    $('#reconnect-bar')?.remove();
    toast('Back online · draft preserved');
  };
}

/* ───────── 15. 自然语言路由钩子（供 trip.js freeText 调用 · 真实数学预算/人数 + 复合售后 + 口语撤销 + 入境问答） ───────── */
window.DVPRD59_ROUTE=async function(text){
  const t=text.trim(),low=t.toLowerCase();
  if(!t)return false;
  const isZh=/[\u4e00-\u9fff]/.test(t)||(window.DVLang&&(DVLang.lang==='zh'||DVLang.lang==='zh-Hant'));
  if(t.length>5000){
    ask.value=t.slice(0,5000);
    if(T)T.user(t.slice(0,120)+'…');
    if(T)T.ai(isZh
      ?`<p class="lead">我先读取了前 5,000 字内容。</p><p>为免遗漏细节，其余补充可以分一条短消息发给我。</p>`
      :`<p class="lead">I read the first 5,000 characters of your note.</p><p>To make sure nothing gets missed, break extra details into a short follow-up message.</p>`);
    return true;
  }

  // 1) 口语撤销（真实触发对话中最近一枚可撤销记录）
  if(/^(?:撤销|撤回|还原|回退|取消刚才|undo|revert)/i.test(low)||/撤销上一步|恢复上一步|undo last/i.test(low)){
    ask.value='';if(T)T.user(t);
    const undos=$$('[data-undo]',chat);
    const lastBtn=undos[undos.length-1];
    if(lastBtn){
      const lbl=lastBtn.closest('.change')?.querySelector('b')?.textContent?.trim()||'';
      lastBtn.click();
      if(T)T.ai(isZh
        ?`<p class="lead">已撤销「${esc(lbl||'上一步改动')}」，右侧行程与预算已恢复。</p>`
        :`<p class="lead">Undid “${esc(lbl||'last change')}” — your itinerary and estimate are restored.</p>`);
    }else if(T){
      T.ai(isZh
        ?`<p class="lead">当前还没有可撤销的改动。</p>`
        :`<p class="lead">There’s no recent change to undo yet.</p>`);
    }
    return true;
  }

  // 2) 复合多意图含已付售后（保护已付项目不自动退改，同时并行执行合法微调）
  const hasPaidAfterSales=/(?:已付|已付款|付过款|paid).*(?:接机|接站|订单|取消|退|改期)|(?:取消|退掉|改期).*(?:已付|接机|订单)|cancel.*paid|refund.*booking|move.*paid|refund|cancel order|退票|退款/i.test(low);
  if(hasPaidAfterSales){
    ask.value='';if(T)T.user(t);
    const alsoLighter=/轻松|慢一点|太满|lighter|slower/i.test(low);
    const alsoCheaper=/便宜|换一家|换酒店|cheaper|swap.*stay/i.test(low);
    let sideNote='';
    if(alsoLighter&&T&&!T.S.lighter){
      T.S.lighter=true;T.renderDays(['terraces']);T.renderMoney(true);T.markDay(2);T.showDay(2,true);
      sideNote=isZh?'同时已把第 2 天梯田步行改到上午 9 点并取消固定晚餐，午后与晚间更轻松。':'Also moved Day 2’s terraces walk to 9 AM and removed the set dinner so your afternoon and evening stay open.';
    }else if(alsoCheaper&&T&&T.S.stay!=='inn'){
      T.S.stay='inn';T.renderAll();T.renderMoney(true);
      sideNote=isZh?'同时已将住宿更换为老街庭院客栈并重算了估算预算。':'Also switched your stay to Old Street Courtyard Inn and updated the estimate.';
    }
    const btns=`<div class="b03-fallback-acts" style="margin:8px 0 4px"><a class="btn btn--s btn--brand-soft" href="bookings.html">${isZh?'去订单管理':'Go to Bookings'}</a><button type="button" class="btn btn--s btn--line" id="p59-paid-sup">${isZh?'发邮件联系客服':'Email support'}</button></div>`;
    const bodyHtml=sideNote
      ?(isZh
        ?`<p class="lead">已为你分开处理，避免误动已付款订单：</p><ul class="facts"><li>${ic('i-lock','ic ic-18')}<span><strong>已付款项目（已锁定保护）：</strong>不可在行程对话中自动退改，请前往订单管理自助办理或发邮件联系客服（1 个工作日内回复）。</span></li><li>${ic('i-check','ic ic-18')}<span><strong>已同步完成微调：</strong>${esc(sideNote)}</span></li></ul>${btns}`
        :`<p class="lead">Handled separately so your paid booking stays protected:</p><ul class="facts"><li>${ic('i-lock','ic ic-18')}<span><strong>Paid booking (locked):</strong> Can’t be cancelled or changed automatically in draft chat. Manage it in Bookings or email support (1 business day).</span></li><li>${ic('i-check','ic ic-18')}<span><strong>Draft update applied:</strong> ${esc(sideNote)}</span></li></ul>${btns}`)
      :(isZh
        ?`<p class="lead">已付款订单已锁定保护，取消或退款需在「订单管理」中发起，或发邮件联系客服处理（1 个工作日内回复）。</p>${btns}`
        :`<p class="lead">Paid bookings are locked and handled from your Bookings page, or via email support (1 business day).</p>${btns}`);
    if(T){
      const m=T.ai(bodyHtml);
      $('#p59-paid-sup',m)?.addEventListener('click',e=>{if(window.DVB03&&DVB03.openSupport)DVB03.openSupport(e.currentTarget)});
    }
    return true;
  }

  // 3) 行程语言独立切换
  const langMatch=/(?:改成|换成|切换|翻译成|switch.*to|change.*language.*to|translate.*to)/i.test(low)&&[
    {re:/法语|法文|\bfrench\b|français/i,name:'Français',zh:'法语'},
    {re:/日语|日文|\bjapanese\b|日本語/i,name:'日本語',zh:'日语'},
    {re:/英语|英文|\benglish\b/i,name:'English',zh:'英语'},
    {re:/繁体|繁體|\btraditional chinese\b/i,name:'繁體中文',zh:'繁体中文'},
    {re:/简体|中文|\bsimplified chinese\b|\bchinese\b/i,name:'简体中文',zh:'简体中文'}
  ].find(l=>l.re.test(t));
  if(langMatch){
    ask.value='';if(T)T.user(t);
    if(window.DVB03&&DVB03.setItineraryLang)DVB03.setItineraryLang(langMatch.name);
    toast(isZh?`行程语言已切换为 ${langMatch.name}`:`Itinerary language: ${langMatch.name}`);
    if(T)T.ai(isZh
      ?`<p class="lead">已将本行程与 PDF 导出语言切换为 ${esc(langMatch.name)}（${langMatch.zh}）。已付款项目名与给司机看的中文地址保持原样。</p>`
      :`<p class="lead">Switched this itinerary and PDF export language to ${esc(langMatch.name)}. Paid booking titles and Chinese driver addresses stay as is.</p>`);
    return true;
  }

  // 4) 负向排除（不要爬山 / 不用导游）真实联动右侧
  if(/不要爬山|不爬山|少走路|不想走太累|膝盖|no hik|avoid stair|less walk/i.test(low)){
    ask.value='';if(T)T.user(t);
    if(T&&!T.S.lighter){
      T.S.lighter=true;T.renderDays(['terraces']);T.renderMoney(true);T.markDay(2);T.showDay(2,true);
      const uHtml=`<div class="change">${ic('i-route','ic ic-18')}<span><b>${isZh?'第 2 天已改为轻松平缓节奏':'Day 2 changed to flat & lighter pace'}</b></span><button class="u" data-undo="lighter">${isZh?'撤销':'Undo'}</button></div>`;
      T.ai((isZh
        ?`<p class="lead">已为你避开高强度爬坡：第 2 天改为早间索道轻松游览，取消晚间奔波安排，全程优先平缓路线。</p>`
        :`<p class="lead">Updated Day 2 to avoid heavy climbs — using the cableway in the morning and leaving the evening open.</p>`)+uHtml);
    }else if(T){
      T.ai(isZh
        ?`<p class="lead">已记下不爬山偏好：当前婺源路线以古村石板平路与篁岭索道为主，已避开高强度徒步。</p>`
        :`<p class="lead">Noted no steep climbs — your Wuyuan plan already uses the Huangling cableway and flat old-town walks.</p>`);
    }
    return true;
  }
  if(/不用导游|不要导游|不需要导游|去掉导游|取消导游|no guide|without a guide/i.test(low)){
    ask.value='';if(T)T.user(t);
    if(T&&T.S.added.includes('guide')){
      T.S.added=T.S.added.filter(k=>k!=='guide');T.renderAll();T.renderMoney(true);
      if(T.logChange)T.ai(isZh?`<p class="lead">已将第 2 天英文向导从行程中移除，并重新核算了参考预算。</p>`:`<p class="lead">Removed the Day 2 guide from your plan and updated the estimate.</p>`);
    }else if(T){
      T.ai(isZh
        ?`<p class="lead">已记下不含导游偏好——当前行程仅保留住宿与景点门票，如需仅配专车司机可在右侧按需添加或直接询价。</p>`
        :`<p class="lead">Noted — no guide is included in your current plan. You can still add a private driver only or request car-only quotes on the right.</p>`);
    }
    return true;
  }

  // 5) 人数 + 预算合并处理与真实数学比对（彻底根治硬编码 US$260 误报超支！）
  const parsedPax=window.DVIntent?DVIntent.extractPax(t):null;
  const parsedBud=window.DVIntent?DVIntent.extractBudget(t):null;
  const hasBudgetWord=/budget|预算/i.test(low);
  if(parsedPax!=null||parsedBud||hasBudgetWord){
    ask.value='';if(T)T.user(t);
    const prevPax=T?T.S.pax:1;
    const prevBud=T?T.S.budget:0,prevBudCur=T?T.S.budgetCur:'';
    let paxChanged=false,budChanged=false;
    if(parsedPax!=null&&T&&parsedPax!==T.S.pax){T.S.pax=parsedPax;paxChanged=true}
    if(parsedBud&&T){T.S.budget=parsedBud.amount;T.S.budgetCur=parsedBud.currency;budChanged=true}
    if(paxChanged||budChanged){T.renderAll();T.renderMoney(true)}

    const curM=T?T.money():{rows:[],text:'US$310–390'};
    const loVal=curM.rows.reduce((s,r)=>s+r.lo,0);
    const isGrp=T&&T.S.pax>=7;
    if(parsedBud&&T){
      const budDisp=parsedBud.currency==='CNY'?`CNY ${parsedBud.amount.toLocaleString('en-US')}`:`US$${parsedBud.amount.toLocaleString('en-US')}`;
      const userTotalUsd=parsedBud.perPerson?(parsedBud.usd*T.S.pax):parsedBud.usd;
      const undoKey=paxChanged?`pax:${prevPax}`:`budget:${prevBud}:${prevBudCur}`;
      const undoLbl=isZh
        ?`${paxChanged?`人数改为 ${T.S.pax} 人`:''}${paxChanged&&budChanged?' · ':''}${budChanged?`预算设为 ${budDisp}`:''}`
        :`${paxChanged?`Travellers: ${T.S.pax}`:''}${paxChanged&&budChanged?' · ':''}${budChanged?`Budget: ${budDisp}`:''}`;
      const undoHtml=`<div class="change">${ic('i-ticket','ic ic-18')}<span><b>${esc(undoLbl)}</b></span><button class="u" data-undo="${esc(undoKey)}">${isZh?'撤销':'Undo'}</button></div>`;
      if(isGrp){
        T.ai((isZh
          ?`<p class="lead">已更新为 ${T.S.pax} 人大团并记下参考预算 ${budDisp}。7 人及以上自动切换大团定制询价模式，右侧可一键向大团服务商询价。</p>`
          :`<p class="lead">Updated to ${T.S.pax} guests with a ${budDisp} target — switched to custom group quotes on the right.</p>`)+undoHtml);
      }else if(userTotalUsd>=loVal){
        T.ai((isZh
          ?`<p class="lead">${paxChanged?`已更新为 ${T.S.pax} 人，`:''}预算上限已设为 ${budDisp}。当前估算约 <span class="num">${esc(curM.text)}</span>，完全在你的预算内。</p>`
          :`<p class="lead">${paxChanged?`Updated to ${DV.paxText(T.S.pax)} and `:''}set your budget to ${budDisp}. Current estimate (<span class="num">${esc(curM.text)}</span>) fits comfortably within it.</p>`)+undoHtml);
      }else{
        const overUsd=Math.max(1,loVal-userTotalUsd);
        const overDisp=window.DV?DV.money(overUsd):`US$${overUsd}`;
        const m=T.ai((isZh
          ?`<p class="lead">${paxChanged?`已更新为 ${T.S.pax} 人，`:''}当前行程估算约 <span class="num">${esc(curM.text)}</span>，比你的 ${budDisp} 目标略高约 ${overDisp}。</p><div class="clarify-card"><p><b>怎么调整更合适？</b></p><div class="clarify-acts"><button type="button" class="btn btn--s btn--line" id="bw-stay">换成老街庭院客栈省预算</button><button type="button" class="btn btn--s btn--line" id="bw-keep">保留当前安排</button></div></div>`
          :`<p class="lead">${paxChanged?`Updated to ${DV.paxText(T.S.pax)}. `:''}Your current estimate (<span class="num">${esc(curM.text)}</span>) is about ${overDisp} over your ${budDisp} target.</p><div class="clarify-card"><p><b>How would you like to adjust?</b></p><div class="clarify-acts"><button type="button" class="btn btn--s btn--line" id="bw-stay">Switch to Old Street Inn</button><button type="button" class="btn btn--s btn--line" id="bw-keep">Keep current plan</button></div></div>`)+undoHtml);
        $('#bw-stay',m)?.addEventListener('click',()=>{if(T.S.stay!=='inn'){T.S.stay='inn';T.renderAll();T.renderMoney(true)}toast(isZh?'已换成老街庭院客栈':'Switched to Old Street Courtyard Inn')});
        $('#bw-keep',m)?.addEventListener('click',()=>toast(isZh?'已保留当前安排':'Kept your current itinerary'));
      }
      return true;
    }
    if(parsedPax!=null&&T){
      const undoHtml=`<div class="change">${ic('i-user','ic ic-18')}<span><b>${isZh?`同行人数已改为 ${T.S.pax} 人`:`Travellers changed to ${T.S.pax}`}</b></span><button class="u" data-undo="pax:${prevPax}">${isZh?'撤销':'Undo'}</button></div>`;
      T.ai((isGrp
        ?(isZh?`<p class="lead">已更新为 ${T.S.pax} 人大团，切换大团定制询价模式并隐藏散客累加总价。</p>`:`<p class="lead">Updated to ${T.S.pax} guests — switched to group quote mode.</p>`)
        :(isZh?`<p class="lead">已更新为 ${T.S.pax} 人，当前参考估算已重算为 <span class="num">${esc(curM.text)}</span>。</p>`:`<p class="lead">Updated to ${DV.paxText(T.S.pax)} — estimate refreshed to <span class="num">${esc(curM.text)}</span>.</p>`))+undoHtml);
      return true;
    }
    applyBudgetWarn();
    return true;
  }

  if(/^(whatever|anything|you decide|随便|都可以|你定)/.test(low)){
    STATE.whateverCount++;
    if(T)T.user(t);ask.value='';
    if(STATE.whateverCount>=2){
      if(T)T.ai(isZh
        ?`<p class="lead">那就先按第一方案「婺源 3 日慢游」来，连住古城一处不折腾，随时可以微调。</p>`
        :`<p class="lead">Going with the first pick: Wuyuan slow villages for 3 days.</p><p>It keeps walking easy and both nights in one courtyard stay. Tell me anytime if you want to swap stops.</p>`);
    }else{
      if(T)T.ai(isZh
        ?`<p class="lead">我可以帮你定——更偏向安静古村（婺源）还是陶瓷手作小城（景德镇）？</p>`
        :`<p class="lead">Happy to pick for you — want quiet villages (Wuyuan) or ceramic studios (Jingdezhen)?</p><p class="cite">Reply “whatever” again and I’ll start with Wuyuan.</p>`);
    }
    return true;
  }
  if(/remove last day|删掉最后一天|删除最后一天/.test(low)){if(T)T.user(t);ask.value='';applyAmbiguous();return true}
  if(/paris|tokyo|东京|拉萨|lhasa|day 2.*hangzhou|第\s*2\s*天.*杭州/.test(low)){if(T)T.user(t);ask.value='';applyImpossible();return true}
  if(/yesterday|last week|昨天|上周/.test(low)){if(T)T.user(t);ask.value='';applyPastDate();return true}
  if(/import|导入|pdf/.test(low)){if(T)T.user(t);ask.value='';applyImportDemo();return true}
  if(/version|history|版本/.test(low)){if(T)T.user(t);ask.value='';openVersionsModal();return true}

  // 6) 中国入境游实务问答（免签、支付、高铁、闭馆、天气、插座等）
  if(window.DVIntent&&DVIntent.isTravelQa&&DVIntent.isTravelQa(t)){
    ask.value='';if(T)T.user(t);
    const ans=DVIntent.answerTravelQa(t,{zh:isZh,dest:isZh?'婺源':'Wuyuan'});
    if(T)T.ai(`<p class="lead">${esc(ans)}</p>`);
    return true;
  }

  // 7) 明确离题请求（不再误伤天气 weather！）
  if(/\bjoke\b|\bstock\b|股价|笑话|写诗|写代码/i.test(low)){
    STATE.driftCount++;if(T)T.user(t);ask.value='';
    if(STATE.driftCount>=2){applyDrift();return true}
    if(T)T.ai(isZh
      ?`<p class="lead">我专注于帮你规划中国行程与本地服务商对接——需要一起看看第 2 天的节奏安排吗？</p>`
      :`<p class="lead">I’m best at planning your trip routes and local bookings — want to check your Day 2 pace instead?</p>`);
    return true;
  }
  return false;
};

/* ───────── 16. 全局点击委托 & 监听同步 ───────── */
document.addEventListener('click',e=>{
  const dr=e.target.closest('[data-driver]');
  if(dr){e.preventDefault();openDriverCard(dr.dataset.driver,dr);return}
  const an=e.target.closest('[data-anchor]');
  if(an){e.preventDefault();flashTarget(an.dataset.anchor);return}
  const sm=e.target.closest('[data-stop-more]');
  if(sm){e.preventDefault();openStopMenu(sm);return}
});

const dayBtn=$('#day-more');if(dayBtn)dayBtn.onclick=()=>openDayMenu(dayBtn);
const mapTg=$('#map-toggle');if(mapTg)mapTg.onclick=()=>{STATE.mapOpen=!STATE.mapOpen;renderMapView()};
window.DVPRD59_REFRESH_MAP=()=>{if(STATE.mapOpen)renderMapView()};
const vq=$('#view-quotes-btn');if(vq)vq.onclick=()=>openQuotesDrawer(vq);
const eb=$('#edit-budget-btn');if(eb)eb.onclick=()=>openEditBudgetModal(eb);
const cq=$('#open-custom-list');if(cq)cq.onclick=()=>openCustomListModal(cq);

// 切天同步地图
$$('.day').forEach(d=>d.addEventListener('click',()=>{if(STATE.mapOpen)setTimeout(renderMapView,20)}));

// 右侧填写有效中国入境/出发城市后自动收起左侧过时追问
const origConfirm=$('#cityadd');
origConfirm&&origConfirm.addEventListener('click',()=>{
  const cc=$('#citychips'),ci=$('#city');if(cc&&!cc.hidden&&ci&&ci.value.trim()&&!ci.classList.contains('is-err')){
    cc.hidden=true;const aq=$('#askcity');if(aq)aq.hidden=true;
  }
});

// 监听行程重绘以补挂操作菜单 / 司机卡
const obs=new MutationObserver(()=>{if(!STATE.decorating)decorateStops()});
const sDays=$('#s-days');if(sDays)obs.observe(sDays,{childList:true,subtree:true});

/* ───────── 启动入口 ───────── */
setTimeout(()=>{
  const isCustomLive=!!(window.DVB03_ACTIVE_TRIP||(H.get('tid')&&H.get('tid')!=='wuyuan'));
  if(STAGE==='vague'||H.get('intent'))return;
  if(STAGE==='vague2'){renderVague(2);return}
  if(STAGE==='warmup'){renderWarmup();return}
  if(isCustomLive){
    decorateStops();
    wireChatChrome();
    wireBudgetRowExpand();
    return;
  }
  renderMetaBar();
  renderPackages();
  renderCatPills();
  renderZeroSlot();
  decorateSuppliers();
  renderBudgetMeta();
  wireBudgetRowExpand();
  decorateStops();
  wireChatChrome();

  if(DEMO==='brief')openBriefModal($('#open-brief'));
  if(DEMO==='nopax')applyNoPax();
  if(DEMO==='qsync')mountQuoteSync();
  if(DEMO==='conflict')applyConflict();
  if(DEMO==='driver')openDriverCard('stayIn');
  if(DEMO==='outline')applyOutline();
  if(DEMO==='zerosupply'){$('#s-products')?.scrollIntoView({block:'start',behavior:'instant'})}
  if(DEMO==='pkgempty'||DEMO==='nodates'){$('#s-products')?.scrollIntoView({block:'start',behavior:'instant'})}
  if(DEMO==='import')applyImportDemo();
  if(DEMO==='budgetwarn')applyBudgetWarn();
  if(DEMO==='pastdate')applyPastDate();
  if(DEMO==='impossible')applyImpossible();
  if(DEMO==='ambiguous')applyAmbiguous();
  if(DEMO==='alreadygood')applyAlreadyGood();
  if(DEMO==='versions')openVersionsModal();
  if(DEMO==='drift')applyDrift();
  if(DEMO==='aierror')applyAiError();
  if(DEMO==='limit')applyLimit();
  if(DEMO==='reconnect')applyReconnect();
  if(DEMO==='dayfail')applyDayFail();
  if(DEMO==='readonly')applyReadonly();
  if(DEMO==='map'){STATE.mapOpen=true;renderMapView();$('#s-days')?.scrollIntoView({block:'start',behavior:'instant'})}
  if(DEMO==='editbudget')openEditBudgetModal($('#edit-budget-btn'));
  if(DEMO==='quotes')openQuotesDrawer($('#view-quotes-btn'));
},120);
})();
