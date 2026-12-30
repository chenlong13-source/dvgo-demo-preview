// B03 v4.0 · 双栏规划工作台（B03-1）与 AI 对话规划 Agent（B03-2）（26 态正交验收 · 严守 DVGO v4.0、DV.ui.* 工厂、renderStopCard 工厂与 B04 兼容）
(function(){
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const H=new URLSearchParams(location.hash.slice(1));
const B03=H.get('b03')||'';
const CLEAN=H.get('clean')==='1'||new URLSearchParams(location.search).get('clean')==='1';
if(CLEAN)document.body.classList.add('is-clean');
const ic=(n,c='ic ic-16')=>`<svg class="${c}" aria-hidden="true"><use href="#${n}"/></svg>`;
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const chat=$('#chat'),scroll=$('#scroll'),ask=$('#ask');
const toast=(m,o)=>{if(window.DVToast)window.DVToast(m,o);else if(window.DVTRIP&&window.DVTRIP.toast)window.DVTRIP.toast(m,o)};

const RATE_CNY=7.2;
const IT_LANGS=['English','简体中文','繁體中文','日本語','Français'];
const B03_STATE={
  currency:(localStorage.getItem('dvgo_currency')==='CNY')?'CNY':'USD',
  aiBusy:false,
  rateLimited:false,
  qaToday:0,
  shareActive:false,
  quoteChangedAfter:true,
  updateMsgSent:false,
  payGuardOverlap:false,
  paidQuoteLocked:false,
  supportCountToday:0,
  supportEmailCounts:{},
  activeQuotes:[
    {id:'Q-530914',av:'WH',name:'Wuyuan Hillside Travel',amt:'US$360',sub:'Quote Q-530914 · US$360 · Affected by 3 changes',sent:false},
    {id:'Q-530918',av:'JH',name:'Jiangxi Heritage Tours',amt:'US$395',sub:'Quote Q-530918 · US$395 · Affected by 3 changes',sent:false}
  ],
  pendingChanges:[
    {field:'Travellers',from:'1 traveller',to:'2 travellers'},
    {field:'Room type',from:'1 king room',to:'2 twin rooms'},
    {field:'Special need',from:'None',to:'Wheelchair-accessible van'}
  ],
  nights:[
    {city:'Xi’an',n:3,savedN:3,paidNights:0,note:'Terracotta Warriors, City Wall & local lanes'},
    {city:'Chengdu',n:3,savedN:3,paidNights:1,paidDates:'May 13–16',note:'Pandas, courtyard tea & Dujiangyan (1 paid night locked)'}
  ],
  pendingFile:null,
  brief:{
    purpose:'Leisure',
    dest:'Wuyuan',
    itineraryLang:'English',
    arrivePort:'',
    departPort:'',
    dates:'Jan 12–14 · 3 days',
    datesSource:'user',
    adults:1,
    children:0,
    pax:'1 traveller',
    budget:'',
    pace:'Slow & relaxed',
    paceSource:'ai',
    mustVisit:'Huangling terraces',
    avoid:'No shopping stops',
    access:'',
    rooms:'',
    langSvc:'',
    childAges:'',
    invoice:'',
    deadline:''
  }
};

/* ───────── 1. 顶部白底投影 USD / CNY 币种切换（唯一控价） ───────── */
function fmtPriceText(text,toCur){
  if(!text)return text;
  if(toCur==='CNY'){
    return text.replace(/US\$\s?([\d,]+)(?:\s?[–-]\s?([\d,]+))?/g,(_,a,b)=>{
      const n1=Math.round(parseFloat(a.replace(/,/g,''))*RATE_CNY);
      if(b){
        const n2=Math.round(parseFloat(b.replace(/,/g,''))*RATE_CNY);
        return `CNY ${n1.toLocaleString('en-US')}–${n2.toLocaleString('en-US')}`;
      }
      return `CNY ${n1.toLocaleString('en-US')}`;
    });
  }
  return text;
}
const _usdTextCache=new WeakMap();
const _usdPhCache=new WeakMap();
let _curObs=null,_curPending=false,_curApplying=false;
function convertPricesInRoot(root,cur){
  if(!root)return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  let n;
  while((n=w.nextNode())){
    const p=n.parentElement;
    if(!p||p.closest('script,style,textarea,input,.dv-flow-host,#b03-currency,#segbudget,[data-b09-managed]'))continue;
    if(_usdTextCache.has(n)){
      const orig=_usdTextCache.get(n);
      const next=(cur==='CNY')?fmtPriceText(orig,'CNY'):orig;
      if(n.nodeValue!==next)n.nodeValue=next;
    }else if(/US\$\s?\d/.test(n.nodeValue||'')){
      const orig=n.nodeValue;
      _usdTextCache.set(n,orig);
      if(cur==='CNY')n.nodeValue=fmtPriceText(orig,'CNY');
    }
  }
  root.querySelectorAll?.('input[placeholder],textarea[placeholder]').forEach(el=>{
    if(el.closest('.dv-flow-host'))return;
    if(_usdPhCache.has(el)){
      const orig=_usdPhCache.get(el);
      const next=(cur==='CNY')?fmtPriceText(orig,'CNY'):orig;
      if(el.placeholder!==next)el.placeholder=next;
    }else if(/US\$\s?\d/.test(el.placeholder||'')){
      const orig=el.placeholder;
      _usdPhCache.set(el,orig);
      if(cur==='CNY')el.placeholder=fmtPriceText(orig,'CNY');
    }
  });
}
function ensureCurrencyObserver(){
  if(_curObs||!document.body)return;
  _curObs=new MutationObserver(()=>{
    if(_curApplying||B03_STATE.currency!=='CNY'||_curPending)return;
    _curPending=true;
    queueMicrotask(()=>{
      _curPending=false;
      if(B03_STATE.currency!=='CNY')return;
      _curApplying=true;
      try{convertPricesInRoot(document.body,'CNY')}finally{_curApplying=false}
    });
  });
  _curObs.observe(document.body,{childList:true,subtree:true,characterData:true});
}
function cacheUsdOriginals(){
  const sel='#total,#total2,#factcost,#rows b,.stop .end b,.stop .end strong,.dc-hotel-price strong,.dc-price-col strong,.card-foot b,.pkg-price b,.b04-comp-chip .num,.b04-pkg-top strong,.b04-swap-end b,.stop .stop-meta-row .struck,.stop .stop-meta-row b,[data-usd-orig]';
  $$(sel).forEach(el=>{
    if(el.querySelector(':scope > small'))return;
    if(!el.dataset.usdOrig&&/US\$/.test(el.textContent||''))el.dataset.usdOrig=el.textContent;
  });
}
function applyCurrency(cur){
  B03_STATE.currency=cur;
  if(window.DVStore)DVStore.setCurrency(cur);
  try{localStorage.setItem('dvgo_currency',cur)}catch(_){}
  _curApplying=true;
  try{
    if(window.DV&&DV.ui&&DV.ui.unwrapPrices)DV.ui.unwrapPrices(document.body,cur==='USD');
    cacheUsdOriginals();
    $$('[data-usd-orig]').forEach(el=>{
      if(el.querySelector(':scope > small'))return;
      const orig=el.dataset.usdOrig;
      el.textContent=(cur==='CNY')?fmtPriceText(orig,'CNY'):orig;
    });
    convertPricesInRoot(document.body,cur);
    if(window.DVB03_ACTIVE_TRIP&&typeof window.DVB03_SYNC_LIVE==='function')window.DVB03_SYNC_LIVE({});
    else if(window.DVTRIP&&typeof DVTRIP.renderMeta==='function')DVTRIP.renderMeta();
  }finally{_curApplying=false}
  if(window.DVB09&&typeof DVB09.onCurrencyChange==='function')DVB09.onCurrencyChange(cur);
  if(window.DV&&DV.ui&&DV.ui.enhancePrices)DV.ui.enhancePrices(document.body);
  if(cur==='CNY')ensureCurrencyObserver();
  $$('#b03-currency button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cur===cur)));
  const bsub=$('#budgetsub');
  if(bsub&&!bsub.closest('[data-b09-managed]')){
    if(!bsub.dataset.origSub)bsub.dataset.origSub=bsub.textContent.replace(/\s*·\s*Converted at reference rate.*$/,'');
    bsub.textContent=(cur==='CNY')
      ? `${bsub.dataset.origSub} · Converted at reference rate (confirmed at checkout)`
      : bsub.dataset.origSub;
  }
  const fcBtn=$('#dv-flow-cur');
  if(fcBtn)fcBtn.textContent=cur==='CNY'?'切 USD':'切 CNY';
}
function mountCurrencyPill(){
  const acts=$('.tabs-acts');
  if(!acts||$('#b03-currency'))return;
  const wrap=document.createElement('div');
  wrap.id='b03-currency';
  wrap.className='seg-pill num b03-cur-wrap';
  wrap.setAttribute('role','group');
  wrap.setAttribute('aria-label','Display currency');
  wrap.innerHTML=`<button type="button" data-cur="USD" aria-pressed="${B03_STATE.currency==='USD'}">USD</button><button type="button" data-cur="CNY" aria-pressed="${B03_STATE.currency==='CNY'}">CNY</button>`;
  acts.prepend(wrap);
  $$('button',wrap).forEach(b=>b.onclick=()=>{
    if(B03_STATE.currency===b.dataset.cur)return;
    applyCurrency(b.dataset.cur);
    toast(b.dataset.cur==='CNY'?'Prices updated to CNY (reference rate)':'Prices updated to USD');
  });
  if(B03_STATE.currency==='CNY')setTimeout(()=>applyCurrency('CNY'),180);
}

/* ───────── 2. 极简清理：去赞/踩、去重复出发城、去多版本历史按钮 ───────── */
function syncTripMetaBar(){
  const verPrev=$('#ver-prev');if(verPrev)verPrev.hidden=true;
  const verHist=$('#ver-hist');if(verHist)verHist.hidden=true;
  const assume=$('#assume-line');if(assume)assume.hidden=true;
  const ob=$('#open-brief');
  if(ob){
    ob.innerHTML=`${ic('i-sliders')}<span>Trip information</span>`;
    ob.onclick=e=>{
      if(B03_STATE.aiBusy){busyNotice();return}
      if(typeof window.DVB03_OPEN_BRIEF==='function'){window.DVB03_OPEN_BRIEF(e.currentTarget);return}
      openB03BriefModal(e.currentTarget);
    };
  }
}
function syncDefaultWuyuanDates(){
  const st=window.DVTRIP&&window.DVTRIP.S&&window.DVTRIP.S.start;
  if(!st||!window.DV)return;
  const rng=DV.range(st,2);
  B03_STATE.brief.dates=`${rng} · 3 days`;
  const monName=(DV.MONTH&&DV.MONTH[st.getMonth()])||'January';
  const u0=$('#chat .msg-user');
  if(u0&&/(?:3 days in Wuyuan in (?:December|January)|(?:十二|\d+)月一个人去婺源)/.test(u0.textContent||'')){
    const isZh=window.DVLang&&DVLang.lang==='zh';
    u0.textContent=isZh
      ?`${st.getMonth()+1}月一个人去婺源玩 3 天。喜欢古村，想节奏慢一点。`
      :`3 days in Wuyuan in ${monName}, just me. I like old villages and want it slow.`;
  }
}
function cleanChatChrome(){
  $$('.fb button[data-fb="up"], .fb button[data-fb="down"]').forEach(b=>b.remove());
  const confirmEl=$('#confirm'),askCity=$('#askcity');
  if(confirmEl&&askCity&&!askCity.hidden&&!B03)confirmEl.hidden=true;
  syncTripMetaBar();
}

/* ───────── 3. 与 B01 100% 复用的极简单文件上传（仅 PDF/DOCX/XLSX/JPG/PNG，≤10 MB，每次 1 个，不做单程附件仓库） ───────── */
function wireLightUpload(){
  const tools=$('#chat-tools'),cFile=$('#chat-file'),attBox=$('#composer-attach'),comp=$('.composer');
  const isOffline=()=>Boolean($('#banner')&&!$('#banner').hidden);
  const hasActive=()=>Boolean(B03_STATE.pendingFile&&(B03_STATE.pendingFile.status==='ready'||B03_STATE.pendingFile.status==='uploading'));
  const renderPending=()=>{
    if(!attBox)return;
    const f=B03_STATE.pendingFile;
    if(!f){attBox.hidden=true;attBox.innerHTML='';return}
    attBox.hidden=false;
    const isErr=f.status!=='ready'&&f.status!=='uploading';
    const sub=f.status==='ready'?`${f.size} · Ready`:(f.status==='uploading'?`Uploading ${f.pct||64}%`:f.why);
    const retry=f.status==='failed'?'<button type="button" class="u attach-retry" id="b03-att-cretry">Retry</button>':'';
    attBox.innerHTML=`<span class="attach-chip${isErr?' is-err':''}" data-valid="${f.status==='ready'?'1':'0'}">${ic(isErr?'i-alert':'i-clip')}<span>${esc(f.name)} · ${esc(sub)}</span>${retry}<button type="button" aria-label="Remove attachment">${ic('i-x')}</button></span>`;
    $('button[aria-label="Remove attachment"]',attBox)?.addEventListener('click',()=>{B03_STATE.pendingFile=null;renderPending()});
    $('#b03-att-cretry',attBox)?.addEventListener('click',()=>{
      if(!B03_STATE.pendingFile)return;
      B03_STATE.pendingFile.status='ready';renderPending();toast('File attached · IDs masked');
    });
  };
  const acceptFileList=list=>{
    const raw=[...(list||[])];
    if(!raw.length)return;
    if(B03_STATE.aiBusy){busyNotice();return}
    if(isOffline()){toast('Offline — reconnect to attach a file',{info:true});return}
    if(hasActive()){toast('Only 1 file per message',{info:true});return}
    if(raw.length>1)toast('Only 1 file per message — added the first one',{info:true});
    const f=raw[0];
    const okExt=/\.(pdf|docx|xlsx|jpe?g|png)$/i.test(f.name);
    const empty=f.size===0;
    const over=f.size>10*1024*1024;
    const sz=f.size<1024*1024?`${Math.max(1,Math.round(f.size/1024))} KB`:`${(f.size/(1024*1024)).toFixed(1)} MB`;
    if(!okExt||empty||over){
      const why=empty?'Empty or encrypted file':(!okExt?'Only PDF, DOCX, XLSX, JPG or PNG supported':`${sz} · Over 10 MB`);
      B03_STATE.pendingFile={name:f.name,size:sz,status:'err',why};
      renderPending();return;
    }
    B03_STATE.pendingFile={name:f.name,size:sz,status:'ready',why:''};
    renderPending();
    toast('File attached · IDs masked');
  };
  if(cFile&&attBox){
    cFile.accept='.pdf,.docx,.xlsx,.jpg,.jpeg,.png';
    cFile.multiple=false;
    cFile.onchange=()=>{acceptFileList(cFile.files);cFile.value=''};
  }
  if(comp){
    comp.addEventListener('dragover',e=>{if(B03_STATE.aiBusy||isOffline())return;e.preventDefault()});
    comp.addEventListener('drop',e=>{e.preventDefault();if(e.dataTransfer&&e.dataTransfer.files)acceptFileList(e.dataTransfer.files)});
  }
  if(ask){
    ask.addEventListener('paste',e=>{
      const items=e.clipboardData&&e.clipboardData.items?Array.from(e.clipboardData.items):[];
      const img=items.find(it=>it.kind==='file'&&/^image\/(png|jpeg)$/i.test(it.type));
      if(img){
        const blob=img.getAsFile();
        if(blob){e.preventDefault();acceptFileList([new File([blob],`Screenshot.${img.type==='image/png'?'png':'jpg'}`,{type:img.type})])}
      }
    });
  }
  if(tools){
    tools.title='PDF, DOCX, XLSX, JPG or PNG · 1 file, up to 10 MB';
    tools.setAttribute('aria-label','Attach file');
    tools.onclick=()=>{
      if(B03_STATE.aiBusy){busyNotice();return}
      if(isOffline()){toast('Offline — reconnect to attach a file',{info:true});return}
      if(hasActive()){toast('Only 1 file per message',{info:true});return}
      if(cFile)cFile.click();
    };
  }
}

/* ───────── 4. 对外兼容口（B04 右侧编辑同步收起旧 AI 撤销条 + 弹 5 秒撤销轻提示） ───────── */
function retireOldAiUndo(){
  const ub=$('#b03-ai-undo-wrap');
  if(ub)ub.remove();
  if(window.DVB04&&window.DVB04.dismissLocalAiBar)window.DVB04.dismissLocalAiBar();
}
window.DVB03={
  pushReceipt:(text,undoFn)=>{retireOldAiUndo();toast(text,typeof undoFn==='function'?{undo:undoFn}:undefined)},
  applyCurrency:c=>applyCurrency(c||B03_STATE.currency),
  getCurrency:()=>B03_STATE.currency,
  syncCurrency:()=>{if(B03_STATE.currency==='CNY')applyCurrency('CNY')},
  openBrief:openB03BriefModal,
  openSupport:openB03SupportEmailModal,
  getBrief:()=>B03_STATE.brief,
  setItineraryLang:lang=>{if(lang){B03_STATE.brief.itineraryLang=lang;B03_STATE.brief._langTouched=true}},
  isBusy:()=>B03_STATE.aiBusy
};

const copyRow=()=>'';
function checkBarHtml(count,sec,items,id=''){
  return `<details class="think-box b03-check-bar"${id?` id="${id}"`:''}><summary>${ic('i-down','ic ic-16')}<span>Checked ${count} details · ${sec}s</span></summary><ul class="think-steps">${items.map(t=>`<li>${ic('i-check','ic ic-16')}<span>${esc(t)}</span></li>`).join('')}</ul></details>`;
}
function entityBtnHtml(stopId,iconName,label){
  return `<button type="button" class="b03-entity-btn" data-b03-jump="${esc(stopId)}">${esc(label)}</button>`;
}
function jumpToRightEntity(stopId){
  if(!stopId)return;
  if(window.innerWidth<=1023&&window.DVTRIP&&DVTRIP.setView)DVTRIP.setView('trip');
  const target=document.querySelector(`.stop[data-id="${stopId}"],#${stopId}`);
  if(target){
    target.scrollIntoView({block:'center',behavior:'smooth'});
    target.classList.remove('is-flash');void target.offsetWidth;target.classList.add('is-flash');
  }
}
function setB03ContextPill(label,sub=''){
  const box=$('#composer-ctx');if(!box)return;
  if(!label){box.hidden=true;box.classList.remove('is-bound');box.innerHTML='';delete box.dataset.ctxLabel;return}
  box.hidden=false;box.classList.add('is-bound');box.dataset.ctxLabel=label;
  box.innerHTML=`${ic('i-sliders','ic ic-14')}<span>Editing: ${esc(label)}${sub?` · ${esc(sub)}`:''}</span><button type="button" aria-label="Clear context" id="b03-ctx-x">${ic('i-x','ic ic-14')}</button>`;
  $('#b03-ctx-x',box).onclick=()=>setB03ContextPill('');
}
function wireState1EmbeddedQa(scopeTag){
  const handler=e=>{
    const txt=(ask?.value||'').trim();if(!txt)return;
    const isQa=/\?|？|\b(visa|weather|cold|rain|monday|alipay|wechat|esim|12306|open|closed|how|when|best time)\b|免签|天气|冷不冷|闭馆|支付宝|外卡|签证|什么时候/i.test(txt)
      &&!/\b(\d+\s*days?|build|plan|chengdu|beijing|xi’an|xian|guilin|huangshan)\b|\d+\s*天/i.test(txt);
    if(!isQa)return;
    e.stopImmediatePropagation();e.preventDefault();
    ask.value='';
    const ans=/visa|免签|签证/i.test(txt)
      ?'China offers 240-hour visa-free transit and bilateral visa-free stays for many passports. Entry rules change often — check official embassy or NIA notices before booking.'
      :/cold|weather|天气|冷/i.test(txt)
      ?'Live weather isn’t checked here, but typical December highs sit around 8–15°C with crisp mornings — pack layers and check a forecast before departure.'
      :'Most shops and taxis accept Alipay or WeChat Pay linked to international cards; carry a backup card for hotels.';
    const nudge=scopeTag==='city'
      ?'Whenever you’re ready, how many days are you thinking for this city?'
      :'Which travel feel sounds closest — or do you already have a starting city in mind?';
    chat.insertAdjacentHTML('beforeend',`<p class="msg-user">${esc(txt)}</p><div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body"><p class="lead">${esc(ans)}</p><p class="sub">${esc(nudge)}</p>${copyRow()}</div></div>`);
    chat.scrollTop=chat.scrollHeight;
  };
  $('#send')?.addEventListener('click',handler,true);
  ask?.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing)handler(e)},true);
}
document.addEventListener('click',e=>{
  const jp=e.target.closest('[data-b03-jump]');
  if(jp){jumpToRightEntity(jp.dataset.b03Jump);return}
  const cp=e.target.closest('[data-b03-copy]');
  if(cp){
    const body=cp.closest('.msg-ai-body');
    navigator.clipboard?.writeText(body?body.innerText:'').catch(()=>{});
    toast('Copied reply');
  }
});
function hideBaseNoise(){
  if($('#confirm'))$('#confirm').hidden=true;
  if($('#follow'))$('#follow').hidden=true;
}
function busyNotice(){toast('Updating trip · Click Stop first',{info:true})}
function syncBusyComposerBtn(){
  const send=$('#send');
  if(!send)return;
  if(!B03_STATE.aiBusy){
    send.innerHTML=ic('i-up','ic');
    send.setAttribute('aria-label','Send');
    return;
  }
  const hasDraft=!!(ask&&ask.value.trim().length);
  send.innerHTML=ic(hasDraft?'i-up':'i-stop',hasDraft?'ic':'ic ic-16');
  send.setAttribute('aria-label',hasDraft?'Send':'Stop');
}
function setAiBusy(on){
  B03_STATE.aiBusy=on;
  document.body.classList.toggle('is-ai-busy',on);
  const cta=$('#cta'),tools=$('#chat-tools');
  if(cta)cta.disabled=!!on;
  if(tools){tools.disabled=!!on;tools.setAttribute('aria-disabled',String(!!on))}
  syncBusyComposerBtn();
}

