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
    if(!p||p.closest('script,style,textarea,input,.dv-flow-host,#b03-currency,#segbudget'))continue;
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
  if(window.DV&&DV.ui&&DV.ui.enhancePrices)DV.ui.enhancePrices(document.body);
  if(cur==='CNY')ensureCurrencyObserver();
  $$('#b03-currency button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cur===cur)));
  const bsub=$('#budgetsub');
  if(bsub){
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
  getBrief:()=>B03_STATE.brief,
  isBusy:()=>B03_STATE.aiBusy
};

const copyRow=()=>`<div class="fb"><button type="button" class="msg-act" data-b03-copy>${ic('i-copy')}<span>Copy</span></button></div>`;
function checkBarHtml(count,sec,items,id=''){
  return `<details class="think-box b03-check-bar"${id?` id="${id}"`:''}><summary>${ic('i-down','ic ic-16')}<span>Checked ${count} details · ${sec}s</span></summary><ul class="think-steps">${items.map(t=>`<li>${ic('i-check','ic ic-16')}<span>${esc(t)}</span></li>`).join('')}</ul></details>`;
}
function entityBtnHtml(stopId,iconName,label){
  return `<button type="button" class="b03-entity-btn" data-b03-jump="${esc(stopId)}">${ic(iconName,'ic ic-14')}<span>${esc(label)}</span><span class="b03-entity-tag">In trip</span></button>`;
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

/* ───────── 5. 顶部可折叠「各城晚数分配条」组件（本地批量调晚 + 下游 L1 已付精确日期保护 + 任意城 0 晚移除 + 单城收起） ───────── */
function mountNightsBar(expanded=false){
  const hero=$('#s-top');if(!hero||$('#b03-nights-bar'))return;
  const wrap=document.createElement('div');
  wrap.className='b03-nights-wrap';wrap.id='b03-nights-bar';
  const render=()=>{
    if(B03_STATE.nights.length<=1){wrap.hidden=true;return}
    wrap.hidden=false;
    const totN=B03_STATE.nights.reduce((s,c)=>s+c.n,0);
    const dirty=B03_STATE.nights.some(c=>c.n!==c.savedN);
    const validCities=B03_STATE.nights.filter(c=>c.n>=1).length;
    const sum=B03_STATE.nights.map(c=>`${c.city} ${c.n}N`).join(' · ');
    wrap.innerHTML=`
<button type="button" class="b03-nights-toggle" id="b03-nt-tog" aria-expanded="${expanded}">
  <span class="b03-nights-sum">${ic('i-route','ic ic-18')}<strong>Nights by city</strong><span class="num">${esc(sum)} · ${totN+1} days${dirty?' · Unsaved':''}</span></span>
  ${ic(expanded?'i-up':'i-down','ic ic-16')}
</button>
<div class="b03-nights-body" id="b03-nt-body"${expanded?'':' hidden'}>
  <div class="b03-nights-list">${B03_STATE.nights.map((c,i)=>{
    const soleLast=validCities<=1&&c.n<=1;
    const hitPaid=!!c.paidNights&&c.n<=c.paidNights;
    const canDec=!soleLast&&!hitPaid;
    return `<div class="b03-nights-row"><div><strong><span>${esc(c.city)}</span> · <span class="num">${c.n===0?'Remove city':`${c.n} ${c.n===1?'night':'nights'}`}</span></strong><span>${esc(c.note)}</span></div><div class="b03-nights-ctrl"><button type="button" class="btn btn--s btn--line" data-nt="${i}" data-d="-1"${canDec?'':' disabled'}>-1 night</button><button type="button" class="btn btn--s btn--line" data-nt="${i}" data-d="1"${totN>=29?' disabled':''}>+1 night</button></div></div>`;
  }).join('')}</div>
  <div class="b03-nights-foot"><span class="sub">${dirty?'Only changed cities will rebuild. Shifted cities recheck Monday closures.':'Unchanged cities stay intact.'}</span><div class="b03-bar-acts">${dirty?'<button type="button" class="btn btn--s btn--line" id="b03-nt-reset">Reset</button>':''}<button type="button" class="btn btn--s btn--brand-soft" id="b03-nt-apply"${dirty?'':' disabled'}>Rebuild changed cities</button></div></div>
</div>`;
    $('#b03-nt-tog',wrap).onclick=()=>{expanded=!expanded;render()};
    $('#b03-nt-reset',wrap)?.addEventListener('click',()=>{B03_STATE.nights.forEach(c=>{c.n=c.savedN});render()});
    $$('[data-nt]',wrap).forEach(b=>b.onclick=()=>{
      if(B03_STATE.aiBusy){busyNotice();return}
      const idx=+b.dataset.nt,d=+b.dataset.d,item=B03_STATE.nights[idx];
      const nextN=item.n+d;
      if(d>0&&totN+1>29){toast('Up to 30 days per trip',{info:true});return}
      if(d<0&&item.paidNights&&nextN<item.paidNights){
        toast(`${item.city} has ${item.paidNights} paid night locked`,{info:true});
        return;
      }
      if(nextN<=0){
        if(validCities<=1){toast('Keep at least 1 city',{info:true});return}
        const el=DV.openLayer({kind:'modal',label:`Remove ${item.city}`,opener:b,html:`${DV.X}<h2>Remove ${esc(item.city)}?</h2><p class="sub">Its stops will be removed when you rebuild. Unchanged cities stay intact.</p><div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Cancel</button><button type="button" class="btn btn--m btn--danger" id="b03-nt-rm-ok">Remove city</button></div>`});
        $('#b03-nt-rm-ok',el).onclick=()=>{
          const removed=B03_STATE.nights.splice(idx,1)[0];
          DV.closeLayer();render();
          toast(B03_STATE.nights.length===1?`Removed ${removed.city} · Single-city trip`:`Removed ${removed.city}`,{undo:()=>{B03_STATE.nights.splice(idx,0,removed);render()}});
        };
        return;
      }
      item.n=nextN;render();
    });
    $('#b03-nt-apply',wrap).onclick=()=>{
      if(B03_STATE.aiBusy){busyNotice();return}
      if(B03_STATE.rateLimited){toast('Daily AI rebuild limit reached · Edit stops manually',{info:true});return}
      const changedIdx=B03_STATE.nights.map((c,i)=>c.n!==c.savedN?i:-1).filter(i=>i>=0);
      const downstreamPaid=changedIdx.some(ci=>B03_STATE.nights.slice(ci+1).some(c=>c.paidNights>0&&c.paidDates));
      const commitRebuild=(shiftedStart)=>{
        const changed=B03_STATE.nights.filter(c=>c.n!==c.savedN).map(c=>c.city);
        B03_STATE.nights.forEach(c=>{c.savedN=c.n});
        expanded=false;render();
        toast(shiftedStart?`Shifted start date & rebuilt ${changed.join(' & ')} · Paid dates kept`:`Rebuilt ${changed.join(' & ')} · Monday closures checked`);
      };
      if(downstreamPaid){
        const locked=B03_STATE.nights.find(c=>c.paidNights>0&&c.paidDates);
        const el=DV.openLayer({kind:'modal',label:'Keep paid dates locked',opener:$('#b03-nt-apply',wrap),html:`${DV.X}<h2>Keep ${esc(locked.city)} paid dates locked</h2>
<p class="sub">${esc(locked.city)} has a paid booking on ${esc(locked.paidDates)}. To avoid moving those dates, shift your trip start date instead.</p>
<div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Cancel</button><button type="button" class="btn btn--m btn--brand" id="b03-nt-shift-ok">Shift start date &amp; rebuild</button></div>`});
        $('#b03-nt-shift-ok',el).onclick=()=>{DV.closeLayer();commitRebuild(true)};
        return;
      }
      commitRebuild(false);
    };
  };
  const seg=$('.seg',hero);
  if(seg)seg.after(wrap);else hero.append(wrap);
  render();
}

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
        return `<article class="daypanel" id="day-${idx+1}" data-panel="${idx+1}">${idx===0&&mosaic?`<div class="day-hero-mosaic">${mosaic}</div>`:''}<div class="day-card-body"><div class="day-section-head"><div class="daysum"><b>${esc(day.title)}${badge}</b><div class="day-meta-pills num"><span class="day-meta-pill">${ic('i-clock','ic ic-16')}<span class="day-date-txt">${esc(day.dateTxt)}</span></span><span class="day-stop-count"></span></div></div><button type="button" class="day-map-btn" data-openmap="${idx+1}">${ic('i-map','ic ic-16')}<span>See on map</span></button></div><ol class="stops">${stopsHtml}</ol><button type="button" class="addstop">${ic('i-plus','ic ic-16')}Add to this day</button></div></article>`;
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

// [2a] 态 1（无城无天 · B03-2 4 积木顾问破冰 + D02 态 1 内插问知识不动右侧）
function renderB03Vague(){
  document.body.classList.add('is-b03-s1');
  document.title='DVGO · New trip';
  $$('.chat-head h2,.mtop h2,[data-name]').forEach(el=>el.textContent='New trip');
  if($('#saved'))$('#saved').textContent='Draft';
  hideBaseNoise();
  chat.innerHTML=`
<p class="msg-user">I want to visit China.</p>
<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
<p class="lead">China is vast, so picking a vibe first is the easiest way to narrow your starting city:</p>
<ul class="facts">
  <li>${ic('i-tea','ic ic-18')}<span><strong>Relaxed food &amp; tea</strong> → Chengdu (morning pandas, teahouses, single hotel base)</span></li>
  <li>${ic('i-gate','ic ic-18')}<span><strong>Imperial history</strong> → Xi’an or Beijing (Terracotta Warriors, walls and old lanes)</span></li>
  <li>${ic('i-pin','ic ic-18')}<span><strong>Misty mountains &amp; villages</strong> → Huangshan &amp; Huizhou (cable cars and white-walled towns)</span></li>
</ul>
<p>Which mood feels closest to what you’re after — or is this a business trip?</p>
<div class="chips" id="b03-vague-chips">
  <button type="button" class="chip" data-kind="leisure" data-style="Relaxed food &amp; tea">Relaxed food &amp; tea</button>
  <button type="button" class="chip" data-kind="leisure" data-style="Imperial history">Imperial history</button>
  <button type="button" class="chip" data-kind="leisure" data-style="Misty mountains &amp; villages">Misty mountains &amp; villages</button>
  <button type="button" class="chip" data-kind="biz" data-style="Business &amp; trade fairs">Business &amp; trade fairs</button>
  <button type="button" class="chip" data-kind="auto" data-style="Surprise me — you decide">Surprise me — you decide</button>
</div>${copyRow()}
</div></div>`;
  wireState1EmbeddedQa('vague');

  const wrap=$('.wrap',scroll);
  if(wrap){
    $$('#s-days,#s-products,#s-sups,#s-budget,#trip-meta-bar,#assume-line,.strip,.hero-grid,.hero-lead,#herofacts,.b03-nights-wrap',wrap).forEach(el=>el.hidden=true);
    $('#segplace').textContent='Destination';$('#segplace').classList.add('ph0');
    $('#segdates').textContent='Pick days';$('#segdates').classList.add('ph0');
    $('#segpax').textContent='Travellers';$('#segpax').classList.add('ph0');
    $('#segbudget').textContent='Budget';$('#segbudget').classList.add('ph0');
    $('#s-top')?.insertAdjacentHTML('beforeend',`
<div class="b03-s1-wrap" id="b03-s1-templates">
  <div class="b03-s1-head">
    <h2>Start from a route</h2>
    <p>Pick a starter route below, or answer on the left.</p>
  </div>
  <div class="b03-tpl-grid">
    <button type="button" class="b03-tpl-card" data-go-tpl="default">
      <div class="b03-tpl-ph"><img src="img/hero.jpg" alt="Wuyuan villages"></div>
      <div class="b03-tpl-body"><strong>3 days · Wuyuan villages</strong><span>Slow courtyard tea, terraced hills and quiet old lanes</span></div>
    </button>
    <button type="button" class="b03-tpl-card" data-go-tpl="nights">
      <div class="b03-tpl-ph"><img src="img/pool-brick-roofs.jpg" alt="Xi’an and Chengdu"></div>
      <div class="b03-tpl-body"><strong>7 days · Xi’an &amp; Chengdu</strong><span>Terracotta Warriors, direct high-speed rail and Sichuan dining</span></div>
    </button>
    <button type="button" class="b03-tpl-card" data-go-tpl="biz">
      <div class="b03-tpl-ph"><img src="img/pool-room-forest.jpg" alt="Canton Fair business"></div>
      <div class="b03-tpl-body"><strong>4 days · Canton Fair business</strong><span>Pazhou hotel, 7-seat MPV and English-Chinese interpreter</span></div>
    </button>
  </div>
</div>`);
    $$('[data-go-tpl]',wrap).forEach(b=>b.onclick=()=>{
      const k=b.dataset.goTpl;
      location.hash=k==='default'?'':`#b03=${k}`;location.reload();
    });
  }
  const bot=$('#bottom');if(bot)bot.hidden=true;

  $$('#b03-vague-chips .chip').forEach(b=>b.onclick=()=>{
    const kind=b.dataset.kind,label=b.textContent.trim();
    const u=document.createElement('p');u.className='msg-user';u.textContent=label;chat.append(u);
    if(kind==='biz'){
      chat.insertAdjacentHTML('beforeend',`<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body"><p class="lead">Got it — I’ll focus on venue proximity, reliable private transport and interpreter support rather than daytime sightseeing.</p><p>Which city or trade fair are you visiting, and how many days?</p><div class="chips"><button type="button" class="chip" data-go="biz">Canton Fair · 4 days</button><button type="button" class="chip" data-go="nights">Shenzhen + Guilin · 5 days</button></div>${copyRow()}</div></div>`);
    }else{
      chat.insertAdjacentHTML('beforeend',`<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body"><p class="lead">Here are two well-paced options to jump straight into a daily plan:</p><ul class="facts"><li>${ic('i-pin','ic ic-18')}<span><strong>Top pick: Xi’an + Chengdu (7 days)</strong> — history, direct high-speed rail and relaxed food culture</span></li><li>${ic('i-pin','ic ic-18')}<span><strong>Alternative: Chengdu slow food &amp; tea</strong> — pick 3, 5 or 7 days on the next step</span></li></ul><div class="chips"><button type="button" class="chip" data-go="nights">Build Xi’an + Chengdu (7 days)</button><button type="button" class="chip" data-go="vague-city">Explore Chengdu first</button></div>${copyRow()}</div></div>`);
    }
    $$('[data-go]',chat).forEach(x=>x.onclick=()=>{const k=x.dataset.go;location.hash=k==='default'?'':`#b03=${k}`;location.reload()});
    chat.scrollTop=chat.scrollHeight;
  });
}

// [2b] 态 1（有城缺天 · B03-2 4 积木体感差异对比 + D02 态 1 内插问知识不动右侧）
function renderB03VagueCity(){
  document.body.classList.add('is-b03-s1');
  document.title='DVGO · Chengdu';
  $$('.chat-head h2,.mtop h2,[data-name]').forEach(el=>el.textContent='Chengdu');
  if($('#saved'))$('#saved').textContent='Draft';
  hideBaseNoise();
  chat.innerHTML=`
<p class="msg-user">I want to visit Chengdu solo.</p>
<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
<p class="lead">Chengdu is effortless solo — I’ve noted Chengdu and 1 traveller on the right. Pacing shifts with length:</p>
<ul class="facts">
  <li>${ic('i-clock','ic ic-18')}<span><strong>3 days</strong>: early pandas, People’s Park tea and back-lane Sichuan dining</span></li>
  <li>${ic('i-clock','ic ic-18')}<span><strong>5 days</strong>: 4 relaxed nights in one base plus a Dujiangyan river day trip</span></li>
  <li>${ic('i-clock','ic ic-18')}<span><strong>7 days</strong>: adds Sanxingdui bronze museum and Leshan at an unhurried pace</span></li>
</ul>
<p>How many days are you thinking?</p>
<div class="chips" id="b03-vc-chips">
  <button type="button" class="chip" data-cd-days="3">3 days · Classic</button>
  <button type="button" class="chip" data-cd-days="5">5 days · Balanced</button>
  <button type="button" class="chip" data-cd-days="7">7 days · Deep dive</button>
  <button type="button" class="chip" data-cd-days="5">Not sure yet</button>
</div>${copyRow()}
</div></div>`;
  wireState1EmbeddedQa('city');

  const wrap=$('.wrap',scroll);
  if(wrap){
    $$('#s-days,#s-products,#s-sups,#s-budget,#trip-meta-bar,#assume-line,.strip,.hero-grid,.hero-lead,#herofacts,.b03-nights-wrap',wrap).forEach(el=>el.hidden=true);
    $('#segplace').textContent='Chengdu';$('#segplace').classList.remove('ph0');
    $('#segdates').textContent='Pick days';$('#segdates').classList.add('ph0');
    $('#segpax').textContent='Travellers';$('#segpax').classList.add('ph0');
    $('#segbudget').textContent='Budget';$('#segbudget').classList.add('ph0');
    $('#s-top')?.insertAdjacentHTML('beforeend',`
<div class="b03-s1-wrap" id="b03-s1-templates">
  <div class="b03-s1-head">
    <h2>Pick a Chengdu pace</h2>
    <p>Choose a trip length to build your daily plan.</p>
  </div>
  <div class="b03-tpl-grid">
    <button type="button" class="b03-tpl-card" data-cd-days="3">
      <div class="b03-tpl-ph"><img src="img/pool-terrace-green.jpg" alt="Chengdu 3 days"></div>
      <div class="b03-tpl-body"><strong>3 days · Chengdu essentials</strong><span>Morning pandas, People’s Park tea and back-lane Sichuan food</span></div>
    </button>
    <button type="button" class="b03-tpl-card" data-cd-days="5">
      <div class="b03-tpl-ph"><img src="img/pool-tea-houses.jpg" alt="Chengdu 5 days"></div>
      <div class="b03-tpl-body"><strong>5 days · Chengdu &amp; Dujiangyan</strong><span>Slow teahouses, UNESCO irrigation day trip and courtyard stay</span></div>
    </button>
    <button type="button" class="b03-tpl-card" data-cd-days="7">
      <div class="b03-tpl-ph"><img src="img/pool-stone-bridge.jpg" alt="Chengdu 7 days"></div>
      <div class="b03-tpl-body"><strong>7 days · Chengdu, Sanxingdui &amp; Leshan</strong><span>Bronze masks, giant Buddha day trip and unhurried city rhythm</span></div>
    </button>
  </div>
</div>`);
  }
  const bot=$('#bottom');if(bot)bot.hidden=true;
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

// [7c] D08 / A6 / G18 · 整程只读绑定改天冲突（白名单第 3 类冲突卡 + 定位右侧解绑 + 定制询价微调 + 单城 1 店诚实口径）
function renderB03PkgConflict(){
  hideBaseNoise();
  if(scroll)scroll.scrollTop=0;
  const wrap=$('.wrap',scroll);
  wrap?.insertAdjacentHTML('afterbegin',`<div class="b03-bar" id="b03-pkg-banner" role="status"><div class="b03-bar-l is-info">${ic('i-lock','ic ic-18')}<span><strong>Days 1–3 bound to Wuyuan 3-Day Whole-Trip Package.</strong> Unbind to swap individual hotels, or request a supplier tweak.</span></div><button type="button" class="btn btn--s btn--line" id="b03-pkg-unbind">Unbind package</button></div>`);
  $('#b03-pkg-unbind')?.addEventListener('click',()=>{
    $('#b03-pkg-banner')?.remove();
    toast('Package unbound · Days 1–3 are now individually editable',{undo:()=>location.reload()});
  });
  chat.innerHTML=`
<p class="msg-user">Swap Day 2 hotel to a hillside homestay and split my stay across two hotels.</p>
<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
<p class="lead">Days 1–3 are currently bound to the Wuyuan 3-Day Package, so swapping one hotel needs one quick step first. Single-city stays also use one hotel base in the planner.</p>
<div class="clarify-card">
  <p><b>How would you like to adjust Day 2 stay?</b></p>
  <p class="sub">Unbind the package on the right to swap individually, or add a split-stay note in a custom quote.</p>
  <div class="clarify-acts">
    <button type="button" class="btn btn--s btn--brand-soft" id="b03-pkc-loc">Locate &amp; unbind on right</button>
    <button type="button" class="btn btn--s btn--line" id="b03-pkc-q">Request custom tweak</button>
  </div>
</div>${copyRow()}
</div></div>`;
  $('#b03-pkc-loc')?.addEventListener('click',()=>jumpToRightEntity('b03-pkg-banner'));
  $('#b03-pkc-q')?.addEventListener('click',e=>{if(window.DVTRIP)DVTRIP.requestQuotes(['wh'],e.currentTarget)});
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
  if(cta){cta.disabled=true;cta.textContent='Update dates first'}
  $('#bsub').textContent='Nov 2026 reference prices · Pick future dates to quote';
  $('#b03-exp-upd')?.addEventListener('click',()=>$('#segdates')?.click());
  $('#b03-exp-del')?.addEventListener('click',()=>{if(window.DVTRIP)window.DVTRIP.ACTS.del($('#more'))});
}

// [9] 唯一需求单弹窗（含独立「行程语言」、数字人数 1–200/成人 ≥1、期望报价截止日、5 组硬约束与集中「已上传附件」列表）
function openB03BriefModal(opener){
  const b=B03_STATE.brief;
  const isZh=window.DVLang&&DVLang.lang==='zh';
  const locVal=(v,map)=>isZh?(map[v]||v):v;
  const locDest=locVal(b.dest,{Wuyuan:'婺源','Xi’an · Chengdu':'西安 · 成都','Guangzhou (Pazhou)':'广州（琶洲）','Kunming · Dali · Lijiang':'昆明 · 大理 · 丽江'});
  const locDates=isZh?b.dates.replace(/^Jan (\d+)[–-](\d+) · (\d+) days$/,'1月$1–$2日 · $3 天').replace(/^Dec (\d+)[–-](\d+) · (\d+) days$/,'12月$1–$2日 · $3 天'):b.dates;
  const locPace=locVal(b.pace,{'Slow & relaxed':'慢节奏、不赶路'});
  const locMust=locVal(b.mustVisit,{'Huangling terraces':'篁岭梯田'});
  const locAvoid=locVal(b.avoid,{'No shopping stops':'无购物店'});
  let pickedLang=b.itineraryLang||(isZh?'简体中文':'English');
  if(isZh&&pickedLang==='English'&&!b._langTouched)pickedLang='简体中文';
  let pickedDeadline=b.deadline||'';
  const isBiz=b.purpose!=='Leisure';

  const langBtnHtml=DV.ui.selectBtn({id:'b03-f-itlang',text:pickedLang,label:'Itinerary language'});
  const deadlineBtnHtml=DV.ui.selectBtn({id:'b03-f-deadline',icon:'cal',haspopup:'dialog',text:pickedDeadline||'Pick deadline (optional)',label:'Quote deadline'});

  const el=DV.openLayer({kind:'modal',label:'Trip information',opener,html:`${DV.X}<h2>Trip information</h2>
<p class="sub">Shared across your itinerary and supplier quotes.</p>
<dl class="b03-brief-form">
  <div class="b03-frow"><dt>Trip purpose</dt><dd><div class="b03-purpose-row" role="group" aria-label="Trip purpose">
    <button type="button" class="chip chip--s" data-purp="Leisure" aria-pressed="${b.purpose==='Leisure'}">Leisure</button>
    <button type="button" class="chip chip--s" data-purp="Business" aria-pressed="${b.purpose==='Business'}">Business / Expo</button>
    <button type="button" class="chip chip--s" data-purp="Mixed" aria-pressed="${b.purpose==='Mixed'}">Business + Leisure</button>
  </div></dd></div>
  <div class="b03-frow"><dt>Destination</dt><dd><input class="input" id="b03-f-dest" value="${esc(locDest)}" placeholder="e.g. Chengdu, Xi’an" aria-label="Destination"></dd></div>
  <div class="b03-frow"><dt>Itinerary language</dt><dd>${langBtnHtml}<span class="b03-hint">Sets plan and PDF text. Chinese addresses remain.</span></dd></div>
  <div class="b03-frow"><dt>Arrival / exit</dt><dd><div class="b03-split-in"><input class="input" id="b03-f-arr" value="${esc(b.arrivePort)}" placeholder="Arrival (e.g. PVG)" aria-label="Arrival port"><input class="input" id="b03-f-dep" value="${esc(b.departPort)}" placeholder="Exit (open-jaw ok)" aria-label="Exit port"></div></dd></div>
  <div class="b03-frow"><dt>Dates / length</dt><dd><input class="input" id="b03-f-dates" value="${esc(locDates)}" placeholder="Exact dates or days (1–30)" aria-label="Dates">${b.datesSource==='data'?'<span class="b03-hint">From Canton Fair official calendar</span>':''}</dd></div>
  <div class="b03-frow"><dt>Travellers</dt><dd>
    <div class="b03-split-in">
      <label class="b03-num-lbl"><span>Adults (min 1)</span><input class="input num" id="b03-f-adults" type="number" min="1" max="200" value="${b.adults}"></label>
      <label class="b03-num-lbl"><span>Children (0–17)</span><input class="input num" id="b03-f-children" type="number" min="0" max="199" value="${b.children}"></label>
    </div>
    <span class="b03-hint" id="b03-pax-hint">7+ guests switch to group quotes (max 200)</span>
    <span class="b03-err" id="b03-pax-err" role="alert" hidden></span>
  </dd></div>
  <div class="b03-frow"><dt>Budget &amp; pace</dt><dd><div class="b03-split-in"><div><input class="input" id="b03-f-bud" value="${esc(b.budget)}" placeholder="e.g. US$1,500" aria-label="Budget"></div><div><input class="input" id="b03-f-pace" value="${esc(locPace)}" placeholder="Pace preference" aria-label="Pace">${b.paceSource==='ai'?'<span class="b03-hint">Suggested · Editable</span>':''}</div></div></dd></div>
</dl>
<button type="button" class="b03-brief-toggle" id="b03-ext-tog" aria-expanded="${isBiz}">${ic('i-plus','ic ic-16')}<span>Constraints &amp; details</span></button>
<dl class="b03-brief-form b03-brief-extra" id="b03-ext-box"${isBiz?'':' hidden'}>
  <div class="b03-frow"><dt>Must-visit</dt><dd><input class="input" id="b03-f-must" maxlength="300" value="${esc(locMust)}" placeholder="Places you want (max 10)" aria-label="Must-visit"></dd></div>
  <div class="b03-frow"><dt>Hard avoid</dt><dd><input class="input" id="b03-f-avoid" maxlength="300" value="${esc(locAvoid)}" placeholder="e.g. No shopping stops, no stairs" aria-label="Hard avoid"></dd></div>
  <div class="b03-frow"><dt>Mobility &amp; diet</dt><dd><input class="input" id="b03-f-acc" maxlength="300" value="${esc(b.access)}" placeholder="Wheelchair, allergies, halal/vegan" aria-label="Mobility and diet"></dd></div>
  <div class="b03-frow"><dt>Rooms &amp; language</dt><dd><div class="b03-split-in"><input class="input" id="b03-f-rooms" value="${esc(b.rooms)}" placeholder="e.g. 2 twin rooms" aria-label="Rooms"><input class="input" id="b03-f-lang" value="${esc(b.langSvc)}" placeholder="Guide/driver language" aria-label="Service language"></div></dd></div>
  <div class="b03-frow"><dt>Children / receipt</dt><dd><div class="b03-split-in"><input class="input" id="b03-f-child" value="${esc(b.childAges)}" placeholder="Child ages (0–17)" aria-label="Child ages"><input class="input" id="b03-f-inv" value="${esc(b.invoice)}" placeholder="Company receipt title" aria-label="Company receipt"></div></dd></div>
  <div class="b03-frow"><dt>Quote deadline</dt><dd>${deadlineBtnHtml}<span class="b03-hint">Optional · Before departure</span></dd></div>
</dl>
<div class="layer-foot" id="b03-brief-foot"><button type="button" class="btn btn--m btn--line" id="b03-brief-cancel">Cancel</button><button type="button" class="btn btn--m btn--brand" id="b03-brief-apply" disabled>Apply changes</button></div>`});

  let pickedPurpose=b.purpose;
  const applyBtn=$('#b03-brief-apply',el),footEl=$('#b03-brief-foot',el);
  const snapForm=()=>JSON.stringify({
    purpose:pickedPurpose,lang:pickedLang,deadline:pickedDeadline,
    dest:$('#b03-f-dest',el).value,arr:$('#b03-f-arr',el).value,dep:$('#b03-f-dep',el).value,
    dates:$('#b03-f-dates',el).value,adults:$('#b03-f-adults',el).value,children:$('#b03-f-children',el).value,
    bud:$('#b03-f-bud',el).value,pace:$('#b03-f-pace',el).value,must:$('#b03-f-must',el).value,
    avoid:$('#b03-f-avoid',el).value,acc:$('#b03-f-acc',el).value,rooms:$('#b03-f-rooms',el).value,
    langSvc:$('#b03-f-lang',el).value,child:$('#b03-f-child',el).value,inv:$('#b03-f-inv',el).value
  });
  const initSnap=snapForm();
  let dirtyGuardShown=false;
  const isDirty=()=>snapForm()!==initSnap;
  const restoreNormalFoot=()=>{
    if(!dirtyGuardShown)return;
    dirtyGuardShown=false;
    footEl.innerHTML=`<button type="button" class="btn btn--m btn--line" id="b03-brief-cancel">Cancel</button><button type="button" class="btn btn--m btn--brand" id="b03-brief-apply"${isDirty()?'':' disabled'}>Apply changes</button>`;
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

  const extTog=$('#b03-ext-tog',el),extBox=$('#b03-ext-box',el);
  $$('[data-purp]',el).forEach(btn=>btn.onclick=()=>{
    pickedPurpose=btn.dataset.purp;
    $$('[data-purp]',el).forEach(x=>x.setAttribute('aria-pressed',String(x===btn)));
    if(pickedPurpose!=='Leisure'){extBox.hidden=false;extTog.setAttribute('aria-expanded','true')}
    syncDirty();
  });
  extTog.onclick=()=>{const open=extBox.hidden;extBox.hidden=!open;extTog.setAttribute('aria-expanded',String(open))};
  $$('input',el).forEach(inp=>inp.addEventListener('input',syncDirty));

  const langBtn=$('#b03-f-itlang',el);
  langBtn?.addEventListener('click',()=>{
    DV.ui.openSelectMenu({
      anchor:langBtn,
      nested:true,
      label:'Itinerary language',
      items:IT_LANGS,
      value:pickedLang,
      onSelect:val=>{pickedLang=val;syncDirty()}
    });
  });

  const dlBtn=$('#b03-f-deadline',el);
  dlBtn?.addEventListener('click',()=>{
    const today0=new Date();today0.setHours(0,0,0,0);
    DV.pickDate({
      anchor:dlBtn,
      nested:true,
      allowClear:true,
      minDate:today0,
      okLabel:'Set date',
      label:'Quote deadline',
      start:pickedDeadline?DV.toDate(pickedDeadline):DV.addDays(today0,7),
      span:0,
      sum:d=>`<b>${DV.md(d)}, ${d.getFullYear()}</b>`,
      note:'Optional · Before departure',
      onClear:()=>{
        pickedDeadline='';
        const sp=$('span',dlBtn);if(sp)sp.textContent='Pick deadline (optional)';
        syncDirty();
      },
      onOk:d=>{
        pickedDeadline=DV.toISO(d);
        const sp=$('span',dlBtn);if(sp)sp.textContent=pickedDeadline;
        syncDirty();
      }
    });
  });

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
    const prevLang=b.itineraryLang;
    const nextDest=$('#b03-f-dest',el).value.trim()||b.dest;
    const nextDates=$('#b03-f-dates',el).value.trim()||b.dates;
    const destOrLenChanged=nextDest!==b.dest||nextDates!==b.dates;
    const langChanged=pickedLang!==b.itineraryLang;
    if(B03_STATE.rateLimited&&(langChanged||nextDest!==b.dest)){
      toast('Daily AI rebuild limit reached · Save base details without switching city or language',{info:true});
      return;
    }
    // Stage 1: independent transaction commits all base fields & constraints first
    b.purpose=pickedPurpose;
    b.dest=nextDest;
    b.arrivePort=$('#b03-f-arr',el).value.trim();
    b.departPort=$('#b03-f-dep',el).value.trim();
    b.dates=nextDates;
    b.adults=pv.a;b.children=pv.c;
    b.pax=pv.c>0?`${pv.tot} travellers (${pv.a} adults, ${pv.c} children)`:(pv.tot===1?'1 traveller':`${pv.tot} travellers`);
    b.budget=$('#b03-f-bud',el).value.trim();
    const newPace=$('#b03-f-pace',el).value.trim();
    if(newPace!==b.pace){b.pace=newPace;b.paceSource='user'}
    b.mustVisit=$('#b03-f-must',el).value.trim();
    b.avoid=$('#b03-f-avoid',el).value.trim();
    b.access=$('#b03-f-acc',el).value.trim();
    b.rooms=$('#b03-f-rooms',el).value.trim();
    b.langSvc=$('#b03-f-lang',el).value.trim();
    b.childAges=$('#b03-f-child',el).value.trim();
    b.invoice=$('#b03-f-inv',el).value.trim();
    b.deadline=pickedDeadline;
    if($('#segpax'))$('#segpax').textContent=pv.tot===1?'1 traveller':`${pv.tot} travellers`;
    if($('#segplace'))$('#segplace').textContent=b.dest;
    DV.closeLayer();
    retireOldAiUndo();
    if(langChanged){
      // Stage 2: async language switch with independent rollback (preserves Stage 1 constraints if stopped)
      setAiBusy(true);
      const wrap=$('.wrap',scroll);
      $('#b03-lang-bar')?.remove();
      wrap?.insertAdjacentHTML('afterbegin',`<div class="b03-bar" id="b03-lang-bar" role="status"><div class="b03-bar-l is-info">${ic('i-clock','ic ic-18')}<span><strong>Switching itinerary to ${esc(pickedLang)}…</strong> Base info saved. Paid order titles stay intact.</span></div><button type="button" class="btn btn--s btn--line" id="b03-lang-stop">Stop</button></div>`);
      const timer=setTimeout(()=>{
        b.itineraryLang=pickedLang;
        $('#b03-lang-bar')?.remove();
        setAiBusy(false);
        toast(`Itinerary language: ${pickedLang}`);
      },1800);
      $('#b03-lang-stop')?.addEventListener('click',()=>{
        clearTimeout(timer);
        b.itineraryLang=prevLang;
        $('#b03-lang-bar')?.remove();
        setAiBusy(false);
        toast(`Stopped · Kept new details & restored ${prevLang}`);
      });
    }else if(destOrLenChanged){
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

// [11] 一期两步报价防误付闸门（验有效期 + 按报价覆盖范围 × 15 类实质变更标准化快照比对 + #15 已付重叠硬拦 + 正确主次按钮层级）
function renderB03PayGuard(startOverlap=false){
  hideBaseNoise();
  B03_STATE.payGuardOverlap=!!startOverlap;
  // 语义同步左聊与右侧背景，杜绝 1 人 vs 2 人穿帮
  $('#segpax').textContent='2 travellers';$('#segpax').classList.remove('ph0');
  if($('#it-trav-count'))$('#it-trav-count').textContent='2 travellers';
  if($('#tcmeta'))$('#tcmeta').textContent=$('#tcmeta').textContent.replace(/1 traveller|1 人/,'2 travellers');
  if($('#factcost')){$('#factcost').textContent='About US$580–720 for 2';$('#factcost').dataset.usdOrig='About US$580–720 for 2'}
  const firstUserMsg=$('#chat .msg-user');
  if(firstUserMsg&&/just me|一个人/.test(firstUserMsg.textContent||'')){
    firstUserMsg.textContent='3 days in Wuyuan, 2 travellers, 2 twin rooms and wheelchair-accessible van.';
  }
  const firstLead=$('#first .lead');
  if(firstLead)firstLead.textContent='Updated your 3-day Wuyuan route for 2 travellers with 2 twin rooms and a wheelchair-accessible van.';
  if($('#total')){$('#total').textContent='US$580–720';$('#total').dataset.usdOrig='US$580–720'}
  if($('#total2')){$('#total2').textContent='US$580–720';$('#total2').dataset.usdOrig='US$580–720'}
  if($('#bsub'))$('#bsub').textContent='Estimate for 2 travellers (2 twin rooms) · flights not included';
  if($('#budgethead'))$('#budgethead').textContent='Estimate for 2 travellers · 2 twin rooms · nothing is charged yet';
  B03_STATE.brief.adults=2;B03_STATE.brief.pax='2 travellers';B03_STATE.brief.rooms='2 twin rooms';B03_STATE.brief.access='Wheelchair-accessible van';

  const wrap=$('.wrap',scroll);if(!wrap)return;
  const host=document.createElement('div');
  host.id='b03-pg-host';
  wrap.prepend(host);

  const openPayGuardModal=opener=>{
    const quoteAmt=B03_STATE.currency==='CNY'?fmtPriceText('US$360','CNY'):'US$360';
    if(B03_STATE.payGuardOverlap){
      const el=DV.openLayer({kind:'modal',label:'Overlap with a paid or pending booking',opener,html:`${DV.X}<h2>Overlap with a paid or pending booking</h2>
<p class="sub">This ${esc(quoteAmt)} quote includes a stay you already paid for or have a 30-min pending checkout on. Revise the quote first.</p>
<div class="b03-del-warn" role="alert">${ic('i-lock','ic ic-18')}<span><strong>Locked stay:</strong> Lakeside Guesthouse (Order B-204517). Ask the supplier to exclude it before paying.</span></div>
<div class="b03-pg-foot">
  <a class="btn btn--m btn--brand" href="quote.html#id=Q-530914">Revise in chat</a>
  <button type="button" class="btn btn--m btn--line" data-close>Cancel</button>
</div>`});
      return el;
    }

    const el=DV.openLayer({kind:'modal',label:'Trip changed after this quote',opener,html:`${DV.X}<h2>Trip changed after this quote</h2>
<p class="sub" data-usd-orig="3 details changed after this US$360 quote. Check with your supplier first.">3 details changed after this ${esc(quoteAmt)} quote. Check with your supplier first.</p>
<div class="b03-diff-list">${B03_STATE.pendingChanges.map(u=>`<div class="b03-diff-item"><strong>${esc(u.field)}</strong><span>${esc(u.from)} → <strong>${esc(u.to)}</strong></span></div>`).join('')}</div>
<label class="b03-chk-row">
  ${(DV.ui&&DV.ui.checkbox)?DV.ui.checkbox({id:'b03-pg-chk'}):`<span class="chk"><input type="checkbox" id="b03-pg-chk"><span class="chk-box" aria-hidden="true">${ic('i-chk-off','ic chk-off')}${ic('i-chk-on','ic chk-on')}${ic('i-chk-indet','ic chk-indet')}</span></span>`}
  <span data-usd-orig="Supplier confirmed US$360 under original terms">Supplier confirmed ${esc(quoteAmt)} under original terms</span>
</label>
<div class="b03-pg-foot">
  <a class="btn btn--m btn--brand" href="quote.html#id=Q-530914">Confirm in chat</a>
  <div class="b03-pg-subfoot">
    <button type="button" class="btn btn--m btn--brand-soft" id="b03-pg-go" disabled>Pay old quote</button>
    <button type="button" class="btn btn--m btn--line" id="b03-pg-discard">Discard edits &amp; pay</button>
  </div>
  <p class="b03-pg-note">Your edits stay if you leave checkout without paying.</p>
</div>`});
    const chk=$('#b03-pg-chk',el),go=$('#b03-pg-go',el),disc=$('#b03-pg-discard',el);
    chk.onchange=()=>{go.disabled=!chk.checked};
    disc.onclick=()=>{
      DV.closeLayer();
      toast('Opening original quote checkout');
      setTimeout(()=>{location.href='checkout.html#kind=quote&id=Q-530914'},450);
    };
    go.onclick=()=>{
      DV.closeLayer();
      B03_STATE.paidQuoteLocked=true;
      toast('Checkout locked to original quote');
      setTimeout(()=>{location.href='checkout.html#kind=quote&id=Q-530914'},450);
    };
  };

  const openRfqSyncPreviewModal=(opener,onDone)=>{
    let simPartial=false;
    const unsentQuotes=()=>B03_STATE.activeQuotes.filter(q=>!q.sent);
    const listQuotes=unsentQuotes().length?unsentQuotes():B03_STATE.activeQuotes;
    const el=DV.openLayer({kind:'modal',label:'Send trip updates to quote chat',opener,html:`${DV.X}<h2>Send trip updates to quote chat</h2>
<p class="sub">Review what changed and choose which active quotes receive this summary.</p>
<div class="b03-diff-list">
  ${B03_STATE.pendingChanges.map(u=>`<div class="b03-diff-item"><strong>${esc(u.field)}</strong><span>${esc(u.from)} → <strong>${esc(u.to)}</strong></span></div>`).join('')}
  <div class="b03-diff-item"><strong>Day 1 paid airport pickup</strong><span>Already booked · excluded</span></div>
</div>
<div class="pick-list" id="b03-rfq-picks">
  ${listQuotes.map(q=>DV.ui.pickRow({id:'rfq-'+q.id,value:q.id,avatar:q.av,title:q.name,sub:q.sub,checked:!q.sent})).join('')}
</div>
<div class="b03-rfq-note">
  <label for="b03-rfq-note-in">Optional note for suppliers</label>
  <textarea class="ta" id="b03-rfq-note-in" maxlength="200" placeholder="Add timing or room details…"></textarea>
  <div class="b03-note-meta"><button type="button" class="u" id="b03-rfq-sim-part" data-demo-only="1">Simulate 2nd quote timeout: Off</button><span class="num" id="b03-rfq-cnt">0 / 200</span></div>
</div>
<p class="field-err" id="b03-rfq-err" role="alert" hidden>${ic('i-alert')}<span></span></p>
<div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Cancel</button><button type="button" class="btn btn--m btn--brand" id="b03-rfq-send">Send update</button></div>`});
    const sendBtn=$('#b03-rfq-send',el),noteIn=$('#b03-rfq-note-in',el),cntEl=$('#b03-rfq-cnt',el),errEl=$('#b03-rfq-err',el);
    const syncPickState=()=>{
      const rows=$$('.pickrow',el);
      let checkedCnt=0;
      rows.forEach(r=>{const c=$('input',r).checked;r.classList.toggle('is-on',c);if(c)checkedCnt++});
      sendBtn.disabled=checkedCnt===0;
    };
    $$('.pickrow input',el).forEach(inp=>inp.onchange=syncPickState);
    syncPickState();
    noteIn.oninput=()=>{cntEl.textContent=`${noteIn.value.length} / 200`};
    $('#b03-rfq-sim-part',el)?.addEventListener('click',e=>{
      simPartial=!simPartial;
      e.currentTarget.textContent=`Simulate 2nd quote timeout: ${simPartial?'On':'Off'}`;
    });
    sendBtn.onclick=()=>{
      const picked=$$('.pickrow input:checked',el).map(i=>i.value);
      if(!picked.length)return;
      sendBtn.disabled=true;sendBtn.textContent='Sending…';errEl.hidden=true;
      setTimeout(()=>{
        if(simPartial&&picked.length>1){
          const okId=picked[0],failId=picked[1];
          const okQ=B03_STATE.activeQuotes.find(q=>q.id===okId);
          if(okQ)okQ.sent=true;
          const okRow=$('#rfq-'+okId,el)?.closest('.pickrow');
          if(okRow){$('input',okRow).checked=false;$('input',okRow).disabled=true;okRow.classList.remove('is-on')}
          simPartial=false;
          sendBtn.disabled=false;sendBtn.textContent='Retry failed quote';
          errEl.hidden=false;$('span',errEl).textContent=`Sent to ${okId}. ${failId} timed out — kept checked to retry.`;
          return;
        }
        picked.forEach(id=>{const q=B03_STATE.activeQuotes.find(x=>x.id===id);if(q)q.sent=true});
        B03_STATE.updateMsgSent=B03_STATE.activeQuotes.every(q=>q.sent);
        retireOldAiUndo();
        DV.closeLayer();
        toast(B03_STATE.updateMsgSent?'Latest updates shared in quote chat':`Sent update to ${picked.length} quote${picked.length>1?'s':''}`);
        if(onDone)onDone();
      },420);
    };
    return el;
  };

  const render=()=>{
    const changed=B03_STATE.quoteChangedAfter;
    const overlap=B03_STATE.payGuardOverlap;
    const allSynced=B03_STATE.activeQuotes.every(q=>q.sent);
    const quoteAmt=B03_STATE.currency==='CNY'?fmtPriceText('US$360','CNY'):'US$360';
    host.innerHTML=`
${changed||overlap?(allSynced&&!overlap?`<div class="b03-bar-quiet" id="b03-sync-bar" role="status"><span>${ic('i-check')}Updates shared in quote chat. Checkout still verifies until a new quote arrives.</span><button type="button" class="u" id="b03-pg-resync" data-demo-only="1">Reset sync</button></div>`:`<div class="b03-bar" id="b03-sync-bar" role="status">
  <div class="b03-bar-l${overlap?' is-danger':''}">${ic(overlap?'i-lock':'i-alert','ic ic-18')}<span>${overlap?'<strong>Overlaps paid stay (Order B-204517).</strong> Revise quote to avoid double payment.':'<strong>3 changes affect 2 active quotes.</strong> Send an update before paying.'}</span></div>
  <div class="b03-bar-acts">
    <button type="button" class="btn btn--s btn--line" id="b03-pg-overlap" data-demo-only="1">${overlap?'Show 3-change diff':'Test paid overlap'}</button>
    <button type="button" class="btn btn--s btn--line" id="b03-pg-nodiff" data-demo-only="1">Revert diff</button>
    ${overlap?'':'<button type="button" class="btn btn--s btn--brand-soft" id="b03-pg-send">Send update</button>'}
  </div>
</div>`):''}
<div class="b03-quote-card">
  <div class="b03-quote-top">
    <strong>Wuyuan Hillside Travel · Quote <span class="num" data-usd-orig="US$360">${esc(quoteAmt)}</span></strong>
    <span class="b03-badge${overlap?' is-danger':(changed?'':' is-ok')}">${ic(overlap||changed?'i-lock':'i-check')}<span>${overlap?'Paid overlap':(changed?'Needs confirmation':'Up to date')}</span></span>
  </div>
  <p>${overlap?'You already booked Lakeside Guesthouse separately. Ask the supplier to remove it first.':(changed?'Confirm the updated price before paying. Day 1 paid pickup is excluded.':'Matches your current trip details. Ready to pay.')}</p>
  <div class="b03-quote-acts">
    <button type="button" class="btn btn--s btn--brand-soft" id="b03-pg-pay">Proceed to checkout</button>
    <a class="btn btn--s btn--line" href="quote.html#id=Q-530914">Open chat</a>
  </div>
</div>`;
    $('#b03-pg-overlap',host)?.addEventListener('click',()=>{B03_STATE.payGuardOverlap=!B03_STATE.payGuardOverlap;B03_STATE.quoteChangedAfter=true;render()});
    $('#b03-pg-nodiff',host)?.addEventListener('click',()=>{B03_STATE.quoteChangedAfter=false;B03_STATE.payGuardOverlap=false;render();toast('Reverted to quoted terms')});
    $('#b03-pg-resync',host)?.addEventListener('click',()=>{B03_STATE.activeQuotes.forEach(q=>{q.sent=false});B03_STATE.updateMsgSent=false;render()});
    $('#b03-pg-send',host)?.addEventListener('click',e=>{openRfqSyncPreviewModal(e.currentTarget,render)});
    $('#b03-pg-pay',host)?.addEventListener('click',e=>{
      if(B03_STATE.quoteChangedAfter||B03_STATE.payGuardOverlap){openPayGuardModal(e.currentTarget);return}
      location.href='checkout.html#kind=quote&id=Q-530914';
    });
  };
  render();
  if(B03==='rfqsync')setTimeout(()=>openRfqSyncPreviewModal($('#b03-pg-send',host),render),180);
  if(B03_STATE.currency==='CNY')applyCurrency('CNY');
}

// [11c] S17 · 一期两步防误付第 1 步：报价已过期直接锁付
function renderB03QuoteExpired(){
  hideBaseNoise();
  const wrap=$('.wrap',scroll);if(!wrap)return;
  const quoteAmt=B03_STATE.currency==='CNY'?fmtPriceText('US$360','CNY'):'US$360';
  const host=document.createElement('div');
  host.id='b03-qexp-host';
  host.innerHTML=`
<div class="b03-bar" role="status"><div class="b03-bar-l is-danger">${ic('i-clock','ic ic-18')}<span><strong>Quote Q-530914 has expired.</strong> Ask the supplier to send a refreshed price.</span></div><a class="btn btn--s btn--brand-soft" href="quote.html#id=Q-530914">Back to supplier chat</a></div>
<div class="b03-quote-card">
  <div class="b03-quote-top">
    <strong>Wuyuan Hillside Travel · Quote <span class="num" data-usd-orig="US$360">${esc(quoteAmt)}</span></strong>
    <span class="b03-badge is-danger">${ic('i-clock')}<span>Expired</span></span>
  </div>
  <p>Valid until Dec 20, 2026 (Beijing Time). Checkout is locked until a refreshed quote arrives.</p>
  <div class="b03-quote-acts">
    <button type="button" class="btn btn--s btn--line" id="b03-qexp-open" data-demo-only="1">Check expired lock</button>
    <a class="btn btn--s btn--brand-soft" href="quote.html#id=Q-530914">Back to supplier chat</a>
  </div>
</div>`;
  wrap.prepend(host);
  const openExpModal=opener=>DV.openLayer({kind:'modal',label:'Quote expired',opener,html:`${DV.X}<h2>Quote expired</h2>
<p class="sub">This ${esc(quoteAmt)} quote has passed its expiry date. Return to the quote chat and ask the supplier for an updated price.</p>
<div class="b03-pg-foot">
  <a class="btn btn--m btn--brand" href="quote.html#id=Q-530914">Back to supplier chat</a>
  <button type="button" class="btn btn--m btn--line" data-close>Close</button>
</div>`});
  $('#b03-qexp-open',host)?.addEventListener('click',e=>openExpModal(e.currentTarget));
  setTimeout(()=>openExpModal($('#b03-qexp-open',host)),160);
}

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
    form?.insertAdjacentHTML('beforeend',`<div class="b03-captcha-box"><label for="b03-cap-in">Security check</label><div class="b03-captcha-row"><span class="b03-captcha-code num" id="b03-cap-code">${captchaCode}</span><input class="input" id="b03-cap-in" maxlength="4" placeholder="Enter 4 characters" aria-label="Security code"><button type="button" class="btn btn--s btn--line" id="b03-cap-ref">Refresh</button></div></div>`);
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
<div class="b03-fallback" style="margin-top:12px"><div class="b03-fallback-h is-ok">${ic('i-info','ic ic-20')}<div><strong>Editing paused while offline</strong><p>Export a bilingual PDF with Chinese driver addresses from the Share menu before departure so your trip stays readable without internet.</p></div></div><div class="b03-fallback-acts"><button type="button" class="btn btn--s btn--brand-soft" id="fb-pdf">Preview bilingual PDF</button></div></div>`,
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
    $('#bsub').textContent='Save a clean price-free copy with Chinese driver addresses';
    $('#acts').innerHTML=`<button type="button" class="btn btn--l btn--brand" id="b03-ro-pdf">Export bilingual PDF</button>`;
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
<button type="button" class="menu-item" role="menuitem" data-sh="pdf">${ic('i-file','ic ic-18')}Export bilingual PDF</button>`});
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
  // 默认态 2 首稿：原地升级已有 .think-box 为 D04 折叠核查条（零重复堆叠）+ A10 正文实体三件套柔闪
  const upgradeDefaultFirst=()=>{
    const firstBody=$('#first .msg-ai-body');
    if(!firstBody)return;
    const oldTh=$$('.think-box',firstBody);
    oldTh.forEach(x=>x.remove());
    firstBody.insertAdjacentHTML('afterbegin',checkBarHtml(3,4,['Checked Monday closures for your dates','Single hotel base kept for both nights','Nothing scheduled before 9 AM']));
    const f0=$('.facts li:first-child span',firstBody);
    if(f0&&!$('[data-b03-jump]',f0))f0.innerHTML=`<span>Wuyuan old town,</span> ${entityBtnHtml('huangling','i-pin','Huangling terraces')} <span>and quiet tea lanes</span>`;
  };
  upgradeDefaultFirst();
  setTimeout(upgradeDefaultFirst,320);
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(init,160));
else setTimeout(init,160);
})();