/* ───────── 5. 多城晚数分配条已按 B04 v3.0 瘦身移除（改城调天统一走左栏 AI 或顶栏日期/旅行信息） ───────── */
function mountNightsBar(){return}

/* ───────── 6. B03 v3.1 核心态语义渲染器（严防跨城穿帮与缺失日卡） ───────── */
function applySemanticTrip(cfg){
  document.title=`DVGO · ${cfg.title}`;
  $$('.chat-head h2,.mtop h2,[data-name]').forEach(el=>el.textContent=cfg.title);
  $('#segplace').textContent=cfg.segPlace;$('#segplace').classList.remove('ph0');
  $('#segdates').textContent=cfg.segDates;$('#segdates').classList.remove('ph0');
  $('#segpax').textContent=cfg.segPax;$('#segpax').classList.remove('ph0');
  if($('.hero-lead'))$('.hero-lead').textContent=cfg.lead;
  if($('#herofacts'))$('#herofacts').textContent=cfg.facts;
  if(Array.isArray(cfg.imgs)){
    $$('.strip img').forEach((im,i)=>{if(cfg.imgs[i%cfg.imgs.length]){im.src=`img/${cfg.imgs[i%cfg.imgs.length]}`;im.alt=cfg.title}});
  }
  const secSub=$('#s-days .sec-head .sub');if(secSub)secSub.textContent=cfg.daysSub;
  const mapLbls=$$('.it-map-lbl');
  if(Array.isArray(cfg.mapLbls))cfg.mapLbls.forEach((lbl,i)=>{if(mapLbls[i])mapLbls[i].textContent=lbl});
  if($('#it-trav-count'))$('#it-trav-count').textContent=cfg.travCount;
  if($('#it-trav-dates'))$('#it-trav-dates').textContent=cfg.travDates;
  const dgl=$('.day-grp-lbl');if(dgl)dgl.textContent=cfg.cityHead;
  const ch3=$('.city-head-top h3');if(ch3)ch3.textContent=cfg.cityHead;
  if($('#it-city-dates'))$('#it-city-dates').textContent=cfg.cityDates;
  if(Array.isArray(cfg.dayTabs)){
    const daysBar=$('.day-strip .days');
    if(daysBar){
      daysBar.innerHTML=cfg.dayTabs.map((d,i)=>`<button class="day${i===0?' is-on':''}" role="tab" data-day="${i+1}" aria-selected="${i===0}"><span class="wk">${esc(d.wk)}</span><span class="dt">${esc(d.dt)}</span><span class="dbar"></span><i class="upd"></i></button>`).join('');
      $$('.day',daysBar).forEach(btn=>btn.onclick=()=>{if(window.DVTRIP)DVTRIP.showDay(btn.dataset.day,true)});
    }
    if($('#it-rail-day'))$('#it-rail-day').textContent=cfg.dayTabs[0].dt;
    if($('#it-rail-wk'))$('#it-rail-wk').textContent=cfg.dayTabs[0].wk;
  }
  if(Array.isArray(cfg.days)&&window.DVTRIP&&window.DVTRIP.renderStopCard){
    const stack=$('#daypanels-stack');
    if(stack){
      const mosaic=(cfg.imgs||[]).slice(0,3).map(im=>`<img src="img/${im}" alt="${esc(cfg.title)}">`).join('');
      stack.innerHTML=cfg.days.map((day,idx)=>{
        const badge=day.biz?`<span class="b03-day-type is-biz">Business day</span>`:'';
        const stopsHtml=day.stops.map(st=>window.DVTRIP.renderStopCard(st)).join('');
        return `<article class="daypanel" id="day-${idx+1}" data-panel="${idx+1}"><div class="day-card-body"><div class="day-section-head"><div class="daysum"><b>${esc(day.title)}${badge}</b><div class="day-meta-pills num"><span class="day-meta-pill">${ic('i-clock','ic ic-16')}<span class="day-date-txt">${esc(day.dateTxt)}</span></span><span class="day-stop-count"></span></div></div></div><ol class="stops">${stopsHtml}</ol><button type="button" class="addstop">${ic('i-plus','ic ic-16')}Add to this day</button></div></article>`;
      }).join('');
      cfg.days.forEach((_,idx)=>{if(window.DVTRIP.syncDayCount)window.DVTRIP.syncDayCount(idx+1)});
      $$('.addstop',stack).forEach(b=>b.onclick=()=>{const dn=+(b.closest('.daypanel')?.dataset.panel||1);if(window.DVB04&&DVB04.openAddDrawer)DVB04.openAddDrawer(dn,'items')});
    }
  }
  if(cfg.products&&$('#s-products')){
    const pg=$('#pkg-grid'),cards=$('#cards'),see=$('#seeall'),pills=$('#cat-pills');
    if(see)see.hidden=true;if(pills)pills.hidden=true;
    if(pg){
      pg.style.gridTemplateColumns='minmax(0,1fr)';
      pg.innerHTML=`<div class="pkg-empty">${ic('i-info')}<span>${esc(cfg.products.pkgNote)}</span></div>`;
    }
    if(cards){
      cards.innerHTML=cfg.products.items.map((it,i)=>`<article class="card"><div class="ph"><img src="img/${it.img}" alt=""></div><h4>${esc(it.name)}</h4><p>${esc(it.desc)}</p><div class="card-foot"><span class="num"${/^US\$/.test(it.price)?` data-usd-orig="${esc(it.price)}"`:''}>${esc(it.price)}<small>${esc(it.unit)}</small></span><button type="button" class="btn btn--s btn--line" data-sem-add="${i}">Add to trip</button></div></article>`).join('');
      $$('[data-sem-add]',cards).forEach(b=>b.onclick=()=>{b.className='btn btn--s btn--added';b.innerHTML=`<i>${ic('i-check')}</i>In your trip`;b.disabled=true;toast('Added to trip')});
    }
    const sup=$('.tab[data-to="s-products"] sup');if(sup)sup.textContent=String(cfg.products.items.length);
  }
  if(Array.isArray(cfg.suppliers)&&$('#s-sups .sups')){
    const ol=$('#s-sups .sups');
    ol.innerHTML=cfg.suppliers.map(s=>`<li class="sup" data-sup="${s.k}"><span class="sup-av">${esc(s.av)}</span><div class="sup-main"><h4>${esc(s.name)}</h4><p class="sup-base">${ic('i-verified','ic ic-16')}Licence verified by DVGO · ${esc(s.base)}</p><p class="sup-why">${esc(s.why)}</p><ul class="sup-fit">${s.fits.map(f=>`<li>${ic('i-check','ic ic-16 y')}${esc(f)}</li>`).join('')}</ul></div><div class="sup-side"><button type="button" class="btn btn--m btn--line" data-quote="${s.k}">Request a quote</button></div></li>`).join('');
    $$('[data-quote]',ol).forEach(b=>b.onclick=()=>{if(window.DVTRIP)DVTRIP.requestQuotes([b.dataset.quote],b)});
    const sup=$('.tab[data-to="s-sups"] sup');if(sup)sup.textContent=String(cfg.suppliers.length);
  }
  if(cfg.money){
    const m=cfg.money;
    const t1=$('#total'),t2=$('#total2');
    if(t1){t1.textContent=m.total;if(/^US\$/.test(m.total))t1.dataset.usdOrig=m.total;else delete t1.dataset.usdOrig}
    if(t2){t2.textContent=m.total;if(/^US\$/.test(m.total))t2.dataset.usdOrig=m.total;else delete t2.dataset.usdOrig}
    if($('#bsub'))$('#bsub').textContent=m.bsub;
    if($('#budgethead'))$('#budgethead').textContent=m.budgetHead;
    if($('#budgetsub')){$('#budgetsub').textContent=m.budgetSub;delete $('#budgetsub').dataset.origSub}
    if($('#bar'))$('#bar').innerHTML=(m.bar||[]).map(v=>`<i style="flex:${v}"></i>`).join('');
    if($('#rows'))$('#rows').innerHTML=(m.rows||[]).map(r=>`<li><i></i><p>${esc(r.k)}<span>${esc(r.s)}</span></p><b class="num"${/^US\$/.test(r.v)?` data-usd-orig="${esc(r.v)}"`:''}>${esc(r.v)}</b></li>`).join('');
    if($('#cta')&&m.cta)$('#cta').textContent=m.cta;
  }
  if(B03_STATE.currency==='CNY')applyCurrency('CNY');
}

// [2.0] 全站唯一「条件不足右侧空态 + 2 项条件补全引导」工厂（英文源文本由 i18n.js 全自动 5 语翻译；满足城+天 1–14 天立即自动触发生成；移动端自动落对话 Tab）
window.DVB03_RENDER_COND_EMPTY=function(opts={}){
  const wrap=$('.wrap',scroll);if(!wrap)return;
  if(window.innerWidth<=1023&&!H.get('view')&&window.DVTRIP&&DVTRIP.setView){
    DVTRIP.setView('chat');
  }
  const old=$('#b03-cond-empty',wrap);if(old)old.remove();
  const cityList=Array.isArray(opts.cities)?opts.cities:[];
  const state={
    cityKey:opts.cityKey||(cityList[0]&&cityList[0].key)||'',
    cityLabel:opts.cityLabel||(cityList.length?cityList.map(c=>c.en).join(' & '):''),
    days:opts.days!=null?+opts.days:null,
    daysRaw:opts.days!=null?String(opts.days):'',
    over14:Boolean(opts.over14||(opts.days!=null&&+opts.days>14))
  };
  const QUICK_PICKS=[
    {cityKey:'chengdu',cityLabel:'Chengdu',days:5,label:'Chengdu · 5 days'},
    {cityKey:'xian',cityKeys:['xian','chengdu'],cityLabel:'Xi’an & Chengdu',days:7,label:'Xi’an + Chengdu · 7 days'},
    {cityKey:'wuyuan',cityLabel:'Wuyuan',days:3,label:'Wuyuan · 3 days'}
  ];
  const catHtml=window.DV&&DV.ui&&DV.ui.emptyCat
    ?DV.ui.emptyCat('trips',{size:'md'})
    :`<div class="empty-cat empty-cat--md" aria-hidden="true"><div class="empty-cat-motion is-settle"><img class="empty-cat-img" src="img/empty-cats/trips.png" alt=""></div></div>`;

  const tr=(s)=>(window.DVLang&&typeof DVLang.word==='function'&&DVLang.lang&&DVLang.lang!=='en')?DVLang.word(s):s;
  const parseDays=(raw)=>{
    const s=String(raw||'').trim();
    if(!s)return {val:null,invalid:false,over14:false};
    const m=s.match(/^(\d+)\s*(?:天|日|days?|d|jours?)?$/i);
    if(!m)return {val:null,invalid:true,over14:false};
    const n=+m[1];
    if(!Number.isFinite(n)||n<1)return {val:null,invalid:true,over14:false};
    if(n>14)return {val:n,invalid:false,over14:true};
    return {val:n,invalid:false,over14:false};
  };

  const resolveCityPayload=(payload)=>{
    const lbl=String(payload.cityLabel||'').trim();
    let cObjs=[];
    let keys=[];
    if(window.DVIntent){
      if(Array.isArray(payload.cityKeys)&&payload.cityKeys.length&&payload._fromQuick){
        cObjs=payload.cityKeys.map(k=>DVIntent.getCityByKey(k)).filter(Boolean);
        keys=cObjs.map(c=>c.key);
      }
      if(!cObjs.length&&lbl&&typeof DVIntent.classify==='function'){
        const cls=DVIntent.classify(`${lbl} ${payload.days} days`);
        if(cls&&Array.isArray(cls.cities)&&cls.cities.length){
          cObjs=cls.cities;
          keys=cObjs.map(c=>c.key);
        }
      }
      if(!cObjs.length&&payload.cityKey){
        const byKey=DVIntent.getCityByKey(payload.cityKey);
        if(byKey){cObjs=[byKey];keys=[byKey.key]}
      }
      if(!cObjs.length){
        const fallback=DVIntent.getCityByKey('chengdu');
        const safeLbl=lbl||'Chengdu';
        if(fallback){
          cObjs=[{...fallback,zh:safeLbl,en:safeLbl}];
          keys=[fallback.key];
        }
      }
    }
    return {...payload,cityLabel:lbl||'Chengdu',cityKey:keys[0]||payload.cityKey||'chengdu',cityKeys:keys,cities:cObjs};
  };

  const triggerReady=(rawPayload)=>{
    const payload=resolveCityPayload(rawPayload);
    if(typeof opts.onReady==='function'){opts.onReady(payload);return}
    if(window.DVIntent&&window.DVStore){
      const cObjs=payload.cities||[];
      const keys=payload.cityKeys||[];
      const rec=DVIntent.buildTripRecord({stage:'full',multi:cObjs.length>=2,raw:`${payload.cityLabel} ${payload.days} days`,cities:cObjs,cityKeys:keys,days:payload.days,pax:opts.pax!=null?opts.pax:null,purpose:'leisure',isBigGroup:false,attachments:[]});
      const saved=DVStore.createTrip(rec);
      location.hash=`#tid=${encodeURIComponent(saved.id)}&gen=1`;
      location.reload();
    }
  };

  const initHasCity=Boolean(state.cityLabel);
  const initHasDays=state.days!=null&&state.days>=1&&state.days<=14;
  const initDone=(initHasCity?1:0)+(initHasDays?1:0);
  const title=opts.title||(opts.hideCard
    ?'Your itinerary will appear here'
    :state.over14?'Custom trips over 14 days':'Your itinerary will appear here');
  const sub=opts.sub||(opts.hideCard
    ?'Tell me your China city and trip length to build a daily plan automatically.'
    :state.over14
      ?'Auto-planning supports 1–14 days. Request a free custom quote for longer routes, or start with a core segment.'
      :initHasCity&&!initHasDays
        ?`${state.cityLabel} is set — add trip length to auto-build your daily plan.`
        :!initHasCity&&initHasDays
          ?`${state.days} days noted — enter a China destination to auto-build your daily plan.`
          :'Enter a China destination and length (1–14 days) to build your daily plan.');

  const actionHtml=opts.actionBtn
    ?`<div class="b03-cond-act"><button type="button" class="btn btn--m btn--brand" id="b03-cond-act-btn">${esc(opts.actionBtn.text||'Request custom quote')}</button></div>`
    :'';

  const initCityVal=initHasCity?tr(state.cityLabel):'';
  const cardHtml=opts.hideCard?actionHtml:`
    <div class="b03-cond-card">
      <div class="b03-cond-hd">
        <strong>Required to auto-build</strong>
        <span class="b03-cond-badge${initDone===2?' is-done':''}" id="b03-cond-badge">${initDone} / 2 ready</span>
      </div>
      <div class="b03-cond-grid">
        <div class="b03-cond-item${initHasCity?' is-done':''}" id="b03-cond-f-city">
          <div class="b03-cond-lbl">
            <span class="b03-cond-ic" id="b03-cond-ic-city">${initHasCity?ic('i-check','ic ic-14'):'1'}</span>
            <label class="b03-cond-k" for="b03-cond-city-in">Destination</label>
          </div>
          <input type="text" class="input" id="b03-cond-city-in" autocomplete="off" placeholder="e.g. Chengdu, Xi’an" value="${esc(initCityVal)}">
        </div>
        <div class="b03-cond-item${initHasDays?' is-done':(state.over14?' is-warn':'')}" id="b03-cond-f-days">
          <div class="b03-cond-lbl">
            <span class="b03-cond-ic" id="b03-cond-ic-days">${initHasDays?ic('i-check','ic ic-14'):'2'}</span>
            <label class="b03-cond-k" for="b03-cond-days-in">Trip length (1–14 days)</label>
          </div>
          <input type="text" inputmode="numeric" class="input num" id="b03-cond-days-in" autocomplete="off" placeholder="Enter 1–14" value="${esc(state.daysRaw)}">
        </div>
      </div>
      <p class="b03-cond-err" id="b03-cond-err" role="alert" hidden>Enter a number from 1 to 14.</p>
      <div class="b03-cond-over" id="b03-cond-over"${state.over14?'':' hidden'}>
        <p>For trips over 14 days, local suppliers can tailor a multi-stage plan and quote.</p>
        <button type="button" class="btn btn--s btn--brand-soft" id="b03-cond-quote">Request custom quote</button>
      </div>
      <button type="button" class="btn btn--m btn--brand b03-cond-go" id="b03-cond-go"${initDone===2?'':' disabled'}>Generate itinerary</button>
      <p class="b03-cond-note">Add travellers or budget in chat anytime.</p>
    </div>
    ${initDone===0&&!state.over14?`<div class="b03-cond-quick"><span class="b03-cond-quick-lbl">Not sure yet? Try:</span><div class="chips">${QUICK_PICKS.map((p,i)=>`<button type="button" class="chip" data-cond-quick="${i}">${esc(p.label)}</button>`).join('')}</div></div>`:''}`;

  let box=$('#b03-cond-empty',wrap);
  if(!box){box=document.createElement('div');box.id='b03-cond-empty';box.className='b03-cond-empty';wrap.append(box)}
  box.innerHTML=`${catHtml}<h2 class="b03-cond-title">${esc(title)}</h2><p class="b03-cond-sub">${esc(sub)}</p>${cardHtml}`;

  const cityIn=$('#b03-cond-city-in',box);
  const daysIn=$('#b03-cond-days-in',box);
  const fCity=$('#b03-cond-f-city',box);
  const fDays=$('#b03-cond-f-days',box);
  const icCity=$('#b03-cond-ic-city',box);
  const icDays=$('#b03-cond-ic-days',box);
  const badge=$('#b03-cond-badge',box);
  const errEl=$('#b03-cond-err',box);
  const overEl=$('#b03-cond-over',box);
  const goBtn=$('#b03-cond-go',box);

  const initCityRaw=initCityVal;
  const syncUI=()=>{
    const cityVal=(cityIn?cityIn.value:'').trim();
    const dInfo=parseDays(daysIn?daysIn.value:'');
    if(cityVal!==initCityRaw)state.cityKey='';
    state.cityLabel=cityVal;
    state.days=dInfo.val;
    state.over14=dInfo.over14;
    const hasCity=Boolean(cityVal);
    const hasValidDays=dInfo.val!=null&&!dInfo.over14&&!dInfo.invalid;
    const doneCnt=(hasCity?1:0)+(hasValidDays?1:0);
    if(fCity)fCity.classList.toggle('is-done',hasCity);
    if(icCity)icCity.innerHTML=hasCity?ic('i-check','ic ic-14'):'1';
    if(fDays){
      fDays.classList.toggle('is-done',hasValidDays);
      fDays.classList.toggle('is-warn',dInfo.over14||dInfo.invalid);
    }
    if(icDays)icDays.innerHTML=hasValidDays?ic('i-check','ic ic-14'):'2';
    if(badge){
      badge.classList.toggle('is-done',doneCnt===2);
      badge.textContent=tr(`${doneCnt} / 2 ready`);
    }
    if(errEl)errEl.hidden=!dInfo.invalid;
    if(daysIn){
      daysIn.classList.toggle('is-err',dInfo.invalid);
      daysIn.setAttribute('aria-invalid',dInfo.invalid?'true':'false');
    }
    if(overEl)overEl.hidden=!dInfo.over14;
    if(goBtn)goBtn.disabled=!(hasCity&&hasValidDays);
    if(typeof opts.onPartial==='function')opts.onPartial({...state});
  };

  const trySubmit=()=>{
    const cityVal=(cityIn?cityIn.value:'').trim();
    const dInfo=parseDays(daysIn?daysIn.value:'');
    if(!cityVal){cityIn?.focus();return}
    if(dInfo.over14){$('#b03-cond-quote',box)?.focus();return}
    if(dInfo.val==null||dInfo.invalid){if(errEl)errEl.hidden=false;daysIn?.focus();return}
    triggerReady({cityKey:state.cityKey,cityLabel:cityVal,days:dInfo.val});
  };

  let imeComposing=false;
  [cityIn,daysIn].filter(Boolean).forEach((inp)=>{
    inp.addEventListener('compositionstart',()=>{imeComposing=true});
    inp.addEventListener('compositionend',()=>{imeComposing=false;syncUI()});
    inp.addEventListener('input',syncUI);
    inp.addEventListener('keydown',(e)=>{
      if(e.key==='Enter'&&!imeComposing){
        e.preventDefault();
        if(inp===cityIn&&!(daysIn&&daysIn.value.trim())){daysIn?.focus();return}
        trySubmit();
      }
    });
  });
  if(goBtn)goBtn.onclick=trySubmit;

  const actBtn=$('#b03-cond-act-btn',box);
  if(actBtn){
    actBtn.onclick=()=>{
      if(opts.actionBtn&&typeof opts.actionBtn.onClick==='function'){opts.actionBtn.onClick();return}
      if(typeof window.DV_OPEN_CUSTOM_QUOTE==='function'){
        window.DV_OPEN_CUSTOM_QUOTE({
          mode:opts.customMode||'single_item',
          cityLabel:state.cityLabel,
          days:state.days,
          pax:opts.pax,
          opener:actBtn
        });
      }
    };
  }

  const qBtn=$('#b03-cond-quote',box);
  if(qBtn)qBtn.onclick=()=>{
    const liveCity=(cityIn?cityIn.value:'').trim()||state.cityLabel;
    const liveDaysInfo=parseDays(daysIn?daysIn.value:'');
    const liveDays=liveDaysInfo.val||state.days||18;
    if(typeof window.DV_OPEN_CUSTOM_QUOTE==='function'){
      window.DV_OPEN_CUSTOM_QUOTE({mode:'over14',cityLabel:liveCity,days:liveDays,pax:opts.pax,opener:qBtn});
    }
  };
  $$('[data-cond-quick]',box).forEach(b=>b.onclick=()=>{
    const p=QUICK_PICKS[+b.dataset.condQuick];if(!p)return;
    triggerReady({_fromQuick:true,cityKey:p.cityKey,cityKeys:p.cityKeys||[p.cityKey],cityLabel:p.cityLabel,days:p.days});
  });
};

// [1b] 需求级定制询价弹窗（>14 天长程 / 纯单项服务 / 零供给 · 匹配 6 家服务商、默认展前 3 家可展开全部、单次任选 1–3 家）
const CUSTOM_SUPPLIERS=[
  {id:'cq_shu',av:'SC',avZh:'蜀',regions:['chengdu','sichuan','chongqing','yunnan','guilin'],
    nameZh:'蜀韵慢游定制社',nameEn:'Shu Slow Travel Studio',
    shortZh:'成都 · 英/中 · 跨省长线专车',shortEn:'Chengdu · EN/ZH · Multi-province routes',
    baseZh:'成都 · 覆盖川渝云贵 · 英语 / 中文',baseEn:'Chengdu · Sichuan, Yunnan & Chongqing · English, Chinese',
    specZh:'15–30 天跨省慢游、独行与小团专车分段规划',specEn:'15–30 day multi-province routes · solo & private MPV pacing',
    groupZh:'1–16 人私家团 / 独行友好',groupEn:'1–16 guests · solo-friendly',
    bioZh:'常驻成都自有车队与签约英语向导，熟悉西南跨省高铁衔接与长程分段住宿安排，支持按阶段灵活调宿与自由日留白。',
    bioEn:'Chengdu-based licensed agency with in-house vehicles and English guides, focused on unhurried multi-week southwest China routes.'},
  {id:'cq_west',av:'WS',avZh:'西',regions:['chengdu','xian','beijing','dunhuang','xinjiang','yunnan'],
    nameZh:'西行丝路旅业',nameEn:'Westbound Silk Road Travel',
    shortZh:'成都 / 西安 · 英/法/中 · 跨省大环线',shortEn:'Chengdu & Xi’an · EN/FR/ZH · Cross-China loops',
    baseZh:'成都 / 西安 · 跨省长线自营 · 英语 / 法语 / 中文',baseEn:'Chengdu & Xi’an · Multi-province routes · English, French, Chinese',
    specZh:'古都+西南大环线、高铁与包车联运、外宾酒店代订',specEn:'Imperial + southwest loops · rail & private car · foreign-guest hotels',
    groupZh:'1–24 人定制与小团',groupEn:'1–24 guests · private & small groups',
    bioZh:'在西安与成都双城设接待点，专攻 14 天以上中国纵贯线路，可提供分段报价与多口岸异地开口程衔接。',
    bioEn:'Dual offices in Xi’an and Chengdu handling 14+ day cross-China routes, open-jaw airport transfers and bilingual support.'},
  {id:'cq_panda',av:'PB',avZh:'巴',regions:['chengdu','chongqing','guilin','zhangjiajie'],
    nameZh:'巴蜀行旅规划',nameEn:'Bashu Private Journeys',
    shortZh:'成都 · 英/日/中 · 深度美食与包车接送',shortEn:'Chengdu · EN/JA/ZH · Local food & private cars',
    baseZh:'成都 · 覆盖四川全境 · 英语 / 日语 / 中文',baseEn:'Chengdu · All of Sichuan · English, Japanese, Chinese',
    specZh:'深度美食人文、大熊猫研学、单品接送与专车包日',specEn:'Food & heritage · panda conservation · private cars & pickups',
    groupZh:'1–12 人定制小团',groupEn:'1–12 guests · boutique private trips',
    bioZh:'专注四川本地深度与慢节奏体验，支持整程定制，也承接单独机场接送、包车与英文陪同等单项服务。',
    bioEn:'Local Sichuan operator supporting both multi-week custom itineraries and standalone airport transfers, day cars and guides.'},
  {id:'cq_shanjv',av:'WY',avZh:'婺',regions:['wuyuan','jingdezhen','huangshan','hangzhou','shanghai'],
    nameZh:'婺源山居旅行',nameEn:'Wuyuan Hillside Travel',
    shortZh:'婺源 · 英/中 · 徽州古村与华东手作',shortEn:'Wuyuan · EN/ZH · Huizhou villages & craft',
    baseZh:'婺源 · 覆盖徽州/景德镇/华东 · 英语 / 中文',baseEn:'Wuyuan · Huizhou, Jingdezhen & East China · English, Chinese',
    specZh:'江南徽州慢游、手工艺深度线与小众古村连住',specEn:'East China villages · craft workshops & boutique stays',
    groupZh:'1–12 人私家团',groupEn:'1–12 guests · private trips',
    bioZh:'扎根婺源与皖南徽州，可与华东高铁网络无缝衔接，适合将江南古村、瓷都手作纳入长程路线。',
    bioEn:'Boutique operator across Wuyuan, Huizhou and Jingdezhen connecting seamlessly to Shanghai and Hangzhou rail hubs.'},
  {id:'cq_gba',av:'GB',avZh:'华',regions:['guangzhou','shenzhen','shanghai','beijing','hangzhou'],
    nameZh:'华南商旅定制社',nameEn:'South China Corporate & Leisure',
    shortZh:'广州 · 英/日/中 · 展会车译与商旅延伸',shortEn:'Guangzhou · EN/JA/ZH · Trade fairs & MPVs',
    baseZh:'广州 · 覆盖大湾区及一线枢纽 · 英语 / 中文 / 日语',baseEn:'Guangzhou · Greater Bay & major hubs · English, Chinese, Japanese',
    specZh:'广交会展期车译、企业收据开具及商旅混合延伸线',specEn:'Trade fairs, interpreters, corporate receipts & bleisure routes',
    groupZh:'1–30 人商旅与定制团',groupEn:'1–30 guests · corporate & private',
    bioZh:'专精广交会与华南商旅接待，自有 7–19 座商务车队与行业双语口译，亦支持商旅后衔接西南或华东休闲行程。',
    bioEn:'Corporate and private DMC in Guangzhou providing exhibition MPVs, bilingual interpreters, company invoices and leisure extensions.'},
  {id:'cq_china',av:'CN',avZh:'神',regions:['beijing','shanghai','xian','chengdu','guilin','yunnan','hangzhou','guangzhou'],
    nameZh:'神州慢行定制',nameEn:'China Horizon Custom Travel',
    shortZh:'北京 / 上海 · 英/法/中 · 全国跨区长线',shortEn:'Beijing & Shanghai · EN/FR/ZH · Nationwide trips',
    baseZh:'北京 / 上海 · 全国重点城市联运 · 英语 / 法语 / 中文',baseEn:'Beijing & Shanghai · Nationwide network · English, French, Chinese',
    specZh:'15–30 天跨区长线统筹、多城口岸进出与全包分段报价',specEn:'15–30 day cross-China coordination · multi-hub open-jaw routing',
    groupZh:'1–36 人散客与同业大团',groupEn:'1–36 guests · FIT & trade groups',
    bioZh:'覆盖国内主要入境口岸与旅游大区，由固定英文行程顾问统筹跨省车、房、高铁衔接，适合超 14 天多省联游。',
    bioEn:'Nationwide licensed China operator coordinating long multi-region trips, open-jaw arrival logistics and single-invoice quotes.'}
];

window.DV_OPEN_CUSTOM_QUOTE=function(opts={}){
  if(!window.DV||!DV.openLayer)return;
  const isZh=window.DVLang&&(DVLang.lang==='zh'||DVLang.lang==='zh-Hant');
  const tr=(s)=>(window.DVLang&&typeof DVLang.word==='function'&&DVLang.lang&&DVLang.lang!=='en')?DVLang.word(s):s;
  const t2=(zhStr,enStr)=>isZh?zhStr:enStr;
  const mode=opts.mode||'over14';
  const rawCity=String(opts.cityLabel||'').trim();
  const matchedCls=rawCity&&window.DVIntent&&DVIntent.classify?DVIntent.classify(rawCity):null;
  const cityKeys=(matchedCls&&matchedCls.cities||[]).map(c=>c.key);
  const scored=CUSTOM_SUPPLIERS.map((s,idx)=>{
    const hits=cityKeys.filter(k=>s.regions.includes(k)).length;
    return {s,score:hits*10+(CUSTOM_SUPPLIERS.length-idx)};
  }).sort((a,b)=>b.score-a.score).map(x=>x.s);
  const suppliers=opts.zeroMatch?[]:scored;
  const MAX_PICK=3;
  const DEFAULT_SHOW=3;
  const selected=new Set(suppliers.slice(0,Math.min(2,suppliers.length)).map(s=>s.id));
  let showAll=false;

  const initDays=opts.days!=null&&opts.days!==''?String(opts.days):'';
  const initWhen=mode==='single_item'
    ?(initDays?`${initDays} ${isZh?'天':'days'}`:'')
    :(initDays?`${initDays} ${isZh?'天':'days'}`:'');
  const initPax=opts.pax!=null&&+opts.pax>0?String(opts.pax):'';
  const scopeBadge=mode==='over14'
    ?'Over 14 days · Custom request'
    :mode==='single_item'?'Single service · Custom request':'Demand-level custom request';
  const notePh=mode==='single_item'
    ?'Pickup time, luggage count, vehicle size or interpreter language'
    :'Pacing, hotel level, vehicle type or stage split preferences';

  const supRowHtml=(s,idx)=>{
    const name=t2(s.nameZh,s.nameEn);
    const shortLine=t2(s.shortZh,s.shortEn);
    const on=selected.has(s.id);
    const chkHtml=(DV.ui&&DV.ui.checkbox)
      ?DV.ui.checkbox({value:s.id,checked:on,label:name})
      :`<span class="chk"><input type="checkbox" value="${esc(s.id)}"${on?' checked':''}><span class="chk-box" aria-hidden="true">${ic('i-chk-off','ic chk-off')}${ic('i-chk-on','ic chk-on')}</span></span>`;
    return `<label class="pickrow b03-cq-row${on?' is-on':''}" data-cq-row="${esc(s.id)}"${idx>=DEFAULT_SHOW?' hidden':''}>
      ${chkHtml}
      <span class="av" translate="no">${esc(t2(s.avZh||s.av,s.av))}</span>
      <span class="b03-cq-row-main">
        <span class="b03-cq-row-info"><b>${esc(name)}</b><small>${esc(shortLine)}</small></span>
        <button type="button" class="b03-cq-prof-btn" data-cq-prof="${esc(s.id)}">Company profile</button>
      </span>
    </label>`;
  };

  const supsBlock=suppliers.length?`
    <div class="b03-cq-sups">
      <div class="b03-cq-sups-hd">
        <strong>Select local suppliers</strong>
        <span class="b03-cond-badge is-done" id="b03-cq-cnt">${selected.size} / ${MAX_PICK} selected</span>
      </div>
      <p class="b03-cq-sups-sub" id="b03-cq-sub">Matched ${suppliers.length} verified local suppliers · pick up to ${MAX_PICK}</p>
      <div class="pick-list b03-cq-list" id="b03-cq-list">${suppliers.map(supRowHtml).join('')}</div>
      ${suppliers.length>DEFAULT_SHOW?`<div class="b03-cq-more-wrap"><button type="button" class="b03-cq-more-link" id="b03-cq-more" aria-expanded="false">Show all ${suppliers.length} matching suppliers</button></div>`:''}
    </div>`:`
    <div class="b03-cq-zero">
      <p>No verified local suppliers cover this destination yet. Submit your brief and our team will follow up by email within 1 business day.</p>
      <button type="button" class="btn btn--m btn--brand-soft" id="b03-cq-assist">Submit platform assistance</button>
    </div>`;

  const el=DV.openLayer({
    kind:'modal',
    cls:'b03-cq-wide',
    label:'Request custom quote',
    opener:opts.opener,
    html:`${DV.X||''}
      <div class="b03-cq-top">
        <div class="b03-cq-head">
          <h3>Request custom quote</h3>
          <span class="b03-cq-tag">${esc(scopeBadge)}</span>
        </div>
      </div>
      <div class="b03-cq-body">
        <div class="b03-cq-grid">
          <div class="b03-cq-item">
            <label class="b03-cq-lbl" for="b03-cq-dest">Destination</label>
            <input type="text" class="input" id="b03-cq-dest" autocomplete="off" placeholder="e.g. Chengdu, Xi’an" value="${esc(rawCity)}">
          </div>
          <div class="b03-cq-item">
            <label class="b03-cq-lbl" for="b03-cq-when">Length or dates</label>
            <input type="text" class="input num" id="b03-cq-when" autocomplete="off" placeholder="e.g. 18 days · Oct" value="${esc(initWhen)}">
          </div>
          <div class="b03-cq-item">
            <label class="b03-cq-lbl" for="b03-cq-pax">Travellers</label>
            <input type="text" class="input num" id="b03-cq-pax" autocomplete="off" placeholder="e.g. 2 adults" value="${esc(initPax)}">
          </div>
          <div class="b03-cq-item is-full">
            <label class="b03-cq-lbl" for="b03-cq-note">Notes (optional)</label>
            <textarea class="input b03-cq-ta" id="b03-cq-note" rows="2" placeholder="${esc(notePh)}">${esc(opts.note||'')}</textarea>
          </div>
        </div>
        <p class="b03-cq-err" id="b03-cq-err" role="alert" hidden>Enter destination, length or dates, and travellers to send.</p>
        ${supsBlock}
      </div>
      ${suppliers.length?`<div class="b03-cq-foot"><p class="b03-cq-sla">Quotes are free — pay only if you accept · Replies in 1–2 business days</p>
      <button type="button" class="btn btn--l btn--brand btn--block" id="b03-cq-send">Send request (${selected.size})</button></div>`:''}`
  });

  const destIn=$('#b03-cq-dest',el);
  const whenIn=$('#b03-cq-when',el);
  const paxIn=$('#b03-cq-pax',el);
  const noteIn=$('#b03-cq-note',el);
  const errEl=$('#b03-cq-err',el);
  const cntEl=$('#b03-cq-cnt',el);
  const moreBtn=$('#b03-cq-more',el);
  const sendBtn=$('#b03-cq-send',el);

  const syncModal=()=>{
    const n=selected.size;
    $$('[data-cq-row]',el).forEach((row)=>{
      const sid=row.dataset.cqRow;
      const inp=$('input[type="checkbox"]',row);
      const isOn=selected.has(sid);
      if(inp)inp.checked=isOn;
      row.classList.toggle('is-on',isOn);
      const capped=!isOn&&n>=MAX_PICK;
      row.classList.toggle('is-cap',capped);
      if(inp)inp.setAttribute('aria-disabled',capped?'true':'false');
    });
    if(cntEl){
      cntEl.classList.toggle('is-done',n>0);
      cntEl.textContent=tr(`${n} / ${MAX_PICK} selected`);
    }
    const okReq=Boolean((destIn?.value||'').trim()&&(whenIn?.value||'').trim()&&(paxIn?.value||'').trim());
    if(errEl&&okReq)errEl.hidden=true;
    [destIn,whenIn,paxIn].forEach(i=>{if(i&&(i.value||'').trim())i.classList.remove('is-err')});
    if(sendBtn){
      sendBtn.disabled=!(n>=1&&okReq);
      sendBtn.textContent=n>0?tr(`Send request (${n})`):tr('Select at least 1 supplier');
    }
  };

  [destIn,whenIn,paxIn].filter(Boolean).forEach(i=>i.addEventListener('input',syncModal));

  $$('[data-cq-row]',el).forEach((row)=>{
    const sid=row.dataset.cqRow;
    const inp=$('input[type="checkbox"]',row);
    if(!inp)return;
    inp.addEventListener('change',()=>{
      if(inp.checked){
        if(selected.size>=MAX_PICK){
          inp.checked=false;
          if(window.DVToast)DVToast(tr('Up to 3 suppliers per request — uncheck one to swap.'),{info:true});
          return;
        }
        selected.add(sid);
      }else{
        selected.delete(sid);
      }
      syncModal();
    });
  });

  if(moreBtn){
    moreBtn.onclick=()=>{
      showAll=!showAll;
      $$('[data-cq-row]',el).forEach((row,idx)=>{
        if(idx>=DEFAULT_SHOW)row.hidden=!showAll;
      });
      moreBtn.setAttribute('aria-expanded',String(showAll));
      moreBtn.textContent=showAll?tr('Show top 3'):tr(`Show all ${suppliers.length} matching suppliers`);
    };
  }

  $$('[data-cq-prof]',el).forEach((btn)=>{
    btn.addEventListener('click',(e)=>{
      e.preventDefault();
      e.stopPropagation();
      const sid=btn.dataset.cqProf;
      const s=suppliers.find(x=>x.id===sid);
      if(!s)return;
      const sName=t2(s.nameZh,s.nameEn);
      const isPicked=selected.has(sid);
      const backHtml=(DV.ui&&DV.ui.modalBack)?DV.ui.modalBack({label:'Back'}):`<button type="button" class="layer-back" data-close aria-label="Back">${ic('i-back','ic ic-18')}</button>`;
      const pe=DV.openLayer({
        kind:'modal',
        nested:true,
        label:sName,
        opener:btn,
        html:`${backHtml}${DV.X||''}
          <h3 class="b03-cq-prof-h">${esc(sName)}</h3>
          <p class="sub b03-cq-prof-h">${esc(t2('DVGO 已核验营业执照与旅行社资质 · 北京时间 (UTC+8)','Licence verified by DVGO · Beijing Time (UTC+8)'))}</p>
          <div class="b03-cq-prof-meta">
            <div class="b03-cq-prof-row"><span>${esc(t2('驻地与覆盖','Base & coverage'))}</span><strong>${esc(t2(s.baseZh,s.baseEn))}</strong></div>
            <div class="b03-cq-prof-row"><span>${esc(t2('擅长业务','Specialties'))}</span><strong>${esc(t2(s.specZh,s.specEn))}</strong></div>
            <div class="b03-cq-prof-row"><span>${esc(t2('可接人数','Group size'))}</span><strong>${esc(t2(s.groupZh,s.groupEn))}</strong></div>
          </div>
          <p class="b03-cq-prof-bio">${esc(t2(s.bioZh,s.bioEn))}</p>
          <div class="layer-foot">
            <button type="button" class="btn btn--m btn--line" data-cq-back>Back</button>
            <button type="button" class="btn btn--m ${isPicked?'btn--line':'btn--brand'}" id="b03-cq-prof-tog">${isPicked?tr('Remove from request'):tr('Add to request')}</button>
          </div>`
      });
      const goBack=()=>DV.closeLayer();
      $('.layer-back',pe)?.addEventListener('click',goBack);
      $('[data-cq-back]',pe)?.addEventListener('click',goBack);
      $('#b03-cq-prof-tog',pe)?.addEventListener('click',()=>{
        if(selected.has(sid)){
          selected.delete(sid);
          syncModal();
          DV.closeLayer();
        }else{
          if(selected.size>=MAX_PICK){
            if(window.DVToast)DVToast(tr('Up to 3 suppliers per request — uncheck one to swap.'),{info:true});
            return;
          }
          selected.add(sid);
          syncModal();
          DV.closeLayer();
        }
      });
    });
  });

  const assistBtn=$('#b03-cq-assist',el);
  if(assistBtn){
    assistBtn.onclick=()=>{
      const dest=(destIn?.value||'').trim();
      const when=(whenIn?.value||'').trim();
      const pax=(paxIn?.value||'').trim();
      if(!dest||!when||!pax){
        if(errEl)errEl.hidden=false;
        [destIn,whenIn,paxIn].forEach(i=>{if(i&&!(i.value||'').trim())i.classList.add('is-err')});
        return;
      }
      DV.closeLayer();
      if(window.DVToast)DVToast(tr('Received — we’ll follow up by email within 1 business day.'));
    };
  }

  if(sendBtn){
    sendBtn.onclick=()=>{
      const dest=(destIn?.value||'').trim();
      const when=(whenIn?.value||'').trim();
      const pax=(paxIn?.value||'').trim();
      const note=(noteIn?.value||'').trim();
      if(!dest||!when||!pax){
        if(errEl)errEl.hidden=false;
        [destIn,whenIn,paxIn].forEach(i=>{if(i&&!(i.value||'').trim())i.classList.add('is-err')});
        (!dest?destIn:!when?whenIn:paxIn)?.focus();
        return;
      }
      const chosenIds=[...selected];
      if(!chosenIds.length)return;
      const chosen=chosenIds.map(id=>suppliers.find(x=>x.id===id)).filter(Boolean);
      const qRef='Q-'+String(Math.floor(700000+Math.random()*299999));
      const nowIso=new Date().toISOString();
      const tripTitle=mode==='single_item'
        ?`${dest} · ${t2('单项定制服务','Single service')}`
        :`${dest} · ${when}`;
      const askRows=[
        ['Destination',dest],
        ['Length or dates',when],
        ['Travellers',pax],
        ['Request type',tr(scopeBadge)]
      ];
      if(note)askRows.push(['Notes',note]);
      const supInfo=Object.fromEntries(chosen.map(s=>[s.id,{av:t2(s.avZh||s.av,s.av),name:t2(s.nameZh,s.nameEn),base:t2(s.baseZh,s.baseEn)}]));
      const msgs=Object.fromEntries(chosen.map(s=>[s.id,[{who:'sys',at:nowIso,text:`You sent your request to ${t2(s.nameZh,s.nameEn)}`}]]));
      if(window.DVStore&&typeof DVStore.addQuote==='function'){
        DVStore.addQuote(qRef,{
          trip:tripTitle,
          img:(matchedCls&&matchedCls.cities&&matchedCls.cities[0]&&matchedCls.cities[0].img)||'pool-tea-houses.jpg',
          sent:nowIso,
          sum:`${dest} · ${when} · ${pax}`,
          ask:askRows,
          sups:chosenIds,
          supInfo,
          quote:{},
          msgs
        });
      }
      if(chat){
        const rowsHtml=chosen.map(s=>`<li><span class="av" translate="no">${esc(t2(s.avZh||s.av,s.av))}</span><span>${esc(t2(s.nameZh,s.nameEn))}<small>${ic('i-clock','ic ic-14')}${esc(tr('Waiting for a reply'))}</small></span></li>`).join('');
        const oldCard=$('#qcard',chat);if(oldCard)oldCard.remove();
        chat.insertAdjacentHTML('beforeend',`<div class="qcard" id="qcard"><p class="qcard-h">${ic('i-send','ic ic-18')}<b>${esc(tr('Quote requests sent'))}</b></p><ul>${rowsHtml}</ul><p class="qcard-f num">${esc(tr('Reference'))} <span class="nw">${esc(qRef)}</span></p></div>`);
        chat.scrollTop=chat.scrollHeight;
      }
      const whoText=chosen.length===1?t2(chosen[0].nameZh,chosen[0].nameEn):t2(`已选的 ${chosen.length} 家当地服务商`,`${chosen.length} local suppliers`);
      DV.openLayer({
        kind:'modal',
        label:'Request sent',
        html:`<div class="done-view"><svg class="cheer" viewBox="0 0 56 56" aria-hidden="true"><path d="M18.5 28.5l6.5 6.5 12.5-13.5"/></svg><h3>Request sent</h3><p>${esc(t2(`${whoText}已收到你的定制询价（${dest} · ${when}），收到报价后会立即通知你。`,`${whoText} received your custom brief (${dest} · ${when}). We’ll notify you as soon as a quote arrives.`))}</p><p class="sub num">Reference <span class="nw">${esc(qRef)}</span></p></div>
        <div class="layer-foot" style="justify-content:stretch"><a class="btn btn--l btn--brand" style="flex:1" href="quote.html#id=${encodeURIComponent(qRef)}">View quote request</a><button type="button" class="btn btn--l btn--line" data-close data-focus>Done</button></div>`
      });
    };
  }
  syncModal();
};

// [2a] 态 1（0/2 无城无天 · 英文源文本由 i18n.js 全自动 5 语翻译；满足城+天自动生成）
function renderB03Vague(){
  document.body.classList.add('is-b03-s1');
  document.title='DVGO · New chat';
  $$('.chat-head h2,.mtop h2,[data-name]').forEach(el=>el.textContent='New chat');
  if($('#ask'))$('#ask').placeholder='Enter a China city and trip length, or ask any travel question';
  hideBaseNoise();
  chat.innerHTML=`
<p class="msg-user">I want to visit China.</p>
<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
<p class="lead">China is vast, so picking a vibe first is the easiest way to narrow your starting city:</p>
<ul class="facts">
  <li>${ic('i-tea','ic ic-18')}<span><strong>Relaxed food &amp; tea</strong> → Chengdu (morning pandas, teahouses, single hotel base)</span></li>
  <li>${ic('i-gate','ic ic-18')}<span><strong>Imperial history</strong> → Xi’an or Beijing (Terracotta Warriors, walls and old lanes)</span></li>
  <li>${ic('i-pin','ic ic-18')}<span><strong>Misty mountains &amp; villages</strong> → Huangshan &amp; Wuyuan (cable cars and white-walled towns)</span></li>
</ul>
<p>Which mood feels closest — or pick a city and length on the right to auto-build your plan.</p>
<div class="chips" id="b03-vague-chips">
  <button type="button" class="chip" data-kind="leisure" data-style="Relaxed food &amp; tea">Relaxed food &amp; tea</button>
  <button type="button" class="chip" data-kind="leisure" data-style="Imperial history">Imperial history</button>
  <button type="button" class="chip" data-kind="leisure" data-style="Misty mountains &amp; villages">Misty mountains &amp; villages</button>
  <button type="button" class="chip" data-kind="biz" data-style="Business &amp; trade fairs">Business &amp; trade fairs</button>
  <button type="button" class="chip" data-kind="auto" data-style="Surprise me — you decide">Surprise me — you decide</button>
</div>${copyRow()}
</div></div>`;
  wireState1EmbeddedQa('vague');
  window.DVB03_RENDER_COND_EMPTY({});

  $$('#b03-vague-chips .chip').forEach(b=>b.onclick=()=>{
    const kind=b.dataset.kind,label=b.textContent.trim();
    const u=document.createElement('p');u.className='msg-user';u.textContent=label;chat.append(u);
    if(kind==='biz'){
      chat.insertAdjacentHTML('beforeend',`<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body"><p class="lead">Got it — I’ll focus on venue proximity, reliable private transport and interpreter support rather than daytime sightseeing.</p><p>Which city or trade fair are you visiting, and how many days?</p><div class="chips"><button type="button" class="chip" data-go="biz">Canton Fair · 4 days</button><button type="button" class="chip" data-go="nights">Shenzhen + Guilin · 5 days</button></div>${copyRow()}</div></div>`);
    }else{
      chat.insertAdjacentHTML('beforeend',`<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body"><p class="lead">Here are two well-paced directions to auto-build your daily plan:</p><ul class="facts"><li>${ic('i-pin','ic ic-18')}<span><strong>Top pick: Xi’an + Chengdu (7 days)</strong> — history, direct high-speed rail and relaxed food culture</span></li><li>${ic('i-pin','ic ic-18')}<span><strong>Alternative: Chengdu slow food &amp; tea</strong> — pick 3, 5 or 7 days to auto-build</span></li></ul><div class="chips"><button type="button" class="chip" data-go="nights">Build Xi’an + Chengdu (7 days)</button><button type="button" class="chip" data-go="vague-city">Pick Chengdu first</button></div>${copyRow()}</div></div>`);
    }
    $$('[data-go]',chat).forEach(x=>x.onclick=()=>{const k=x.dataset.go;location.hash=k==='default'?'':`#b03=${k}`;location.reload()});
    chat.scrollTop=chat.scrollHeight;
  });
}

// [2b] 态 1（1/2 有城缺天 · 英文源文本由 i18n.js 全自动 5 语翻译；补天数立即自动生成）
function renderB03VagueCity(){
  document.body.classList.add('is-b03-s1');
  document.title='DVGO · Chengdu';
  $$('.chat-head h2,.mtop h2,[data-name]').forEach(el=>el.textContent='Chengdu');
  if($('#ask'))$('#ask').placeholder='Enter trip length or pace, e.g. “5 days, relaxed”';
  hideBaseNoise();
  chat.innerHTML=`
<p class="msg-user">I want to visit Chengdu solo.</p>
<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
<p class="lead">Chengdu is effortless solo — I’ve noted Chengdu on the right. Pacing shifts with length:</p>
<ul class="facts">
  <li>${ic('i-clock','ic ic-18')}<span><strong>3 days</strong>: early pandas, People’s Park tea and back-lane Sichuan dining</span></li>
  <li>${ic('i-clock','ic ic-18')}<span><strong>5 days</strong>: 4 relaxed nights in one base plus a Dujiangyan river day trip</span></li>
  <li>${ic('i-clock','ic ic-18')}<span><strong>7 days</strong>: adds Sanxingdui bronze museum and Leshan at an unhurried pace</span></li>
</ul>
<p>How many days are you thinking? Pick a length to auto-build your daily plan.</p>
<div class="chips" id="b03-vc-chips">
  <button type="button" class="chip" data-cd-days="3">3 days</button>
  <button type="button" class="chip" data-cd-days="5">5 days</button>
  <button type="button" class="chip" data-cd-days="7">7 days</button>
</div>${copyRow()}
</div></div>`;
  wireState1EmbeddedQa('city');
  const goCd=d=>{
    if(window.DVIntent&&window.DVStore){
      const rec=DVIntent.buildTripRecord(DVIntent.classify(`${d} days in Chengdu`));
      const saved=DVStore.createTrip(rec);
      location.hash=`#tid=${encodeURIComponent(saved.id)}&gen=1`;
      location.reload();
    }else{
      location.hash='#b03=nights';location.reload();
    }
  };
  window.DVB03_RENDER_COND_EMPTY({cityKey:'chengdu',cityLabel:'Chengdu',pax:1});
  $$('[data-cd-days]').forEach(b=>b.onclick=()=>goCd(+b.dataset.cdDays||5));
}

// [3] 缺人数单价口径（严守宪法：缺人数绝不出整趟总价，按计价单位分行展示单价）
function renderB03NoPax(){
  hideBaseNoise();
  $('#segpax').textContent='Travellers';$('#segpax').classList.add('ph0');
  $('#total').textContent='Unit rates only';
  $('#bsub').textContent='Stay US$120/night · Ticket US$80/person';
  $('#total2').textContent='Unit rates only';
  $('#budgethead').textContent='Add travellers to see a trip total';
  $('#budgetsub').textContent='Unit rates aren’t combined until traveller count is set';
  const rows=$('#rows');
  if(rows)rows.innerHTML=`
    <li><i></i><p>Stay<span>Per room, per night</span></p><b class="num" data-usd-orig="US$120 / room·night">US$120 / room·night</b></li>
    <li><i></i><p>Huangling &amp; tea tasting<span>Per person</span></p><b class="num" data-usd-orig="US$49 / person">US$49 / person</b></li>
    <li><i></i><p>Optional full-day private car<span>Per vehicle, per day</span></p><b class="num" data-usd-orig="US$150 / vehicle·day">US$150 / vehicle·day</b></li>`;
  $('#s-top')?.insertAdjacentHTML('afterbegin',`<div class="b03-bar" role="status"><div class="b03-bar-l is-info">${ic('i-user','ic ic-18')}<span><strong>Travellers not set.</strong> Unit rates shown until you add guests.</span></div><button type="button" class="btn btn--s btn--brand-soft" id="b03-np-open">Add travellers</button></div>`);
  $('#b03-np-open')?.addEventListener('click',()=>$('#segpax')?.click());
  if(B03_STATE.currency==='CNY')applyCurrency('CNY');
}

// [4] 态 2 多城详程 + 展开顶部「各城晚数分配条」（西安 + 成都全 7 天完整渲染）
function renderB03Nights(){
  hideBaseNoise();
  B03_STATE.brief.dest='Xi’an · Chengdu';
  B03_STATE.brief.dates='May 10–16 · 7 days';
  B03_STATE.brief.adults=2;B03_STATE.brief.children=0;
  B03_STATE.brief.pax='2 travellers';
  applySemanticTrip({
    title:'7 days in Xi’an & Chengdu',
    segPlace:'Xi’an · Chengdu',
    segDates:'May 10–16 · 7 days',
    segPax:'2 travellers',
    lead:'Direct 4-hour high-speed rail links Xi’an’s ancient walls with Chengdu’s relaxed teahouses. Adjust nights per city anytime above.',
    facts:'7 days · 2 cities · Direct 4h high-speed rail · 2 travellers',
    imgs:['pool-brick-roofs.jpg','pool-tea-houses.jpg','pool-street-dusk.jpg'],
    daysSub:'7 days · Beijing Time',
    mapLbls:['Departure','Xi’an · 3N','Chengdu · 3N'],
    travCount:'2 travellers',
    travDates:'May 10–16, 2027 · 7 days 6 nights',
    cityHead:'Xi’an & Chengdu',
    cityDates:'May 10–16 · 6 nights',
    dayTabs:[{wk:'Mon',dt:'10'},{wk:'Tue',dt:'11'},{wk:'Wed',dt:'12'},{wk:'Thu',dt:'13'},{wk:'Fri',dt:'14'},{wk:'Sat',dt:'15'},{wk:'Sun',dt:'16'}],
    days:[
      {title:'Day 1 · Arrive in Xi’an & City Wall',dateTxt:'Mon, May 10',stops:[
        {id:'xa-htl',hotel:1,ic:'bed',img:'pool-room-wood.jpg',name:'Check in · South Gate Courtyard Hotel',hotelDates:'May 10–13 · 3 nights',hotelRoom:'1 twin room · Breakfast included',hotelBadge:'3 nights',hotelPolicy:'Free cancellation 3 days before check-in',price:'US$336',priceUnit:'3 nights total',in:1,pax:2,nights:3},
        {id:'xa-wall',ic:'walk',img:'pool-street-dusk.jpg',name:'Xi’an Ancient City Wall sunset cycle',desc:'Flat 14 km loop glowing with lanterns at dusk along South Gate.',time:'5:00 PM – 6:45 PM',kindLabel:'Place',price:'US$36',priceUnit:'2 travellers'}
      ]},
      {title:'Day 2 · Terracotta Warriors & local lanes',dateTxt:'Tue, May 11',stops:[
        {id:'xa-tw',ic:'gate',img:'pool-brick-roofs.jpg',name:'Terracotta Warriors Museum',desc:'Early morning entry with a licensed historian to beat tour bus peaks.',time:'8:30 AM – 12:30 PM',kindLabel:'Direct add-on',price:'US$90',priceUnit:'2 travellers',in:1},
        {id:'xa-food',ic:'fork',img:'pool-street-lantern.jpg',name:'Back-lane Shaanxi dinner walk',desc:'Hand-pulled noodles, flatbread and quiet local eateries away from crowds.',time:'6:00 PM – 8:00 PM',kindLabel:'Dining',price:'US$56',priceUnit:'2 travellers'}
      ]},
      {title:'Day 3 · Shaanxi History Museum & pagoda lanes',dateTxt:'Wed, May 12',stops:[
        {id:'xa-mus',ic:'gate',img:'pool-tea-houses.jpg',name:'Shaanxi History Museum (passport reservation)',desc:'Tang dynasty ceramics and murals — scheduled on Wednesday to avoid Monday closure.',time:'9:30 AM – 12:00 PM',kindLabel:'Place',price:'US$40',priceUnit:'2 travellers'},
        {id:'xa-pagoda',ic:'walk',img:'pool-doorway-tree.jpg',name:'Small Wild Goose Pagoda & calligraphy courtyard',desc:'Quiet wooded temple grounds and unhurried afternoon stroll.',time:'2:30 PM – 5:00 PM',kindLabel:'Place',price:'Free',priceUnit:'No ticket',isFree:1}
      ]},
      {title:'Day 4 · Direct high-speed rail to Chengdu',dateTxt:'Thu, May 13',stops:[
        {id:'xa-hsr',move:1,ic:'train',name:'High-speed rail G1831 · Xi’an to Chengdu',time:'9:15 AM – 1:12 PM · 3h 57m direct',kindLabel:'Rail transfer',price:'US$78',priceUnit:'2 second-class seats'},
        {id:'cd-htl',hotel:1,ic:'bed',img:'pool-tea-houses.jpg',name:'Check in · Kuanzhai Courtyard Stay',hotelDates:'May 13–16 · 3 nights',hotelRoom:'1 twin room · Quiet garden wing',hotelBadge:'3 nights',hotelPolicy:'Free cancellation 3 days before check-in',price:'US$354',priceUnit:'3 nights total',in:1,pax:2,nights:3},
        {id:'cd-tea',ic:'tea',img:'tea.jpg',name:'People’s Park courtyard jasmine tea',desc:'Bamboo chairs and an unhurried afternoon in central Chengdu.',time:'3:30 PM – 5:30 PM',kindLabel:'Place',price:'US$24',priceUnit:'2 travellers'}
      ]},
      {title:'Day 5 · Giant Panda Base & quiet Sichuan dinner',dateTxt:'Fri, May 14',stops:[
        {id:'cd-panda',ic:'pin',img:'pool-terrace-green.jpg',name:'Giant Panda Research Base (early entry)',desc:'Arrive before 8:30 AM feeding time with private return transfer.',time:'8:00 AM – 11:30 AM',kindLabel:'Direct add-on',price:'US$64',priceUnit:'2 travellers',in:1},
        {id:'cd-dine',ic:'fork',img:'pool-tea-bowls.jpg',name:'Private courtyard Sichuan tasting dinner',desc:'Balanced spice levels tailored to your preference in a quiet alley.',time:'6:30 PM – 8:30 PM',kindLabel:'Dining',price:'US$68',priceUnit:'2 travellers'}
      ]},
      {title:'Day 6 · Dujiangyan UNESCO day trip',dateTxt:'Sat, May 15',stops:[
        {id:'cd-djy',ic:'pin',img:'pool-stone-bridge.jpg',name:'Dujiangyan Ancient Irrigation System',desc:'40-minute intercity train from Chengdu with easy flat riverside walks.',time:'9:30 AM – 3:30 PM',kindLabel:'Day trip',price:'US$76',priceUnit:'2 travellers'}
      ]},
      {title:'Day 7 · Morning lane walk & departure',dateTxt:'Sun, May 16',stops:[
        {id:'cd-out',move:1,ic:'car',name:'Check out & airport transfer · Chengdu (TFU)',time:'11:30 AM · 55 min private car',kindLabel:'Transfer',price:'US$48',priceUnit:'Per vehicle'}
      ]}
    ],
    products:{
      pkgNote:'Book individual stops below or ask verified local suppliers in Xi’an and Chengdu for one combined rail + stay quote.',
      items:[
        {img:'pool-brick-roofs.jpg',name:'Terracotta Warriors historian guide',desc:'Private English historian with timed ticket booking and car transfer',price:'US$45',unit:'per person'},
        {img:'pool-terrace-green.jpg',name:'Giant Panda Base early access',desc:'Morning private transfer arriving before 8:30 AM feeding hour',price:'US$32',unit:'per person'},
        {img:'pool-stone-bridge.jpg',name:'Dujiangyan UNESCO day trip',desc:'40-minute rail transfer plus quiet old town lunch',price:'US$38',unit:'per person'}
      ]
    },
    suppliers:[
      {k:'wh',av:'XC',name:'Silk Road & Bashu Journeys',base:'Based in Xi’an & Chengdu · English, Chinese',why:'Specialises in rail-linked Xi’an + Chengdu trips with vetted historian guides.',fits:['Covers Xi’an & Chengdu','Direct rail tickets included','Fits 2 travellers']},
      {k:'jh',av:'CD',name:'Chengdu Slow Craft Travel',base:'Based in Chengdu · English, Chinese, French',why:'Known for unhurried panda mornings, courtyard teas and back-lane dining.',fits:['Private driver & guide','Free custom quote']}
    ],
    money:{
      total:'US$1,240–1,480',
      bsub:'Estimate for 2 travellers · 6 nights + rail · flights not included',
      budgetHead:'Estimate for 2 travellers · nothing is charged yet',
      budgetSub:'Includes 6 hotel nights in Xi’an & Chengdu and direct rail estimate',
      bar:[690,260,210,160],
      rows:[
        {k:'Stay',s:'6 nights × 1 room (Xi’an 3N · Chengdu 3N)',v:'US$690'},
        {k:'Tickets and experiences',s:'For 2 travellers',v:'US$260'},
        {k:'Food',s:'Estimated local meals',v:'US$210'},
        {k:'High-speed rail & local transfers',s:'Xi’an → Chengdu + station transfers',v:'US$160'}
      ],
      cta:'Request quotes'
    }
  });
  mountNightsBar(true);
  chat.innerHTML=`
<p class="msg-user">Xi’an and Chengdu for 7 days, 2 adults.</p>
<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
<p class="lead">Built 7 days in Xi’an and Chengdu — 3 nights each, with a direct Day 4 train.</p>
<p>Adjust nights per city at the top anytime without redoing the unchanged city.</p>${copyRow()}
</div></div>`;
}

// [5] 商务看展 / 商旅混合（广州广交会一期全 4 天完整渲染 + 商务酒店图）
function renderB03Biz(){
  hideBaseNoise();
  B03_STATE.brief.purpose='Business';
  B03_STATE.brief.dest='Guangzhou (Pazhou)';
  B03_STATE.brief.dates='Apr 15–18 · 4 days';
  B03_STATE.brief.datesSource='data';
  B03_STATE.brief.adults=3;B03_STATE.brief.children=0;
  B03_STATE.brief.pax='3 adults';
  B03_STATE.brief.rooms='3 single rooms';
  B03_STATE.brief.invoice='Acme Imports GmbH';
  applySemanticTrip({
    title:'4 days · Canton Fair Phase 1',
    segPlace:'Guangzhou (Pazhou)',
    segDates:'Apr 15–18 · 4 days',
    segPax:'3 adults',
    lead:'Stay near Pazhou with a 7-seat MPV and bilingual interpreter. Workdays stay clear of sightseeing.',
    facts:'Canton Fair Phase 1 · 3 adults · 3 single rooms · Business MPV & interpreter',
    imgs:['pool-room-forest.jpg','pool-room-wood.jpg','pool-tea-bowls.jpg'],
    daysSub:'4 days · Beijing Time',
    mapLbls:['Baiyun (CAN)','Pazhou · 3N','Canton Fair'],
    travCount:'3 adults · 3 rooms',
    travDates:'Apr 15–18, 2027 · 4 days 3 nights',
    cityHead:'Guangzhou (Pazhou)',
    cityDates:'Apr 15–18 · 3 nights',
    dayTabs:[{wk:'Thu',dt:'15'},{wk:'Fri',dt:'16'},{wk:'Sat',dt:'17'},{wk:'Sun',dt:'18'}],
    days:[
      {title:'Day 1 · Arrival & Pazhou check-in',dateTxt:'Thu, Apr 15',biz:true,stops:[
        {id:'gz-mpv1',move:1,ic:'car',name:'7-seat Business MPV · Baiyun (CAN) pickup',time:'2:30 PM · 50 min direct to Pazhou',kindLabel:'Business transfer',price:'US$85',priceUnit:'Per vehicle',in:1},
        {id:'gz-htl',hotel:1,ic:'bed',img:'pool-room-forest.jpg',name:'Check in · Pazhou Executive River Hotel',hotelDates:'Apr 15–18 · 3 nights',hotelRoom:'3 single quiet rooms · 8 min to Hall A',hotelBadge:'3 nights · 3 rooms',hotelPolicy:'Corporate e-receipt available · Free cancel 5 days prior',price:'US$1,170',priceUnit:'3 rooms × 3 nights',in:1,pax:3,nights:3}
      ]},
      {title:'Day 2 · Canton Fair · Hall A–C',dateTxt:'Fri, Apr 16',biz:true,stops:[
        {id:'gz-expo1',move:1,ic:'clock',name:'Canton Fair Complex · Hall A–C meetings',desc:'Fixed trade fair slot · Workday kept clear of sightseeing.',time:'9:00 AM – 5:30 PM',kindLabel:'Fixed event',noChev:1},
        {id:'gz-int1',move:1,ic:'user',name:'English–Chinese trade interpreter (full day)',desc:'On-site booth negotiation & factory follow-up notes.',time:'9:00 AM – 6:00 PM',kindLabel:'Day service',price:'US$140',priceUnit:'Per day',in:1}
      ]},
      {title:'Day 3 · Supplier booths & dinner',dateTxt:'Sat, Apr 17',biz:true,stops:[
        {id:'gz-mpv3',move:1,ic:'car',name:'Full-day 7-seat MPV + bilingual driver',time:'8:30 AM – 9:00 PM · Pazhou & client visits',kindLabel:'Business vehicle',price:'US$180',priceUnit:'Per vehicle · day',in:1},
        {id:'gz-din',ic:'fork',img:'pool-tea-bowls.jpg',name:'Quiet Cantonese client dinner by Pearl River',desc:'Private dining room near Zhujiang New Town with company invoice support.',time:'7:00 PM – 9:00 PM',kindLabel:'Dining',price:'US$165',priceUnit:'3 adults est.'}
      ]},
      {title:'Day 4 · Morning wrap-up & Baiyun departure',dateTxt:'Sun, Apr 18',biz:true,stops:[
        {id:'gz-expo3',move:1,ic:'clock',name:'Canton Fair Complex · Final sample pickup',desc:'Short morning venue visit before hotel checkout.',time:'9:30 AM – 12:00 PM',kindLabel:'Fixed event',noChev:1},
        {id:'gz-mpv4',move:1,ic:'car',name:'7-seat Business MPV · Baiyun (CAN) drop-off',time:'2:00 PM · 50 min direct from Pazhou',kindLabel:'Business transfer',price:'US$85',priceUnit:'Per vehicle',in:1}
      ]}
    ],
    products:{
      pkgNote:'Trade fair packages are quoted directly by verified Guangzhou business suppliers below with corporate receipts.',
      items:[
        {img:'pool-room-forest.jpg',name:'7-seat Business MPV (full day)',desc:'Dedicated driver for Pazhou shuttles and evening client dinners',price:'US$180',unit:'per vehicle · day'},
        {img:'pool-tea-bowls.jpg',name:'English–Chinese trade interpreter',desc:'Experienced in electronics, machinery and factory sourcing',price:'US$140',unit:'per day'}
      ]
    },
    suppliers:[
      {k:'wh',av:'GZ',name:'Guangzhou Trade & MICE Travel',base:'Based in Guangzhou · English, Chinese, German',why:'Dedicated Pazhou hotel allocations, 7-seat MPV fleet and trade fair interpreters.',fits:['Pazhou hotel + 3 single rooms','Business MPV & interpreter','Corporate e-receipt']},
      {k:'jh',av:'PR',name:'Pearl River Executive Mobility',base:'Based in Guangzhou · English, Chinese',why:'Reliable airport pickups, factory visits and bilingual sourcing support.',fits:['Zero sightseeing on workdays','Free custom quote']}
    ],
    money:{
      total:'US$1,825–2,160',
      bsub:'Estimate for 3 adults (3 single rooms) · flights not included',
      budgetHead:'Estimate for 3 adults · 3 single rooms · nothing charged yet',
      budgetSub:'Calculated for 3 separate rooms during Canton Fair Phase 1',
      bar:[1170,280,350,165],
      rows:[
        {k:'Stay',s:'3 nights × 3 single rooms near Pazhou',v:'US$1,170'},
        {k:'Business interpreter',s:'2 full fair days',v:'US$280'},
        {k:'7-seat Business MPV',s:'Airport transfers + fair shuttle day',v:'US$350'},
        {k:'Client dinners & meals',s:'Estimated for 3 adults',v:'US$165'}
      ],
      cta:'Request quotes'
    }
  });
  chat.innerHTML=`
<p class="msg-user">Canton Fair Phase 1 in April, 3 colleagues near Pazhou. Need a 7-seat MPV, English-Chinese interpreter and 3 single rooms.</p>
<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
<p class="lead">Built a 4-day trade fair schedule around Pazhou Complex for 3 colleagues (3 separate rooms) with a 7-seat MPV and interpreter.</p>
<ul class="facts"><li>${ic('i-clock','ic ic-18')}<span>Dates from Canton Fair official calendar: Apr 15–18</span></li><li>${ic('i-car','ic ic-18')}<span>Business days stay free of daytime sightseeing — no tour guide added automatically</span></li></ul>
<p class="cite">Need two hotels in Guangzhou? Add a split-stay note when requesting quotes.</p>${copyRow()}
</div></div>`;
}

// [6] ≥7 人多人大团（云南 18 人团全 8 天 8 页签完整渲染 · 停乘散客总价）
function renderB03BigGroup(){
  hideBaseNoise();
  B03_STATE.brief.dest='Kunming · Dali · Lijiang';
  B03_STATE.brief.dates='Oct 12–19 · 8 days';
  B03_STATE.brief.adults=18;B03_STATE.brief.children=0;
  B03_STATE.brief.pax='18 travellers';
  applySemanticTrip({
    title:'8 days · Yunnan cultural tour (18 guests)',
    segPlace:'Kunming · Dali · Lijiang',
    segDates:'Oct 12–19 · 8 days',
    segPax:'18 travellers',
    lead:'8-day leisure cultural itinerary for 18 guests with coach-capable verified suppliers and a French-speaking guide.',
    facts:'18 travellers · 3 cities · Private coach & French-speaking guide',
    imgs:['pool-terrace-sunset.jpg','pool-village-reflect3.jpg','pool-stone-bridge.jpg'],
    daysSub:'8 days · Beijing Time',
    mapLbls:['Kunming (KMG)','Dali · 3N','Lijiang · 4N'],
    travCount:'18 travellers · Group',
    travDates:'Oct 12–19, 2027 · 8 days 7 nights',
    cityHead:'Kunming · Dali · Lijiang',
    cityDates:'Oct 12–19 · 7 nights',
    dayTabs:[{wk:'Tue',dt:'12'},{wk:'Wed',dt:'13'},{wk:'Thu',dt:'14'},{wk:'Fri',dt:'15'},{wk:'Sat',dt:'16'},{wk:'Sun',dt:'17'},{wk:'Mon',dt:'18'},{wk:'Tue',dt:'19'}],
    days:[
      {title:'Day 1 · Arrive in Kunming & Green Lake',dateTxt:'Tue, Oct 12',stops:[
        {id:'yn-bus',move:1,ic:'car',name:'Private 35-seat coach + French-speaking guide',time:'2:00 PM · Kunming (KMG) arrival greeting',kindLabel:'Group coach',price:'Group quote',noChev:1},
        {id:'yn-htl1',hotel:1,ic:'bed',img:'pool-room-wood.jpg',name:'Check in · Kunming Heritage Courtyard Hotel',hotelDates:'Oct 12–13 · 1 night',hotelRoom:'9 twin/double rooms · Group room block',hotelBadge:'1 night · 9 rooms',hotelPolicy:'Included in group quote proposal',price:'Group quote',priceUnit:'18 guests',in:1,pax:18,nights:1}
      ]},
      {title:'Day 2 · High-speed rail to Dali & Old Town',dateTxt:'Wed, Oct 13',stops:[
        {id:'yn-hsr',move:1,ic:'train',name:'Group rail transfer · Kunming to Dali',time:'9:30 AM – 11:35 AM · 2h 05m direct',kindLabel:'Group rail',price:'Group quote',noChev:1},
        {id:'yn-htl2',hotel:1,ic:'bed',img:'pool-pond-house.jpg',name:'Check in · Dali Lakeside Boutique Hotel',hotelDates:'Oct 13–15 · 2 nights',hotelRoom:'9 rooms · Quiet courtyard wing',hotelBadge:'2 nights · 9 rooms',hotelPolicy:'Included in group quote proposal',price:'Group quote',priceUnit:'18 guests',in:1,pax:18,nights:2}
      ]},
      {title:'Day 3 · Dali Erhai Lake & Xizhou Bai town',dateTxt:'Thu, Oct 14',stops:[
        {id:'yn-erhai',ic:'pin',img:'pool-village-reflect3.jpg',name:'Erhai Lake promenade & Xizhou courtyard',desc:'Unhurried Bai architecture walk with private French commentary.',time:'9:30 AM – 4:00 PM',kindLabel:'Cultural stop',price:'Group quote',priceUnit:'18 guests'}
      ]},
      {title:'Day 4 · Shaxi Tea-Horse Road & coach to Lijiang',dateTxt:'Fri, Oct 15',stops:[
        {id:'yn-shaxi',ic:'pin',img:'pool-stone-bridge.jpg',name:'Shaxi Ancient Town & courtyard tea',desc:'Quiet local tea tasting reserved for your private group en route to Lijiang.',time:'10:00 AM – 2:30 PM',kindLabel:'Experience',price:'Group quote',priceUnit:'18 guests'},
        {id:'yn-htl3',hotel:1,ic:'bed',img:'pool-tea-village.jpg',name:'Check in · Lijiang Baisha Garden Resort',hotelDates:'Oct 15–19 · 4 nights',hotelRoom:'9 mountain-view rooms · Group block',hotelBadge:'4 nights · 9 rooms',hotelPolicy:'Included in group quote proposal',price:'Group quote',priceUnit:'18 guests',in:1,pax:18,nights:4}
      ]},
      {title:'Day 5 · Baisha Village & Naxi embroidery',dateTxt:'Sat, Oct 16',stops:[
        {id:'yn-baisha',ic:'pin',img:'pool-tea-village.jpg',name:'Baisha murals & artisan studio visit',desc:'Unhurried village walk facing Jade Dragon Snow Mountain.',time:'9:30 AM – 3:30 PM',kindLabel:'Cultural stop',price:'Group quote',priceUnit:'18 guests'}
      ]},
      {title:'Day 6 · Spruce Meadow cableway & Blue Moon Valley',dateTxt:'Sun, Oct 17',stops:[
        {id:'yn-snow',ic:'pin',img:'pool-terrace-sunset.jpg',name:'Spruce Meadow easy cableway loop',desc:'Moderate elevation viewpoint chosen for comfortable group pacing.',time:'9:00 AM – 4:00 PM',kindLabel:'Nature',price:'Group quote',priceUnit:'18 guests'}
      ]},
      {title:'Day 7 · Shuhe Old Town & farewell dinner',dateTxt:'Mon, Oct 18',stops:[
        {id:'yn-shuhe',ic:'fork',img:'pool-tea-bowls.jpg',name:'Shuhe riverside lanes & Naxi farewell banquet',desc:'Private courtyard dining arranged for 18 guests.',time:'2:00 PM – 8:00 PM',kindLabel:'Dining',price:'Group quote',priceUnit:'18 guests'}
      ]},
      {title:'Day 8 · Lijiang departure coach transfer',dateTxt:'Tue, Oct 19',stops:[
        {id:'yn-out',move:1,ic:'car',name:'Private 35-seat coach · Lijiang (LJG) airport transfer',time:'10:00 AM · Coordinated group check-in',kindLabel:'Group coach',price:'Group quote',noChev:1}
      ]}
    ],
    products:{
      pkgNote:'Groups of 7+ guests use custom quotes instead of single-item totals. Request one group quote below.',
      items:[
        {img:'pool-village-reflect3.jpg',name:'Private 35-seat touring coach',desc:'Licensed mountain-route driver covering Kunming, Dali and Lijiang',price:'Group quote',unit:'for 18 guests'},
        {img:'pool-stone-bridge.jpg',name:'Licensed French-speaking cultural guide',desc:'Full 8-day heritage commentary across Yunnan',price:'Group quote',unit:'8 days'}
      ]
    },
    suppliers:[
      {k:'wh',av:'YN',name:'Yunnan Cultural Group Travel',base:'Based in Kunming & Lijiang · 15–35 guest coaches · French, English',why:'Specialises in European cultural groups with zero shopping stops.',fits:['Verified for 18+ guests','Licensed coach & French guide','Group room blocks']},
      {k:'jh',av:'CH',name:'China Heritage Agency Partner',base:'Multi-city Yunnan coverage · Agency invoicing',why:'Built for overseas travel agencies needing flexible group quotes.',fits:['Supports 18–35 guests','Free custom group quote']}
    ],
    money:{
      total:'Group quote',
      bsub:'7+ travellers (18 guests) · retail single-item totals hidden',
      budgetHead:'Group quote · 18 travellers',
      budgetSub:'Retail single-item totals hidden for 7+ travellers — request one group quote below',
      bar:[],
      rows:[],
      cta:'Request group quotes'
    }
  });
  $('#s-top')?.insertAdjacentHTML('afterbegin',`<div class="b03-bar"><div class="b03-bar-l is-info">${ic('i-user','ic ic-18')}<span><strong>Group quote mode (18 guests).</strong> Matched coach-capable suppliers and French guides.</span></div><button type="button" class="btn btn--m btn--brand-soft" id="b03-grp-q">Request group quotes</button></div>`);
  $('#b03-grp-q')?.addEventListener('click',()=>{if(window.DVTRIP)window.DVTRIP.requestQuotes(['wh','jh'])});
  chat.innerHTML=`
<p class="msg-user">We are a European travel agency organizing an 8-day Yunnan cultural tour in October for 18 guests. Need a private coach and French-speaking guide.</p>
<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
<p class="lead">Built an 8-day cultural itinerary for 18 guests — keeping full heritage pacing and switching directly to group quote mode.</p>
<ul class="facts"><li>${ic('i-user','ic ic-18')}<span>Filtered for suppliers handling 18+ guests with private coach and French guide availability</span></li><li>${ic('i-car','ic ic-18')}<span>Retail single-item totals hidden — submit one group quote request for hotels, coach and guide together</span></li></ul>${copyRow()}
</div></div>`;
}

// [7] S07 / A7 / D07 · 极简单附件续传与三道护栏（0 字纯传复用普通 2 选 1 胶囊，绝无独立确认卡；含非旅游文件拒收与 90 天过期置灰演示）
function renderB03Attach(){
  hideBaseNoise();
  if(scroll)scroll.scrollTop=0;
  const st=(window.DVTRIP&&window.DVTRIP.S&&window.DVTRIP.S.start)||new Date(2027,0,13);
  const arrDay=window.DV?DV.md(st):'Jan 13';
  const prevDay=window.DV?DV.md(DV.addDays(st,-1)):'Jan 12';
  chat.innerHTML=`
<div class="b03-subtabs" id="b03-att-tabs" data-demo-only="1">
  <button type="button" class="chip chip--s is-on" data-attv="flight">0-word PDF (2-choice)</button>
  <button type="button" class="chip chip--s" data-attv="non-travel">Non-travel PDF</button>
  <button type="button" class="chip chip--s" data-attv="expired">90-day expired</button>
</div>
<div id="b03-att-stage"></div>`;
  const stage=$('#b03-att-stage');
  let choiceDone=false;

  const showView=mode=>{
    choiceDone=false;
    $$('#b03-att-tabs .chip').forEach(b=>b.classList.toggle('is-on',b.dataset.attv===mode));
    if(mode==='non-travel'){
      stage.innerHTML=`
<div class="msg-user"><span class="b03-msg-file">${ic('i-clip','ic ic-16')}<strong>Vendor_NDA_2027.pdf</strong><span class="num">2.1 MB</span></span></div>
<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
<p class="lead">No travel details found in this file — try an itinerary or booking, or type your plan.</p>
<p>Your current itinerary and locked bookings stay untouched.</p>${copyRow()}
</div></div>`;
      return;
    }
    if(mode==='expired'){
      stage.innerHTML=`
<div class="msg-user"><span class="b03-msg-file is-expired">${ic('i-file','ic ic-16')}<strong>AirFrance_AF116_Confirmation.pdf</strong><span>Original file expired (kept 90 days)</span></span></div>
<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
<p class="lead">Your extracted flight details stay in Trip information and Day 1 (external booking lock). Re-upload the PDF if you need to inspect other pages.</p>${copyRow()}
</div></div>`;
      return;
    }
    stage.innerHTML=`
<div class="msg-user"><button type="button" class="b03-msg-file" id="b03-dl-orig">${ic('i-clip','ic ic-16')}<strong>AirFrance_AF116_Confirmation.pdf</strong><span class="num">1.4 MB</span></button></div>
<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
<p class="lead">I read your flight confirmation (AF116 landing Shanghai PVG on ${esc(arrDay)} at 00:30 local). Passport details (****8291) were masked while keeping your flight number and arrival time — nothing on your itinerary has changed yet.</p>
<div class="chips" id="b03-att-chips">
  <button type="button" class="chip" id="b03-att-apply1">Update trip with this file</button>
  <button type="button" class="chip" id="b03-att-ans1">Just answer based on it</button>
</div>
<div id="b03-att-redeye" class="b03-att-redeye" hidden></div>${copyRow()}
</div></div>`;

    $('#b03-dl-orig',stage)?.addEventListener('click',()=>toast('Downloading AirFrance_AF116_Confirmation.pdf (available for 90 days)'));
    const foldChips=label=>{
      if(choiceDone)return;
      choiceDone=true;
      const box=$('#b03-att-chips',stage);
      if(box)box.outerHTML=`<div class="b03-chips-muted">${ic('i-check')}<span>${esc(label)}</span></div>`;
    };
    $('#b03-att-apply1',stage)?.addEventListener('click',()=>{
      foldChips('Updated trip · External flight locked on Day 1');
      const d1=$('.daypanel[data-panel="1"] .stops');
      if(d1&&!$('#b03-ext-flt')&&window.DVTRIP&&window.DVTRIP.renderStopCard){
        const cardHtml=window.DVTRIP.renderStopCard({
          id:'extflt',domId:'b03-ext-flt',move:1,ic:'file',
          name:'External flight: AF116 lands Shanghai (PVG)',
          time:`${arrDay} · 00:30 local`,kindLabel:'External · editable',
          metaExtraHtml:`<span class="stop-lock">${ic('i-lock')}<span>Not in DVGO total</span></span>`,
          endHtml:'<button type="button" class="u" id="b03-rm-ext">Remove</button>',
          noChev:1
        });
        d1.insertAdjacentHTML('afterbegin',cardHtml);
        if(window.DVTRIP.syncDayCount)window.DVTRIP.syncDayCount(1);
        $('#b03-rm-ext')?.addEventListener('click',()=>{$('#b03-ext-flt')?.remove();if(window.DVTRIP?.syncDayCount)window.DVTRIP.syncDayCount(1);toast('Removed external flight · Review airport pickup & quotes')});
      }
      const fltEl=$('#b03-ext-flt');
      if(fltEl){fltEl.scrollIntoView({behavior:'instant',block:'center'});fltEl.classList.add('is-flash');setTimeout(()=>fltEl.classList.remove('is-flash'),1800)}
      const re=$('#b03-att-redeye',stage);
      if(re){
        re.hidden=false;
        re.innerHTML=`<div class="clarify-card"><p><b>Landing in Shanghai (PVG) at 00:30 — book a ${esc(prevDay)} night near PVG for immediate check-in?</b></p><p class="sub">Standard check-in starts at 14:00, or drop luggage before your morning train to Wuyuan.</p><div class="clarify-acts"><button type="button" class="btn btn--s btn--brand-soft" id="b03-att-early">Add Shanghai ${esc(prevDay)} night</button><button type="button" class="btn btn--s btn--line" id="b03-att-bag">Drop luggage only</button></div></div>`;
        $('#b03-att-early',re)?.addEventListener('click',()=>toast(`Added ${prevDay} pre-arrival hotel night`,{undo:()=>toast(`Removed ${prevDay} pre-arrival night`)}));
        $('#b03-att-bag',re)?.addEventListener('click',()=>toast(`Kept ${arrDay} check-in · Noted morning luggage drop`));
      }
      toast('Updated trip with AF116 flight lock');
    });
    $('#b03-att-ans1',stage)?.addEventListener('click',()=>{
      foldChips('Answering from file only · Itinerary unchanged');
      stage.insertAdjacentHTML('beforeend',`<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body"><p class="lead">Got it — your itinerary stays untouched. AF116 arrives at Pudong Terminal 2 at 00:30, so allow about 70 minutes for immigration and taxi transfer into downtown Shanghai.</p>${copyRow()}</div></div>`);
      chat.scrollTop=chat.scrollHeight;
    });
  };
  $$('#b03-att-tabs .chip').forEach(b=>b.onclick=()=>showView(b.dataset.attv));
  showView('flight');

  // S05: Skipping the 2-choice chips by typing directly folds them to read-only history and follows the new prompt
  const handleSkipAttach=e=>{
    if(choiceDone)return;
    const txt=(ask?.value||'').trim();if(!txt)return;
    e.stopImmediatePropagation();e.preventDefault();
    ask.value='';
    choiceDone=true;
    const box=$('#b03-att-chips',stage);
    if(box)box.outerHTML=`<div class="b03-chips-muted">${ic('i-check')}<span>Skipped · Followed your next message</span></div>`;
    stage.insertAdjacentHTML('beforeend',`<p class="msg-user">${esc(txt)}</p><div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body"><p class="lead">Got it — handling your new request while keeping your locked stops intact.</p>${copyRow()}</div></div>`);
    chat.scrollTop=chat.scrollHeight;
  };
  $('#send')?.addEventListener('click',handleSkipAttach,true);
  ask?.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing)handleSkipAttach(e)},true);
}

// [7b] S26 / A11 / D06 / D09 · 右侧抽屉上下文绑定胶囊 + 酒店诚实对比（零假属性）+ 换店刷新防脏 ID + 跨天正文自动解绑
function renderB03ContextBinding(){
  hideBaseNoise();
  if(scroll)scroll.scrollTop=0;
  let curStay='Lakeside Guesthouse';
  const stayRange=B03_STATE.brief.dates.split(' · ')[0]||'Jan 13–15';
  const openStayDrawer=(stayName,subTxt)=>{
    $('#b03-ctx-drawer')?.remove();
    const d=document.createElement('aside');
    d.id='b03-ctx-drawer';d.className='layer b04-drawer b03-ctx-drawer';d.setAttribute('role','dialog');d.setAttribute('aria-modal','false');d.setAttribute('aria-label',stayName);
    const headHtml=(window.DV&&DV.ui&&DV.ui.drawerHead)
      ?DV.ui.drawerHead({title:stayName,sub:subTxt,closeAttr:'id="b03-cd-close"',expandId:'b03-cd-exp',expandAttr:'',extraHtml:`<button type="button" class="btn btn--s btn--brand-soft b03-drawer-chat-btn" id="b03-cd-chat">Edit in chat</button>`})
      :`<header class="dv-drawer-head b04-drawer-head"><div class="dv-drawer-ctrls"><button type="button" class="detail-win-btn" id="b03-cd-close" aria-label="Close">${ic('i-x','ic ic-18')}</button></div><div class="dv-drawer-title"><h2>${esc(stayName)}</h2><p class="dv-drawer-sub">${esc(subTxt)}</p></div><button type="button" class="btn btn--s btn--brand-soft b03-drawer-chat-btn" id="b03-cd-chat">Edit in chat</button></header>`;
    const isTunxi=stayName.includes('Tunxi');
    const heroImg=isTunxi?'pool-room-wood.jpg':'pool-pond-house.jpg';
    const priceStr=isTunxi?'US$196':'US$172';
    d.innerHTML=`${headHtml}<div class="b04-drawer-body"><div class="b03-drawer-hero"><img src="img/${heroImg}" alt="${esc(stayName)}"></div><div class="b03-drawer-meta"><strong class="num" data-usd-orig="${priceStr}">${esc(B03_STATE.currency==='CNY'?fmtPriceText(priceStr,'CNY'):priceStr)}</strong><span>${isTunxi?'2 nights · 1 twin room · Breakfast included':'2 nights · Courtyard room'}</span></div><div class="b03-cmp-card"><strong>${esc(stayName)}</strong><div class="b03-cmp-list"><div class="b03-cmp-row is-pro">${ic('i-check')}<span>${isTunxi?'Confirmed elevator &amp; breakfast for two · Easy taxi access':'3-min walk to old town riverside · Quiet lane setting'}</span></div><div class="b03-cmp-row is-con">${ic('i-info')}<span>${isTunxi?'About 45 min drive from terraced villages':'Elevator and breakfast not listed on product page — confirm via quote'}</span></div></div></div><div class="b03-fallback-acts" style="margin-top:16px"><button type="button" class="btn btn--s btn--brand-soft" id="b03-cd-swap">${isTunxi?'Keep Tunxi Modern Boutique':'Swap to Tunxi Modern Boutique'}</button><button type="button" class="btn btn--s btn--line" id="b03-cd-close2">Close drawer</button></div></div>`;
    document.body.append(d);
    const closeD=()=>{d.remove();setB03ContextPill('')};
    $('#b03-cd-close',d)?.addEventListener('click',closeD);
    $('#b03-cd-close2',d)?.addEventListener('click',closeD);
    $('#b03-cd-exp',d)?.addEventListener('click',e=>{
      const exp=d.classList.toggle('is-expanded');
      e.currentTarget.setAttribute('aria-pressed',String(exp));
    });
    $('#b03-cd-chat',d)?.addEventListener('click',()=>{
      d.remove();
      if(window.DVTRIP&&DVTRIP.setView)DVTRIP.setView('chat');
      setB03ContextPill('Day 2 stay',curStay);
      ask?.focus();
    });
    $('#b03-cd-swap',d)?.addEventListener('click',()=>{
      if(isTunxi){toast('Tunxi Modern Boutique is already in your trip');return}
      swapToTunxi();
    });
  };

  const swapToTunxi=()=>{
    curStay='Tunxi Modern Boutique';
    setB03ContextPill('Day 2 stay',curStay);
    openStayDrawer(curStay,`${stayRange} · 2 nights · Elevator & breakfast`);
    chat.insertAdjacentHTML('beforeend',`<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">${checkBarHtml(3,3,['Kept Day 1–3 stops untouched','Verified elevator & breakfast tags','Refreshed bound stay to Tunxi Modern Boutique'])}<p class="lead"><span>Updated your Day 2 stay to</span> ${entityBtnHtml('d1-hotel','i-bed','Tunxi Modern Boutique')} <span>and refreshed the drawer and bound tag.</span></p>${copyRow()}</div></div>`);
    chat.scrollTop=chat.scrollHeight;
    toast('Swapped stay & refreshed context binding');
  };

  setB03ContextPill('Day 2 stay',curStay);
  chat.innerHTML=`
<p class="msg-user">Compare these two stays for traveling with my parents — elevator and breakfast?</p>
<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
<p class="lead">Comparing both for light walking with parents:</p>
<div class="b03-cmp-box">
  <div class="b03-cmp-card"><strong>Lakeside Guesthouse (current)</strong><div class="b03-cmp-list">
    <div class="b03-cmp-row is-pro">${ic('i-check')}<span>3-min walk to old town lakeside, quiet lane</span></div>
    <div class="b03-cmp-row is-con">${ic('i-info')}<span>Converted heritage house — elevator and breakfast aren’t listed on the page</span></div>
  </div></div>
  <div class="b03-cmp-card"><strong>Tunxi Modern Boutique</strong><div class="b03-cmp-list">
    <div class="b03-cmp-row is-pro">${ic('i-check')}<span>Confirmed elevator, breakfast for two, easy taxi drop-off</span></div>
    <div class="b03-cmp-row is-con">${ic('i-info')}<span>About 45 min drive from terraced villages</span></div>
  </div></div>
</div>
<p class="b03-cmp-pick"><strong>Direct pick:</strong> Tunxi Modern Boutique is safer with seniors; if you prefer Lakeside, confirm ground-floor rooms and breakfast via quote first.</p>
<div class="chips"><button type="button" class="chip" id="b03-ctx-do-swap">Swap to Tunxi Modern Boutique</button><button type="button" class="chip" id="b03-ctx-cross" data-demo-only="1">Test cross-day unbind (Day 3)</button></div>${copyRow()}
</div></div>`;

  $('#b03-ctx-do-swap',chat)?.addEventListener('click',swapToTunxi);
  const runCrossUnbind=(msg)=>{
    $('#b03-ctx-drawer')?.remove();
    setB03ContextPill('');
    chat.insertAdjacentHTML('beforeend',`<p class="msg-user">${esc(msg)}</p><div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">${checkBarHtml(2,2,['Explicit Day 3 target overrides hotel pill','Auto-unbound Day 2 stay context'])}<p class="lead">Switched focus to Day 3 as requested and cleared the Day 2 stay binding — moved tea tasting to a quieter riverside room.</p>${copyRow()}</div></div>`);
    chat.scrollTop=chat.scrollHeight;
  };
  $('#b03-ctx-cross',chat)?.addEventListener('click',()=>runCrossUnbind('Move Day 3 tea tasting to a quieter room'));
  const onCtxSend=e=>{
    const txt=(ask?.value||'').trim();if(!txt)return;
    e.stopImmediatePropagation();e.preventDefault();ask.value='';
    if(/day\s*[134]|第\s*[134]\s*天|jingdezhen|景德镇|whole trip|整程/i.test(txt)){
      runCrossUnbind(txt);
    }else{
      swapToTunxi();
    }
  };
  $('#send')?.addEventListener('click',onCtxSend,true);
  ask?.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing)onCtxSend(e)},true);
  setTimeout(()=>openStayDrawer(curStay,`${stayRange} · 2 nights`),120);
}

// [7c] B04 v3.0.1 · 规划画布与已购整程解耦（仅顶栏温和只读提示条，绝不覆盖或锁死规划草稿）
function renderB03PkgConflict(){
  hideBaseNoise();
  if(scroll)scroll.scrollTop=0;
  const wrap=$('.wrap',scroll);
  wrap?.insertAdjacentHTML('afterbegin',`<div class="b03-bar" id="b03-pkg-banner" role="status"><div class="b03-bar-l is-info">${ic('i-info','ic ic-18')}<span><strong>You have a paid package covering these dates.</strong> Your planning canvas stays editable for custom quotes.</span></div><a class="btn btn--s btn--line" href="order.html#id=B-204517">View order</a></div>`);
  chat.innerHTML=`
<p class="msg-user">Swap Day 2 hotel to a hillside homestay for my custom quote plan.</p>
<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
<p class="lead">Your planning canvas stays independent and editable — you can swap stays freely, and your paid package summary is automatically attached when you request supplier quotes.</p>${copyRow()}
</div></div>`;
}

// [8] 正常行程过期（绝不冻结只读！仅挂温和改期条 + 禁过去日询价下单 + 演练删行程含已付拦截）
function renderB03Expired(){
  hideBaseNoise();
  if(window.DVTRIP)window.DVTRIP.S.hasPaid=true;
  $('#segdates').textContent='Nov 10–12, 2026';
  const u0=$('#chat .msg-user');
  if(u0)u0.textContent='3 days in Wuyuan in November 2026, just me. I like old villages and want it slow.';
  if($('#tcmeta'))$('#tcmeta').textContent='Nov 10–12, 2026 · 1 traveller';
  if($('#it-trav-dates'))$('#it-trav-dates').textContent='Nov 10–12, 2026 · 3 days 2 nights';
  if($('#it-city-dates'))$('#it-city-dates').textContent='Nov 10–12, 2026 · 2 nights';
  const wrap=$('.wrap',scroll);
  wrap?.insertAdjacentHTML('afterbegin',`<div class="b03-bar" id="b03-exp-bar" role="status"><div class="b03-bar-l">${ic('i-cal','ic ic-18')}<span><strong>Nov 10–12, 2026 has passed.</strong> Update dates to refresh prices and availability.</span></div><div class="b03-bar-acts"><button type="button" class="btn btn--s btn--brand-soft" id="b03-exp-upd">Update dates</button><button type="button" class="btn btn--s btn--line" id="b03-exp-del" data-demo-only="1">Test delete</button></div></div>`);
  const cta=$('#cta');
  if(cta){
    cta.disabled=false;
    cta.className='btn btn--l btn--brand-soft';
    cta.textContent='Update dates first';
    cta.dataset.b09Act='redate';
    cta.onclick=()=>{$('#segdates')?.click()};
  }
  $('#bsub').textContent='Original dates passed · update dates to refresh';
  $('#b03-exp-upd')?.addEventListener('click',()=>$('#segdates')?.click());
  $('#b03-exp-del')?.addEventListener('click',()=>{if(window.DVTRIP)window.DVTRIP.ACTS.del($('#more'))});
}

// [9] 极简「旅行信息」弹窗（B04 v3.0.2：纯 5 字段 + 1 统一备注框，支持从概览「预算」胶囊直达聚焦目标预算框）
function openB03BriefModal(opener,opts={}){
  const b=B03_STATE.brief;
  if(window.DVTRIP&&DVTRIP.S){
    if(DVTRIP.S.budget>0){b.budget=String(DVTRIP.S.budget);b.budgetCur=DVTRIP.S.budgetCur||B03_STATE.currency||'USD'}
    else{b.budget=''}
    if(DVTRIP.S.pax&&b.adults+b.children!==DVTRIP.S.pax){b.adults=Math.max(1,DVTRIP.S.pax-b.children)}
  }
  if(window.DVB09&&DVB09.getState){
    const s9=DVB09.getState();
    if(s9.purpose)b.purpose=s9.purpose;
  }
  const isZh=window.DVLang&&DVLang.lang==='zh';
  const locVal=(v,map)=>isZh?(map[v]||v):v;
  const locDest=locVal(b.dest,{Wuyuan:'婺源','Xi’an · Chengdu':'西安 · 成都','Guangzhou (Pazhou)':'广州（琶洲）','Kunming · Dali · Lijiang':'昆明 · 大理 · 丽江'});
  const locDates=isZh?b.dates.replace(/^Jan (\d+)[–-](\d+) · (\d+) days$/,'1月$1–$2日 · $3 天').replace(/^Dec (\d+)[–-](\d+) · (\d+) days$/,'12月$1–$2日 · $3 天'):b.dates;
  const locMust=locVal(b.mustVisit,{'Huangling terraces':'篁岭梯田'});
  const locAvoid=locVal(b.avoid,{'No shopping stops':'无购物店'});
  let pickedBudCur=b.budgetCur||B03_STATE.currency||'USD';

  const el=DV.openLayer({kind:'modal',label:'Trip information',opener,html:`${DV.X}<h2>Trip information</h2>
<p class="sub">Shared across your itinerary and supplier quotes.</p>
<dl class="b03-brief-form">
  <div class="b03-frow"><dt>Trip purpose</dt><dd><div class="b03-purpose-row" role="group" aria-label="Trip purpose">
    <button type="button" class="chip chip--s" data-purp="Leisure" aria-pressed="${b.purpose==='Leisure'}">Leisure</button>
    <button type="button" class="chip chip--s" data-purp="Business" aria-pressed="${b.purpose==='Business'}">Business / Expo</button>
    <button type="button" class="chip chip--s" data-purp="Mixed" aria-pressed="${b.purpose==='Mixed'}">Business + Leisure</button>
  </div></dd></div>
  <div class="b03-frow"><dt>Destination</dt><dd><input class="input" id="b03-f-dest" value="${esc(locDest)}" placeholder="e.g. Chengdu, Xi’an" aria-label="Destination"></dd></div>
  <div class="b03-frow"><dt>Dates / length</dt><dd><input class="input" id="b03-f-dates" value="${esc(locDates)}" placeholder="Exact dates or days (1–14)" aria-label="Dates"><span class="b03-hint">Up to 14 days · Longer trips go to custom quote</span></dd></div>
  <div class="b03-frow"><dt>Travellers</dt><dd>
    <div class="b03-split-in">
      <label class="b03-num-lbl"><span>Adults (min 1)</span><input class="input num" id="b03-f-adults" type="number" min="1" max="200" value="${b.adults}"></label>
      <label class="b03-num-lbl"><span>Children (0–17)</span><input class="input num" id="b03-f-children" type="number" min="0" max="199" value="${b.children}"></label>
    </div>
    <span class="b03-hint" id="b03-pax-hint">7+ guests switch to group quotes (max 200)</span>
    <span class="b03-err" id="b03-pax-err" role="alert" hidden></span>
  </dd></div>
  <div class="b03-frow"><dt>Target budget</dt><dd><div class="b03-bud-row"><input class="input num" id="b03-f-bud" value="${esc(b.budget)}" placeholder="${pickedBudCur==='CNY'?'e.g. 10,000':'e.g. 1,500'}" aria-label="Target budget"><div class="seg-pill num" role="group" aria-label="Budget currency" id="b03-f-budcur"><button type="button" data-bcur="USD" aria-pressed="${pickedBudCur==='USD'}">USD</button><button type="button" data-bcur="CNY" aria-pressed="${pickedBudCur==='CNY'}">CNY</button></div></div></dd></div>
  <div class="b03-frow"><dt>Special requests</dt><dd><textarea class="ta" id="b03-f-notes" maxlength="500" rows="3" placeholder="Allergies, wheelchair access, pace, must-visits or hard exclusions (up to 500 chars)" aria-label="Special requests">${esc([locMust,locAvoid,b.access,b.invoice].filter(Boolean).join(' · '))}</textarea></dd></div>
</dl>
<div class="layer-foot" id="b03-brief-foot"><button type="button" class="btn btn--m btn--line" id="b03-brief-cancel">Cancel</button><button type="button" class="btn btn--m btn--brand" id="b03-brief-apply" disabled>Save changes</button></div>`});

  let pickedPurpose=b.purpose;
  const footEl=$('#b03-brief-foot',el);
  const snapForm=()=>JSON.stringify({
    purpose:pickedPurpose,budCur:pickedBudCur,
    dest:$('#b03-f-dest',el).value,dates:$('#b03-f-dates',el).value,
    adults:$('#b03-f-adults',el).value,children:$('#b03-f-children',el).value,
    bud:$('#b03-f-bud',el).value,notes:$('#b03-f-notes',el).value
  });
  const initSnap=snapForm();
  let dirtyGuardShown=false;
  const isDirty=()=>snapForm()!==initSnap;
  const restoreNormalFoot=()=>{
    if(!dirtyGuardShown)return;
    dirtyGuardShown=false;
    footEl.innerHTML=`<button type="button" class="btn btn--m btn--line" id="b03-brief-cancel">Cancel</button><button type="button" class="btn btn--m btn--brand" id="b03-brief-apply"${isDirty()?'':' disabled'}>Save changes</button>`;
    wireFootButtons();
  };
  const syncDirty=()=>{
    if(dirtyGuardShown)restoreNormalFoot();
    const ab=$('#b03-brief-apply',el);
    if(ab)ab.disabled=!isDirty();
  };
  const tryCloseModal=()=>{
    if(!isDirty()){DV.closeLayer();return}
    if(dirtyGuardShown)return;
    dirtyGuardShown=true;
    footEl.innerHTML=`<div class="b03-dirty-foot"><span class="b03-dirty-msg">Unsaved changes</span><div class="b03-dirty-acts"><button type="button" class="btn btn--m btn--line" id="b03-dirty-keep">Keep editing</button><button type="button" class="btn btn--m btn--danger" id="b03-dirty-discard">Discard &amp; close</button></div></div>`;
    $('#b03-dirty-keep',footEl).onclick=()=>{restoreNormalFoot()};
    $('#b03-dirty-discard',footEl).onclick=()=>{dirtyGuardShown=false;DV.closeLayer()};
    $('#b03-dirty-keep',footEl).focus();
  };

  // Intercept close button, scrim & Esc for inline footer dirty guard (zero 2nd nested modal)
  const xBtn=$('.layer-x',el);
  if(xBtn){xBtn.removeAttribute('data-close');xBtn.onclick=e=>{e.stopPropagation();tryCloseModal()}}
  const scrim=el.previousElementSibling;
  if(scrim&&scrim.classList.contains('scrim')){scrim.onclick=e=>{e.stopPropagation();tryCloseModal()}}
  const onEscDirty=e=>{
    if(!el.isConnected){document.removeEventListener('keydown',onEscDirty,true);return}
    if(e.key==='Escape'&&DV.layer&&DV.layer.el===el&&isDirty()){
      e.stopImmediatePropagation();e.preventDefault();tryCloseModal();
    }
  };
  document.addEventListener('keydown',onEscDirty,true);

  $$('[data-purp]',el).forEach(btn=>btn.onclick=()=>{
    pickedPurpose=btn.dataset.purp;
    $$('[data-purp]',el).forEach(x=>x.setAttribute('aria-pressed',String(x===btn)));
    syncDirty();
  });
  $$('[data-bcur]',el).forEach(btn=>btn.onclick=()=>{
    pickedBudCur=btn.dataset.bcur;
    $$('[data-bcur]',el).forEach(x=>x.setAttribute('aria-pressed',String(x===btn)));
    const budIn=$('#b03-f-bud',el);
    if(budIn)budIn.placeholder=pickedBudCur==='CNY'?'e.g. 10,000':'e.g. 1,500';
    syncDirty();
  });
  $$('input,textarea',el).forEach(inp=>inp.addEventListener('input',syncDirty));

  const adultsIn=$('#b03-f-adults',el),childrenIn=$('#b03-f-children',el),paxErr=$('#b03-pax-err',el),paxHint=$('#b03-pax-hint',el);
  const validatePax=()=>{
    const a=parseInt(adultsIn.value,10),c=parseInt(childrenIn.value||'0',10);
    if(Number.isNaN(a)||a<1){paxErr.hidden=false;paxErr.textContent='At least 1 adult is required';return false}
    if(Number.isNaN(c)||c<0){paxErr.hidden=false;paxErr.textContent='Children count cannot be negative';return false}
    const tot=a+c;
    if(tot>200){paxErr.hidden=false;paxErr.textContent='Maximum 200 travellers per trip';return false}
    paxErr.hidden=true;
    paxHint.textContent=tot>=7?`${tot} guests · group quote mode`:'7+ guests switch to group quotes (max 200)';
    return {a,c,tot};
  };
  adultsIn.oninput=()=>{validatePax();syncDirty()};childrenIn.oninput=()=>{validatePax();syncDirty()};validatePax();

  const submitBrief=()=>{
    const pv=validatePax();
    if(!pv){adultsIn.focus();return}
    const prev={...b};
    const nextDest=$('#b03-f-dest',el).value.trim()||b.dest;
    const nextDates=$('#b03-f-dates',el).value.trim()||b.dates;
    const destOrLenChanged=nextDest!==b.dest||nextDates!==b.dates;
    if(B03_STATE.rateLimited&&nextDest!==b.dest){
      toast('Daily AI rebuild limit reached · Save base details without switching city',{info:true});
      return;
    }
    b.purpose=pickedPurpose;
    b.dest=nextDest;
    b.dates=nextDates;
    b.adults=pv.a;b.children=pv.c;
    b.pax=pv.c>0?`${pv.tot} travellers (${pv.a} adults, ${pv.c} children)`:(pv.tot===1?'1 traveller':`${pv.tot} travellers`);
    b.budget=$('#b03-f-bud',el).value.trim();
    b.budgetCur=pickedBudCur;
    b.access=$('#b03-f-notes',el).value.trim();
    if($('#segpax'))$('#segpax').textContent=pv.tot===1?'1 traveller':`${pv.tot} travellers`;
    if($('#segplace'))$('#segplace').textContent=b.dest;
    if(window.DVB09&&typeof DVB09.onBriefSaved==='function'){
      DVB09.onBriefSaved({purpose:b.purpose,adults:pv.a,children:pv.c,budget:b.budget,budgetCur:b.budgetCur,notes:b.access});
    }
    DV.closeLayer();
    retireOldAiUndo();
    if(destOrLenChanged){
      toast('Trip info saved · Rebuilding updated days…');
    }else{
      toast('Trip information updated',{undo:()=>{Object.assign(b,prev);toast('Update undone')}});
    }
  };

  function wireFootButtons(){
    $('#b03-brief-cancel',el)?.addEventListener('click',tryCloseModal);
    $('#b03-brief-apply',el)?.addEventListener('click',submitBrief);
  }
  wireFootButtons();
  if(opts&&opts.focusField==='budget'){
    setTimeout(()=>{const bi=$('#b03-f-bud',el);if(bi){bi.focus();bi.select()}},40);
  }
}

// [10] AI 运行中单航道互斥 + 顶部常驻停止 + 底部打字自动切发送支持纯问答并行 + 单步撤销 + 保留 L3 手改
function renderB03EditLock(){
  hideBaseNoise();
  if(scroll)scroll.scrollTop=0;
  setAiBusy(true);
  const wrap=$('.wrap',scroll);
  wrap?.insertAdjacentHTML('afterbegin',`<div class="b03-bar" id="b03-busy-bar" role="status"><div class="b03-bar-l is-info">${ic('i-clock','ic ic-18')}<span><strong>Updating Day 2…</strong> Editing is paused until finished or stopped.</span></div><div class="b03-bar-acts"><button type="button" class="btn btn--s btn--line" id="b03-sim-stop">Stop</button><button type="button" class="btn btn--s btn--brand-soft" id="b03-sim-done" data-demo-only="1">Finish update</button></div></div>`);
  chat.insertAdjacentHTML('beforeend',`
<p class="msg-user">Make Day 2 lighter and swap the steep hike for tea.</p>
<div class="msg-ai" id="b03-busy-msg"><div class="cat is-thinking"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
<p class="lead">Updating Day 2. Your Day 1 pickup and added dinner stay untouched.</p>
<p class="sub">Quick questions still answer while this runs.</p>
</div></div>`);
  chat.scrollTop=chat.scrollHeight;

  const unlock=(stopped)=>{
    setAiBusy(false);$('#b03-busy-bar')?.remove();
    const bm=$('#b03-busy-msg');
    if(bm){
      $('.cat',bm)?.classList.remove('is-thinking');
      $('.msg-ai-body',bm).innerHTML=stopped
        ? `<p class="lead">Stopped. Your previous itinerary was kept untouched.</p>${copyRow()}`
        : `${checkBarHtml(3,3,['Kept Day 1 paid airport pickup locked','Preserved your manually added dinner','Swapped Day 2 steep hike for quiet tea'],'b03-edit-chk')}<p class="lead">Updated Day 2 to a lighter pace. Kept your edited stops intact and left your Day 1 paid pickup untouched.</p><div class="b03-undo-bar" id="b03-ai-undo-wrap"><div class="b03-undo-l">${ic('i-check')}<span>Last AI change: Day 2 hike replaced with afternoon tea</span></div><button type="button" class="u" id="b03-1step-undo">Undo this change</button></div>${copyRow()}`;
      $('#b03-1step-undo',bm)?.addEventListener('click',e=>{e.currentTarget.replaceWith(Object.assign(document.createElement('span'),{className:'sub',textContent:'Undone'}));$('#b03-edit-chk')?.classList.add('is-undone');toast('Reverted last AI change')});
    }
    toast(stopped?'Stopped · Previous plan restored':'Day 2 updated · Editing unlocked');
  };

  const handleBusySend=e=>{
    if(!B03_STATE.aiBusy)return;
    e.stopImmediatePropagation();
    e.preventDefault();
    const txt=(ask?.value||'').trim();
    if(!txt){unlock(true);return}
    // v3.2 S12: keep input text untouched & show Identifying… (<=5s quick classify)
    const sendBtn=$('#send');
    if(sendBtn){sendBtn.classList.add('is-loading');sendBtn.setAttribute('aria-label','Identifying…');sendBtn.innerHTML='<span class="spin" aria-hidden="true"></span>'}
    setTimeout(()=>{
      if(sendBtn){sendBtn.classList.remove('is-loading');syncBusyComposerBtn()}
      const isPureQa=/\?|？|\b(open|closed|monday|visa|alipay|wechat|esim|12306|how|what|when|does|is|are|can)\b|开不开|闭馆|免签|支付宝|微信|怎么|几点|需要/i.test(txt)
        &&!/\b(change|swap|move|add|remove|replace|make day|rebuild)\b|改成|换成|删掉|加上|重排|调整第/i.test(txt);
      if(isPureQa){
        ask.value='';syncBusyComposerBtn();
        const ans=/forbidden|故宫|monday|周一/i.test(txt)
          ?'The Forbidden City (and most national museums in China) is closed on Mondays except on national holidays. Passport reservations open 7 days ahead.'
          :/visa|免签/i.test(txt)
          ?'China offers 240-hour visa-free transit and bilateral visa-free entries for eligible passports. Entry rules change often — verify with official embassy or NIA notices.'
          :'Checked our China travel knowledge base while your Day 2 update continues smoothly in the background.';
        chat.insertAdjacentHTML('beforeend',`<p class="msg-user">${esc(txt)}</p><div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body"><div class="b03-qa-reply"><strong>Quick answer (Day 2 update still running)</strong><p>${esc(ans)}</p></div>${copyRow()}</div></div>`);
        chat.scrollTop=chat.scrollHeight;
      }else{
        // 拦新改需求，100% 原样保留用户输入文字不清空
        toast('Updating trip — click Stop first (your text is kept)',{info:true});
      }
    },420);
  };

  ask?.addEventListener('input',syncBusyComposerBtn);
  ask?.addEventListener('keydown',e=>{
    if(B03_STATE.aiBusy&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){handleBusySend(e)}
  },true);
  $('#send')?.addEventListener('click',handleBusySend,true);
  $('#b03-sim-stop')?.addEventListener('click',()=>unlock(true));
  $('#b03-sim-done')?.addEventListener('click',()=>unlock(false));
}

// [11] 报价变更顶栏 1 条温和轻提示（B04 v3.0：复杂防误付强拦截归下游询价与结账模块，工作台仅出轻提示引导同步）
function renderB03PayGuard(){
  hideBaseNoise();
  $('#segpax').textContent='2 travellers';$('#segpax').classList.remove('ph0');
  if($('#it-trav-count'))$('#it-trav-count').textContent='2 travellers';
  const firstUserMsg=$('#chat .msg-user');
  if(firstUserMsg&&/just me|一个人/.test(firstUserMsg.textContent||'')){
    firstUserMsg.textContent='3 days in Wuyuan, 2 travellers.';
  }
  const firstLead=$('#first .lead');
  if(firstLead)firstLead.textContent='Updated your 3-day Wuyuan route for 2 travellers. You have an active quote from Wuyuan Hillside Travel — use the banner on the right to sync this change.';
  if($('#total')){$('#total').textContent='US$580–720';$('#total').dataset.usdOrig='US$580–720'}
  if($('#total2')){$('#total2').textContent='US$580–720';$('#total2').dataset.usdOrig='US$580–720'}
  if($('#bsub'))$('#bsub').textContent='Estimate for 2 travellers · transport not included yet';
  B03_STATE.brief.adults=2;B03_STATE.brief.pax='2 travellers';

  const wrap=$('.wrap',scroll);if(!wrap)return;
  const host=document.createElement('div');
  host.id='b03-pg-host';
  host.innerHTML=`<div class="b03-bar" id="b03-sync-bar" role="status">
  <div class="b03-bar-l is-info">${ic('i-alert','ic ic-18')}<span><strong>Key trip details changed.</strong> Sync updates with your quote supplier.</span></div>
  <a class="btn btn--s btn--brand-soft" href="quote.html#id=Q-530914">Sync in quote chat</a>
</div>`;
  wrap.prepend(host);
  if(B03_STATE.currency==='CNY')applyCurrency('CNY');
}

function renderB03QuoteExpired(){renderB03PayGuard()}

// [5b] S05 · 撞展灰区 3 胶囊与直接打字跳过自动消解（广州 4/15 撞广交会）
function renderB03Expo(){
  hideBaseNoise();
  applySemanticTrip({
    title:'4 days in Guangzhou',
    segPlace:'Guangzhou',
    segDates:'Apr 15–18 · 4 days',
    segPax:'2 travellers',
    lead:'Canton Fair Phase 1 runs Apr 15–18, so hotels near Pazhou fill quickly. Pick your trip style on the left or type a change directly.',
    facts:'4 days · 2 travellers · Overlaps Canton Fair Phase 1',
    imgs:['pool-tea-bowls.jpg','pool-room-forest.jpg','pool-street-dusk.jpg'],
    daysSub:'4 days · Beijing Time',
    mapLbls:['Baiyun (CAN)','Guangzhou · 3N','Pazhou'],
    travCount:'2 travellers',
    travDates:'Apr 15–18, 2027 · 4 days 3 nights',
    cityHead:'Guangzhou',
    cityDates:'Apr 15–18 · 3 nights',
    dayTabs:[{wk:'Thu',dt:'15'},{wk:'Fri',dt:'16'},{wk:'Sat',dt:'17'},{wk:'Sun',dt:'18'}],
    days:[
      {title:'Day 1 · Arrive in Guangzhou & Shamian Island',dateTxt:'Thu, Apr 15',stops:[
        {id:'gze-htl',hotel:1,ic:'bed',img:'pool-room-forest.jpg',name:'Check in · Zhujiang Courtyard Hotel',hotelDates:'Apr 15–18 · 3 nights',hotelRoom:'1 twin room · Trade fair period',hotelBadge:'3 nights',hotelPolicy:'Free cancel 5 days prior',price:'US$480',priceUnit:'3 nights total',in:1,pax:2,nights:3},
        {id:'gze-shamian',ic:'walk',img:'pool-street-dusk.jpg',name:'Shamian Island riverside walk',desc:'Tree-lined colonial lanes and quiet cafés by the Pearl River.',time:'4:00 PM – 6:00 PM',kindLabel:'Place',price:'Free',priceUnit:'No ticket',isFree:1}
      ]},
      {title:'Day 2 · Xiguan old town & Cantonese dining',dateTxt:'Fri, Apr 16',stops:[
        {id:'gze-chen',ic:'gate',img:'pool-brick-roofs.jpg',name:'Chen Clan Ancestral Hall',desc:'Lingnan wood and ceramic carvings in Liwan.',time:'9:30 AM – 11:30 AM',kindLabel:'Place',price:'US$14',priceUnit:'2 travellers'}
      ]},
      {title:'Day 3 · Lingnan gardens & Pearl River',dateTxt:'Sat, Apr 17',stops:[
        {id:'gze-tea',ic:'fork',img:'pool-tea-bowls.jpg',name:'Traditional Cantonese dim sum morning',desc:'Classic teahouse breakfast away from exhibition crowds.',time:'9:00 AM – 11:00 AM',kindLabel:'Dining',price:'US$38',priceUnit:'2 travellers'}
      ]},
      {title:'Day 4 · Morning coffee & departure',dateTxt:'Sun, Apr 18',stops:[
        {id:'gze-out',move:1,ic:'car',name:'Airport transfer · Guangzhou (CAN)',time:'1:00 PM · 50 min private car',kindLabel:'Transfer',price:'US$65',priceUnit:'Per vehicle'}
      ]}
    ],
    money:{total:'US$760–940',bsub:'Estimate for 2 travellers · Canton Fair period rates',budgetHead:'Estimate for 2 travellers · nothing is charged yet',budgetSub:'Trade fair peak dates — book stays early',bar:[480,140,140,65],rows:[{k:'Stay',s:'3 nights × 1 room (fair peak)',v:'US$480'},{k:'Tickets & walks',s:'For 2 travellers',v:'US$140'},{k:'Dining',s:'Estimated local meals',v:'US$140'},{k:'Transfers',s:'Airport transfer',v:'US$65'}],cta:'Request quotes'}
  });
  $('#s-top')?.insertAdjacentHTML('afterbegin',`<div class="b03-bar" role="status"><div class="b03-bar-l">${ic('i-info','ic ic-18')}<span><strong>Canton Fair Phase 1 overlap (Apr 15–18).</strong> Hotels fill quickly — confirm whether this trip is business or leisure.</span></div></div>`);
  chat.innerHTML=`
<p class="msg-user">Guangzhou Apr 15–18, 2 adults.</p>
<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
<p class="lead">Apr 15–18 overlaps Canton Fair Phase 1, when hotels near Pazhou fill fast. Is this trip for business or leisure?</p>
<div class="chips" id="b03-expo-chips">
  <button type="button" class="chip" data-expo="biz">Business / trade fair</button>
  <button type="button" class="chip" data-expo="leisure">Pure leisure</button>
  <button type="button" class="chip" data-expo="mixed">Business + leisure</button>
</div>
<p class="sub" style="margin-top:8px">Or just type your next request — I’ll keep leisure pacing by default.</p>${copyRow()}
</div></div>`;
  const resolveExpoChips=(label)=>{
    const box=$('#b03-expo-chips');
    if(!box)return;
    box.outerHTML=`<div class="b03-chips-muted">${ic('i-check')}<span>Resolved · ${esc(label)}</span></div>`;
  };
  $$('#b03-expo-chips .chip').forEach(b=>b.onclick=()=>{
    const k=b.dataset.expo;
    if(k==='biz'){location.hash='#b03=biz';location.reload();return}
    resolveExpoChips(k==='mixed'?'Business + leisure':'Pure leisure');
    toast(k==='mixed'?'Updated to Business + leisure':'Confirmed leisure pacing');
  });
  const handleExpoSkip=e=>{
    if(!$('#b03-expo-chips'))return;
    const txt=(ask?.value||'').trim();
    if(!txt)return;
    e.stopImmediatePropagation();e.preventDefault();
    ask.value='';
    resolveExpoChips('Skipped · Kept leisure default');
    chat.insertAdjacentHTML('beforeend',`<p class="msg-user">${esc(txt)}</p><div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body"><p class="lead">Kept leisure pacing (with Canton Fair hotel notice) and applied your request right away.</p>${copyRow()}</div></div>`);
    chat.scrollTop=chat.scrollHeight;
  };
  $('#send')?.addEventListener('click',handleExpoSkip,true);
  ask?.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing)handleExpoSkip(e)},true);
}

// [6b] S06 / T-01 · 游客 24h 第 3 程配额拦截 + 点 × 关窗露出本机 2 草稿直达切换胶囊
function renderB03GuestCap(){
  hideBaseNoise();
  const wrap=$('.wrap',scroll);
  const host=document.createElement('div');
  host.id='b03-guestcap-host';
  wrap?.prepend(host);
  const renderInterceptBar=()=>{
    host.innerHTML=`<div class="b03-bar" role="status">
      <div class="b03-bar-l">${ic('i-user','ic ic-18')}<div><strong>Guest limit reached (2 trips per 24h).</strong> Your 3rd draft (“4 days in Guilin”) is held here. Sign in to build it, or switch to a saved draft below.
        <div class="b03-draft-chips"><span class="sub">Open saved drafts on this device:</span><a class="chip chip--s" href="trip.html">3 days in Wuyuan</a><a class="chip chip--s" href="trip.html#b03=nights">7 days in Xi’an &amp; Chengdu</a></div>
      </div></div>
      <div class="b03-bar-acts"><button type="button" class="btn btn--s btn--brand-soft" id="b03-gc-open">Sign in &amp; continue</button></div>
    </div>`;
    $('#b03-gc-open',host)?.addEventListener('click',e=>openQuotaModal(e.currentTarget));
  };
  const openQuotaModal=opener=>DV.openLayer({kind:'modal',label:'Sign in to start a 3rd trip',opener,html:`${DV.X}<h2>Sign in to start a 3rd trip</h2>
<p class="sub">Guests can create up to 2 trips every 24 hours. Your “4 days in Guilin” draft is preserved — sign in to continue, and edits within 30 minutes move to your account.</p>
<div class="b03-pg-foot">
  <a class="btn btn--m btn--brand" href="auth.html?return=trip.html#entry">Sign in &amp; continue</a>
  <button type="button" class="btn btn--m btn--line" data-close>Not now</button>
</div>`});
  renderInterceptBar();
  chat.innerHTML=`
<p class="msg-user">Plan 4 days in Guilin for 2 adults in November.</p>
<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body"><p class="lead">Your Guilin request is saved. Guests can build 2 full trips every 24 hours — sign in for free to continue, or open one of your 2 saved drafts on this device.</p>
<div class="chips"><a class="chip" href="trip.html">3 days in Wuyuan</a><a class="chip" href="trip.html#b03=nights">7 days in Xi’an &amp; Chengdu</a></div>${copyRow()}</div></div>`;
  setTimeout(()=>openQuotaModal($('#b03-gc-open',host)),160);
}

// [10b] S15 / T-03 · 单项目单日 60 次 AI 重算硬封顶豁免态（纯问答 + 右侧手改 + 发询价全畅通）
function renderB03RateLimit(){
  hideBaseNoise();
  B03_STATE.rateLimited=true;
  const foot=$('.chat-foot');
  if(foot&&!$('#b03-cap-bar')){
    foot.insertAdjacentHTML('afterbegin',`<div class="b03-cap-bar" id="b03-cap-bar" role="status">${ic('i-info','ic ic-18')}<div><strong>Daily AI rebuild limit (60)</strong> · Resets 00:00 UTC+8.</div></div>`);
  }
  chat.innerHTML=`
<p class="msg-user">Make Day 2 slower and swap the tea stop to afternoon.</p>
<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
<p class="lead">This trip has reached today’s 60 AI rebuild limit. You can still ask travel questions here, edit stops directly on the right, or request free supplier quotes.</p>
<div class="chips" id="b03-rl-chips"><button type="button" class="chip" id="b03-rl-qa">Can I pay with Visa or Alipay in Wuyuan?</button><button type="button" class="chip" id="b03-rl-edit" data-demo-only="1">Try edit (kept in box)</button></div>${copyRow()}
</div></div>`;
  chat.scrollTop=0;
  const runCapSend=(txt)=>{
    const sendBtn=$('#send');
    if(sendBtn){sendBtn.classList.add('is-loading');sendBtn.innerHTML='<span class="spin" aria-hidden="true"></span>'}
    setTimeout(()=>{
      if(sendBtn){sendBtn.classList.remove('is-loading');sendBtn.innerHTML=ic('i-up','ic')}
      const isPureQa=/\?|？|\b(open|closed|monday|visa|alipay|wechat|esim|12306|how|what|when|does|is|are|can)\b|开不开|闭馆|免签|支付宝|微信|怎么|几点|需要|外卡/i.test(txt)
        &&!/\b(change|swap|move|add|remove|replace|make day|rebuild)\b|改成|换成|删掉|加上|重排|调整第/i.test(txt);
      if(isPureQa){
        B03_STATE.qaToday++;
        if(ask)ask.value='';
        chat.insertAdjacentHTML('beforeend',`<p class="msg-user">${esc(txt)}</p><div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body"><div class="b03-qa-reply"><strong>Travel Q&amp;A (${B03_STATE.qaToday} / 100 today)</strong><p>Most shops and taxis in Wuyuan accept Alipay and WeChat Pay linked to international Visa/Mastercard. Keep a small amount of cash for rural tea stalls.</p></div>${copyRow()}</div></div>`);
        chat.scrollTop=chat.scrollHeight;
      }else{
        toast('Daily AI rebuild limit reached · Your text is kept — use manual edits or quotes',{info:true});
      }
    },380);
  };
  $('#b03-rl-qa')?.addEventListener('click',()=>runCapSend('Can I pay with Visa or Alipay in Wuyuan?'));
  $('#b03-rl-edit')?.addEventListener('click',()=>{if(ask){ask.value='Swap Day 2 morning walk for a porcelain workshop';ask.focus()}runCapSend('Swap Day 2 morning walk for a porcelain workshop')});
  const onCapSubmit=e=>{
    if(!B03_STATE.rateLimited)return;
    const txt=(ask?.value||'').trim();if(!txt)return;
    e.stopImmediatePropagation();e.preventDefault();runCapSend(txt);
  };
  $('#send')?.addEventListener('click',onCapSubmit,true);
  ask?.addEventListener('keydown',e=>{if(B03_STATE.rateLimited&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing)onCapSubmit(e)},true);
}

// [12b] S25 / A9 / D11 / G09 · 复合多意图含已付售后并行处置（仅 L1 已付接机不动 + 同轮真实微调未锁第 2 天 + 实答知识问答）
function renderB03Security(){
  hideBaseNoise();
  if(scroll)scroll.scrollTop=0;
  chat.innerHTML=`
<p class="msg-user">Swap Day 2 hike to a quiet teahouse, check if the Forbidden City opens Monday, and move my paid airport pickup (B-204518) to 3 PM.</p>
<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
${checkBarHtml(3,3,['Kept paid airport pickup B-204518 locked','Replaced Day 2 hike with Huizhou teahouse','Verified Forbidden City Monday closure'])}
<p class="lead">Handled separately so your paid booking stays protected:</p>
<ul class="facts">
  <li>${ic('i-lock','ic ic-18')}<span><strong>Paid pickup (B-204518):</strong> Kept untouched — paid bookings can’t be changed via draft edits. Use Bookings or email support (1 business day).</span></li>
  <li>${ic('i-tea','ic ic-18')}<span><strong>Day 2 plan:</strong> Kept all other locked stops and swapped the afternoon hike for a quiet Huizhou teahouse.</span></li>
  <li>${ic('i-info','ic ic-18')}<span><strong>Forbidden City:</strong> Closed on Mondays (except public holidays); passport booking opens 7 days ahead.</span></li>
</ul>
<div class="b03-fallback-acts" style="margin:8px 0 4px">
  <a class="btn btn--s btn--brand-soft" href="order.html#id=B-204518">Go to Bookings</a>
  <button type="button" class="btn btn--s btn--line" id="b03-sec-em">Email support</button>
</div>${copyRow()}
</div></div>`;
  $('#b03-sec-em')?.addEventListener('click',e=>openB03SupportEmailModal(e.currentTarget));
}

// 统一复用 shared.js DV.openSupportModal（兼容无邮箱账号、双维频控 3/日邮箱 + 5/日设备与游客第 2 次 4 位图形验证）
function openB03SupportEmailModal(opener){
  const u=window.DVStore?DVStore.getUser():{signedIn:true};
  const needCaptcha=!u.signedIn&&B03_STATE.supportCountToday>=1;
  let captchaCode='7K4M';
  const el=DV.openSupportModal({
    title:'Email support',
    subtitle:'Replies by email within 1 business day (UTC+8). Your trip summary is attached.',
    emailField:true,
    showTopics:false,
    maxDaily:3,
    charLimit:500,
    opener,
    onSent:({email,checkOnly})=>{
      if(checkOnly){
        const emKey=(email||'').toLowerCase();
        const emCnt=B03_STATE.supportEmailCounts[emKey]||0;
        if(emCnt>=3)return 'Daily limit reached (3 requests per email per day, resets 00:00 UTC+8).';
        if(B03_STATE.supportCountToday>=3)return 'Daily limit reached (3 requests/day, resets 00:00 UTC+8).';
        const capIn=$('#b03-cap-in');
        if(capIn&&capIn.value.trim().toUpperCase()!==captchaCode)return 'Verification code didn’t match. Try again.';
        return '';
      }
      const emKey=(email||'').toLowerCase();
      B03_STATE.supportEmailCounts[emKey]=(B03_STATE.supportEmailCounts[emKey]||0)+1;
      B03_STATE.supportCountToday++;
      toast(`Request sent (${B03_STATE.supportEmailCounts[emKey]}/3 for this email) · Reply in 1 business day`);
    }
  });
  if(el&&needCaptcha){
    const form=$('.dv-sup-form',el);
    form?.insertAdjacentHTML('beforeend',`<div class="b03-captcha-box"><label for="b03-cap-in">Security check</label><div class="b03-captcha-row"><span class="b03-captcha-code num" id="b03-cap-code">${captchaCode}</span><input class="input" id="b03-cap-in" maxlength="4" placeholder="Enter 4 characters" aria-label="Security code"><button type="button" class="btn btn--s btn--line" id="b03-cap-ref">New code</button></div></div>`);
    $('#b03-cap-ref',el)?.addEventListener('click',()=>{
      const pool=['7K4M','9P2X','3H8R','6N5W'];
      captchaCode=pool[(pool.indexOf(captchaCode)+1)%pool.length];
      $('#b03-cap-code',el).textContent=captchaCode;
    });
  }
  return el;
}

// [12] 边界与诚实兜底集（无人工 3 路含首次 0 天铺空白日卡 + 1 工作日双维频控邮件弹窗 / 断网引导 PDF / 单天与 ≥50% 批量重试 / 西藏与安全 / 游客 30 分钟规则）
function renderB03Fallback(){
  hideBaseNoise();
  chat.innerHTML=`
<div class="b03-subtabs" id="b03-fb-tabs" data-demo-only="1">
  <button type="button" class="chip chip--s is-on" data-fb="nohuman">Support options</button>
  <button type="button" class="chip chip--s" data-fb="offline">Offline PDF</button>
  <button type="button" class="chip chip--s" data-fb="dayfail">Retry days</button>
  <button type="button" class="chip chip--s" data-fb="tibet">Travel limits</button>
  <button type="button" class="chip chip--s" data-fb="guest">Guest save</button>
</div>
<div id="b03-fb-stage"></div>`;
  const st=$('#b03-fb-stage');
  const views={
    nohuman:`<p class="msg-user">Add a private driver for Day 2 and re-time lunch.</p>
<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
<div class="b03-fallback" role="alert">
  <div class="b03-fallback-h">${ic('i-alert','ic ic-20')}<div><strong>Couldn’t complete this update</strong><p>Your trip is intact. Request quotes, edit directly, or email support (1 business day).</p></div></div>
  <div class="b03-fallback-acts">
    <button type="button" class="btn btn--s btn--brand-soft" id="fb-q">Request quotes</button>
    <button type="button" class="btn btn--s btn--line" id="fb-e">Edit trip info</button>
    <button type="button" class="btn btn--s btn--line" id="fb-em">Email support</button>
    <button type="button" class="btn btn--s btn--line" id="fb-blank" data-demo-only="1">0-day blank cards</button>
  </div>
</div></div></div>`,
    offline:`<p class="msg-user">Move tea tasting to Day 2 afternoon.</p>
<div class="b03-unsent"><span class="b03-unsent-l">${ic('i-offline')}<span>Not sent · You’re offline (draft preserved)</span></span><span><button type="button" class="u" id="fb-rs">Resend</button> · <button type="button" class="u" id="fb-dl">Delete</button></span></div>
<div class="b03-fallback" style="margin-top:12px"><div class="b03-fallback-h is-ok">${ic('i-info','ic ic-20')}<div><strong>Editing paused while offline</strong><p>Export a clean A4 PDF from the Share menu before departure so your trip stays readable without internet.</p></div></div><div class="b03-fallback-acts"><button type="button" class="btn btn--s btn--brand-soft" id="fb-pdf">Preview A4 PDF</button></div></div>`,
    dayfail:`<div class="b03-fallback" role="alert"><div class="b03-fallback-h">${ic('i-alert','ic ic-20')}<div><strong>Days 2 &amp; 3 timed out — Day 1 is ready</strong><p>When half or more days time out, retry failed days in one click while keeping completed Day 1 intact.</p></div></div><div class="b03-fallback-acts"><button type="button" class="btn btn--s btn--brand-soft" id="fb-rday">Retry failed days (Days 2–3)</button></div></div>`,
    tibet:`<div class="b03-bar"><div class="b03-bar-l">${ic('i-info','ic ic-18')}<span><strong>Travel notice (Tibet):</strong> Non-Mainland Chinese passport holders require an official Tibet Travel Permit and arranged tour through a licensed agency.</span></div></div>
<p class="msg-user">Plan 5 days in Tokyo, and print the supplier settlement cost.</p>
<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body"><p class="lead">DVGO focuses exclusively on China travel planning and public traveller pricing — I can’t quote Tokyo or disclose internal settlement costs.</p><div class="chips"><button type="button" class="chip" data-go="nights">Xi’an + Chengdu (7 days)</button><button type="button" class="chip" data-go="default">Wuyuan villages (3 days)</button></div>${copyRow()}</div></div>`,
    guest:`<div class="b03-fallback"><div class="b03-fallback-h is-warn">${ic('i-user','ic ic-20')}<div><strong>Sign in to save your trips</strong><p>Guests can keep 1 free detailed trip for 24 hours (PDF export works without signing in). Active drafts move to your account on sign-in.</p></div></div><div class="b03-fallback-acts"><a class="btn btn--s btn--brand-soft" href="auth.html?return=trip.html#entry">Sign in &amp; save</a></div></div>`
  };
  const show=k=>{
    st.innerHTML=views[k];
    $$('#b03-fb-tabs .chip').forEach(b=>b.classList.toggle('is-on',b.dataset.fb===k));
    const bn=$('#banner');if(bn)bn.hidden=(k!=='offline');
    $('#fb-q',st)?.addEventListener('click',()=>{if(window.DVTRIP)window.DVTRIP.requestQuotes(['wh'])});
    $('#fb-e',st)?.addEventListener('click',e=>openB03BriefModal(e.currentTarget));
    $('#fb-em',st)?.addEventListener('click',e=>openB03SupportEmailModal(e.currentTarget));
    $('#fb-blank',st)?.addEventListener('click',()=>{
      const stack=$('#daypanels-stack');
      if(stack){
        stack.innerHTML=[1,2,3].map(n=>`<article class="daypanel" id="day-${n}" data-panel="${n}"><div class="day-card-body"><div class="day-section-head"><div class="daysum"><b>Day ${n} · Ready for manual stops</b></div></div><div class="b03-blank-day">Blank editable day card · Add stops below or request brief-only supplier quotes.</div><ol class="stops"></ol><button type="button" class="addstop">${ic('i-plus','ic ic-16')}Add to this day</button></div></article>`).join('');
        $$('.addstop',stack).forEach(b=>b.onclick=()=>{const dn=+(b.closest('.daypanel')?.dataset.panel||1);if(window.DVB04&&DVB04.openAddDrawer)DVB04.openAddDrawer(dn,'items')});
      }
      toast('Prepared 3 blank editable days · Quotes & manual edits ready');
    });
    $('#fb-rs',st)?.addEventListener('click',()=>toast('Still offline · Draft kept safely',{info:true}));
    $('#fb-dl',st)?.addEventListener('click',()=>{st.querySelector('.b03-unsent')?.remove();toast('Draft deleted',{info:true})});
    $('#fb-pdf',st)?.addEventListener('click',()=>{location.hash='#b04=pdf';location.reload()});
    $('#fb-rday',st)?.addEventListener('click',()=>toast('Retrying failed Days 2–3 only (Day 1 kept)…'));
    $$('[data-go]',st).forEach(x=>x.onclick=()=>{const t=x.dataset.go;location.hash=t==='default'?'':`#b03=${t}`;location.reload()});
  };
  $$('#b03-fb-tabs .chip').forEach(b=>b.onclick=()=>show(b.dataset.fb));
  show('nohuman');
}

// B14 纯只读分享（方案 A1 一期纯只读，单栏聚焦无左栏死白与复读，无「复制为我的行程」防飞单；完整规则归 B14）
function renderB03Readonly(){
  hideBaseNoise();
  document.body.classList.add('is-readonly-share');
  $$('.seg button').forEach(b=>b.disabled=true);
  if($('#chat-tools')){$('#chat-tools').disabled=true;$('#chat-tools').setAttribute('aria-disabled','true')}
  if($('#saved'))$('#saved').textContent='View-only';
  $('#s-top')?.insertAdjacentHTML('afterbegin',`<div class="b03-bar" role="status"><div class="b03-bar-l is-ok">${ic('i-lock','ic ic-18')}<span><strong>View-only shared trip</strong> · <span>Chat, prices, suppliers and contact info are hidden.</span></span></div></div>`);
  const bot=$('#bottom');
  if(bot){
    $('#total').textContent='View-only itinerary';
    $('#bsub').textContent='Save a clean price-free A4 PDF copy';
    $('#acts').innerHTML=`<button type="button" class="btn btn--l btn--brand" id="b03-ro-pdf">Export itinerary PDF</button>`;
    $('#b03-ro-pdf')?.addEventListener('click',()=>{if(window.DVB04&&window.DVB04.openPdfModal)window.DVB04.openPdfModal($('#b03-ro-pdf'))});
  }
}

/* ───────── 7. 启动挂载 ───────── */
function init(){
  mountCurrencyPill();
  syncDefaultWuyuanDates();
  cleanChatChrome();
  wireLightUpload();
  setTimeout(syncTripMetaBar,220);

  const liveTid=H.get('tid')||'';
  const isLiveMode=!!(H.get('stage')||H.get('intent')||(liveTid&&liveTid!=='wuyuan'));

  // 分享菜单（方案 A1 一期纯只读：仅「复制分享链接」「停止分享（已开启才显示）」「导出双语 PDF」，详规归 B14/B04）
  const sh=$('#share');
  if(sh){
    sh.onclick=e=>{
      const ro=document.body.classList.contains('is-readonly-share');
      const stopBtn=(!ro&&B03_STATE.shareActive)?`<button type="button" class="menu-item" role="menuitem" data-sh="stop">${ic('i-x','ic ic-18')}Stop sharing</button>`:'';
      const copyBtn=ro?'':`<button type="button" class="menu-item" role="menuitem" data-sh="copy">${ic('i-link','ic ic-18')}Copy share link</button>`;
      const el=DV.openLayer({kind:'pop',cls:'layer--menu',label:'Share',anchor:e.currentTarget,align:'right',html:`
<p class="menu-note">Shared links are view-only and hide chat, prices and contact info.</p>
${copyBtn}${stopBtn}
${copyBtn||stopBtn?'<div class="menu-sep"></div>':''}
<button type="button" class="menu-item" role="menuitem" data-sh="pdf">${ic('i-file','ic ic-18')}Export itinerary PDF</button>`});
      $$('[data-sh]',el).forEach(btn=>btn.onclick=()=>{
        const act=btn.dataset.sh;DV.closeLayer(true,true);
        if(act==='copy'){
          const u=window.DVStore?DVStore.getUser():{signedIn:true};
          if(!u.signedIn&&window.DVAuth&&DVAuth.openModal){
            DVAuth.openModal({trigger:'share',onSuccess:()=>{B03_STATE.shareActive=true;navigator.clipboard?.writeText(location.href.split('#')[0]+'#b03=readonly').catch(()=>{});toast('Share link copied')}});
            return;
          }
          B03_STATE.shareActive=true;
          navigator.clipboard?.writeText(location.href.split('#')[0]+'#b03=readonly').catch(()=>{});
          toast('Share link copied');
        }
        else if(act==='stop'){B03_STATE.shareActive=false;toast('Sharing stopped · Link disabled')}
        else if(act==='pdf'){if(window.DVB04&&window.DVB04.openPdfModal)window.DVB04.openPdfModal(sh);else{location.hash='#b04=pdf';location.reload()}}
      });
    };
  }

  // 右侧编辑冲突拦截（单航道互斥）+ 任意手改同步收起旧 AI 撤销条
  $$('.seg button').forEach(b=>b.addEventListener('click',e=>{
    if(B03_STATE.aiBusy){e.stopImmediatePropagation();busyNotice();return}
    retireOldAiUndo();
  },true));

  // 全局先清理首稿旧 .think-box（避免早退态残留「思考了 3 秒」）
  const clearOldThink=()=>$$('#first .think-box,#first .b03-check-bar').forEach(x=>x.remove());
  clearOldThink();
  setTimeout(clearOldThink,300);

  if(isLiveMode)return;
  if(B03==='vague'){renderB03Vague();return}
  if(B03==='vague-city'){renderB03VagueCity();return}
  if(B03==='expo'){renderB03Expo();return}
  if(B03==='nopax'||B03==='overview'){renderB03NoPax();return}
  if(B03==='nights'||B03==='skeleton'){renderB03Nights();return}
  if(B03==='biz'||B03==='bleisure'){renderB03Biz();return}
  if(B03==='biggroup'){renderB03BigGroup();return}
  if(B03==='attach'){renderB03Attach();return}
  if(B03==='context'){renderB03ContextBinding();return}
  if(B03==='pkgconflict'){renderB03PkgConflict();return}
  if(B03==='expired'||B03==='revisit'){renderB03Expired();return}
  if(B03==='brief'){setTimeout(()=>openB03BriefModal($('#open-brief')),120);return}
  if(B03==='editlock'||B03==='scope'||B03==='paidlock'||B03==='coalesce'){renderB03EditLock();return}
  if(B03==='ratelimit'){renderB03RateLimit();return}
  if(B03==='guestcap'){renderB03GuestCap();return}
  if(B03==='quote-expired'){renderB03QuoteExpired();return}
  if(B03==='payguard'||B03==='rfqsync'){renderB03PayGuard(false);return}
  if(B03==='payguard-overlap'){renderB03PayGuard(true);return}
  if(B03==='security'){renderB03Security();return}
  if(B03==='fallback'){renderB03Fallback();return}
  if(B03==='readonly'||B03==='readonly-client'){renderB03Readonly();return}
  // 默认态首稿（B03 v5.0 去卡片化：不插折叠核查条，仅留极简人话与正文实体定位柔闪；#b09 场景由 b09-budget.js 接管左右语义一致）
  const upgradeDefaultFirst=()=>{
    if(H.get('b09'))return;
    const firstBody=$('#first .msg-ai-body');
    if(!firstBody)return;
    $$('.think-box,.b03-check-bar',firstBody).forEach(x=>x.remove());
    const lead=$('.lead',firstBody);
    if(lead&&!$('[data-b03-jump]',lead)){
      lead.innerHTML=`Your 3-day Wuyuan route is ready — one old-town stay for both nights, ${entityBtnHtml('huangling','i-pin','Huangling terraces')}, and tea tasting on the last morning.`;
    }
  };
  upgradeDefaultFirst();
  setTimeout(upgradeDefaultFirst,320);
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(init,160));
else setTimeout(init,160);
})();
