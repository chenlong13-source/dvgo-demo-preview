// B04 v2.0.2 · 每日行程清单、画布内局部 AI 协作、原子级编辑、防机翻五语司机卡与单版纯白图文 A4 PDF 模板
// 严格遵循 DVGO v4.0 基线 + PRD-B04 v2.0（S01–S26 / T1–T8 / 18 态正交验收 · 100% 复用 DV.ui.* & DVTRIP.renderStopCard）。
(function(){
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const H=new URLSearchParams(location.hash.slice(1));
const B04=H.get('b04')||'';
const SUB=H.get('sub')||'';
const ic=(n,c='ic ic-16')=>`<svg class="${c}" aria-hidden="true"><use href="#${n}"/></svg>`;
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const toast=(m,o)=>{if(window.DVToast)window.DVToast(m,o);else if(window.DVTRIP&&window.DVTRIP.toast)window.DVTRIP.toast(m,o)};
const syncCur=()=>window.DVB03?.applyCurrency();
const isReadonly=()=>H.get('b03')==='readonly'||H.get('b03')==='readonly-client'||document.body.classList.contains('is-readonly-share');
const activeLiveTrip=()=>window.DVB03_ACTIVE_TRIP||null;
const activeCityObj=()=>{const rec=activeLiveTrip();if(!rec||!window.DVIntent)return null;const k=(rec.cityKeys&&rec.cityKeys[0])||'';return k?DVIntent.CITIES.find(c=>c.key===k)||null:null};
const T=()=>window.DVTRIP;
const isDesk=()=>!matchMedia('(max-width:1023px)').matches;
const panels=()=>$$('#daypanels-stack .daypanel').filter(p=>!p.hidden);
const curDay=()=>{const on=$('.day-strip .day.is-on');const n=+(on?.dataset.day||1);return panels().some(p=>+p.dataset.panel===n)?n:(+panels()[0]?.dataset.panel||1)};
const panelOf=n=>$(`#daypanels-stack .daypanel[data-panel="${n}"]`);
const dayTitle=n=>(panelOf(n)?.querySelector('.daysum b')?.childNodes[0]?.textContent||`Day ${n}`).trim();
const to12=hm=>{const [h,m]=hm.split(':').map(Number);const ap=h>=12?'PM':'AM';const hh=h%12||12;return `${hh}:${String(m).padStart(2,'0')} ${ap}`};
const curPax=()=>{const rec=activeLiveTrip();if(rec&&rec.pax!=null)return rec.pax;return B04_STATE.demoPax||(T()?.S.pax||1)};
const isAiBusy=()=>!!(window.DVB03?.isBusy?.())||B04_STATE.localAiBusy;

// 每次手动写操作或交易推进：收起常驻局部 AI 撤销条 + 禁用左栏旧撤回与「编辑重发」（S03 / S16）
function dismissLocalAiBar(){$$('.b04-ai-bar').forEach(b=>b.remove())}
function retireLeftUndoAndResend(){
  $$('.b03-edit-resend,[data-edit-resend]').forEach(b=>{b.disabled=true;b.hidden=true});
}
function pushReceipt(txt,undo){
  dismissLocalAiBar();
  retireLeftUndoAndResend();
  if(window.DVB03?.pushReceipt)window.DVB03.pushReceipt(txt,undo);
  else toast(txt,typeof undo==='function'?{undo}:undefined);
}

// 自由输入白名单脱敏（S21：放行酒店前台电话/中国区号固话/400-800/110-120-12306/航班车次，脱敏个人手机/护照/身份证/银行卡）
const SAFE_PHONE_WHITELIST=new Set(['0793-7368888','020-89138888','110','120','12306']);
function sanitizeFreeText(raw){
  let s=String(raw||''),masked=false;
  const keepTokens=[];
  // 先保护中国固话区号座机、400/800热线、急救热线、平台登记前台电话及标准航班/高铁车次号
  s=s.replace(/\b(?:0\d{2,3}-\d{7,8}|(?:400|800)-?\d{3}-?\d{4}|110|120|12306|[GDZTKCL]\d{1,4}|[A-Z]{2}\d{3,4})\b/g,m=>{
    const key=`__SAFE_${keepTokens.length}__`;keepTokens.push(m);return key;
  });
  // 脱敏 11 位个人手机号、护照号、18 位身份证号、13-19 位银行卡号
  const red=s
    .replace(/\b1[3-9]\d{9}\b/g,()=>{masked=true;return '1** **** ****'})
    .replace(/\b[EGPDS]\d{8}\b/gi,()=>{masked=true;return 'P********'})
    .replace(/\b\d{6}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx]\b/g,()=>{masked=true;return '******************'})
    .replace(/\b(?:\d[ -]?){13,19}\b/g,()=>{masked=true;return '**** **** ****'});
  const out=red.replace(/__SAFE_(\d+)__/g,(_,i)=>keepTokens[+i]||'');
  return {text:out,masked};
}

// PDF 顾问署名校验（T8 / S21：≤60字符纯文本，拦网址/域名/电话/邮箱/社媒引流词及 5 语 DVGO 官方仿冒词）
function validatePdfSignature(raw){
  const v=String(raw||'').replace(/[\r\n]+/g,' ').trim();
  if(!v)return {ok:true,clean:''};
  if(v.length>60)return {ok:false,msg:'Keep within 60 characters'};
  if(/(https?:\/\/|www\.|\b[a-z0-9-]+\.(?:com|cn|net|org|io|co|travel|app|me)\b)/i.test(v))return {ok:false,msg:'Remove links or domains'};
  if(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(v))return {ok:false,msg:'Remove email addresses'};
  if(/(?:\+?\d[\d\s-]{6,}\d)/.test(v))return {ok:false,msg:'Remove phone numbers'};
  if(/(?:wechat|weixin|whatsapp|telegram|line\s*id|微信|加我|私聊|微信号|@[\w.-]{2,})/i.test(v))return {ok:false,msg:'Remove social handles or contact prompts'};
  if(/(?:dvgo|官方|直营|客服|official|公式|officiel)/i.test(v))return {ok:false,msg:'Cannot include DVGO or official labels'};
  return {ok:true,clean:v};
}

// PDF 偏好服务端镜像（已登录走 localStorage 镜像，DVStore.signOut() 广播清空；游客当次内存暂存）
const PDF_PREF_KEY='dvgo-b04-pdf-prefs';
function loadPdfPrefs(){
  if(window.DVStore&&DVStore.getUser().signedIn){
    try{const p=JSON.parse(localStorage.getItem(PDF_PREF_KEY)||'null');if(p)return p}catch(_){}
  }
  return null;
}
function savePdfPrefs(p){
  if(window.DVStore&&DVStore.getUser().signedIn){
    try{localStorage.setItem(PDF_PREF_KEY,JSON.stringify(p))}catch(_){}
  }
}

// 重排后重建相邻两站之间的接驳条（有按天包车时自动切换「当日包车接驳」）
function relegs(ol,dayNum){
  if(!ol)return;
  const dn=dayNum||+(ol.closest('.daypanel')?.dataset.panel||1);
  const hasCar=(B04_STATE.companions[dn]||[]).some(c=>c.type==='car');
  $$(':scope > li.leg',ol).forEach(l=>l.remove());
  const st=$$(':scope > li.stop',ol);
  st.forEach((s,i)=>{
    if(i<st.length-1){
      const leg=document.createElement('li');leg.className='leg';
      leg.innerHTML=`<i></i><span>${hasCar?'Day car transfer · about 10 min':'Commute recalculated · about 10 min'}</span>`;
      s.after(leg);
    }
  });
}

function stopType(li){
  const id=li.dataset.id||'';
  if(li.dataset.pkg)return 'pkg';
  if(li.classList.contains('is-conflict')||id==='pickup'||li.dataset.paid)return 'paid';
  if(li.querySelector('.b04-biz-anchor'))return 'biz';
  if(li.classList.contains('stop--hotel'))return 'hotel';
  if(id==='stayOut')return 'checkout';
  if(id==='trainOut'||id==='trainBack')return 'intercity';
  if(li.classList.contains('stop--move'))return 'transit';
  if(/^(river|lunch|dinner|cook|b04-dine)/.test(id))return 'dining';
  return 'activity';
}
const isFixed=li=>['pkg','paid','biz','hotel','checkout','intercity','transit'].includes(stopType(li))||li.classList.contains('b04-locked');

const B04_STATE={
  curStay:{id:'lakeside',name:'Lakeside Guesthouse',nightly:86,nights:2,room:'Courtyard room · Breakfast included',paid:false,phone:'0793-7368888'},
  curTrain:{id:'g1382',code:'G1382',dep:'10:05',arr:'13:10',dur:'3h 5m',price:38,mode:'High-speed rail',selfBooked:false},
  // S07: 常规休闲行程首次进入随行栏默认留空，不硬塞包车/导游
  companions:{1:[],2:[],3:[]},
  pkgBound:false,
  pkgPaid:false,
  biz:false,
  noPax:false,
  demoPax:0,
  localAiBusy:false,
  aiCapReached:false,
  expiredNoRedate:false,
  inProgressPastDay1:false,
  s19StayPin:false,
  chunk8Expanded:false,
  customAddrs:{},
  pdfIncludePrice:true,
  pdfIncludeDriver:true,
  pdfPreparedBy:''
};
const _savedPdf=loadPdfPrefs();
if(_savedPdf){
  if(typeof _savedPdf.includePrice==='boolean')B04_STATE.pdfIncludePrice=_savedPdf.includePrice;
  if(typeof _savedPdf.preparedBy==='string')B04_STATE.pdfPreparedBy=_savedPdf.preparedBy;
}

/* ───────── 通用：左栏 S26 上下文胶囊挂载与卸载 ───────── */
let _ctxOwner=null;
function setCtx(label,owner='manual'){
  const ctx=$('#composer-ctx');
  _ctxOwner=owner;
  if(ctx){
    ctx.hidden=false;
    ctx.innerHTML=`${ic('i-sliders')}<span>Adjusting: ${esc(label)}</span><button type="button" aria-label="Clear" id="b04-ctx-x">${ic('i-x')}</button>`;
    $('#b04-ctx-x').onclick=()=>{ctx.hidden=true;_ctxOwner=null;$('#b04-replan-box')?.remove()};
  }
  if(owner==='manual'){
    if(T()&&!isDesk())T().setView('chat');
    $('#ask')?.focus();
  }
}
function clearCtxIfOwner(owner){
  if(_ctxOwner!==owner)return;
  const ctx=$('#composer-ctx');
  if(ctx)ctx.hidden=true;
  _ctxOwner=null;
}

/* ───────── 通用：Mindtrip 式右侧纯白贴边仅左阴影无遮罩抽屉（支持脏关闭底栏原地确认 S04） ───────── */
const B04_EXP_SVG=ic('i-expand-pane','ic ic-18');
const B04_COL_SVG=ic('i-collapse-pane','ic ic-18');
let _drawerGuard=null;
function closeB04Drawer(force=false){
  const d=$('#b04-drawer');
  if(!d)return;
  if(!force&&_drawerGuard&&_drawerGuard()){
    // S04: 脏关闭底栏原地确认，绝不叠二层嵌套弹窗
    if(!$('#b04-dirty-foot',d)){
      d.insertAdjacentHTML('beforeend',`<div class="b04-dirty-foot" id="b04-dirty-foot" role="alert"><strong>Unsaved changes</strong><div class="b04-dirty-acts"><button type="button" class="btn btn--s btn--line" id="b04-df-keep">Keep editing</button><button type="button" class="btn btn--s btn--danger" id="b04-df-drop">Discard &amp; close</button></div></div>`);
      $('#b04-df-keep',d).onclick=()=>$('#b04-dirty-foot',d)?.remove();
      $('#b04-df-drop',d).onclick=()=>closeB04Drawer(true);
    }
    return;
  }
  d.remove();
  _drawerGuard=null;
  clearCtxIfOwner('drawer');
  document.removeEventListener('keydown',onDrawerEsc);
}
function onDrawerEsc(e){if(e.key==='Escape')closeB04Drawer(false)}
function openB04Drawer({title,sub,tabsHtml='',bodyHtml,ctxLabel='',isDirty}){
  closeB04Drawer(true);
  _drawerGuard=typeof isDirty==='function'?isDirty:null;
  const d=document.createElement('aside');
  d.id='b04-drawer';d.className='layer b04-drawer';d.setAttribute('role','dialog');d.setAttribute('aria-modal','false');d.setAttribute('aria-label',title);
  const chatJumpHtml=ctxLabel?`<button type="button" class="btn btn--s btn--brand-soft b03-drawer-chat-btn" id="b04-d-chat">Edit in chat</button>`:'';
  d.innerHTML=`
${(window.DV&&DV.ui&&DV.ui.drawerHead)?DV.ui.drawerHead({title,sub,closeAttr:'id="b04-d-close"',expandId:'b04-d-expand',expandAttr:'',extraHtml:chatJumpHtml}):`<header class="dv-drawer-head b04-drawer-head"><div class="dv-drawer-ctrls b04-drawer-ctrls"><button type="button" class="detail-win-btn" id="b04-d-close" aria-label="Close" title="Close">${ic('i-x','ic ic-18')}</button><button type="button" class="detail-win-btn dv-drawer-exp b04-drawer-exp" id="b04-d-expand" aria-pressed="false" aria-label="Expand to full page" title="Expand to full page">${B04_EXP_SVG}</button></div><div class="dv-drawer-title b04-drawer-title"><h2>${esc(title)}</h2>${sub?`<p class="dv-drawer-sub b04-drawer-sub">${esc(sub)}</p>`:''}</div>${chatJumpHtml}</header>`}
${tabsHtml}
<div class="b04-drawer-body" id="b04-d-body">${bodyHtml}</div>`;
  document.body.append(d);
  $('#b04-d-close',d).onclick=()=>closeB04Drawer(false);
  $('#b04-d-chat',d)?.addEventListener('click',()=>{
    if(ctxLabel)setCtx(ctxLabel,'manual');
    closeB04Drawer(true);
  });
  const expBtn=$('#b04-d-expand',d);
  expBtn.onclick=()=>{
    const exp=d.classList.toggle('is-expanded');
    expBtn.classList.toggle('is-on',exp);
    expBtn.setAttribute('aria-pressed',String(exp));
    const lbl=exp?'Collapse to right drawer':'Expand to full page';
    expBtn.setAttribute('aria-label',lbl);
    expBtn.title=lbl;
    expBtn.innerHTML=exp?B04_COL_SVG:B04_EXP_SVG;
  };
  if(ctxLabel)setCtx(ctxLabel,'drawer');
  document.addEventListener('keydown',onDrawerEsc);
  return d;
}

/* ───────── 1. 渲染「当日随行服务横栏」+ S08 全人数段超载检测 + 连住中间日「续住提示条」 ───────── */
function mountCompanionBars(bizOnly=false){
  const pax=curPax();
  [1,2,3].forEach(day=>{
    const body=$(`#day-${day} .day-card-body`);
    if(!body)return;
    $(`#b04-comp-${day}`)?.remove();
    $(`#b04-ovl-${day}`)?.remove();
    const list=B04_STATE.companions[day]||[];
    const bar=document.createElement('div');
    bar.id=`b04-comp-${day}`;bar.className='b04-companion-bar'+(B04_STATE.pkgBound&&day<=3?' b04-pkg-hidden':'');
    const ro=isReadonly()||(B04_STATE.inProgressPastDay1&&day===1);
    const chips=list.map(c=>{
      const over=c.type==='car'&&c.seats&&pax>c.seats;
      const iconName=c.type==='car'?(over?'i-alert':'i-car'):c.type==='interpreter'?'i-lang':'i-user';
      const paidTag=c.paid?' · Paid':'';
      return ro
        ? `<span class="b04-comp-chip${over?' is-overload':''}">${ic(iconName)}<span>${esc(c.label)}${paidTag}</span></span>`
        : `<button type="button" class="b04-comp-chip${over?' is-overload':''}" data-comp-rm="${day}:${c.id}">${ic(iconName)}<span>${esc(c.label)}${paidTag}</span><span class="num">${esc(c.price)}</span>${c.paid?ic('i-lock'):ic('i-x')}</button>`;
    }).join('');
    const addLabel=B04_STATE.biz&&day<=2?'Add car or interpreter':'Add car / guide';
    bar.innerHTML=`<span class="b04-comp-lbl">Day services</span>${chips}${ro?'':`<button type="button" class="b04-comp-add" data-comp-add="${day}">${ic('i-plus')}<span>${addLabel}</span></button>`}`;
    const head=$('.day-section-head',body);
    if(head)head.after(bar);

    // S08: 检测该天是否存在核载不足的车辆（区分未付 vs L1 已付）
    const overloaded=list.find(c=>c.type==='car'&&c.seats&&pax>c.seats);
    if(overloaded&&!B04_STATE.pkgBound){
      const ov=document.createElement('div');
      ov.id=`b04-ovl-${day}`;ov.className='b04-overload-bar';ov.setAttribute('role','alert');
      ov.innerHTML=overloaded.paid
        ? `<div class="b04-overload-l">${ic('i-alert','ic ic-18')}<div><strong>Too many travellers for this vehicle</strong><p>${pax} travellers exceed your paid ${esc(overloaded.label)} (${overloaded.seats} seats). Paid vehicles stay locked.</p></div></div><div class="b04-pkg-acts"><a class="btn btn--s btn--line" href="order.html#id=B-204517">Open order</a><button type="button" class="btn btn--s btn--brand-soft" data-ovl-extra="${day}">Add extra vehicle</button></div>`
        : `<div class="b04-overload-l">${ic('i-alert','ic ic-18')}<div><strong>Too many travellers for this vehicle</strong><p>${pax} travellers exceed ${esc(overloaded.label)} (${overloaded.seats} seats). Direct booking paused.</p></div></div><div class="b04-pkg-acts"><button type="button" class="btn btn--s btn--brand-soft" data-ovl-swap="${day}">Change vehicle</button><a class="btn btn--s btn--line" href="quote.html#id=Q-530914">Request quote</a></div>`;
      bar.after(ov);
      $('[data-ovl-swap]',ov)?.addEventListener('click',()=>openAddDrawer(day,'items'));
      $('[data-ovl-extra]',ov)?.addEventListener('click',()=>openAddDrawer(day,'items'));
    }

    $$('[data-comp-rm]',bar).forEach(b=>b.onclick=()=>{
      const [dStr,cid]=b.dataset.compRm.split(':');
      const dNum=+dStr;
      const prev=[...(B04_STATE.companions[dNum]||[])];
      const removed=prev.find(x=>x.id===cid);
      if(removed&&removed.paid){
        modal('Paid service is locked',`<h2>This day service is already paid</h2><p class="sub">${esc(removed.label)} is paid and locked. Manage changes in Bookings.</p><div class="layer-foot"><a class="btn btn--m btn--line" href="order.html#id=B-204517">Open order</a><button type="button" class="btn btn--m btn--brand" data-close>Got it</button></div>`);
        return;
      }
      B04_STATE.companions[dNum]=prev.filter(x=>x.id!==cid);
      mountCompanionBars(bizOnly);
      relegs($(`#day-${dNum} .stops`),dNum);
      const undo=()=>{B04_STATE.companions[dNum]=prev;mountCompanionBars(bizOnly);relegs($(`#day-${dNum} .stops`),dNum)};
      pushReceipt(`Removed Day ${dNum} service: ${removed?removed.label:'item'}`,undo);
    });
    $('[data-comp-add]',bar)?.addEventListener('click',()=>openAddDrawer(day,'items'));
  });

  // Day 2 顶部放紧凑「续住提示条」（绝不重复放带价格的大酒店卡；跨昨日连住置灰换酒店 S22）
  const d2Stops=$('#day-2 .stops');
  $('#b04-stay-cont-2')?.remove();
  if(d2Stops){
    const ro=isReadonly();
    const lockCrossPast=B04_STATE.inProgressPastDay1;
    const swapCtrl=ro?'':(lockCrossPast
      ?'<span class="b04-stay-note">Check-in passed · use custom quote for remaining nights</span>'
      :'<button type="button" class="u" id="b04-swap-from-d2">Change stay</button>');
    d2Stops.insertAdjacentHTML('beforebegin',`
<div class="b04-stay-cont${B04_STATE.pkgBound?' b04-pkg-hidden':''}" id="b04-stay-cont-2">
  <div class="b04-stay-cont-l">${ic('i-bed')}<strong>Continuing stay · ${esc(B04_STATE.curStay.name)}</strong><span>${ro?`Night 2 of ${B04_STATE.curStay.nights}`:`Night 2 of ${B04_STATE.curStay.nights} · Price counted on Day 1`}</span></div>
  <div class="b04-stay-cont-acts"><button type="button" class="u driver-btn" data-driver="stayIn">${ic('i-pin','ic ic-14')}<span>Show to driver</span></button>${swapCtrl}</div>
</div>`);
    $('#b04-swap-from-d2')?.addEventListener('click',()=>openHotelSwapDrawer());
  }
  syncCur();
}

/* ───────── 2. 三合一右侧纯白无遮罩「添加到这一天」抽屉（含口译、核载过滤、L2 自购、脏关闭与过期分层） ───────── */
function openAddDrawer(day=2,initTab='items'){
  const draft={name:'Private studio visit with local potter',ctype:'Activity',time:'2:00 PM – 3:30 PM',zhAddr:'',note:'Bring business cards · 10 min taxi from hotel',selfBooked:false,touched:false};
  const tabs=`<div class="b04-drawer-tabs" role="tablist">
  <button type="button" class="chip chip--s" role="tab" data-atab="items" aria-selected="${initTab==='items'}">Bookable</button>
  <button type="button" class="chip chip--s" role="tab" data-atab="places" aria-selected="${initTab==='places'}">Places &amp; dining</button>
  <button type="button" class="chip chip--s" role="tab" data-atab="custom" aria-selected="${initTab==='custom'}">Custom</button>
</div>`;
  const d=openB04Drawer({
    title:`Add to Day ${day}`,
    sub:'',
    tabsHtml:tabs,
    bodyHtml:'',
    ctxLabel:`Day ${day} stops`,
    isDirty:()=>draft.touched
  });
  const body=$('#b04-d-body',d);
  const parseMins=s=>{
    const m24=String(s||'').match(/(\d{1,2}):(\d{2})(?!\s*[AP]M)/i);
    if(m24)return +m24[1]*60+ +m24[2];
    const m12=String(s||'').match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
    if(m12){let h=+m12[1]%12;if(/PM/i.test(m12[3]))h+=12;return h*60+ +m12[2]}
    return 9999;
  };
  const insertStop=cfg=>{
    const ol=$(`#day-${day} .stops`);
    if(!ol)return;
    const isDine=/Dining|Kitchen|Fish/i.test((cfg.kindLabel||'')+(cfg.name||''));
    const id=(isDine?'b04-dine-':'b04-add-')+Date.now();
    if(cfg.zhAddr)B04_STATE.customAddrs[id]={en:cfg.name,zh:cfg.name,addr:cfg.zhAddr,phone:B04_STATE.curStay.phone};
    const isCustomNoAddr=!cfg.img&&!cfg.zhAddr;
    const driverHtml=cfg.zhAddr
      ? `<button type="button" class="u driver-btn" data-driver="${id}">${ic('i-pin','ic ic-14')}<span>Show to driver</span></button>`
      : (isCustomNoAddr?`<button type="button" class="u driver-btn b04-driver-muted" data-driver-empty="${id}">${ic('i-pin','ic ic-14')}<span>Show to driver</span></button>`:'');
    const extBadge=cfg.selfBooked?`<span class="stop-lock b04-ext-badge">${ic('i-lock')}<span>Self-booked · editable</span></span>`:'';
    const html=window.DVTRIP&&DVTRIP.renderStopCard
      ?DVTRIP.renderStopCard({
        id,
        name:esc(cfg.name),
        desc:cfg.desc?esc(cfg.desc):'',
        img:cfg.img||'',
        ic:cfg.ic||(isDine?'fork':cfg.isBooked?'tea':'pin'),
        time:esc(cfg.time||''),
        kindLabel:cfg.kindLabel?esc(cfg.kindLabel):'',
        pickTag:cfg.isBooked?'Direct book':'',
        price:cfg.selfBooked?'Self-booked':(cfg.price?esc(cfg.price):''),
        priceUnit:cfg.selfBooked?'Excluded from total':(cfg.priceUnit?esc(cfg.priceUnit):''),
        isFree:cfg.isFree,
        in:!!cfg.isBooked,
        move:!cfg.img,
        noChev:true,
        attrs:cfg.selfBooked?'data-ext="custom" data-edited="1"':'data-edited="1"',
        metaExtraHtml:`${extBadge}${driverHtml}`,
        extraCls:`is-flash${!cfg.img?' is-custom':''}`
      },[id])
      :'';
    if(!html)return;
    const tmp=document.createElement('ul');tmp.innerHTML=html;
    const li=tmp.firstElementChild;
    const leg=document.createElement('li');
    leg.className='leg';
    leg.innerHTML=`<i></i><span>${esc(cfg.leg||'About 10 min transfer')}</span>`;
    const newMins=parseMins(cfg.time);
    const siblings=[...ol.children].filter(el=>el.classList.contains('stop')&&!el.classList.contains('stop--hotel')&&!el.classList.contains('stop--move')&&!el.dataset.pkg);
    const beforeStop=newMins<9999?siblings.find(el=>parseMins($('.time-t',el)?.textContent||'')>newMins):null;
    if(beforeStop){
      const prevEl=beforeStop.previousElementSibling;
      const anchor=(prevEl&&prevEl.classList.contains('leg'))?prevEl:beforeStop;
      ol.insertBefore(leg,anchor);
      ol.insertBefore(li,anchor);
    }else{
      if(ol.lastElementChild&&ol.lastElementChild.classList.contains('stop'))ol.append(leg);
      ol.append(li);
    }
    if(window.DVTRIP&&DVTRIP.syncDayCount)DVTRIP.syncDayCount(day);
    draft.touched=false;
    closeB04Drawer(true);
    syncCur();
    const undo=()=>{li.remove();leg.remove();if(window.DVTRIP&&DVTRIP.syncDayCount)DVTRIP.syncDayCount(day)};
    pushReceipt(`Added "${cfg.name}" to Day ${day}`,undo);
  };

  // S07: 随行加车同日防重温和确认
  const addCompanion=item=>{
    const cur=B04_STATE.companions[day]||[];
    const hasCarToday=cur.some(x=>x.type==='car')||(B04_STATE.pkgBound&&day<=3);
    const commit=()=>{
      const prev=[...cur];
      B04_STATE.companions[day]=[...prev,item];
      mountCompanionBars(false);
      relegs($(`#day-${day} .stops`),day);
      closeB04Drawer(true);
      const undo=()=>{B04_STATE.companions[day]=prev;mountCompanionBars(false);relegs($(`#day-${day} .stops`),day)};
      pushReceipt(`Added Day ${day}: ${item.label}`,undo);
    };
    if(item.type==='car'&&hasCarToday){
      const el=modal('Day car already included',`<h2>A day car is already included today</h2><p class="sub">Day ${day} already has a private vehicle or transfer. Add an extra vehicle anyway?</p><div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Keep current</button><button type="button" class="btn btn--m btn--brand" id="b04-dupcar-ok">Add anyway</button></div>`);
      $('#b04-dupcar-ok',el).onclick=()=>{DV.closeLayer();commit()};
      return;
    }
    commit();
  };

  const renderTab=tab=>{
    $$('[data-atab]',d).forEach(b=>b.setAttribute('aria-selected',String(b.dataset.atab===tab)));
    const rec=activeLiveTrip();
    const cityObj=activeCityObj();
    const destName=rec?(rec.dest||rec.name):'Wuyuan';
    const pax=curPax();
    if(tab==='items'){
      // S22: 过期未改期仅拦截实时库存页签，Places & Custom 照常可用
      if(B04_STATE.expiredNoRedate){
        body.innerHTML=`<div class="b04-empty-day"><strong>Original dates have passed</strong><p>Update your trip dates to view live availability and current rates.</p><div class="b04-empty-acts"><button type="button" class="btn btn--s btn--brand" id="b04-exp-redate">Update dates</button><button type="button" class="btn btn--s btn--line" id="b04-exp-to-pl">Browse places instead</button></div></div>`;
        $('#b04-exp-redate',body).onclick=()=>{B04_STATE.expiredNoRedate=false;toast('Trip dates updated · Live availability refreshed');renderTab('items')};
        $('#b04-exp-to-pl',body).onclick=()=>renderTab('places');
        return;
      }
      // T4 / S08: 动态按总人数过滤核载足够的车型（散客小团隐藏 19 座中巴防场景错位）
      const vehicles=[
        {id:'car-4',seats:4,label:'4-seat Comfort Sedan (8h)',price:'US$85/day',amt:85,sub:'Up to 4 travellers · Replaces taxi estimate'},
        {id:'car-7',seats:7,label:'Private 7-seat MPV (8h)',price:'US$120/day',amt:120,sub:'Up to 7 travellers · Replaces taxi estimate'},
        {id:'car-19',seats:19,minPax:7,label:'19-seat Tour Minibus (8h)',price:'US$240/day',amt:240,sub:'Up to 19 travellers · Group coach'}
      ].filter(v=>v.seats>=pax&&(!v.minPax||pax>=v.minPax));
      const pkgNote=(B04_STATE.pkgBound&&day<=3)?`<div class="b04-overlap-warn" role="status"><span class="b04-overlap-l">${ic('i-info')}<span>Days 1–3 follow your bound package · Stays are already included. Free-time add-ons stay editable.</span></span></div>`:'';
      const busyDis=isAiBusy()?' disabled':'';
      if(rec){
        const hls=(cityObj&&cityObj.highlights||[]).filter(h=>h.price>0).slice(0,3);
        body.innerHTML=`${pkgNote}<div class="b04-swap-list">
  ${hls.map((h,i)=>`<div class="b04-swap-item"><div class="ph"><img src="img/${h.img}" alt=""></div><div class="b04-swap-info"><strong>${esc(h.en)}</strong><p>${esc(h.descEn)}</p></div><div class="b04-swap-end"><b class="num" data-usd-orig="US$${h.price}">${DV.usd(h.price)}<small>per person</small></b><button type="button" class="btn btn--s btn--brand-soft" data-add-dyn="${i}"${busyDis}>Add to Day ${day}</button></div></div>`).join('')}
  ${vehicles.map(v=>`<div class="b04-swap-item"><div class="b04-swap-ic" aria-hidden="true">${ic('i-car','ic ic-24')}</div><div class="b04-swap-info"><strong>${esc(v.label)}</strong><p>${esc(v.sub)}</p></div><div class="b04-swap-end"><b class="num" data-usd-orig="US$${v.amt}">${DV.usd(v.amt)}<small>per vehicle</small></b><button type="button" class="btn btn--s btn--brand-soft" data-add-veh="${v.id}"${busyDis}>Add day service</button></div></div>`).join('')}
  <div class="b04-swap-item"><div class="b04-swap-ic" aria-hidden="true">${ic('i-lang','ic ic-24')}</div><div class="b04-swap-info"><strong>EN–ZH Business Interpreter (Full day)</strong><p>Trade fair, factory &amp; meeting interpretation</p></div><div class="b04-swap-end"><b class="num" data-usd-orig="US$95">${DV.usd(95)}<small>per day</small></b><button type="button" class="btn btn--s btn--brand-soft" data-add-comp="interpreter"${busyDis}>Add day service</button></div></div>
  <div class="b04-swap-item"><div class="b04-swap-ic" aria-hidden="true">${ic('i-user','ic ic-24')}</div><div class="b04-swap-info"><strong>English-speaking local guide (Full day)</strong><p>Full-day guide for Day ${day}</p></div><div class="b04-swap-end"><b class="num" data-usd-orig="US$45">${DV.usd(45)}<small>per day</small></b><button type="button" class="btn btn--s btn--brand-soft" data-add-comp="guide"${busyDis}>Add day service</button></div></div>
</div>`;
        $$('[data-add-dyn]',body).forEach(btn=>btn.onclick=()=>{
          const h=hls[+btn.dataset.addDyn];if(!h)return;
          insertStop({name:h.en,desc:h.descEn,img:h.img.replace(/\.(jpg|png|webp)$/i,''),ic:'pin',time:'15:00 – 17:00',kindLabel:h.tagEn||'Activity',price:DV.usd(h.price),priceUnit:'Direct · per person',isBooked:true,leg:'About 15 min transfer'});
        });
      }else{
        body.innerHTML=`${pkgNote}<div class="b04-swap-list">
  <div class="b04-swap-item"><div class="ph"><img src="img/tea.jpg" alt="Tea class"></div><div class="b04-swap-info"><strong>Courtyard Tea Roasting Class</strong><p>Activity · 2h · English host · Free cancel 48h ahead</p></div><div class="b04-swap-end"><b class="num">US$29<small>per person</small></b><button type="button" class="btn btn--s btn--brand-soft" data-add-item="tea"${busyDis}>Add to Day ${day}</button></div></div>
  <div class="b04-swap-item"><div class="ph"><img src="img/lunch.jpg" alt="Cooking class"></div><div class="b04-swap-info"><strong>Huizhou Farmhouse Cooking Class</strong><p>Activity · 2.5h · Market walk and lunch</p></div><div class="b04-swap-end"><b class="num">US$42<small>per person</small></b><button type="button" class="btn btn--s btn--brand-soft" data-add-item="cook"${busyDis}>Add to Day ${day}</button></div></div>
  ${vehicles.map(v=>`<div class="b04-swap-item"><div class="b04-swap-ic" aria-hidden="true">${ic('i-car','ic ic-24')}</div><div class="b04-swap-info"><strong>${esc(v.label)}</strong><p>${esc(v.sub)}</p></div><div class="b04-swap-end"><b class="num">US$${v.amt}<small>per vehicle</small></b><button type="button" class="btn btn--s btn--brand-soft" data-add-veh="${v.id}"${busyDis}>Add day service</button></div></div>`).join('')}
  <div class="b04-swap-item"><div class="b04-swap-ic" aria-hidden="true">${ic('i-lang','ic ic-24')}</div><div class="b04-swap-info"><strong>EN–ZH Interpreter (Full day)</strong><p>Bilingual companion for visits or meetings</p></div><div class="b04-swap-end"><b class="num">US$95<small>per day</small></b><button type="button" class="btn btn--s btn--brand-soft" data-add-comp="interpreter"${busyDis}>Add day service</button></div></div>
  <div class="b04-swap-item"><div class="b04-swap-ic" aria-hidden="true">${ic('i-user','ic ic-24')}</div><div class="b04-swap-info"><strong>English-speaking local guide (Full day)</strong><p>${B04_STATE.biz&&day<=2?'Optional on business days':'Full-day guide for Day '+day}</p></div><div class="b04-swap-end"><b class="num">US$45<small>per day</small></b><button type="button" class="btn btn--s btn--brand-soft" data-add-comp="guide"${busyDis}>Add day service</button></div></div>
</div>`;
        $('[data-add-item="tea"]',body)?.addEventListener('click',()=>insertStop({name:'Courtyard Tea Roasting Class',desc:'English host · Free cancellation 48h ahead',img:'tea',ic:'tea',time:'15:00 – 17:00',kindLabel:'Activity · 2h',price:'US$29',priceUnit:'Direct · per person',isBooked:true,leg:'400 m · 5 min walk'}));
        $('[data-add-item="cook"]',body)?.addEventListener('click',()=>insertStop({name:'Huizhou Farmhouse Cooking Class',desc:'Includes morning market walk and lunch',img:'lunch',ic:'fork',time:'11:00 – 13:30',kindLabel:'Activity · 2.5h',price:'US$42',priceUnit:'Direct · per person',isBooked:true,leg:'600 m · 8 min walk'}));
      }
      $$('[data-add-veh]',body).forEach(btn=>btn.onclick=()=>{
        const v=vehicles.find(x=>x.id===btn.dataset.addVeh);if(!v)return;
        addCompanion({id:'c-'+Date.now(),type:'car',seats:v.seats,label:v.label.replace(/\s*\(8h\)/,''),price:v.price});
      });
      $$('[data-add-comp]',body).forEach(btn=>btn.onclick=()=>{
        const kind=btn.dataset.addComp;
        const item=kind==='interpreter'
          ?{id:'int-'+Date.now(),type:'interpreter',label:'EN–ZH Business Interpreter',price:'US$95/day'}
          :{id:'g-'+Date.now(),type:'guide',label:'English-speaking local guide',price:'US$45/day'};
        addCompanion(item);
      });
      syncCur();
    }else if(tab==='places'){
      const placeList=rec
        ?(cityObj&&cityObj.highlights||[]).map((h,i)=>({id:`dyn-pl-${i}`,name:h.en,zh:h.zh,desc:h.descEn,img:`img/${h.img}`,rawImg:h.img.replace(/\.(jpg|png|webp)$/i,''),price:h.price?`About ${DV.usd(h.price)}`:'Free',rawP:h.price,unit:h.price?'ticket est.':'no ticket',ic:/Food|Dining/i.test(h.tagEn)?'fork':'pin',kind:h.tagEn||'Place',time:'14:30 – 16:00'}))
        :[
          {id:'bridge',name:'Song Dynasty Rainbow Bridge',zh:'彩虹桥',desc:'Landmark · Open 07:30–17:30 · 25 min drive from old town',img:'img/pool-stone-bridge.jpg',rawImg:'pool-stone-bridge',price:'About US$9',rawP:9,unit:'ticket est.',ic:'gate',kind:'Landmark',time:'14:30 – 16:00'},
          {id:'fish',name:'Old Lane River Fish Kitchen',zh:'老巷溪鱼馆',desc:'Dining · Local Huizhou dishes · Opening hours to confirm',img:'img/pool-street-lantern.jpg',rawImg:'pool-street-lantern',price:'About US$18',rawP:18,unit:'per person',ic:'fork',kind:'Dining',time:'18:30 – 20:00'}
        ];
      const searchCat=(window.DV&&DV.ui&&DV.ui.emptyCat)?DV.ui.emptyCat('search',{size:'md'}):'';
      body.innerHTML=`<input class="input" id="b04-place-q" placeholder="Search verified places in ${esc(destName)}…" aria-label="Search places">
<div class="b04-swap-list" id="b04-pl-list">${placeList.map(p=>`<div class="b04-swap-item" data-pl-search="${esc((p.name+' '+p.zh+' '+p.desc).toLowerCase())}"><div class="ph"><img src="${p.img}" alt="${esc(p.name)}"></div><div class="b04-swap-info"><strong>${esc(p.name)}</strong><p>${esc(p.desc)}</p></div><div class="b04-swap-end"><b class="num">${esc(p.price)}<small>${esc(p.unit)}</small></b><button type="button" class="btn btn--s btn--brand-soft" data-add-pl="${p.id}">Add</button></div></div>`).join('')}</div>
<div class="b04-pl-empty" id="b04-pl-empty"${placeList.length?' hidden':''}>${searchCat}<strong>No matching places</strong><p>Try another keyword or add a custom stop.</p><div class="b04-pl-empty-acts"><button type="button" class="btn btn--s btn--brand-soft" id="b04-pl-clear">Clear search</button><button type="button" class="btn btn--s btn--line" id="b04-pl-custom">Custom stop</button></div></div>`;
      const qIn=$('#b04-place-q',body),emptyEl=$('#b04-pl-empty',body),clearBtn=$('#b04-pl-clear',body);
      const syncPlaceEmpty=()=>{
        const q=qIn?qIn.value.trim().toLowerCase():'';
        let vis=0;
        $$('#b04-pl-list .b04-swap-item',body).forEach(row=>{
          const hide=!!q&&!(row.dataset.plSearch||'').includes(q);
          row.hidden=hide;
          if(!hide)vis++;
        });
        if(emptyEl)emptyEl.hidden=vis>0;
        if(clearBtn)clearBtn.hidden=!q;
      };
      if(qIn)qIn.oninput=syncPlaceEmpty;
      if(clearBtn)clearBtn.onclick=()=>{if(qIn){qIn.value='';qIn.focus()}syncPlaceEmpty()};
      $('#b04-pl-custom',body)?.addEventListener('click',()=>renderTab('custom'));
      syncPlaceEmpty();
      $$('[data-add-pl]',body).forEach(btn=>btn.onclick=()=>{
        const p=placeList.find(x=>x.id===btn.dataset.addPl);if(!p)return;
        insertStop({name:p.name,desc:p.desc,img:p.rawImg,ic:p.ic,time:p.time,kindLabel:p.kind,price:p.price,priceUnit:p.unit,isFree:p.rawP===0,leg:'About 15 min drive'});
      });
      syncCur();
    }else{
      const chkSelf=DV.ui.checkbox({id:'b04-cf-self',checked:draft.selfBooked});
      body.innerHTML=`<form class="b04-form-grid" id="b04-custom-form">
  <div class="b04-field"><div class="b04-field-head"><label for="b04-cf-name">Stop name</label><span class="b04-cnt num" id="b04-cf-nc">${draft.name.length}/80</span></div><input class="input" id="b04-cf-name" maxlength="90" required placeholder="e.g. Meet ceramics studio partner" value="${esc(draft.name)}"></div>
  <div class="b04-field"><label>Category</label><div class="b04-type-pills">${['Activity','Fixed schedule','Dining','Free time'].map(c=>`<button type="button" class="chip chip--s" aria-pressed="${draft.ctype===c}" data-ctype="${c}">${c}</button>`).join('')}</div></div>
  <div class="b04-field"><label for="b04-cf-time">Time slot</label><input class="input num" id="b04-cf-time" value="${esc(draft.time)}"></div>
  <div class="b04-field"><div class="b04-field-head"><label for="b04-cf-addr">Chinese address (optional · for driver card)</label><span class="b04-cnt num" id="b04-cf-ac">${draft.zhAddr.length}/150</span></div><input class="input" id="b04-cf-addr" maxlength="160" placeholder="e.g. 江西省上饶市婺源县紫阳镇老街 88 号" value="${esc(draft.zhAddr)}"></div>
  <div class="b04-field"><div class="b04-field-head"><label for="b04-cf-note">Note (optional)</label><span class="b04-cnt num" id="b04-cf-tc">${draft.note.length}/300</span></div><input class="input" id="b04-cf-note" maxlength="320" placeholder="Contact or dietary note" value="${esc(draft.note)}"></div>
  <label class="b04-chk-inline">${chkSelf}<span>Mark as self-booked (excluded from DVGO total)</span></label>
  <div><button type="submit" class="btn btn--m btn--brand" id="b04-cf-go"${isAiBusy()?' disabled':''}>Add custom stop to Day ${day}</button></div>
</form>`;
      const nmIn=$('#b04-cf-name',body),adIn=$('#b04-cf-addr',body),ntIn=$('#b04-cf-note',body),tmIn=$('#b04-cf-time',body),sfIn=$('#b04-cf-self',body),goBtn=$('#b04-cf-go',body);
      const syncValid=()=>{
        draft.name=nmIn.value;draft.zhAddr=adIn.value;draft.note=ntIn.value;draft.time=tmIn.value;draft.selfBooked=sfIn.checked;
        const nLen=nmIn.value.trim().length,aLen=adIn.value.trim().length,tLen=ntIn.value.trim().length;
        const nc=$('#b04-cf-nc',body),ac=$('#b04-cf-ac',body),tc=$('#b04-cf-tc',body);
        nc.textContent=`${nLen}/80`;nc.classList.toggle('is-err',nLen===0||nLen>80);
        ac.textContent=`${aLen}/150`;ac.classList.toggle('is-err',aLen>150);
        tc.textContent=`${tLen}/300`;tc.classList.toggle('is-err',tLen>300);
        goBtn.disabled=isAiBusy()||nLen===0||nLen>80||aLen>150||tLen>300;
      };
      [nmIn,adIn,ntIn,tmIn].forEach(el=>el.addEventListener('input',()=>{draft.touched=true;syncValid()}));
      sfIn.addEventListener('change',()=>{draft.touched=true;syncValid()});
      $$('[data-ctype]',body).forEach(p=>p.onclick=()=>{
        draft.ctype=p.dataset.ctype;draft.touched=true;
        $$('[data-ctype]',body).forEach(x=>x.setAttribute('aria-pressed',String(x===p)));
      });
      $('#b04-custom-form',body).onsubmit=e=>{
        e.preventDefault();
        const sNm=sanitizeFreeText(nmIn.value.trim());
        const sAd=sanitizeFreeText(adIn.value.trim());
        const sNt=sanitizeFreeText(ntIn.value.trim());
        if(sNm.masked||sAd.masked||sNt.masked)toast('ID or phone number masked for privacy',{info:true});
        insertStop({
          name:sNm.text||'Custom stop',
          desc:sNt.text||draft.ctype,
          zhAddr:sAd.text,
          selfBooked:sfIn.checked,
          ic:/Dining/i.test(draft.ctype)?'fork':/Fixed/i.test(draft.ctype)?'lock':'pin',
          time:tmIn.value.trim()||'2:00 PM',
          kindLabel:draft.ctype,
          price:'Custom',
          priceUnit:'Self-added'
        });
      };
    }
  };
  $$('[data-atab]',d).forEach(b=>b.onclick=()=>renderTab(b.dataset.atab));
  renderTab(initTab);
}

/* ───────── 3. 右侧纯白无遮罩「换同城酒店」抽屉（含 3 项诚实履约属性标 · 缺属性标「待确认」· 零假评分） ───────── */
const STAY_KEY={lakeside:'lakeside',courtyard:'inn',hillview:'hillview'};
function ensureHillview(){
  if(window.DV&&DV.STAYS&&!DV.STAYS.hillview)DV.STAYS.hillview={name:'Huangling Terrace Boutique Hotel',img:'pool-room-forest',href:'detail.html',rooms:[{n:'Valley-view room',p:118}]};
  const t=T();if(t&&t.S.room&&t.S.room.hillview==null)t.S.room.hillview=0;
}
function applyStay(st){
  B04_STATE.curStay={...B04_STATE.curStay,...st};
  const cont=$('#b04-stay-cont-2 strong');if(cont)cont.textContent=`Continuing stay · ${st.name}`;
  const t=T();
  if(t&&STAY_KEY[st.id]){ensureHillview();t.S.stay=STAY_KEY[st.id];t.renderAll();t.renderMoney(true);t.renderDays(['stayIn','stayOut'],true)}
  $('#b04-stay-cont-2')?.classList.remove('is-flash');void $('#b04-stay-cont-2')?.offsetWidth;$('#b04-stay-cont-2')?.classList.add('is-flash');
}
function openHotelSwapDrawer(){
  if(B04_STATE.expiredNoRedate){
    const d=openB04Drawer({
      title:'Change stay in Wuyuan',
      sub:'Original dates have passed',
      ctxLabel:'Wuyuan stay',
      bodyHtml:`<div class="b04-empty-day"><strong>Original dates have passed</strong><p>Update your trip dates to see live room availability and current rates.</p><div class="b04-empty-acts"><button type="button" class="btn btn--s btn--brand" id="b04-hs-redate">Update dates</button></div></div>`
    });
    $('#b04-hs-redate',d).onclick=()=>{B04_STATE.expiredNoRedate=false;toast('Trip dates updated · Room rates refreshed');openHotelSwapDrawer()};
    return;
  }
  const rec=activeLiveTrip();
  if(rec){
    const dest=rec.dest||rec.name,base=rec.unitStay||118,nightsCnt=Math.max(1,(rec.days||3)-1);
    const options=[
      {id:'std',name:`${dest} Quiet Courtyard Inn`,nightly:Math.max(68,base-24),img:'img/pool-room-wood.jpg',meta:`Central ${dest} · Breakfast included`,attrs:[['Foreign guests accepted',1],['Family room · To confirm',0],['10 min to main square',1]]},
      {id:'cur',name:`${dest} Boutique Courtyard Stay`,nightly:base,img:'img/pool-pond-house.jpg',meta:`Matched stay · Quiet rooms`,attrs:[['Foreign guests accepted',1],['Elevator & family room',1],['8 min to main square',1]]},
      {id:'up',name:`${dest} Heritage Sanctuary Hotel`,nightly:base+42,img:'img/pool-room-forest.jpg',meta:`Upgraded stay · Lounge & late check-out`,attrs:[['Foreign guests accepted',1],['Elevator & family room',1],['Distance · To confirm',0]]}
    ];
    const np=rec.pax==null;
    const d=openB04Drawer({
      title:`Change stay in ${dest}`,
      sub:np?'Travellers not set · Per-night rates only':`Updates all ${nightsCnt} nights in ${dest} together`,
      ctxLabel:`${dest} stay`,
      bodyHtml:`<div class="b04-swap-list" id="b04-hs-list"></div>`
    });
    const list=$('#b04-hs-list',d);
    list.innerHTML=options.map(h=>{
      const isCur=h.nightly===base;
      const per=h.nightly-base;
      const diffTxt=per===0?'Current stay':(per>0?`+${DV.usd(per)} / night`:`−${DV.usd(Math.abs(per))} / night`);
      return `<div class="b04-swap-item${isCur?' is-cur':''}"><div class="ph"><img src="${h.img}" alt="${esc(h.name)}"></div><div class="b04-swap-info"><strong>${esc(h.name)}</strong><p>${esc(h.meta)}</p><div class="b04-htl-attrs">${h.attrs.map(([t,ok])=>`<span class="b04-attr-tag${ok?' is-ok':''}">${esc(t)}</span>`).join('')}</div></div><div class="b04-swap-end"><b class="num">${diffTxt}</b><span class="num">${DV.usd(h.nightly)}/night</span>${isCur?'<span class="b04-included-tag">'+ic('i-check')+'<span>In your trip</span></span>':`<button type="button" class="btn btn--s btn--brand-soft" data-pick-htl="${h.id}">Select for ${nightsCnt}N</button>`}</div></div>`;
    }).join('');
    $$('[data-pick-htl]',list).forEach(b=>b.onclick=()=>{
      const chosen=options.find(x=>x.id===b.dataset.pickHtl);if(!chosen)return;
      closeB04Drawer(true);
      const calc=(rec.pax!=null&&rec.pax<7&&window.DVIntent)?DVIntent.calcBudgetForPax(rec.days||3,rec.pax,chosen.nightly):{budgetLo:null,budgetHi:null};
      if(window.DVB03_SYNC_LIVE)DVB03_SYNC_LIVE({unitStay:chosen.nightly,budgetLo:calc.budgetLo,budgetHi:calc.budgetHi});
      const h4=$('#day-1 .stop--hotel h4');if(h4)h4.textContent=`Check in · ${chosen.name}`;
      pushReceipt(`Switched stay in ${dest} to ${chosen.name}`);
    });
    syncCur();return;
  }
  const options=[
    {id:'lakeside',name:'Lakeside Guesthouse',nightly:86,img:'img/stay.jpg',meta:'Old town · Breakfast included · Free cancel 3d ahead',attrs:[['Foreign guests accepted',1],['Elevator & step-free',0],['6 min walk to Old Street',0]]},
    {id:'courtyard',name:'Old Street Courtyard Inn',nightly:72,img:'img/pool-room-wood.jpg',meta:'Old town lane · Quiet garden rooms',attrs:[['Foreign guests accepted',1],['Elevator · To confirm',0],['4 min walk to Old Street',0]]},
    {id:'hillview',name:'Huangling Terrace Boutique Hotel',nightly:118,img:'img/pool-room-forest.jpg',meta:'Valley view · Shuttle to Huangling gate',attrs:[['Foreign guests · To confirm',0],['Elevator & family room',0],['5 min drive to Huangling',0]]}
  ];
  const np=B04_STATE.noPax;
  const d=openB04Drawer({
    title:'Change stay in Wuyuan',
    sub:np?'Travellers not set · Per-night difference only':`Updates all ${B04_STATE.curStay.nights} nights together`,
    ctxLabel:'Wuyuan stay',
    bodyHtml:`<div class="b04-swap-list" id="b04-hs-list"></div>`
  });
  const list=$('#b04-hs-list',d);
  list.innerHTML=options.map(h=>{
    const isCur=h.id===B04_STATE.curStay.id;
    const per=h.nightly-B04_STATE.curStay.nightly;
    const diff=per*B04_STATE.curStay.nights;
    const diffTxt=per===0?'Current stay':np?(per>0?`+US$${per} / night`:`-US$${Math.abs(per)} / night`):(diff>0?`+US$${diff} total`:`-US$${Math.abs(diff)} total`);
    const subTxt=np?`US$${h.nightly}/night · per room`:`US$${h.nightly}/night · US$${h.nightly*B04_STATE.curStay.nights} for 2N`;
    return `<div class="b04-swap-item${isCur?' is-cur':''}"><div class="ph"><img src="${h.img}" alt="${esc(h.name)}"></div><div class="b04-swap-info"><strong>${esc(h.name)}</strong><p>${esc(h.meta)}</p><div class="b04-htl-attrs">${h.attrs.map(([t,ok])=>`<span class="b04-attr-tag${ok?' is-ok':''}">${esc(t)}</span>`).join('')}</div></div><div class="b04-swap-end"><b class="num">${diffTxt}</b><span class="num">${subTxt}</span>${isCur?'<span class="b04-included-tag">'+ic('i-check')+'<span>In your trip</span></span>':`<button type="button" class="btn btn--s btn--brand-soft" data-pick-htl="${h.id}"${isAiBusy()?' disabled':''}>Select for all 2 nights</button>`}</div></div>`;
  }).join('');
  $$('[data-pick-htl]',list).forEach(b=>b.onclick=()=>{
    const chosen=options.find(x=>x.id===b.dataset.pickHtl);if(!chosen)return;
    const prev={...B04_STATE.curStay};
    closeB04Drawer(true);
    applyStay({id:chosen.id,name:chosen.name,nightly:chosen.nightly});
    if(np)patchNoPax();
    const undo=()=>{applyStay(prev);if(B04_STATE.noPax)patchNoPax()};
    pushReceipt(`Stay updated (all 2N): ${chosen.name}`,undo);
  });
  syncCur();
}

/* ───────── 4. 右侧纯白无遮罩「换城际车次 / 交通方式」抽屉（含 S06 删自购联动 & S22 过期拦截） ───────── */
function openRailSwapDrawer(){
  if(B04_STATE.expiredNoRedate){
    const d=openB04Drawer({
      title:'Change intercity transport',
      sub:'Original dates have passed',
      ctxLabel:'Intercity transport',
      bodyHtml:`<div class="b04-empty-day"><strong>Original dates have passed</strong><p>Update your trip dates to see live rail and flight schedules.</p><div class="b04-empty-acts"><button type="button" class="btn btn--s btn--brand" id="b04-rs-redate">Update dates</button></div></div>`
    });
    $('#b04-rs-redate',d).onclick=()=>{B04_STATE.expiredNoRedate=false;toast('Trip dates updated · Schedules refreshed');openRailSwapDrawer()};
    return;
  }
  const rec=activeLiveTrip();
  if(rec){
    const dest=rec.dest||rec.name;
    const trains=[
      {id:'g1',code:'High-speed rail · Morning direct',dep:'08:30',arr:'11:10',dur:'2h 40m · Direct',price:36},
      {id:'g2',code:'High-speed rail · Midday direct',dep:'10:15',arr:'12:55',dur:'2h 40m · Direct',price:36},
      {id:'mpv',code:'Private intercity MPV',dep:'09:00',arr:'13:00',dur:'4h · Door-to-door',price:175}
    ];
    const d=openB04Drawer({
      title:`Change intercity transport · to ${dest}`,
      sub:'Updates your arrival schedule for this trip',
      ctxLabel:`Transport to ${dest}`,
      bodyHtml:`<div class="b04-swap-list" id="b04-rs-list"></div>`
    });
    const list=$('#b04-rs-list',d);
    list.innerHTML=trains.map(tr=>`<div class="b04-swap-item is-rail"><div class="b04-swap-info"><strong class="num">${esc(tr.dep)} – ${esc(tr.arr)} · ${esc(tr.code)}</strong><p>${esc(tr.dur)}</p></div><div class="b04-swap-end"><b class="num">About ${DV.usd(tr.price)}</b><span>one-way / person</span><button type="button" class="btn btn--s btn--brand-soft" data-pick-tr="${tr.id}">Select</button></div></div>`).join('');
    $$('[data-pick-tr]',list).forEach(b=>b.onclick=()=>{
      const tr=trains.find(x=>x.id===b.dataset.pickTr);if(!tr)return;
      closeB04Drawer(true);pushReceipt(`Updated transport to ${tr.code}`);
    });
    syncCur();return;
  }
  const trains=[
    {id:'g1382',code:'G1382 · High-speed rail',dep:'10:05',arr:'13:10',dur:'3h 5m · Direct',price:38},
    {id:'g1509',code:'G1509 · High-speed rail',dep:'08:20',arr:'11:22',dur:'3h 2m · Direct',price:38},
    {id:'car-ic',code:'Private intercity MPV',dep:'09:00',arr:'13:30',dur:'4h 30m · Door-to-door',price:185}
  ];
  const d=openB04Drawer({
    title:'Change intercity transport · Shanghai to Wuyuan',
    sub:'Switching departure updates Day 1 arrival',
    ctxLabel:'Shanghai to Wuyuan rail',
    bodyHtml:`<div class="b04-swap-list" id="b04-rs-list"></div>
<div class="b04-gap-card"><div class="b04-gap-l"><strong>Booked your own train or flight?</strong><p>Keep the time fixed and exclude it from the estimate.</p></div><button type="button" class="btn btn--s btn--line" id="b04-mark-self-rail">${B04_STATE.curTrain.selfBooked?'Remove self-booked':'Mark as self-booked'}</button></div>`
  });
  const list=$('#b04-rs-list',d);
  list.innerHTML=trains.map(tr=>{
    const isCur=tr.id===B04_STATE.curTrain.id;
    return `<div class="b04-swap-item is-rail${isCur?' is-cur':''}"><div class="b04-swap-info"><strong class="num">${esc(tr.dep)} – ${esc(tr.arr)} · ${esc(tr.code)}</strong><p>${esc(tr.dur)}</p></div><div class="b04-swap-end"><b class="num">About US$${tr.price}</b><span>one-way / person</span>${isCur?'<span class="b04-included-tag">'+ic('i-check')+'<span>Selected</span></span>':`<button type="button" class="btn btn--s btn--brand-soft" data-pick-tr="${tr.id}"${isAiBusy()?' disabled':''}>Select</button>`}</div></div>`;
  }).join('');
  $$('[data-pick-tr]',list).forEach(b=>b.onclick=()=>{
    const tr=trains.find(x=>x.id===b.dataset.pickTr);if(!tr)return;
    const prev={...B04_STATE.curTrain};
    closeB04Drawer(true);
    applyTrain({...B04_STATE.curTrain,id:tr.id,code:tr.code,dep:tr.dep,arr:tr.arr,price:tr.price,durTxt:tr.dur.split(' · ')[0],isCar:tr.id==='car-ic'});
    const undo=()=>applyTrain(prev);
    pushReceipt(`Transport updated: ${tr.code} (${tr.dep}–${tr.arr})`,undo);
  });
  $('#b04-mark-self-rail',d).onclick=()=>{closeB04Drawer(true);markRailSelfBooked(!B04_STATE.curTrain.selfBooked)};
  syncCur();
}
function applyTrain(tr){
  B04_STATE.curTrain={...tr};
  const t=T();if(!t)return;
  if(!t.S.city){t.S.city='Shanghai'}
  const c=t.CITY[t.S.city];
  const [h,m]=tr.arr.split(':').map(Number);
  c.out=`${to12(tr.dep)} – ${to12(tr.arr)}`;c.dur=tr.durTxt||c.dur;c.fare=tr.price;c.t=h*60+m-(+(tr.durTxt||'3h').match(/(\d+)h/)?.[1]||3)*60;
  t.renderAll();t.renderMoney(true);t.renderDays(['trainOut'],true);
}
function setTrainExcluded(on){
  const t=T();if(!t||!t.setCustomMoney)return;
  if(!on){t.setCustomMoney(null);t.renderMoney(true);return}
  const fn=()=>{t.setCustomMoney(null);const m=t.money();t.setCustomMoney(fn);const rows=m.rows.filter(r=>r.k!=='train');const lo=rows.reduce((s,r)=>s+r.lo,0),hi=rows.reduce((s,r)=>s+(r.hi||r.lo),0);return{rows,text:`US$${lo}–${hi}`}};
  t.setCustomMoney(fn);t.renderMoney(true);
}
function markRailSelfBooked(on){
  if(!on){
    // S06: 移除外部自购大交通二次确认 + 提醒检查同日接送机与进行中询价单
    const el=modal('Remove self-booked transport',`<h2>Remove self-booked rail leg?</h2><p class="sub">Your actual ticket isn’t affected. Check same-day station pickup timing and active quotes after removing.</p><div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Keep</button><button type="button" class="btn btn--m btn--brand" id="b04-rm-sb-ok">Remove self-booked</button></div>`);
    $('#b04-rm-sb-ok',el).onclick=()=>{
      DV.closeLayer();
      B04_STATE.curTrain.selfBooked=false;setTrainExcluded(false);decorate();
      const undo=()=>{B04_STATE.curTrain.selfBooked=true;setTrainExcluded(true);decorate()};
      pushReceipt('Removed self-booked transport · Check pickup & active quotes',undo);
    };
    return;
  }
  B04_STATE.curTrain.selfBooked=true;
  setTrainExcluded(true);decorate();
  const undo=()=>{B04_STATE.curTrain.selfBooked=false;setTrainExcluded(false);decorate()};
  pushReceipt('Marked rail as self-booked · Excluded from estimate',undo);
}

/* ───────── 5. 五语防机翻应急司机卡（S17）& 单版纯白图文 A4 PDF 模板（S18） ───────── */
const B04_DRIVER={
  stayIn:{en:'Lakeside Guesthouse, Wuyuan old town',zh:'湖畔民宿（婺源古城）',addr:'江西省上饶市婺源县紫阳镇古城东街 18 号',phone:'0793-7368888'},
  huangling:{en:'Huangling Village Scenic Gate',zh:'篁岭景区游客中心',addr:'江西省上饶市婺源县江湾镇篁岭村索道入口',phone:'0793-7368888'},
  tea:{en:'Courtyard Teahouse, Old Street',zh:'古街庭院茶馆',addr:'江西省上饶市婺源县紫阳镇老街 42 号',phone:'0793-7368888'},
  street:{en:'Wuyuan Old Street',zh:'婺源老街',addr:'江西省上饶市婺源县紫阳镇东门老街',phone:'0793-7368888'},
  terraces:{en:'Jiangling Terraced Fields Deck',zh:'江岭梯田观景台',addr:'江西省上饶市婺源县溪头乡江岭村',phone:'0793-7368888'},
  pickup:{en:'Wuyuan High-Speed Rail Station',zh:'婺源高铁站（出站口接站）',addr:'江西省上饶市婺源县紫阳镇站前大道',phone:'0793-7368888'},
  'pkg-p1b':{en:'Likeng Riverside Village',zh:'李坑古村景区入口',addr:'江西省上饶市婺源县秋口镇李坑村',phone:'0793-7368888'},
  'pkg-p1c':{en:'Likeng Riverside Inn',zh:'李坑临溪客栈',addr:'江西省上饶市婺源县秋口镇李坑主街 12 号',phone:'0793-7369900'}
};
function openB04DriverCard(key,opener){
  const d=B04_STATE.customAddrs[key]||B04_DRIVER[key]||B04_DRIVER.stayIn;
  const hasPhone=!!d.phone;
  const el=DV.openLayer({kind:'modal',label:'Show to driver',opener,html:`${DV.X}<h2>Show to driver</h2><p class="sub">Hand this screen to your driver or hotel front desk.</p>
<div class="b04-drv-box">
  <p class="b04-drv-zh" translate="no" lang="zh-CN">${esc(d.zh)}</p>
  <p class="b04-drv-addr" translate="no" lang="zh-CN">${esc(d.addr)}</p>
  <p class="b04-drv-en">${esc(d.en)}</p>
  ${hasPhone?`<div class="b04-drv-phone num">${ic('i-info','ic ic-16')}<span>Front desk · <span translate="no">酒店前台：${esc(d.phone)}</span></span></div>`:''}
</div>
<div class="b04-drv-phrases">
  <div class="b04-drv-phrase"><strong translate="no" lang="zh-CN">请送我到正门入口</strong><span>Please drop me at the main entrance</span></div>
  <div class="b04-drv-phrase"><strong translate="no" lang="zh-CN">请在这里稍等片刻</strong><span>Please wait here for a moment</span></div>
  ${hasPhone?'<div class="b04-drv-phrase"><strong translate="no" lang="zh-CN">如果找不到入口，请帮我拨打酒店前台电话</strong><span>If you can’t find it, please call the hotel front desk</span></div>':''}
</div>
<div class="layer-foot"><button type="button" class="btn btn--m btn--line" id="b04-drv-copy">${ic('i-copy','ic ic-16')}<span>Copy address</span></button><button type="button" class="btn btn--m btn--brand" data-close>Done</button></div>`});
  $('#b04-drv-copy',el).onclick=()=>{
    navigator.clipboard?.writeText(`${d.zh} ${d.addr}`).catch(()=>{});
    toast('Chinese address copied');
  };
}
function openAddDriverAddrModal(stopId,opener){
  toast('No Chinese address yet',{info:true});
  const el=modal('Add Chinese address',`<h2>Add Chinese address</h2><p class="sub">Add the address so you can show it to your driver.</p><div class="b04-form-grid" style="margin-top:16px"><div class="b04-field"><label for="b04-da-in">Chinese address</label><input class="input" id="b04-da-in" maxlength="150" placeholder="e.g. 江西省上饶市婺源县紫阳镇老街 88 号"></div></div><div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Cancel</button><button type="button" class="btn btn--m btn--brand" id="b04-da-save">Save address</button></div>`);
  $('#b04-da-save',el).onclick=()=>{
    const v=sanitizeFreeText($('#b04-da-in',el).value.trim());
    if(!v.text){toast('Enter a Chinese address first',{info:true});return}
    const li=$(`#daypanels-stack .stop[data-id="${stopId}"]`);
    const title=li?.querySelector('h4')?.textContent.trim()||'Custom stop';
    B04_STATE.customAddrs[stopId]={en:title,zh:title,addr:v.text,phone:B04_STATE.curStay.phone};
    const btn=li?.querySelector('[data-driver-empty]');
    if(btn){btn.removeAttribute('data-driver-empty');btn.dataset.driver=stopId;btn.classList.remove('b04-driver-muted')}
    DV.closeLayer();
    openB04DriverCard(stopId,opener);
  };
}
document.addEventListener('click',e=>{
  const emp=e.target.closest('[data-driver-empty]');
  if(emp){e.preventDefault();e.stopImmediatePropagation();openAddDriverAddrModal(emp.dataset.driverEmpty,emp);return}
  const drv=e.target.closest('[data-driver]');
  if(drv){e.preventDefault();e.stopImmediatePropagation();openB04DriverCard(drv.dataset.driver,drv)}
},true);

function buildItineraryPdfData({includePrice,includeDriver,preparedBy}){
  const isZh=window.DVLang&&DVLang.zh;
  const tripTitle=$('h1')?.textContent.trim()||'3 days in Wuyuan';
  const datesStr=$('#segdates')?.textContent.trim()||'Dec 9–11';
  const paxStr=$('#segpax')?.textContent.trim()||'1 traveller';
  const cityStr=$('#segcity')?.textContent.trim()||'Wuyuan';
  const estStr=includePrice?($('#total')?.textContent.trim()||''):'';
  const heroImg=$('.hero img,#s-top img,.stop--place img')?.getAttribute('src')||'';
  const todayStr=new Date().toLocaleDateString(isZh?'zh-CN':'en-US',{year:'numeric',month:'short',day:'numeric'});
  const days=$$('#daypanels-stack .daypanel:not([hidden])').map((p,idx)=>{
    const rawHead=$('.daysum b',p)?.textContent.trim()||`Day ${idx+1}`;
    const sub=$('.daysum .daysub,.daysum small',p)?.textContent.trim()||'';
    const parts=rawHead.split('·').map(s=>s.trim()).filter(Boolean);
    const dayTag=parts[0]||`Day ${idx+1}`;
    const dayTitle=parts.slice(1).join(' · ')||sub||cityStr;
    const items=$$('.stops > li.stop',p).map(li=>{
      const nm=$('h4',li)?.textContent.trim()||'';
      if(!nm)return null;
      const tmEl=$('.time',li);
      let tm='';
      if(tmEl){
        const clone=tmEl.cloneNode(true);
        $$('*',clone).forEach(x=>x.remove());
        tm=clone.textContent.trim().replace(/\s+/g,' ');
        if(!tm)tm=tmEl.firstElementChild?.textContent.trim()||'';
      }
      const metaEl=$('.stop-meta-row,p.sub,.sub,p',li);
      let meta='';
      if(metaEl){
        const clone=metaEl.cloneNode(true);
        $$('button,.b04-driver-btn,.pill,.tag,.badge,.b04-tag,.b04-attr-tag,svg',clone).forEach(x=>x.remove());
        meta=clone.textContent.trim().replace(/\s+/g,' ');
      }
      if(meta===nm||meta===tm||meta.startsWith(tm)&&meta.length<=tm.length+2)meta='';
      const img=$('img',li)?.getAttribute('src')||'';
      let pr='';
      if(includePrice){
        const prEl=$('.end .dv-price,.end strong,.end b',li)||$('.end span',li);
        if(prEl){
          const raw=prEl.textContent.trim().replace(/\s+/g,' ');
          const m=raw.match(/((?:Est\.\s*|约\s*)?(?:US\$|CNY\s*|€|£)\s*[\d,.–-]+(?:\s*\/\s*\S+)?)/i);
          pr=m?m[1].replace(/US\$\s+/,'US$'):raw;
        }
      }
      const kind=li.classList.contains('stop--move')?'move':(li.dataset.id==='stayIn'||li.dataset.id==='stayOut'?'stay':'place');
      return {nm,tm,meta,img,pr,kind};
    }).filter(Boolean);
    const stayItem=items.find(x=>x.kind==='stay');
    return {dayTag,dayTitle,stayName:stayItem?stayItem.nm:'',items};
  });
  const unexpanded=document.body.classList.contains('b04-long')
    ?(B04_STATE.chunk8Expanded
      ?[{dayTag:'Days 15–20',dayTitle:isZh?'西安 · 成都（骨架已确认，待细化）':'Xi’an · Chengdu (route confirmed, to be detailed)'}]
      :[{dayTag:'Days 8–14',dayTitle:isZh?'苏州 · 上海（骨架已确认，待细化）':'Suzhou · Shanghai (route confirmed, to be detailed)'},
        {dayTag:'Days 15–20',dayTitle:isZh?'西安 · 成都（骨架已确认，待细化）':'Xi’an · Chengdu (route confirmed, to be detailed)'}])
    :[];
  const rec=activeLiveTrip();
  const hasWy=!rec||(rec.cityKeys||[]).includes('wuyuan');
  const driverCards=includeDriver?(hasWy?[
    {en:'Lakeside Guesthouse',zh:'婺源临水庭院民宿',addr:'江西省上饶市婺源县紫阳镇古城东街 18 号',phone:B04_STATE.curStay.phone||'0793-7368888'},
    {en:'Huangling Village Cableway',zh:'篁岭古村索道入口',addr:'江西省上饶市婺源县江湾镇篁岭村景区游客中心',phone:''},
    {en:'Wuyuan Railway Station',zh:'婺源高铁站（进站口）',addr:'江西省上饶市婺源县紫阳镇站前大道',phone:''}
  ]:[
    {en:`${rec.dest||tripTitle} Stay`,zh:`${rec.dest||tripTitle} 入住酒店`,addr:`请送至入住酒店正门礼宾处（${rec.dest||tripTitle}）`,phone:''}
  ]):[];
  const phrases=[
    {zh:'请送我到这个地址的正门入口。',en:'Please drop me at the main entrance.'},
    {zh:'请在这里稍等片刻，谢谢。',en:'Please wait here for a moment, thank you.'},
    {zh:'如果找不到入口，请帮我拨打酒店前台电话。',en:'If you can’t find it, please call the hotel front desk.'}
  ];
  return {isZh,tripTitle,datesStr,paxStr,cityStr,estStr,heroImg,todayStr,days,unexpanded,driverCards,phrases,includePrice,includeDriver,preparedBy};
}

function renderItineraryPdfHtml(d){
  const escSrc=s=>esc(s);
  const brandHtml=d.preparedBy
    ?`<div class="b04-a4-brand"><span class="b04-a4-prep">${d.isZh?'出品方':'Prepared by'}</span><strong>${esc(d.preparedBy)}</strong></div>`
    :`<div class="b04-a4-brand"><svg class="b04-a4-cat" aria-hidden="true"><use href="#cat"/></svg><strong>DVGO</strong></div>`;
  const overviewRows=[
    ...d.days.map(day=>`<tr><td class="b04-a4-ov-d num">${esc(day.dayTag)}</td><td>${esc(day.dayTitle)}</td><td class="b04-a4-ov-s">${esc(day.stayName||'—')}</td></tr>`),
    ...d.unexpanded.map(u=>`<tr class="is-skel"><td class="b04-a4-ov-d num">${esc(u.dayTag)}</td><td>${esc(u.dayTitle)}</td><td class="b04-a4-ov-s">${d.isZh?'待细化':'To be detailed'}</td></tr>`)
  ].join('');
  const dayBlocks=d.days.map(day=>`
    <section class="b04-a4-day">
      <div class="b04-a4-day-h">
        <span class="b04-a4-day-tag num">${esc(day.dayTag)}</span>
        <h3>${esc(day.dayTitle)}</h3>
      </div>
      <div class="b04-a4-timeline">
        ${day.items.map(it=>`
          <article class="b04-a4-item${it.img?' has-img':''}">
            ${it.img?`<img class="b04-a4-thumb" src="${escSrc(it.img)}" alt="">`:''}
            <div class="b04-a4-item-b">
              <div class="b04-a4-item-top">
                <div class="b04-a4-item-t">
                  ${it.tm?`<span class="b04-a4-time num">${esc(it.tm)}</span>`:''}
                  <h4>${esc(it.nm)}</h4>
                </div>
                ${d.includePrice&&it.pr?`<span class="b04-a4-price num">${esc(it.pr)}</span>`:''}
              </div>
              ${it.meta?`<p class="b04-a4-meta">${esc(it.meta)}</p>`:''}
            </div>
          </article>
        `).join('')}
      </div>
    </section>
  `).join('');
  const unexpBlock=d.unexpanded.length?`
    <section class="b04-a4-day b04-a4-skel">
      <div class="b04-a4-day-h">
        <span class="b04-a4-day-tag">${d.isZh?'待细化':'To be detailed'}</span>
        <h3>${d.isZh?'后续分段骨架':'Upcoming route skeleton'}</h3>
      </div>
      <ul class="b04-a4-skel-list">${d.unexpanded.map(u=>`<li><strong class="num">${esc(u.dayTag)}</strong><span>${esc(u.dayTitle)}</span></li>`).join('')}</ul>
    </section>
  `:'';
  const driverPage=d.driverCards.length?`
    <section class="b04-a4-driver-page">
      <div class="b04-a4-drv-head">
        <span class="b04-a4-day-tag">${d.isZh?'双语司机卡':'Show to driver'}</span>
        <h3>${d.isZh?'请出示给司机 · 中文地址与应急短句':'Show to driver · Chinese addresses &amp; phrases'}</h3>
      </div>
      <div class="b04-a4-drv-list">
        ${d.driverCards.map(c=>`
          <div class="b04-a4-drv-card">
            <div class="b04-a4-drv-zh" lang="zh-Hans" translate="no">${esc(c.zh)}</div>
            <div class="b04-a4-drv-addr" lang="zh-Hans" translate="no">${esc(c.addr)}</div>
            <div class="b04-a4-drv-sub">${esc(c.en)}${c.phone?` · <strong class="num" translate="no">${d.isZh?'酒店前台 ':'Hotel desk '}${esc(c.phone)}</strong>`:''}</div>
          </div>
        `).join('')}
      </div>
      <div class="b04-a4-phrases">
        ${d.phrases.map(ph=>`<div class="b04-a4-phrase"><strong lang="zh-Hans" translate="no">${esc(ph.zh)}</strong><span>${esc(ph.en)}</span></div>`).join('')}
      </div>
    </section>
  `:'';
  return `
    <div class="b04-a4-sheet">
      <header class="b04-a4-head">
        ${brandHtml}
        <span class="b04-a4-date num">${d.isZh?'生成日期 ':'Generated '}${esc(d.todayStr)}</span>
      </header>
      <div class="b04-a4-title-row">
        <div>
          <h2 class="b04-a4-title">${esc(d.tripTitle)}</h2>
          <p class="b04-a4-sub num">${esc(d.cityStr)} · ${esc(d.datesStr)} · ${esc(d.paxStr)}${d.includePrice?'':(d.isZh?' · 已隐藏参考价格':' · Prices hidden')}</p>
        </div>
        ${d.includePrice&&d.estStr?`<div class="b04-a4-est"><span>${d.isZh?'参考预算':'Ref. estimate'}</span><strong class="num">${esc(d.estStr)}</strong></div>`:''}
      </div>
      ${d.heroImg?`<figure class="b04-a4-hero"><img src="${escSrc(d.heroImg)}" alt=""></figure>`:''}
      <section class="b04-a4-overview">
        <div class="b04-a4-sec-lbl">${d.isZh?'行程速览':'Route overview'}</div>
        <table class="b04-a4-ov-tbl">
          <thead><tr><th>${d.isZh?'天数':'Day'}</th><th>${d.isZh?'路线与主题':'Route &amp; focus'}</th><th>${d.isZh?'当晚住宿':'Stay'}</th></tr></thead>
          <tbody>${overviewRows}</tbody>
        </table>
      </section>
      ${dayBlocks}
      ${unexpBlock}
      ${driverPage}
      <footer class="b04-a4-foot">
        <span>${d.preparedBy?esc(d.preparedBy):'DVGO'}</span>
        <span>${d.isZh?'本行程单仅供行前参考，实际安排与价格以最终确认单为准。':'Reference itinerary only · Final timing and prices follow your booking confirmation.'}</span>
      </footer>
    </div>
  `;
}

function openItineraryPdfSheet(opts,opener){
  const data=buildItineraryPdfData(opts);
  const sheetHtml=renderItineraryPdfHtml(data);
  const printLbl=data.isZh?'打印 / 另存为 PDF':'Print / Save as PDF';
  const closeLbl=data.isZh?'关闭':'Close';
  const el=DV.openLayer({kind:'modal',cls:'b04-a4-modal',label:data.isZh?'纯白图文 A4 行程单预览':'Itinerary A4 PDF preview',opener,html:`
    ${DV.X}
    <h2 class="b04-a4-mtitle">${data.isZh?'纯白图文 A4 行程单预览':'Itinerary A4 PDF preview'}</h2>
    <div class="b04-a4-scroll" id="b04-a4-print-body">${sheetHtml}</div>
    <div class="layer-foot">
      <button type="button" class="btn btn--m btn--line" data-close>${closeLbl}</button>
      <button type="button" class="btn btn--m btn--brand" id="b04-a4-print">${printLbl}</button>
    </div>
  `});
  $('#b04-a4-print',el).onclick=()=>{
    const w=window.open('','_blank','width=860,height=980');
    if(w){
      const baseHref=location.href.split('#')[0];
      const body=$('#b04-a4-print-body',el).innerHTML;
      w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><base href="${esc(baseHref)}"><title>${esc(data.tripTitle)} · A4 PDF</title><style>
@page{size:A4;margin:14mm 15mm}
*{box-sizing:border-box;margin:0;padding:0}
body{font:400 13px/20px -apple-system,"PingFang SC","Noto Sans SC",sans-serif;color:#1F1F1F;background:#FFFFFF;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.num{font-variant-numeric:tabular-nums}
.b04-a4-sheet{max-width:720px;margin:0 auto}
.b04-a4-head{display:flex;align-items:center;justify-content:space-between;padding-bottom:12px;border-bottom:1px solid #EBEBEB}
.b04-a4-brand{display:flex;align-items:center;gap:8px;font-size:15px;font-weight:600;color:#1F1F1F}
.b04-a4-cat{display:none}
.b04-a4-prep{font-size:12px;font-weight:400;color:#6B6B6B}
.b04-a4-date{font-size:12px;color:#6B6B6B}
.b04-a4-title-row{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;margin-top:20px}
.b04-a4-title{font-size:24px;line-height:32px;font-weight:600;color:#1F1F1F}
.b04-a4-sub{margin-top:4px;font-size:13px;color:#6B6B6B}
.b04-a4-est{text-align:right;flex-shrink:0}
.b04-a4-est span{display:block;font-size:12px;color:#6B6B6B}
.b04-a4-est strong{font-size:20px;line-height:28px;font-weight:600;color:#1F1F1F}
.b04-a4-hero{margin-top:16px;border-radius:12px;overflow:hidden;width:100%;height:208px;background:#F5F5F5}
.b04-a4-hero img{width:100%;height:100%;object-fit:cover;display:block}
.b04-a4-overview{margin-top:20px;padding:16px;border-radius:12px;background:#F5F5F5;break-inside:avoid}
.b04-a4-sec-lbl{font-size:12px;font-weight:600;color:#1A6847;margin-bottom:8px}
.b04-a4-ov-tbl{width:100%;border-collapse:collapse;font-size:12px;line-height:18px}
.b04-a4-ov-tbl th{text-align:left;font-weight:600;color:#6B6B6B;padding:4px 8px 8px 0;border-bottom:1px solid #E5E5E5}
.b04-a4-ov-tbl td{padding:8px 8px 8px 0;border-bottom:1px solid #EBEBEB;color:#1F1F1F;vertical-align:top}
.b04-a4-ov-tbl tr:last-child td{border-bottom:0}
.b04-a4-ov-d{font-weight:600;white-space:nowrap;width:76px}
.b04-a4-ov-s{color:#6B6B6B}
.b04-a4-day{margin-top:24px}
.b04-a4-day-h{display:flex;align-items:center;gap:8px;margin-bottom:12px;break-after:avoid}
.b04-a4-day-tag{display:inline-flex;align-items:center;padding:2px 8px;border-radius:6px;background:#E8F7F0;color:#1A6847;font-size:12px;font-weight:600;white-space:nowrap}
.b04-a4-day-h h3{font-size:16px;line-height:24px;font-weight:600;color:#1F1F1F}
.b04-a4-timeline{display:grid;gap:12px;padding-left:16px;border-left:2px solid #44B885}
.b04-a4-item{display:flex;gap:12px;padding:12px;border-radius:12px;background:#FAFAFA;break-inside:avoid}
.b04-a4-thumb{width:120px;height:80px;border-radius:8px;object-fit:cover;flex-shrink:0;background:#EFEFEF}
.b04-a4-item-b{flex:1;min-width:0;display:grid;gap:4px;align-content:center}
.b04-a4-item-top{display:flex;align-items:baseline;justify-content:space-between;gap:12px}
.b04-a4-item-t{display:flex;align-items:baseline;gap:8px;min-width:0;flex-wrap:wrap}
.b04-a4-time{font-size:12px;font-weight:600;color:#1A6847;white-space:nowrap}
.b04-a4-item h4{font-size:14px;line-height:20px;font-weight:600;color:#1F1F1F}
.b04-a4-price{font-size:13px;font-weight:600;color:#1F1F1F;white-space:nowrap}
.b04-a4-meta{font-size:12px;line-height:18px;color:#6B6B6B}
.b04-a4-skel-list{list-style:none;display:grid;gap:8px}
.b04-a4-skel-list li{display:flex;gap:12px;padding:12px;border-radius:8px;background:#FAFAFA;font-size:13px}
.b04-a4-driver-page{margin-top:28px;padding-top:20px;border-top:1px solid #EBEBEB;break-before:page;page-break-before:always}
.b04-a4-drv-head{display:flex;align-items:center;gap:8px;margin-bottom:16px}
.b04-a4-drv-head h3{font-size:16px;line-height:24px;font-weight:600;color:#1F1F1F}
.b04-a4-drv-list{display:grid;gap:12px}
.b04-a4-drv-card{padding:16px;border-radius:12px;background:#F5F5F5;break-inside:avoid}
.b04-a4-drv-zh{font-size:20px;line-height:28px;font-weight:600;color:#1F1F1F}
.b04-a4-drv-addr{margin-top:4px;font-size:15px;line-height:22px;color:#1F1F1F}
.b04-a4-drv-sub{margin-top:6px;font-size:12px;color:#6B6B6B}
.b04-a4-phrases{display:grid;gap:8px;margin-top:16px}
.b04-a4-phrase{padding:12px 16px;border-radius:8px;background:#FAFAFA;break-inside:avoid}
.b04-a4-phrase strong{display:block;font-size:15px;line-height:22px;color:#1F1F1F}
.b04-a4-phrase span{display:block;margin-top:2px;font-size:12px;color:#6B6B6B}
.b04-a4-foot{margin-top:24px;padding-top:12px;border-top:1px solid #EBEBEB;display:flex;justify-content:space-between;gap:12px;font-size:12px;color:#8C8C8C}
</style></head><body>${body}</body></html>`);
      w.document.close();
      setTimeout(()=>{try{w.focus();w.print()}catch(_){}},240);
    }else{
      window.print();
    }
    toast(data.isZh?'已准备好打印 / 另存为 A4 PDF':'Ready to print or save as A4 PDF');
  };
  return el;
}

function openPdfModal(opener){
  const ro=isReadonly();
  if(ro)B04_STATE.pdfIncludePrice=false;
  const sigInit=ro?'':B04_STATE.pdfPreparedBy;
  const el=DV.openLayer({kind:'modal',label:'Export PDF',opener,html:`${DV.X}<h2>Export itinerary PDF</h2>
<p class="sub">Clean A4 visual layout with photos, stays and daily cards.</p>
<div class="b04-chk-list">
  ${ro?'<div class="b04-chk-row"><div><span>Reference prices hidden</span><small>Shared view always exports a price-free PDF</small></div><span class="b04-attr-tag">Locked</span></div>'
    :`<div class="b04-chk-row"><div><span id="b04-pdf-pl">Include reference prices</span><small>Turn off before sharing with clients</small></div>${DV.ui.switch({id:'b04-pdf-price',checked:B04_STATE.pdfIncludePrice,attrs:'aria-labelledby="b04-pdf-pl"'})}</div>`}
  <div class="b04-chk-row"><div><span id="b04-pdf-zl">Include bilingual Chinese addresses</span><small>Adds a “Show to driver” page at the end</small></div>${DV.ui.switch({id:'b04-pdf-zh',checked:B04_STATE.pdfIncludeDriver,attrs:'aria-labelledby="b04-pdf-zl"'})}</div>
</div>
${ro?'':`<div class="b04-pdf-sig" id="b04-pdf-sig-wrap"${B04_STATE.pdfIncludePrice?' hidden':''}>
  <div class="b04-field-head"><label for="b04-pdf-sig">Prepared by (optional)</label><span class="b04-cnt num" id="b04-pdf-sc">${sigInit.length}/60</span></div>
  <input class="input" id="b04-pdf-sig" maxlength="70" placeholder="Agency or advisor name only" value="${esc(sigInit)}">
  <p class="field-err" id="b04-pdf-serr" role="alert" hidden></p>
</div>`}
<div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-driver="stayIn">Preview driver card</button><button type="button" class="btn btn--m btn--brand" id="b04-pdf-go"${isAiBusy()?' disabled':''}>Export PDF</button></div>`});
  const sigWrap=$('#b04-pdf-sig-wrap',el),sigIn=$('#b04-pdf-sig',el),sigErr=$('#b04-pdf-serr',el),sigCnt=$('#b04-pdf-sc',el),goBtn=$('#b04-pdf-go',el);
  const checkSig=()=>{
    if(!sigIn||!sigWrap||sigWrap.hidden){if(sigErr)sigErr.hidden=true;goBtn.disabled=isAiBusy();return true}
    const v=sigIn.value;
    if(sigCnt){sigCnt.textContent=`${v.trim().length}/60`;sigCnt.classList.toggle('is-err',v.trim().length>60)}
    const res=validatePdfSignature(v);
    if(sigErr){sigErr.hidden=res.ok;sigErr.textContent=res.ok?'':res.msg}
    goBtn.disabled=isAiBusy()||!res.ok;
    return res.ok;
  };
  sigIn?.addEventListener('input',checkSig);
  $$('.switch',el).forEach(sw=>sw.onclick=()=>{
    const next=sw.getAttribute('aria-checked')!=='true';
    sw.setAttribute('aria-checked',String(next));
    if(sw.id==='b04-pdf-price'&&sigWrap){
      sigWrap.hidden=next;
      checkSig();
    }
  });
  let pdfTimer=0;
  $('.layer-x',el)?.addEventListener('click',()=>{if(pdfTimer){clearTimeout(pdfTimer);pdfTimer=0}});
  goBtn.onclick=()=>{
    if(!checkSig())return;
    B04_STATE.pdfIncludePrice=ro?false:($('#b04-pdf-price',el)?.getAttribute('aria-checked')==='true');
    B04_STATE.pdfIncludeDriver=$('#b04-pdf-zh',el).getAttribute('aria-checked')==='true';
    const sigClean=(!ro&&!B04_STATE.pdfIncludePrice&&sigIn)?validatePdfSignature(sigIn.value).clean:'';
    if(!ro){B04_STATE.pdfPreparedBy=sigClean;savePdfPrefs({includePrice:B04_STATE.pdfIncludePrice,preparedBy:sigClean})}
    // S01 / S18: 生成中保留右上 × 可取消，锁当前提交键防双击
    goBtn.disabled=true;goBtn.textContent='Generating PDF…';
    pdfTimer=setTimeout(()=>{
      pdfTimer=0;
      if(!document.body.contains(el))return;
      DV.closeLayer(true);
      openItineraryPdfSheet({includePrice:B04_STATE.pdfIncludePrice,includeDriver:B04_STATE.pdfIncludeDriver,preparedBy:sigClean},opener);
    },320);
  };
}

/* ───────── 6. 天级 6 项菜单（含 S09 首天 2 选 1 / L1 连住防拉长 / 30 天上限、S10 转场日排除、S11 连住穿透阻断） ───────── */
const hasPaid=p=>!!p?.querySelector('.stop.is-conflict,.stop[data-id="pickup"],.stop[data-paid]');
const hasExt=p=>!!p?.querySelector('.stop[data-ext],#b03-ext-flt');
const pkgCovers=n=>!!$('#b04-pkg-banner')&&n>=1&&n<=3;
const stayPaidCovers=n=>!!B04_STATE.curStay.paid&&n>=1&&n<=B04_STATE.curStay.nights;
function modal(label,html){return DV.openLayer({kind:'modal',label,html:`${DV.X}${html}`})}

function clearUnlockedUnpaidStops(n){
  const p=panelOf(n);if(!p)return;
  const ol=$('.stops',p);if(!ol)return;
  const removable=$$(':scope > li.stop',ol).filter(li=>!isFixed(li)&&!li.hasAttribute('data-ext'));
  if(!removable.length){toast(`No unlocked unpaid stops to clear on Day ${n}`,{info:true});return}
  const snap=removable.map(li=>({li,next:li.nextSibling}));
  removable.forEach(li=>li.remove());
  relegs(ol,n);
  const undo=()=>{snap.slice().reverse().forEach(({li,next})=>ol.insertBefore(li,next&&next.parentElement===ol?next:null));relegs(ol,n)};
  pushReceipt(`Cleared unlocked stops on Day ${n} · Paid & fixed stops kept`,undo);
}

function deleteDay(n,opts={}){
  const p=panelOf(n);if(!p||p.hidden)return;
  if(panels().length<=1){toast('A trip needs at least 1 day',{info:true});return}
  // S11: 命中 L1 已付项或 L1 连住酒店穿透锁（第 2 晚续住天同样强阻断）
  if((hasPaid(p)||stayPaidCovers(n))&&!opts.force){
    const paidName=stayPaidCovers(n)&&!hasPaid(p)
      ?`${B04_STATE.curStay.name} (paid ${B04_STATE.curStay.nights}-night stay)`
      :(p.querySelector('.stop.is-conflict h4,.stop[data-id="pickup"] h4,.stop[data-paid] h4')?.textContent.trim()||'a paid booking');
    const el=modal('Cannot delete day with paid booking',`<h2>Day ${n} includes a paid booking</h2><p class="sub"><strong>${esc(paidName)}</strong> is paid and locked. Manage cancellation in Bookings, or keep Day ${n} and clear unlocked unpaid stops.</p><div class="layer-foot"><a class="btn btn--m btn--line" href="order.html#id=B-204517">Open order</a><button type="button" class="btn btn--m btn--line" id="b04-clr-unpaid">Clear unpaid stops</button><button type="button" class="btn btn--m btn--brand" data-close>Keep Day ${n}</button></div>`);
    $('#b04-clr-unpaid',el).onclick=()=>{DV.closeLayer();clearUnlockedUnpaidStops(n)};
    return;
  }
  if(pkgCovers(n)&&!opts.force){
    pkgGate(n,'delete',()=>deleteDay(n,{force:true,why:'Package unbound'}));
    return;
  }
  // S09: 精确日期删除第 1 天弹 2 选 1 锚点窗
  if(n===1&&!opts.anchorPicked&&!opts.force){
    const downstreamPaid=panels().some(pp=>+pp.dataset.panel>1&&hasPaid(pp));
    const el=modal('Adjust remaining dates',`<h2>How should the remaining dates adjust?</h2><p class="sub">Pick how Days 2–${panels().length} keep their dates when Day 1 is removed.</p><div class="b04-choice-list">
  <button type="button" class="radio-card" id="b04-d1-shift"><strong>Shift start date later</strong><span>Days 2–${panels().length} keep their exact dates</span></button>
  <button type="button" class="radio-card" id="b04-d1-keep"${downstreamPaid?' disabled':''}><strong>Keep start date, shift Days 2–${panels().length}</strong><span>${downstreamPaid?'Unavailable · Days 2–3 include a paid booking':'Moves remaining days 1 day earlier'}</span></button>
</div><div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Cancel</button></div>`);
    $('#b04-d1-shift',el).onclick=()=>{DV.closeLayer();deleteDay(1,{...opts,anchorPicked:true,why:'Start date shifted'})};
    if(!downstreamPaid)$('#b04-d1-keep',el).onclick=()=>{DV.closeLayer();deleteDay(1,{...opts,anchorPicked:true,why:'Dates shifted'})};
    return;
  }
  if(hasExt(p)&&!opts.force){
    const extName=p.querySelector('.stop[data-ext] h4,#b03-ext-flt h4')?.textContent.trim()||'an external booking';
    const el=modal('Day has an external booking',`<h2>Delete Day ${n} and its self-booked item?</h2><p class="sub"><strong>${esc(extName)}</strong> is removed from this plan only. Your actual ticket isn’t affected.</p><div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Keep Day ${n}</button><button type="button" class="btn btn--m btn--brand" id="b04-ext-go">Delete day</button></div>`);
    $('#b04-ext-go',el).onclick=()=>{DV.closeLayer();deleteDay(n,{force:true})};
    return;
  }
  p.hidden=true;
  const chip=$(`.day-strip .day[data-day="${n}"]`);if(chip)chip.hidden=true;
  const left=panels().length;
  const undo=()=>{p.hidden=false;if(chip)chip.hidden=false};
  pushReceipt(`${opts.why?opts.why+' · ':''}Deleted Day ${n} · Trip is now ${left} days`,undo);
}

function swapDays(a,b){
  const pa=panelOf(a),pb=panelOf(b);if(!pa||!pb)return;
  if(pa.classList.contains('b04-day-past')||pb.classList.contains('b04-day-past')){toast('Past days cannot be swapped',{info:true});return}
  const oa=$('.stops',pa),ob=$('.stops',pb);
  const movA=$$(':scope > li.stop',oa).filter(li=>!isFixed(li)),movB=$$(':scope > li.stop',ob).filter(li=>!isFixed(li));
  const ta=$('.daysum b',pa),tb=$('.daysum b',pb);
  const tA=ta.childNodes[0].textContent,tB=tb.childNodes[0].textContent;
  const swapOnce=()=>{
    const curA=$$(':scope > li.stop',oa).filter(li=>!isFixed(li)),curB=$$(':scope > li.stop',ob).filter(li=>!isFixed(li));
    curA.forEach(li=>ob.append(li));curB.forEach(li=>oa.append(li));
    [oa,ob].forEach((ol,idx)=>{const out=$(':scope > li.stop[data-id="stayOut"]',ol);if(out)ol.append(out);const tb2=$(':scope > li.stop[data-id="trainBack"]',ol);if(tb2)ol.append(tb2);relegs(ol,idx?b:a)});
    const x=ta.childNodes[0].textContent;ta.childNodes[0].textContent=x.replace(/^Day \d+/,`Day ${a}`).replace(/·.*$/,'')+(tb.childNodes[0].textContent.match(/·.*$/)?.[0]||'');
    tb.childNodes[0].textContent=`Day ${b} `+(x.match(/·.*$/)?.[0]||'');
    [pa,pb].forEach(pp=>{pp.classList.remove('is-flash');void pp.offsetWidth;pp.classList.add('is-flash')});
  };
  if(!movA.length&&!movB.length){toast('Nothing to swap · Only fixed stays or transport',{info:true});return}
  swapOnce();
  // S10: 换入返程日时校验离境缓冲
  if(b===panels().length&&movA.length>=2){
    const depWarn=document.createElement('li');depWarn.className='b04-overlap-warn is-live';depWarn.setAttribute('role','status');
    depWarn.innerHTML=`<span class="b04-overlap-l">${ic('i-alert')}<span><strong>Outside departure buffer</strong> · Leave 2h before return train.</span></span><button type="button" class="u">Move back</button>`;
    ob.prepend(depWarn);
    $('button',depWarn).onclick=()=>{depWarn.remove();swapOnce();ta.childNodes[0].textContent=tA;tb.childNodes[0].textContent=tB;toast('Moved back to keep departure buffer')};
  }
  const undo=()=>{swapOnce();ta.childNodes[0].textContent=tA;tb.childNodes[0].textContent=tB};
  pushReceipt(`Swapped Day ${a} and Day ${b} activities`,undo);
}

function renameDay(n){
  const b=panelOf(n)?.querySelector('.daysum b');if(!b)return;
  const node=b.childNodes[0],old=node.textContent.trim();
  const prefix=(old.match(/^Day \d+ · /)||[`Day ${n} · `])[0],base=old.replace(/^Day \d+ · /,'');
  const inp=document.createElement('input');inp.className='input b04-day-rename';inp.maxLength=50;inp.value=base;inp.setAttribute('aria-label',`Day ${n} title`);
  node.textContent='';b.prepend(inp);inp.focus();inp.select();
  let done=false;
  const finish=save=>{if(done)return;done=true;const v=sanitizeFreeText(inp.value.trim()).text||base;inp.remove();node.textContent=prefix+(save?v.slice(0,50):base);
    if(save&&v!==base){const undo=()=>{node.textContent=old};pushReceipt(`Renamed Day ${n}: ${v.slice(0,50)}`,undo)}};
  inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();finish(true)}else if(e.key==='Escape'){e.preventDefault();finish(false)}};
  inp.onblur=()=>finish(true);
}

function addEmptyDay(n,where,opts={}){
  if(panels().length>=30){toast('Up to 30 days per trip',{info:true});return}
  // S09: 禁止插在 L1 已付连住酒店入住至退房区间内
  const hitsPaidStay=B04_STATE.curStay.paid&&((where==='after'&&n<B04_STATE.curStay.nights)||(where==='before'&&n>1&&n<=B04_STATE.curStay.nights));
  if(hitsPaidStay){
    const el=modal('Paid stay dates are locked',`<h2>Cannot insert inside a paid stay</h2><p class="sub">${esc(B04_STATE.curStay.name)} is paid for consecutive nights. Add a day after the latest paid date or manage it in Bookings.</p><div class="layer-foot"><a class="btn btn--m btn--line" href="order.html#id=B-204517">Open order</a><button type="button" class="btn btn--m btn--brand" id="b04-after-paid">Add after Day ${B04_STATE.curStay.nights}</button></div>`);
    $('#b04-after-paid',el).onclick=()=>{DV.closeLayer();addEmptyDay(B04_STATE.curStay.nights,'after',{anchorPicked:true})};
    return;
  }
  // S09: 第 1 天前插弹 2 选 1 锚点窗
  if(n===1&&where==='before'&&!opts.anchorPicked){
    const downstreamPaid=panels().some(pp=>hasPaid(pp))||B04_STATE.curStay.paid;
    const el=modal('Adjust start date',`<h2>How should the remaining dates adjust?</h2><p class="sub">Choose how inserting a day before Day 1 affects your current dates.</p><div class="b04-choice-list">
  <button type="button" class="radio-card" id="b04-ins-shift"><strong>Start 1 day earlier</strong><span>Days 1–${panels().length} keep their exact dates</span></button>
  <button type="button" class="radio-card" id="b04-ins-keep"${downstreamPaid?' disabled':''}><strong>Keep start date, shift remaining days</strong><span>${downstreamPaid?'Unavailable · Remaining days include a paid booking':'Shifts current Days 1–'+panels().length+' one day later'}</span></button>
</div><div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Cancel</button></div>`);
    $('#b04-ins-shift',el).onclick=()=>{DV.closeLayer();addEmptyDay(1,'before',{anchorPicked:true})};
    if(!downstreamPaid)$('#b04-ins-keep',el).onclick=()=>{DV.closeLayer();addEmptyDay(1,'before',{anchorPicked:true})};
    return;
  }
  const rec=activeLiveTrip();
  const cityLabel=rec?(rec.dest||rec.name):'Wuyuan';
  const stayLabel=rec?(($('#day-1 .stop--hotel h4')?.textContent||'').replace(/^Check in\s*·\s*/i,'').trim()||`${cityLabel} Courtyard Stay`):B04_STATE.curStay.name;
  const stack=$('#daypanels-stack'),ref=panelOf(n);
  const card=document.createElement('article');card.className='daypanel is-flash';card.id='day-new-'+Date.now();
  card.innerHTML=`<div class="day-card-body"><div class="day-section-head"><div class="daysum"><b>New day · ${esc(cityLabel)}</b><div class="day-meta-pills"><span class="day-meta-pill">${ic('i-bed')}<span>Inherits ${esc(stayLabel)}</span></span></div></div></div><div class="b04-empty-day"><strong>Empty day ready</strong><p>Add stops yourself, or let AI fill this day.</p><div class="b04-empty-acts"><button type="button" class="btn btn--s btn--brand-soft" data-ed-add>Add stops</button><button type="button" class="btn btn--s btn--line" data-ed-ai${B04_STATE.aiCapReached?' disabled':''}>Plan with AI</button></div></div></div>`;
  if(ref){where==='before'?ref.before(card):ref.after(card)}else stack.append(card);
  $('[data-ed-add]',card).onclick=()=>openAddDrawer(n,'items');
  $('[data-ed-ai]',card).onclick=()=>runLocalAiFillDay(card,cityLabel);
  card.scrollIntoView({behavior:'smooth',block:'center'});
  const undo=()=>card.remove();
  pushReceipt(`Added empty day ${where==='before'?'before':'after'} Day ${n}`,undo);
}

/* ───────── 6a. 画布内局部 AI 协作（S16 空天原地排满 & 单点 3 胶囊快换；S17 整天重排含满 L3 量化拦截） ───────── */
function mountPersistentAiBar(targetEl,label,undoFn){
  dismissLocalAiBar();
  const bar=document.createElement('div');
  bar.className='b04-ai-bar is-flash';
  bar.setAttribute('role','status');
  bar.innerHTML=`<div class="b04-ai-bar-l">${ic('i-okfill')}<strong>Updated by AI</strong><span>${esc(label)}</span></div><div class="b04-ai-bar-acts"><button type="button" class="u" data-ai-undo>Undo</button><button type="button" class="iconbtn iconbtn--sm" data-ai-x aria-label="Dismiss">${ic('i-x','ic ic-16')}</button></div>`;
  targetEl.prepend(bar);
  $('[data-ai-undo]',bar).onclick=()=>{bar.remove();undoFn();toast('AI update undone')};
  $('[data-ai-x]',bar).onclick=()=>bar.remove();
}

function runLocalAiFillDay(card,cityLabel){
  if(B04_STATE.aiCapReached){toast('Daily AI limit (60) reached · Add stops manually',{info:true});return}
  if(isAiBusy()){toast('Updating trip · Click Stop first',{info:true});return}
  const empty=$('.b04-empty-day',card);if(!empty)return;
  const origHtml=empty.outerHTML;
  B04_STATE.localAiBusy=true;
  empty.innerHTML=`<strong>Planning this day…</strong><p>Checking opening hours and local pace.</p><div class="b04-empty-acts"><button type="button" class="btn btn--s btn--line" id="b04-ai-stop">Stop</button></div>`;
  let cancelled=false;
  $('#b04-ai-stop',empty).onclick=()=>{cancelled=true;B04_STATE.localAiBusy=false;empty.outerHTML=origHtml;toast('Stopped · Original day kept',{info:true})};
  setTimeout(()=>{
    if(cancelled)return;
    B04_STATE.localAiBusy=false;
    const ol=document.createElement('ol');ol.className='stops';
    ol.innerHTML=(window.DVTRIP&&DVTRIP.renderStopCard)?(
      DVTRIP.renderStopCard({id:'ai-fill-1',img:'pool-stone-bridge',ic:'gate',name:'Song Dynasty Rainbow Bridge',desc:`Quiet morning landmark in ${cityLabel}`,time:'09:30 AM – 11:00 AM',kindLabel:'Landmark',price:'About US$9',priceUnit:'ticket est.',noChev:true})+
      '<li class="leg"><i></i><span>About 15 min drive</span></li>'+
      DVTRIP.renderStopCard({id:'ai-fill-2',img:'pool-tea-path',ic:'tea',name:'Hillside Tea Village Walk',desc:'Shaded afternoon paths and tea stop',time:'2:00 PM – 4:00 PM',kindLabel:'Place',price:'Free',isFree:true,noChev:true})
    ):'';
    empty.replaceWith(ol);
    retireLeftUndoAndResend();
    mountPersistentAiBar($('.day-card-body',card),'Filled empty day · Other days untouched',()=>{ol.outerHTML=origHtml});
  },520);
}

// S16: 单点原地 3 胶囊快换（挂在官方 .layer--pop 内）
const SWAP_POOL={
  activity:{
    indoor:{name:'Huizhou Woodcarving Museum',desc:'Quiet indoor gallery · Open 09:00–17:00',img:'pool-brick-roofs',ic:'gate',price:'About US$12',delta:'+US$3'},
    gem:{name:'Qingyuan Valley Ancient Lanes',desc:'Less-visited stone village · Free entry',img:'pool-village-reflect1',ic:'pin',price:'Free',isFree:true,delta:'-US$9'},
    pick:{name:'Moon Bay Bamboo Raft Overlook',desc:'Easy riverside walk · Calm afternoon light',img:'pool-village-pond',ic:'walk',price:'About US$14',delta:'+US$5'}
  },
  dining:{
    light:{name:'Courtyard Bamboo Shoot Kitchen',desc:'Light Huizhou vegetables & clear broth',img:'lunch',ic:'fork',price:'About US$16',delta:'-US$2'},
    quiet:{name:'Riverside Tea & Noodle House',desc:'Quiet window tables · English menu',img:'pool-tea-bowls',ic:'fork',price:'About US$18',delta:'Same'},
    spot:{name:'Old Lane River Fish Kitchen',desc:'Local signature stewed creek fish',img:'pool-street-lantern',ic:'fork',price:'About US$20',delta:'+US$2'}
  }
};
function openQuickSwapPop(li,anchorBtn){
  if(B04_STATE.aiCapReached){toast('Daily AI limit (60) reached · Open Add drawer to swap manually',{info:true});return}
  const type=stopType(li)==='dining'?'dining':'activity';
  const title=li.querySelector('h4')?.textContent.trim()||'this stop';
  const chips=type==='dining'
    ?[['light','Light local food'],['quiet','Quiet seating'],['spot','Another spot']]
    :[['indoor','Relaxed indoor'],['gem','Hidden gem'],['pick','Another local pick']];
  const el=DV.openLayer({kind:'pop',cls:'layer--pop',label:`Swap ${title}`,anchor:anchorBtn,align:'right',html:`<div class="b04-qs-wrap">
  <div class="b04-qs-head"><strong>Replace ${esc(title)}</strong><span>Pick a direction for an in-place swap</span></div>
  <div class="b04-qs-chips">${chips.map(([k,l])=>`<button type="button" class="chip chip--s" data-qsk="${k}">${esc(l)}</button>`).join('')}</div>
  <div class="b04-qs-foot"><button type="button" class="u" id="b04-qs-chat">Explain in chat</button></div>
</div>`});
  $$('[data-qsk]',el).forEach(b=>b.onclick=()=>{
    const key=b.dataset.qsk,cand=SWAP_POOL[type][key];
    DV.closeLayer(true,true);
    if(!cand||!window.DVTRIP?.renderStopCard)return;
    const origHtml=li.outerHTML;
    const h4=$('h4',li);if(h4)h4.textContent='Finding a match…';
    B04_STATE.localAiBusy=true;
    setTimeout(()=>{
      B04_STATE.localAiBusy=false;
      const tmp=document.createElement('ul');
      tmp.innerHTML=DVTRIP.renderStopCard({
        id:li.dataset.id||'ai-swap',
        name:cand.name,desc:cand.desc,img:cand.img,ic:cand.ic,
        time:li.querySelector('.time-t,.time')?.textContent.trim()||'2:00 PM',
        kindLabel:type==='dining'?'Dining':'Place',
        price:cand.price,priceUnit:cand.isFree?'no ticket':`est. · ${cand.delta}`,isFree:cand.isFree,
        attrs:'data-edited="1"',
        metaExtraHtml:`<span class="b04-attr-tag is-ok">Edited</span>`,
        noChev:true,extraCls:'is-flash'
      });
      const nextLi=tmp.firstElementChild;
      const body=li.closest('.day-card-body');
      li.replaceWith(nextLi);
      retireLeftUndoAndResend();
      if(body)mountPersistentAiBar(body,`Swapped to ${cand.name} (${cand.delta})`,()=>{nextLi.outerHTML=origHtml});
    },460);
  });
  $('#b04-qs-chat',el).onclick=()=>{DV.closeLayer(true,true);setCtx(title,'manual')};
}

// S17: 天级「让 AI 重排这一天」含满 L3 软锁量化拦截与复选框确认
function openDayReplanBar(n){
  setCtx(`Day ${n} full schedule`,'manual');
  const p=panelOf(n);
  const stops=p?$$('.stops > li.stop',p).filter(li=>['activity','dining'].includes(stopType(li))):[];
  const editedCount=stops.filter(li=>li.dataset.edited==='1').length;
  const freeDefault=stops.length-editedCount;
  const needConfirm=freeDefault<=1&&editedCount>=1;
  $('#b04-replan-box')?.remove();
  const ctx=$('#composer-ctx');
  if(!ctx)return;
  const box=document.createElement('div');
  box.id='b04-replan-box';box.className='b04-replan-box';
  box.innerHTML=`<div class="b04-replan-head"><strong>Replan Day ${n}</strong><button type="button" class="u" id="b04-rp-x">Close</button></div>
<div class="b04-qs-chips"><button type="button" class="chip chip--s" data-rp="Lighter pace">Lighter pace</button><button type="button" class="chip chip--s" data-rp="More indoor stops">More indoor stops</button><button type="button" class="chip chip--s" data-rp="Fresh local picks">Fresh local picks</button></div>
${needConfirm?`<label class="b04-chk-inline" id="b04-rp-chk-row">${DV.ui.checkbox({id:'b04-rp-inc-l3',checked:false})}<span>Day ${n} has ${editedCount} edited stop${editedCount>1?'s':''} (kept by default) · Replan my edited stops too</span></label><p class="b04-replan-err" id="b04-rp-err" role="alert" hidden></p>`:''}`;
  ctx.after(box);
  $('#b04-rp-x',box).onclick=()=>{box.remove();clearCtxIfOwner('manual')};
  $$('[data-rp]',box).forEach(b=>b.onclick=()=>{
    if(B04_STATE.aiCapReached){toast('Daily AI limit (60) reached · Edit stops directly on the right',{info:true});return}
    const inc=$('#b04-rp-inc-l3',box);
    if(freeDefault===0&&inc&&!inc.checked){
      const row=$('#b04-rp-chk-row',box),err=$('#b04-rp-err',box);
      row?.classList.remove('b04-shake');void row?.offsetWidth;row?.classList.add('b04-shake','is-alert');
      if(err){err.hidden=false;err.textContent=`All stops on Day ${n} were edited — check the box to replan them`}
      return;
    }
    box.remove();clearCtxIfOwner('manual');
    const body=$(`#day-${n} .day-card-body`);
    if(body)mountPersistentAiBar(body,`Replanned Day ${n} (${b.dataset.rp})`,()=>toast(`Restored Day ${n} before replan`));
  });
}

function wireDayMenu(){
  const btn=$('#day-more');if(!btn)return;
  btn.onclick=()=>{
    const n=curDay(),cnt=panels().length;
    const isPast=!!panelOf(n)?.classList.contains('b04-day-past');
    const atCap=cnt>=30;
    const swappable=panels().filter(p=>+p.dataset.panel!==n&&!p.classList.contains('b04-day-past')&&!pkgCovers(+p.dataset.panel));
    const other=swappable[0]?+swappable[0].dataset.panel:0;
    const last=cnt<=1;
    const el=DV.openLayer({kind:'pop',cls:'layer--menu',label:'Day options',anchor:btn,align:'right',html:`
<p class="menu-note">Day ${n} · ${esc(dayTitle(n).replace(/^Day \d+ · /,''))}</p>
<button type="button" class="menu-item" role="menuitem" data-dm="addBefore"${atCap||(B04_STATE.inProgressPastDay1&&n===2)||isPast?' disabled':''}>${ic('i-plus','ic ic-18')}Insert empty day before</button>
<button type="button" class="menu-item" role="menuitem" data-dm="addAfter"${atCap?' disabled':''}>${ic('i-plus','ic ic-18')}Add empty day after</button>
${atCap?'<p class="menu-note">Up to 30 days per trip</p>':''}
<button type="button" class="menu-item" role="menuitem" data-dm="rename"${isPast?' disabled':''}>${ic('i-pencil','ic ic-18')}Edit day title</button>
<button type="button" class="menu-item" role="menuitem" data-dm="replan"${isPast||B04_STATE.aiCapReached?' disabled':''}>${ic('i-sliders','ic ic-18')}Ask AI to replan this day</button>
${other?`<button type="button" class="menu-item" role="menuitem" data-dm="swap"${isPast?' disabled':''}>${ic('i-history','ic ic-18')}Swap order with Day ${other}</button>`:''}
<div class="menu-sep"></div>
<button type="button" class="menu-item menu-item--danger" role="menuitem" data-dm="del"${last||isPast?' aria-disabled="true" disabled':''}>${ic('i-trash','ic ic-18')}Delete this day</button>
${last?'<p class="menu-note">A trip needs at least 1 day</p>':''}`});
    $$('[data-dm]',el).forEach(m=>m.onclick=()=>{
      const a=m.dataset.dm;DV.closeLayer(true,true);
      const inside=pkgCovers(n)&&(['rename','replan','swap'].includes(a)||(a==='addAfter'&&n<3)||(a==='addBefore'&&n>1));
      const run=()=>{
        if(a==='addAfter')addEmptyDay(n,'after');
        else if(a==='addBefore')addEmptyDay(n,'before');
        else if(a==='replan')openDayReplanBar(n);
        else if(a==='swap')swapDays(Math.min(n,other),Math.max(n,other));
        else if(a==='rename')renameDay(n);
        else if(a==='del')deleteDay(n);
      };
      if(inside){pkgGate(n,a,run);return}
      run();
    });
  };
}

/* ───────── 6b. 节点级 `…` 菜单：按 7 类 × 5 态精准裁剪（接入 S16 3 胶囊快换 & S01 停业/有误反馈） ───────── */
const mi=(a,icon,label,danger)=>`<button type="button" class="menu-item${danger?' menu-item--danger':''}" role="menuitem" data-na="${a}">${ic(icon,'ic ic-18')}${label}</button>`;
const SEP='<div class="menu-sep"></div>';
function flash(el){if(!el)return;el.classList.remove('is-flash');void el.offsetWidth;el.classList.add('is-flash')}
function moveStop(li,dir){
  const ol=li.parentElement,st=$$(':scope > li.stop',ol),i=st.indexOf(li),j=i+dir;
  if(j<0||j>=st.length){toast(dir<0?'Already the first stop of the day':'Already the last stop of the day',{info:true});return false}
  const nb=st[j];
  if(isFixed(nb)&&['paid','biz','hotel','checkout'].includes(stopType(nb))){
    showOverlap(ol,nb,li);return false;
  }
  const order=st.slice();
  dir<0?nb.before(li):nb.after(li);relegs(ol);li.dataset.edited='1';flash(li);
  const title=li.querySelector('h4')?.textContent.trim()||'stop';
  const undo=()=>{order.forEach(s=>ol.append(s));const out=$(':scope > li.stop[data-id="stayOut"]',ol);if(out)ol.append(out);relegs(ol)};
  pushReceipt(`Moved ${title} ${dir<0?'earlier':'later'}`,undo);
  return true;
}
function showOverlap(ol,anchor,prevStop){
  $('.b04-overlap-warn.is-live',ol)?.remove();
  const canTrim=prevStop&&!isFixed(prevStop);
  const w=document.createElement('li');w.className='b04-overlap-warn is-live';w.setAttribute('role','status');
  w.innerHTML=`<span class="b04-overlap-l">${ic('i-alert')}<span><strong>30 min overlap</strong> with a locked stop — locked stops never move.</span></span><button type="button" class="u">${canTrim?'Adjust earlier stop':'Edit time'}</button>`;
  anchor.before(w);
  $('button',w).onclick=()=>{w.remove();if(canTrim)toast('Trimmed earlier stop by 30 min');else if(prevStop)editTime(prevStop)};
  flash(w);
}
function editTime(li){
  const tEl=li.querySelector('.time-t')||li.querySelector('.time');if(!tEl)return;
  const old=tEl.textContent.trim();
  const el=modal('Edit time',`<h2>Edit time &amp; duration</h2><p class="sub">Later unlocked stops shift automatically. Locked stops never move.</p><div class="b04-form-grid" style="margin-top:16px"><div class="b04-field"><label for="b04-et">Time slot</label><input class="input num" id="b04-et" value="${esc(old)}"></div></div><div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Cancel</button><button type="button" class="btn btn--m btn--brand" id="b04-et-ok">Save time</button></div>`);
  $('#b04-et-ok',el).onclick=()=>{const v=$('#b04-et',el).value.trim()||old;DV.closeLayer();tEl.textContent=v;li.dataset.edited='1';flash(li);const undo=()=>{tEl.textContent=old};pushReceipt(`Time updated: ${v}`,undo)};
}
function moveToDay(li){
  const rec=activeLiveTrip();
  const cityLabel=rec?(rec.dest||rec.name):'Wuyuan';
  const n=+li.closest('.daypanel')?.dataset.panel||1;
  const opts=panels().filter(p=>+p.dataset.panel!==n&&p.dataset.panel&&!p.classList.contains('b04-day-past')&&!pkgCovers(+p.dataset.panel));
  const el=modal('Move to another day',`<h2>Move to another day</h2><p class="sub">Only editable days in ${esc(cityLabel)} are listed.</p><div class="b04-choice-list">${opts.map(p=>`<button type="button" class="radio-card" data-to="${p.dataset.panel}"><strong>${esc(dayTitle(p.dataset.panel))}</strong><span>${esc(cityLabel)}</span></button>`).join('')}</div><div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Cancel</button></div>`);
  $$('[data-to]',el).forEach(b=>b.onclick=()=>{
    DV.closeLayer();const to=b.dataset.to,from=li.parentElement,next=li.nextSibling,dest=$('.stops',panelOf(to));
    const out=$(':scope > li.stop[data-id="stayOut"]',dest);out?out.before(li):dest.append(li);relegs(from);relegs(dest);li.dataset.edited='1';flash(li);
    const title=li.querySelector('h4')?.textContent.trim()||'stop';
    const undo=()=>{from.insertBefore(li,next&&next.parentElement===from?next:null);relegs(from);relegs(dest)};
    pushReceipt(`Moved ${title} to Day ${to}`,undo);
  });
}
function toggleLock(li){
  const on=!li.classList.contains('b04-locked');li.classList.toggle('b04-locked',on);
  const row=li.querySelector('.stop-meta-row');let b=li.querySelector('.b04-lock-badge');
  if(on&&row&&!b){b=document.createElement('span');b.className='stop-lock b04-lock-badge';b.innerHTML=`${ic('i-lock')}<span>Locked</span>`;row.append(b)}
  if(!on&&b)b.remove();
  decorateDrag();toast(on?'Stop locked against AI changes':'Stop unlocked');
}
function removeStop(li,label){
  const ol=li.parentElement,next=li.nextSibling,title=li.querySelector('h4')?.textContent.trim()||'stop';
  li.remove();relegs(ol);
  const undo=()=>{ol.insertBefore(li,next&&next.parentElement===ol?next:null);relegs(ol)};
  pushReceipt(`${label||'Removed'}: ${title}`,undo);
}
function reportStopIssue(li,anchorBtn){
  if(li.dataset.reported==='1'){toast('Already reported for this session',{info:true});return}
  const el=DV.openLayer({kind:'pop',cls:'layer--menu',label:'Report issue',anchor:anchorBtn,align:'right',html:`
<p class="menu-note">Report place info</p>
<button type="button" class="menu-item" role="menuitem" data-rp="Closed permanently">Permanently closed</button>
<button type="button" class="menu-item" role="menuitem" data-rp="Wrong hours">Wrong opening hours</button>
<button type="button" class="menu-item" role="menuitem" data-rp="Wrong address">Wrong address</button>`});
  $$('[data-rp]',el).forEach(b=>b.onclick=()=>{
    DV.closeLayer(true,true);
    li.dataset.reported='1';
    toast('Thanks — we’ll verify this listing');
  });
}

function openTypedStopMenu(btn){
  const li=btn.closest('.stop');if(!li||isReadonly())return;
  if(li.closest('.b04-day-past'))return;
  const type=stopType(li),title=li.querySelector('h4')?.textContent.trim()||'this stop';
  const drv=li.querySelector('.driver-btn,[data-driver],[data-driver-empty]')?mi('driver','i-pin','Show to driver'):'';
  const lock=mi('lock','i-lock',li.classList.contains('b04-locked')?'Unlock stop':'Keep locked (AI won’t change)');
  const ai=mi('ai','i-spark','Ask AI to replace');
  const rep=li.dataset.reported==='1'?'<p class="menu-note">Issue reported</p>':mi('report','i-info','Report wrong info');
  const M={
    hotel:mi('swapStay','i-bed','Change stay (same city)')+lock+drv+SEP+mi('selfStay','i-x','Remove & mark self-arranged',1),
    activity:mi('time','i-clock','Edit time & duration')+mi('up','i-up','Move up')+mi('down','i-down','Move down')+mi('moveDay','i-history','Move to another day')+SEP+lock+ai+drv+rep+SEP+mi('rm','i-trash','Remove',1),
    dining:mi('time','i-clock','Edit time & duration')+mi('up','i-up','Move up')+mi('down','i-down','Move down')+mi('moveDay','i-history','Move to another day')+SEP+lock+mi('ai','i-spark','Ask AI to swap restaurant')+drv+rep+SEP+mi('rm','i-trash','Remove',1),
    intercity:mi('changeRail','i-car','Change train or transport')+mi('selfRail','i-check',B04_STATE.curTrain.selfBooked?'Remove self-booked':'Mark as self-booked')+SEP+mi('rm','i-trash','Remove',1),
    transit:mi('changeRail','i-car','Change transport')+SEP+mi('rm','i-trash','Remove',1),
    biz:mi('time','i-clock','Edit time')+mi('unanchor','i-lock','Unlock fixed anchor')+drv+SEP+mi('rm','i-trash','Remove',1),
    checkout:mi('swapStay','i-bed','Change stay (same city)')+drv,
    paid:mi('order','i-file','View order')+drv+'<p class="menu-note">Paid bookings can’t be edited here</p>'
  };
  const el=DV.openLayer({kind:'pop',cls:'layer--menu',label:`Options for ${title}`,anchor:btn,align:'right',html:M[type]||M.activity});
  $$('[data-na]',el).forEach(b=>b.onclick=()=>{
    const a=b.dataset.na;DV.closeLayer(true,true);
    ({
      swapStay:()=>openHotelSwapDrawer(),
      selfStay:()=>removeStop(li,'Stay marked self-arranged'),
      lock:()=>toggleLock(li),
      driver:()=>li.querySelector('.driver-btn,[data-driver],[data-driver-empty]')?.click(),
      ai:()=>openQuickSwapPop(li,btn),
      report:()=>reportStopIssue(li,btn),
      time:()=>editTime(li),
      up:()=>moveStop(li,-1),
      down:()=>moveStop(li,1),
      moveDay:()=>moveToDay(li),
      rm:()=>removeStop(li),
      changeRail:()=>openRailSwapDrawer(),
      selfRail:()=>markRailSelfBooked(!B04_STATE.curTrain.selfBooked),
      unanchor:()=>{li.querySelector('.b04-biz-anchor')?.remove();decorateDrag();toast('Business anchor unlocked')},
      order:()=>{location.href='order.html#id=B-204517'}
    }[a]||(()=>{}))();
  });
}
document.addEventListener('click',e=>{
  const sm=e.target.closest('[data-stop-more]');
  if(!sm||!sm.closest('#daypanels-stack'))return;
  e.preventDefault();e.stopImmediatePropagation();openTypedStopMenu(sm);
},true);

/* ───────── 6c. 桌面拖拽排序 + 键盘 Alt+↑/↓ 等效替代 ───────── */
function decorateDrag(){
  const ok=!isReadonly()&&isDesk();
  $$('#daypanels-stack .stops > li.stop').forEach(li=>{
    const inPast=!!li.closest('.b04-day-past');
    if(ok&&!inPast&&!isFixed(li)){
      if(li.getAttribute('draggable')!=='true'){li.setAttribute('draggable','true');li.classList.add('is-draggable');if(!li.hasAttribute('tabindex'))li.tabIndex=0;li.setAttribute('aria-roledescription','Draggable stop · Alt + arrow keys to reorder');$$('img,a',li).forEach(x=>x.setAttribute('draggable','false'))}
    }else if(li.getAttribute('draggable')==='true'){li.removeAttribute('draggable');li.classList.remove('is-draggable')}
  });
}
function decorate(){
  applyPkg();
  decorateDrag();
  const tr=$('#daypanels-stack .stop[data-id="trainOut"]');
  if(tr){
    const sb=B04_STATE.curTrain.selfBooked;
    tr.toggleAttribute('data-ext',!!sb);
    const end=$('.end',tr),pc=$('.dc-price-col',end);
    if(sb&&pc&&!pc.dataset.self){pc.dataset.self='1';pc.dataset.orig=pc.innerHTML;pc.innerHTML='<strong>Self-booked</strong><small>Not in DVGO total</small>'}
    if(!sb&&pc&&pc.dataset.self){pc.innerHTML=pc.dataset.orig;delete pc.dataset.self}
    const row=$('.stop-meta-row',tr);let bd=$('.b04-ext-badge',tr);
    if(sb&&row&&!bd){bd=document.createElement('span');bd.className='stop-lock b04-ext-badge';bd.innerHTML=`${ic('i-lock')}<span>Self-booked · editable</span>`;row.append(bd)}
    if(!sb&&bd)bd.remove();
    if(B04_STATE.curTrain.isCar){const tt=$('.time-t',tr);if(tt&&/Direct train/.test(tt.textContent))tt.textContent=tt.textContent.replace('Direct train','Private intercity MPV')}
  }
}
let dragEl=null,dragOrder=null;
function wireDrag(){
  const stack=$('#daypanels-stack');if(!stack||stack.dataset.dnd)return;stack.dataset.dnd='1';
  stack.addEventListener('dragstart',e=>{const li=e.target.closest?.('li.stop.is-draggable');if(!li)return;dragEl=li;dragOrder=$$(':scope > li.stop',li.parentElement);li.classList.add('is-dragging');e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain',li.dataset.id||'stop')}catch(_){}});
  stack.addEventListener('dragend',()=>{dragEl?.classList.remove('is-dragging');$$('.is-drop-before,.is-drop-after',stack).forEach(x=>x.classList.remove('is-drop-before','is-drop-after'));dragEl=null});
  stack.addEventListener('dragover',e=>{
    if(!dragEl)return;const li=e.target.closest('li.stop');if(!li||li===dragEl)return;
    if(li.parentElement!==dragEl.parentElement){e.dataTransfer.dropEffect='none';return}
    e.preventDefault();const r=li.getBoundingClientRect(),after=e.clientY>r.top+r.height/2;
    $$('.is-drop-before,.is-drop-after',stack).forEach(x=>x.classList.remove('is-drop-before','is-drop-after'));
    li.classList.add(after?'is-drop-after':'is-drop-before');
  });
  stack.addEventListener('drop',e=>{
    if(!dragEl)return;const li=e.target.closest('li.stop');if(!li||li===dragEl||li.parentElement!==dragEl.parentElement){if(li&&li.parentElement!==dragEl.parentElement)toast('Drag within the same day · Use “Move to another day”',{info:true});return}
    e.preventDefault();const ol=li.parentElement,r=li.getBoundingClientRect(),after=e.clientY>r.top+r.height/2;
    const moved=dragEl,order=dragOrder.slice();after?li.after(moved):li.before(moved);
    const out=$(':scope > li.stop[data-id="stayOut"]',ol);if(out&&moved!==out&&out.nextElementSibling)ol.append(out);
    relegs(ol);moved.dataset.edited='1';flash(moved);
    const fixedNb=[moved.previousElementSibling?.previousElementSibling,moved.nextElementSibling?.nextElementSibling].find(x=>x&&x.matches('li.stop')&&['paid','biz'].includes(stopType(x)));
    if(fixedNb)showOverlap(ol,fixedNb,moved);
    const title=moved.querySelector('h4')?.textContent.trim()||'stop';
    const undo=()=>{order.forEach(s=>ol.append(s));const o2=$(':scope > li.stop[data-id="stayOut"]',ol);if(o2)ol.append(o2);relegs(ol)};
    pushReceipt(`Reordered: ${title}`,undo);
  });
  stack.addEventListener('keydown',e=>{
    const li=e.target.closest?.('li.stop.is-draggable');if(!li||!e.altKey||(e.key!=='ArrowUp'&&e.key!=='ArrowDown'))return;
    e.preventDefault();if(moveStop(li,e.key==='ArrowUp'?-1:1))li.focus();
  });
  let t=0;new MutationObserver(()=>{clearTimeout(t);t=setTimeout(decorate,60)}).observe(stack,{childList:true,subtree:true});
  decorate();
}

/* ───────── 7. B04 全 18 态演示渲染器 ───────── */
function scrollToDays(){setTimeout(()=>$('#s-days')?.scrollIntoView({block:'start',behavior:'instant'}),80)}

function stateNote(title,body,tabs){
  const chat=$('#chat');if(!chat)return null;
  const box=document.createElement('div');box.className='msg-ai b04-state-note';
  box.innerHTML=`<div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body"><p class="lead">${esc(title)}</p>${body?`<p>${body}</p>`:''}${tabs?`<div class="b03-subtabs" id="b04-sub" data-demo-only="1">${tabs.map(([k,l])=>`<button type="button" class="chip chip--s" data-sub="${k}">${esc(l)}</button>`).join('')}</div>`:''}</div>`;
  chat.append(box);chat.scrollTop=chat.scrollHeight;return box;
}

function renderB04Atomic(){
  mountCompanionBars(false);
  const d2=$('#day-2 .stops');
  if(d2){
    d2.insertAdjacentHTML('afterbegin',`<li class="b04-overlap-warn" role="status"><span class="b04-overlap-l">${ic('i-alert')}<span><strong>30 min overlap</strong> with locked 2:00 PM studio visit — locked stops never move.</span></span><button type="button" class="u" id="b04-fix-ov">Adjust earlier stop</button></li>`);
    $('#b04-fix-ov')?.addEventListener('click',e=>{e.target.closest('.b04-overlap-warn')?.remove();toast('Trimmed earlier stop by 30 min')});
  }
  const stack=$('#daypanels-stack');
  if(stack&&!$('#b04-sample-empty')){
    stack.insertAdjacentHTML('beforeend',`<article class="daypanel" id="b04-sample-empty"><div class="day-card-body"><div class="day-section-head"><div class="daysum"><b>Day 4 · Added day · Wuyuan</b><div class="day-meta-pills"><span class="day-meta-pill">${ic('i-bed')}<span>Inherits Lakeside Guesthouse</span></span></div></div></div><div class="b04-empty-day"><strong>Empty day ready</strong><p>Add stops yourself, or let AI fill Day 4.</p><div class="b04-empty-acts"><button type="button" class="btn btn--s btn--brand-soft" id="b04-em-add">Add stops</button><button type="button" class="btn btn--s btn--line" id="b04-em-ai">Plan Day 4</button></div></div></div></article>`);
    $('#b04-em-add')?.addEventListener('click',()=>openAddDrawer(3,'items'));
    $('#b04-em-ai')?.addEventListener('click',()=>runLocalAiFillDay($('#b04-sample-empty'),'Wuyuan'));
  }
  setTimeout(()=>$('#day-2 .day-section-head')?.scrollIntoView({block:'start',behavior:'instant'}),100);
}

/* 整程绑定（S12 / S13）：覆盖天显示服务商真实安排（只读+保留司机卡），置顶透出 L1/L2，解绑恢复原自排并保新增 */
const PKG_DAYS={
  1:{title:'Day 1 · Likeng riverside village',stops:[
    {id:'p1a',ic:'i-car',name:'Station pickup by package driver',time:'2:00 PM',desc:'Wuyuan Station to Likeng'},
    {id:'p1b',img:'pool-village-reflect1',name:'Likeng riverside village walk',time:'3:00 PM – 5:00 PM',desc:'Guided stream walk · Entry included',drv:'pkg-p1b'},
    {id:'p1c',img:'pool-room-wood',name:'Likeng Riverside Inn · Check-in',time:'5:30 PM',desc:'Package stay · 2 nights · Breakfast included',drv:'pkg-p1c'}]},
  2:{title:'Day 2 · Huangling harvest drying',stops:[
    {id:'p2a',img:'huangling',name:'Huangling harvest drying & cable car',time:'9:00 AM – 1:00 PM',desc:'Cable car both ways included',drv:'huangling'},
    {id:'p2b',img:'lunch',name:'Farmhouse lunch in Huangling',time:'1:00 PM – 2:00 PM',desc:'Set menu included'},
    {id:'p2c',img:'pool-terrace-gold',name:'Terraced fields viewpoint',time:'3:00 PM – 5:00 PM',desc:'Package driver waits on site',drv:'terraces'}]},
  3:{title:'Day 3 · Tea garden picking',stops:[
    {id:'p3a',img:'pool-tea-path',name:'Tea garden picking & roasting',time:'9:00 AM – 11:30 AM',desc:'Hands-on with a local tea farmer',drv:'tea'},
    {id:'p3b',ic:'i-bed',name:'Check out · Likeng Riverside Inn',time:'12:00 PM',desc:'Luggage loaded by package driver',drv:'pkg-p1c'},
    {id:'p3c',ic:'i-car',name:'Drop-off at Wuyuan Station',time:'1:30 PM',desc:'Package driver · Included',drv:'pickup'}]}
};
const pkgStopHTML=s=>{
  const html=(window.DVTRIP&&DVTRIP.renderStopCard)?DVTRIP.renderStopCard({
    id:'pkg-'+s.id,
    ic:(s.ic||'i-pin').replace(/^i-/,''),
    img:s.img?`${s.img}.jpg`:'',
    move:!s.img,
    name:s.name,
    desc:s.desc,
    time:s.time,
    metaExtraHtml:s.drv?`<button type="button" class="u driver-btn" data-driver="${s.drv}">${ic('i-pin','ic ic-14')}<span>Show to driver</span></button>`:'',
    extraCls:'b04-pkg-stop',
    endHtml:`<span class="b04-included-tag b04-pkg-tag">${ic('i-check')}<span>Arranged by package supplier</span></span>`,
    noChev:1
  }):'';
  return html.replace('<li ','<li data-pkg="1" ');
};
function applyPkg(){
  if(!B04_STATE.pkgBound)return;
  [1,2,3].forEach(n=>{
    const ol=$(`#day-${n} .stops`);if(!ol)return;
    if(!$(':scope > li[data-pkg]',ol)){
      $$(':scope > li',ol).forEach(li=>{
        // S12: 置顶透出 L1 已付项 / L2 外部自购项，其余原自排暂藏待解绑恢复
        const keepPinned=li.hasAttribute('data-paid')||li.hasAttribute('data-ext')||li.classList.contains('is-conflict');
        if(!keepPinned)li.classList.add('b04-pkg-hidden');
      });
      ol.insertAdjacentHTML('beforeend',PKG_DAYS[n].stops.map(pkgStopHTML).join(''));
    }
    const b=$(`#day-${n} .daysum b`);
    if(b&&!b.dataset.pkgOrig){b.dataset.pkgOrig=b.innerHTML;b.textContent=PKG_DAYS[n].title}
    $(`#b04-comp-${n}`)?.classList.add('b04-pkg-hidden');
  });
  $('#b04-stay-cont-2')?.classList.add('b04-pkg-hidden');
}
function clearPkg(){
  [1,2,3].forEach(n=>{
    const ol=$(`#day-${n} .stops`);if(!ol)return;
    $$(':scope > li[data-pkg]',ol).forEach(li=>li.remove());
    $$(':scope > li.b04-pkg-hidden',ol).forEach(li=>li.classList.remove('b04-pkg-hidden'));
    const b=$(`#day-${n} .daysum b`);
    if(b&&b.dataset.pkgOrig){b.innerHTML=b.dataset.pkgOrig;delete b.dataset.pkgOrig}
    $(`#b04-comp-${n}`)?.classList.remove('b04-pkg-hidden');
  });
  $('#b04-stay-cont-2')?.classList.remove('b04-pkg-hidden');
}
function unbindPackage({quiet=false}={}){
  $('#b04-pkg-banner')?.remove();
  B04_STATE.pkgBound=false;B04_STATE.pkgPaid=false;
  clearPkg();syncCur();
  if(quiet)return;
  const undo=()=>renderB04Package(true);
  pushReceipt('Package unbound · Your Days 1–3 restored & extra bookings kept',undo);
}
function openPkgOverlapModal(){
  let picked='quote';
  const el=modal('Paid booking overlaps package',`<h2>Paid booking overlaps with this package</h2><p class="sub">This package includes 2 nights stay, which overlaps your paid <strong>Lakeside Guesthouse</strong> (Order B-204518). Direct binding at full price is paused.</p><div class="b04-choice-list">
  <button type="button" class="radio-card" data-po="quote" aria-pressed="true"><strong>Request custom quote (deduct paid stay)</strong><span>Ask the supplier to remove the overlapping hotel and reprice</span></button>
  <button type="button" class="radio-card" data-po="seg" aria-pressed="false"><strong>Bind non-overlapping segment only</strong><span>Apply Day 3 tea tour only without touching Days 1–2</span></button>
</div><div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Cancel</button><button type="button" class="btn btn--m btn--brand" id="b04-po-go">Request custom quote</button></div>`);
  $$('[data-po]',el).forEach(b=>b.onclick=()=>{
    picked=b.dataset.po;
    $$('[data-po]',el).forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    $('#b04-po-go',el).textContent=picked==='quote'?'Request custom quote':'Bind Day 3 segment';
  });
  $('#b04-po-go',el).onclick=()=>{
    DV.closeLayer();
    if(picked==='quote')location.href='quote.html#id=Q-530914';
    else toast('Bound Day 3 segment only · Paid Days 1–2 untouched');
  };
}
function pkgGate(n,action,proceed){
  if(B04_STATE.pkgPaid){
    modal('Paid package covers this day',`<h2>Day ${n} is part of a paid package</h2><p class="sub">Days 1–3 belong to your paid <strong>Wuyuan slow villages</strong> package. Manage changes in Bookings.</p><div class="layer-foot"><a class="btn btn--m btn--line" href="order.html#id=B-204517">Open order</a><button type="button" class="btn btn--m btn--brand" data-close>Keep package</button></div>`);
    return;
  }
  const what=action==='delete'||action==='del'?`Day ${n} is removed`:'You can then edit this day';
  const el=modal('Package covers this day',`<h2>Unbind the package to edit these days</h2><p class="sub">Day ${n} follows the <strong>Wuyuan slow villages</strong> package (US$298 / person). Nothing changes until you choose.</p><div class="b04-choice-list">
  <button type="button" class="radio-card" id="b04-pk-unbind"><strong>Unbind and restore my own plan</strong><span>Restores Days 1–3 with per-item prices · ${what}</span></button>
  <button type="button" class="radio-card" id="b04-pk-keep"><strong>Keep package &amp; ask supplier to tailor</strong><span>Ask supplier in quote chat, extend stays, or add free-time items</span></button>
</div><div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Cancel</button></div>`);
  $('#b04-pk-unbind',el).onclick=()=>{DV.closeLayer();unbindPackage({quiet:true});proceed()};
  $('#b04-pk-keep',el).onclick=()=>{DV.closeLayer();toast('Package kept · Open quote chat to request tailoring',{info:true})};
}
function renderB04Package(rebind=false){
  if(!rebind)mountCompanionBars(false);
  const sDays=$('#s-days');if(!sDays)return;
  // 预置 1 条外部自购航班，演示覆盖天置顶透出 L2 且解绑保留
  const d1=$('#day-1 .stops');
  if(d1&&!$('[data-ext]',d1)&&window.DVTRIP?.renderStopCard){
    d1.insertAdjacentHTML('afterbegin',DVTRIP.renderStopCard({id:'b04-pkg-ext',move:true,noChev:true,ic:'file',attrs:'data-ext="flight"',name:'Self-booked train G1382 · Shanghai to Wuyuan',time:'10:05 AM – 1:10 PM',metaExtraHtml:`<span class="stop-lock b04-ext-badge">${ic('i-lock')}<span>Self-booked · pinned</span></span>`,endHtml:'<span class="sub">Not in total</span>'}));
  }
  B04_STATE.pkgBound=true;
  $('#b04-pkg-banner')?.remove();
  const banner=document.createElement('div');
  banner.className='b04-pkg-banner';banner.id='b04-pkg-banner';
  banner.innerHTML=`<div class="b04-pkg-l"><div class="b04-pkg-top"><span class="b04-pkg-pill">${ic('i-check')}<span>Whole-trip package bound</span></span><strong>Wuyuan slow villages · 3 days · US$298 / person</strong></div><p>Days 1–3 follow the supplier’s schedule · Self-booked items kept.</p></div><div class="b04-pkg-acts"><a class="btn btn--s btn--line" href="detail.html">View package</a><button type="button" class="btn btn--s btn--line" id="b04-unbind-pkg">Unbind package</button></div>`;
  $('.sec-head',sDays)?.after(banner);
  applyPkg();
  $('#b04-unbind-pkg').onclick=()=>{
    if(B04_STATE.pkgPaid){pkgGate(1,'unbind',()=>{});return}
    const el=modal('Unbind package',`<h2>Unbind Wuyuan slow villages?</h2><p class="sub">Your original Days 1–3 return, and any paid or self-booked items added during binding stay kept.</p><div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Cancel</button><button type="button" class="btn btn--m btn--brand" id="b04-ub-ok">Unbind package</button></div>`);
    $('#b04-ub-ok',el).onclick=()=>{DV.closeLayer();unbindPackage()};
  };
  if($('#factcost')){$('#factcost').dataset.usdOrig='US$298 per person · package';$('#factcost').textContent='US$298 per person · package'}
  if($('#cheap'))$('#cheap').hidden=true;
  if($('#total')){$('#total').dataset.usdOrig='US$298 / person';$('#total').textContent='US$298 / person'}
  if($('#bsub'))$('#bsub').textContent='Whole-trip package bound · Days 1–3 included';
  syncCur();
  if(!rebind)scrollToDays();
}

function renderB04BizDay(){
  B04_STATE.biz=true;
  B04_STATE.companions={
    1:[{id:'b-mpv',type:'car',seats:7,label:'7-seat Business MPV',price:'US$120/day'},{id:'b-int',type:'interpreter',label:'EN–ZH Business Interpreter',price:'US$95/day'}],
    2:[{id:'b-mpv2',type:'car',seats:7,label:'7-seat Business MPV',price:'US$120/day'},{id:'b-int2',type:'interpreter',label:'EN–ZH Business Interpreter',price:'US$95/day'}],
    3:[{id:'b-g3',type:'guide',label:'English local guide',price:'US$45/day'}]
  };
  $$('[data-name]').forEach(e=>e.textContent='3 days · Canton Fair · Guangzhou');
  const sp=$('#segplace');if(sp)sp.textContent='Guangzhou';
  $$('.day-grp-lbl,.city-head-top h3').forEach(e=>{e.textContent='Guangzhou'});
  const mapLbls=$$('.it-map-lbl');
  ['Baiyun (CAN)','Pazhou · 2N','Canton Fair'].forEach((t,i)=>{if(mapLbls[i])mapLbls[i].textContent=t});
  ['#day-1 .day-hero-mosaic img','#s-top .photos img'].forEach(sel=>{
    const ims=$$(sel);
    ['img/pool-room-forest.jpg','img/pool-room-wood.jpg','img/pool-tea-bowls.jpg'].forEach((src,i)=>{if(ims[i])ims[i].src=src});
  });
  const chatEl=$('#chat');
  if(chatEl){
    const u0=$('.msg-user',chatEl);if(u0)u0.textContent='3 days for Canton Fair Phase 1 in Guangzhou. Need a 7-seat MPV and bilingual interpreter.';
    const ld=$('#first .lead',chatEl);if(ld)ld.textContent='Built a 3-day trade fair schedule in Guangzhou with a 7-seat MPV and interpreter. Workdays stay clear of sightseeing.';
    const setBizFact=()=>{
      const f0=$('#first .facts li:nth-child(1)',chatEl);
      if(f0)f0.innerHTML=`${ic('i-pin','ic ic-18')}<span>Pazhou Complex, client dinner &amp; Baiyun transfer</span>`;
    };
    setBizFact();setTimeout(setBizFact,420);
    if($('#factstops'))$('#factstops').textContent='Business days locked · no daytime sightseeing';
    if($('#factcost')){$('#factcost').dataset.usdOrig='About US$1,240–1,480';$('#factcost').textContent='About US$1,240–1,480'}
    const tcImg=$('#first .tripcard img',chatEl);if(tcImg)tcImg.src='img/pool-room-forest.jpg';
    if($('#askcity'))$('#askcity').hidden=true;
    if($('#citychips'))$('#citychips').hidden=true;
  }
  const tp=$('.tab[data-to="s-products"] sup');if(tp)tp.textContent='6';
  const ts=$('.tab[data-to="s-sups"] sup');if(ts)ts.textContent='4';
  mountCompanionBars(true);
  if($('#total')){$('#total').dataset.usdOrig='US$1,240–1,480';$('#total').textContent='US$1,240–1,480'}
  if($('#bsub'))$('#bsub').textContent='Includes 7-seat MPV & EN–ZH interpreter · 2 business days';
  const d1=$('#day-1 .stops');
  if(d1){
    const hImg=$('.stop--hotel img',d1);if(hImg)hImg.src='img/pool-room-forest.jpg';
    const h4=$('.stop--hotel h4',d1);if(h4)h4.textContent='Check in · Pazhou Exhibition Hotel';
    const hRoom=$('.stop--hotel .dc-hotel-room',d1);if(hRoom)hRoom.textContent='King business room · Breakfast included';
    const hPr=$('.stop--hotel .dc-hotel-price strong',d1);if(hPr){hPr.dataset.usdOrig='US$340';hPr.textContent='US$340'}
    const stLi=$('.stop[data-id="street"]',d1);
    if(stLi){
      const stImg=$('img',stLi);if(stImg)stImg.src='img/lunch.jpg';
      const stH=$('h4',stLi);if(stH)stH.textContent='Client dinner · Zhujiang New Town';
      const stP=$('.dc-place-sub',stLi);if(stP)stP.textContent='Private dining room near Pazhou bridge · 15 min by business MPV';
      const stT=$('.time-t',stLi);if(stT)stT.textContent='6:30 PM – 8:00 PM';
      const stK=$('.dc-kind',stLi);if(stK)stK.textContent='Dining';
    }
    const rv=$('.stop[data-id="river"]',d1);
    if(rv){if(rv.previousElementSibling?.classList.contains('leg'))rv.previousElementSibling.remove();rv.remove()}
    if(window.DVTRIP&&DVTRIP.renderStopCard){
      d1.insertAdjacentHTML('afterbegin',DVTRIP.renderStopCard({
        id:'b04-biz-fair',move:true,noChev:true,ic:'lock',extraCls:'is-custom',
        name:'Canton Fair Phase 1 · Pazhou Hall A–C',
        desc:'Pazhou Exhibition Complex · Halls A–C',
        time:'09:00 AM – 5:00 PM',
        metaExtraHtml:`<span class="b04-biz-anchor">${ic('i-lock')}<span>Fixed event</span></span><button type="button" class="u driver-btn" data-driver="stayIn">${ic('i-pin','ic ic-14')}<span>Show to driver</span></button>`,
        endHtml:'<span class="sub">Day car covers transit</span>'
      }));
    }
    if(window.DVTRIP?.syncDayCount)DVTRIP.syncDayCount(1);
  }
  const d1Head=$('#day-1 .daysum b');
  if(d1Head)d1Head.innerHTML=`Day 1 · Canton Fair · Guangzhou<span class="b03-day-type is-biz">Business day</span>`;
  syncCur();
  setTimeout(()=>$('#day-1 .day-section-head')?.scrollIntoView({block:'start',behavior:'instant'}),100);
}

function renderB04Gaps(){
  mountCompanionBars(false);
  const curRng=($('#it-city-dates')?.textContent||'Jan 13–15').split('·')[0].trim();
  const d1=$('#day-1 .stops');
  if(d1&&window.DVTRIP&&DVTRIP.renderStopCard){
    d1.insertAdjacentHTML('afterbegin',
`<li class="b04-gap-card" id="b04-gap-htl"><div class="b04-gap-l"><strong>Reference stay · Not listed on DVGO yet</strong><p>Likeng Riverside Courtyard isn’t direct-book yet. Add to quote or book yourself.</p></div><div class="b04-gap-acts"><button type="button" class="btn btn--s btn--brand-soft" id="b04-gap-add">Add to quote</button><button type="button" class="btn btn--s btn--line" id="b04-gap-self">Book myself</button></div></li>`+
`<li class="b04-gap-card" id="b04-gap-full"><div class="b04-gap-l"><strong>Sold out for selected dates</strong><p>Partner stays in Huangling are full on ${esc(curRng)}. Shift dates or request quotes.</p></div><div class="b04-gap-acts"><button type="button" class="btn btn--s btn--brand-soft" id="b04-gap-dates">Adjust dates</button><button type="button" class="btn btn--s btn--line" id="b04-gap-full-q">Add to quote</button></div></li>`+
DVTRIP.renderStopCard({id:'b04-gone-tea',img:'tea',ic:'tea',gone:true,name:'Old Courtyard Tea Tasting',desc:'Small-batch roast tasting in Wuyuan old town',noteHtml:`${ic('i-alert')}<span>Listing offline · Removed from payable total.</span>`,endHtml:'<button type="button" class="btn btn--s btn--brand-soft" id="b04-gap-rep">Replace item</button>'})+
DVTRIP.renderStopCard({id:'b04-repriced',img:'huangling',ic:'terrace',time:'9:00 AM – 12:00 PM',name:'Huangling Village + Cable Car',desc:'Round-trip cable car & cliffside terraces',priceStruck:'US$20',price:'US$24',priceUnit:'Updated (+US$4)',metaExtraHtml:`<span class="b04-included-tag">${ic('i-alert')}<span>+US$4</span></span>`,endHtml:'<button type="button" class="btn btn--s btn--brand-soft" id="b04-gap-ref">Confirm US$24</button>'}));
    $('#b04-gap-add')?.addEventListener('click',e=>{e.currentTarget.textContent='Added to quote';toast('Added stay to custom quote list')});
    $('#b04-gap-self')?.addEventListener('click',()=>{toast('Marked stay as self-booked')});
    $('#b04-gap-dates')?.addEventListener('click',()=>{$('#segdates')?.click()});
    $('#b04-gap-full-q')?.addEventListener('click',e=>{e.currentTarget.textContent='Added to quote';toast('Added Huangling stay to custom quote list')});
    $('#b04-gap-rep')?.addEventListener('click',()=>openAddDrawer(1,'items'));
    $('#b04-gap-ref')?.addEventListener('click',e=>{e.currentTarget.disabled=true;e.currentTarget.textContent='Confirmed';toast('Confirmed updated price US$24')});
    if(window.DVTRIP?.syncDayCount)DVTRIP.syncDayCount(1);
    if($('#total')){$('#total').dataset.usdOrig='US$290–370';$('#total').textContent='US$290–370'}
    if($('#bsub'))$('#bsub').textContent='Offline item removed · Confirm updated ticket price';
    syncCur();
  }
  setTimeout(()=>$('#day-1 .day-section-head')?.scrollIntoView({block:'start',behavior:'instant'}),100);
}

function renderB04Nodes(){
  B04_STATE.companions={1:[{id:'c-car1',type:'car',seats:7,label:'Private 7-seat MPV',price:'US$120/day'}],2:[{id:'c-guide2',type:'guide',label:'English-speaking local guide',price:'US$45/day'}],3:[]};
  mountCompanionBars(false);
  stateNote('Typed stop menus & drag reorder','Open … on any stop to see actions tailored to its type and lock state. Drag unlocked stops or press Alt + ↑ / ↓ on desktop.',[['hotel','Stay menu'],['activity','Activity menu'],['dining','Dining menu'],['paid','Paid booking menu']]);
  const d1=$('#day-1 .stops');
  if(d1&&!$('[data-id="pickup"]',d1)&&window.DVTRIP&&DVTRIP.renderStopCard)d1.insertAdjacentHTML('afterbegin',DVTRIP.renderStopCard({id:'pickup',move:true,noChev:true,ic:'car',extraCls:'is-conflict',attrs:'data-paid="1"',name:'Station pickup by the hosts',time:'Dec 9 · 2:10 PM',metaExtraHtml:`<span class="stop-lock">${ic('i-lock')}<span>Paid &amp; locked</span></span>`,endHtml:'<span class="sub">Paid</span>'}));
  const pick={hotel:'#day-1 .stop--hotel',activity:'#day-2 .stop[data-id="terraces"],#day-2 .stop[data-id="huangling"]',dining:'#day-2 .stop[data-id="lunch"],#day-1 .stop[data-id="river"]',paid:'#day-1 .stop[data-id="pickup"]'};
  const open=k=>{const li=$(pick[k]);if(!li)return;li.scrollIntoView({block:'center',behavior:'instant'});setTimeout(()=>{const b=$('[data-stop-more]',li);if(b)openTypedStopMenu(b);$$('#b04-sub .chip').forEach(x=>x.classList.toggle('is-on',x.dataset.sub===k))},120)};
  $$('#b04-sub .chip').forEach(b=>b.onclick=()=>open(b.dataset.sub));
  setTimeout(()=>open('activity'),420);
}

function renderB04DelDays(){
  mountCompanionBars(false);
  const d1=$('#day-1 .stops');
  if(d1&&!$('[data-id="pickup"]',d1)&&window.DVTRIP&&DVTRIP.renderStopCard)d1.insertAdjacentHTML('afterbegin',DVTRIP.renderStopCard({id:'pickup',move:true,noChev:true,ic:'car',extraCls:'is-conflict',attrs:'data-paid="1"',name:'Station pickup by the hosts',time:'Dec 9 · 2:10 PM',metaExtraHtml:`<span class="stop-lock">${ic('i-lock')}<span>Paid &amp; locked</span></span>`,endHtml:'<span class="sub">Paid</span>'}));
  const d3=$('#day-3 .stops');
  if(d3&&!$('[data-ext]',d3)&&window.DVTRIP&&DVTRIP.renderStopCard)d3.insertAdjacentHTML('beforeend',DVTRIP.renderStopCard({id:'b04-ext-flight',move:true,noChev:true,ic:'file',attrs:'data-ext="flight"',name:'External flight: MU5102 to Shanghai',time:'Dec 11 · 6:40 PM',metaExtraHtml:`<span class="stop-lock">${ic('i-lock')}<span>Self-booked · editable</span></span>`,endHtml:'<span class="sub">Not in DVGO total</span>'}));
  stateNote('Protected days stay safe','Paid nights, self-booked tickets and single-city trips are checked before removing a day.',[['stay2','Day 2 · Paid stay'],['day1','Day 1 · Dates'],['ext','Day 3 · Self-booked'],['city','Remove a city']]);
  const run=k=>{
    $$('#b04-sub .chip').forEach(x=>x.classList.toggle('is-on',x.dataset.sub===k));
    DV.closeLayer(true,true);
    B04_STATE.curStay.paid=(k==='stay2');
    if(k==='stay2')deleteDay(2);
    else if(k==='day1'){const pk=$('#day-1 .stop[data-id="pickup"]');if(pk)pk.removeAttribute('data-paid'),pk.classList.remove('is-conflict');deleteDay(1)}
    else if(k==='ext')deleteDay(3);
    else if(k==='city'){
      const el=modal('Delete all Huangshan days',`<h2>Delete Days 4–5 · Huangshan?</h2><p class="sub">Removing the middle city updates your trip together:</p><ul class="b04-cascade"><li>${ic('i-check')}<span>Huangshan removed from destinations (Wuyuan · Hangzhou)</span></li><li>${ic('i-check')}<span>1 Huangshan custom-quote item cleared &amp; active quotes flagged</span></li><li>${ic('i-check')}<span>Adds Wuyuan → Hangzhou intercity transport prompt</span></li></ul><div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Keep Huangshan</button><button type="button" class="btn btn--m btn--brand" id="b04-city-go">Delete 2 days</button></div>`);
      $('#b04-city-go',el).onclick=()=>{
        DV.closeLayer();
        const d3Body=$('#day-3 .day-card-body');
        if(d3Body&&!$('#b04-mid-gap')){
          d3Body.insertAdjacentHTML('afterbegin',`<div class="b04-transit-gap is-flash" id="b04-mid-gap" role="status"><div class="b04-stay-cont-l">${ic('i-train')}<strong>Intercity transport needed</strong><span>Wuyuan to Hangzhou</span></div><button type="button" class="btn btn--s btn--brand-soft" id="b04-mid-go">Choose transport</button></div>`);
          $('#b04-mid-go').onclick=()=>openRailSwapDrawer();
        }
        const undo=()=>{$('#b04-mid-gap')?.remove();toast('Restored Huangshan days',{info:true})};
        pushReceipt('Deleted Huangshan · Intercity prompt added',undo);
      };
    }
  };
  $$('#b04-sub .chip').forEach(b=>b.onclick=()=>run(b.dataset.sub));
  scrollToDays();
  setTimeout(()=>run(['stay2','day1','ext','city'].includes(SUB)?SUB:'stay2'),520);
}

function renderB04PkgEdit(){
  mountCompanionBars(false);
  stateNote('Your package covers Days 1–3','Before binding or editing covered days, we check for overlapping paid stays so nothing is billed twice.',[['unpaid','Unpaid package'],['paid','Paid package'],['overlap','Overlapping stay']]);
  const run=k=>{
    $$('#b04-sub .chip').forEach(x=>x.classList.toggle('is-on',x.dataset.sub===k));
    DV.closeLayer(true,true);
    $$('#daypanels-stack .daypanel').forEach(p=>{if(p.dataset.panel)p.hidden=false});
    $$('.day-strip .day').forEach(c=>c.hidden=false);
    if(k==='overlap'){
      if(B04_STATE.pkgBound)unbindPackage({quiet:true});
      openPkgOverlapModal();return;
    }
    if(!$('#b04-pkg-banner'))renderB04Package();
    B04_STATE.pkgPaid=k==='paid';
    const pill=$('#b04-pkg-banner .b04-pkg-pill span');
    if(pill)pill.textContent=k==='paid'?'Paid package · locked':'Whole-trip package bound';
    deleteDay(2);
  };
  $$('#b04-sub .chip').forEach(b=>b.onclick=()=>run(b.dataset.sub));
  setTimeout(()=>run(['unpaid','paid','overlap'].includes(SUB)?SUB:'overlap'),520);
}

function patchNoPax(){
  const seg=$('#segpax');if(seg){seg.firstChild.textContent='Travellers';seg.classList.add('ph0')}
  const hp=$('#day-1 .stop--hotel .dc-hotel-price');
  if(hp){$('strong',hp).textContent=`US$${B04_STATE.curStay.nightly}`;$('small',hp).textContent='per room · per night'}
  const badge=$('#day-1 .stop--hotel .dc-hotel-badge');if(badge)badge.textContent='2 nights';
  if($('#total'))$('#total').textContent='Add travellers to see total';
  if($('#bsub'))$('#bsub').textContent='Unit prices shown · total unlocks after traveller count';
  if($('#total2'))$('#total2').textContent='Per-item unit prices';
  if($('#budgethead'))$('#budgethead').textContent='Add travellers to estimate the full trip total';
  const curRng=($('#it-city-dates')?.textContent||'Jan 13–15').split('·')[0].trim();
  if($('#tcmeta'))$('#tcmeta').textContent=`${curRng} · Travellers not set`;
  $$('#s-days .stop--place .dc-price-col small').forEach(s=>{if(/Direct|Est\./.test(s.textContent))s.textContent='Per person'});
}
function renderB04NoPax(){
  B04_STATE.noPax=true;
  mountCompanionBars(false);
  patchNoPax();
  const t=T();
  if(t){
    const chat=$('#chat');
    chat.insertAdjacentHTML('beforeend',`<p class="msg-user">5 days in Wuyuan sounds good.</p>`);
    const box=stateNote('Built your daily plan — travellers still missing','Every card shows a unit price until you set traveller count.',null);
    box?.querySelector('.msg-ai-body')?.insertAdjacentHTML('beforeend',`<div class="chips"><button type="button" class="chip" data-np="1">Just me (1)</button><button type="button" class="chip" data-np="2">2 travellers</button><button type="button" class="chip" data-np="4">3–4 travellers</button><button type="button" class="chip" id="b04-np-cmp">Compare stays (per night)</button></div>`);
    chat.scrollTop=chat.scrollHeight;
    $$('[data-np]').forEach(b=>b.onclick=()=>{B04_STATE.noPax=false;t.S.pax=+b.dataset.np;t.renderAll();t.renderMoney(true);toast(`Travellers set to ${b.dataset.np} · Trip total unlocked`)});
    $('#b04-np-cmp')?.addEventListener('click',()=>openHotelSwapDrawer());
  }
  setTimeout(()=>$('#day-1 .day-section-head')?.scrollIntoView({block:'start',behavior:'instant'}),100);
}

function renderB04Long(){
  mountCompanionBars(false);
  document.body.classList.add('b04-long');
  const rawSt=T()?.S.start;
  const startDt=rawSt instanceof Date?rawSt:(rawSt&&window.DV?DV.toDate(rawSt):new Date());
  const left=$('.day-strip-left');
  if(left&&!$('#b04-long-grp')){
    left.insertAdjacentHTML('beforeend',`<div id="b04-long-grp"><div class="day-grp-lbl">Huangshan · Hangzhou</div><div class="days num">${[4,5,6,7].map(n=>{const dt=window.DV?DV.addDays(startDt,n-1):new Date();const wk=window.DV?DV.WD[dt.getDay()]:'Sat';return `<button type="button" class="day b04-xday" data-xday="${n}"><span class="wk">${wk}</span><span class="dt">${dt.getDate()}</span><span class="dbar"></span></button>`}).join('')}</div></div>
<div><div class="day-grp-lbl">Not expanded yet</div><div class="b04-seg-row"><button type="button" class="b04-seg-ph" data-chunk="8">Days 8–14 · Suzhou · Shanghai</button><button type="button" class="b04-seg-ph" data-chunk="15" disabled>Days 15–20 · Expand Days 8–14 first</button></div></div>`);
  }
  const chatEl=$('#chat');
  if(chatEl){
    const u0=$('.msg-user',chatEl);if(u0)u0.textContent='20-day China grand loop across 6 cities for 1 traveller.';
    const ld=$('#first .lead',chatEl);if(ld)ld.textContent='Your 20-day route across 6 cities is ready. Days 1–7 are detailed now — expand later weeks whenever you’re ready.';
    const setLongFact=()=>{
      const f0=$('#first .facts li:nth-child(1)',chatEl);
      if(f0)f0.innerHTML=`${ic('i-pin','ic ic-18')}<span>Wuyuan, Huangshan, Hangzhou, Suzhou, Shanghai &amp; Xi’an</span>`;
    };
    setLongFact();setTimeout(setLongFact,420);
    if($('#factstops'))$('#factstops').textContent='Days 1–7 detailed · Days 8–20 planned';
    if($('#factcost')){$('#factcost').dataset.usdOrig='About US$1,180–1,460 (Days 1–7)';$('#factcost').textContent='About US$1,180–1,460 (Days 1–7)'}
    if($('#tcmeta'))$('#tcmeta').textContent='20 days · 6 cities · 1 traveller';
    if($('#askcity'))$('#askcity').hidden=true;
    if($('#citychips'))$('#citychips').hidden=true;
  }
  const tp=$('.tab[data-to="s-products"] sup');if(tp)tp.textContent='18';
  const ts=$('.tab[data-to="s-sups"] sup');if(ts)ts.textContent='5';
  const mapLbls=$$('.it-map-lbl');
  ['Wuyuan · 2N','Huangshan · Hangzhou','Suzhou · Xi’an'].forEach((t,i)=>{if(mapLbls[i])mapLbls[i].textContent=t});
  const subH=$('#s-days .sec-head .sub');if(subH)subH.textContent='20 days · Beijing Time';
  if($('#total')){$('#total').dataset.usdOrig='US$1,180–1,460';$('#total').textContent='US$1,180–1,460'}
  const lbl=$('.day-strip-left .day-grp-lbl');if(lbl)lbl.textContent='Wuyuan';
  const d2chip=$('.day-strip .day[data-day="2"]');d2chip?.classList.add('is-failed');d2chip?.setAttribute('aria-label','Day 2 · generation issue · retry available');
  // 双通道失败提示条（不单靠红色数字 14）
  $('.day-strip')?.insertAdjacentHTML('afterend',`<div class="b04-overlap-warn" id="b04-d2-strip-warn" role="alert"><span class="b04-overlap-l">${ic('i-alert')}<span><strong>Day 2 timed out</strong> — other days are ready.</span></span><button type="button" class="btn btn--s btn--brand-soft" id="b04-d2-retry-top">Retry Day 2</button></div>`);
  $('#b04-d2-retry-top')?.addEventListener('click',()=>{$('#b04-d2-strip-warn')?.remove();$('#b04-d2-retry')?.click()});
  const d2=$('#day-2 .stops');
  if(d2&&!$('#b04-d2-fail')){
    d2.hidden=true;
    d2.insertAdjacentHTML('beforebegin',`<div class="b03-fallback" id="b04-d2-fail" role="alert"><div class="b03-fallback-h">${ic('i-alert','ic ic-20')}<div><strong>Day 2 couldn’t be generated — other days are ready</strong><p>Retry just Day 2 without rebuilding the rest of your trip.</p></div></div><div class="b03-fallback-acts"><button type="button" class="btn btn--s btn--brand-soft" id="b04-d2-retry">Retry Day 2 only</button></div></div>`);
    $('#b04-d2-retry').onclick=()=>{$('#b04-d2-fail')?.remove();d2.hidden=false;d2chip?.classList.remove('is-failed');flash($('#day-2'));toast('Day 2 ready · Other days untouched')};
  }
  const stack=$('#daypanels-stack');
  const XD={4:['Huangshan','Arrive Huangshan & Tunxi old street','Hongcun village afternoon'],5:['Huangshan','Mount Huangshan sunrise & cable car','Evening tea at the inn'],6:['Hangzhou','Rail to Hangzhou · West Lake walk','Longjing tea village'],7:['Hangzhou','Lingyin Temple morning','Hefang street dinner']};
  const syncLongBottom=()=>{
    const upto=B04_STATE.chunk8Expanded?14:7;
    if($('#bsub'))$('#bsub').textContent=`Covers expanded Days 1–${upto} only · Remaining days confirmed as skeleton`;
  };
  if(stack&&!$('#b04-xd-4')&&window.DVTRIP&&DVTRIP.renderStopCard){
    stack.insertAdjacentHTML('beforeend',Object.entries(XD).map(([n,[city,a,b]])=>`<article class="daypanel" id="b04-xd-${n}"><div class="day-card-body"><div class="day-section-head"><div class="daysum"><b>Day ${n} · ${city}</b></div></div><ol class="stops">${DVTRIP.renderStopCard({id:`b04-xd-${n}a`,move:true,noChev:true,ic:'pin',extraCls:'is-custom',name:a,time:'09:30',endHtml:''})}<li class="leg"><i></i><span>About 20 min drive</span></li>${DVTRIP.renderStopCard({id:`b04-xd-${n}b`,move:true,noChev:true,ic:'pin',extraCls:'is-custom',name:b,time:'14:30',endHtml:''})}</ol></div></article>`).join('')+
    `<div class="b04-chunk-ph" data-chunkbox="8"><div><strong>Days 8–14 · Suzhou · Shanghai</strong><p>Route, stays and rail are confirmed. Expand with AI or open blank editable days.</p></div><div class="b04-chunk-acts"><button type="button" class="btn btn--s btn--line" data-blankchunk="8">Open as blank days to edit</button><button type="button" class="btn btn--s btn--brand-soft" data-chunk="8">Expand Days 8–14</button></div></div>`+
    `<div class="b04-chunk-ph" data-chunkbox="15"><div><strong>Days 15–20 · Xi’an · Chengdu</strong><p>Expand Days 8–14 first to keep dates in sequence.</p></div><div class="b04-chunk-acts"><button type="button" class="btn btn--s btn--line" data-blankchunk="15" disabled>Open as blank days to edit</button><button type="button" class="btn btn--s btn--line" data-chunk="15" disabled>Expand Days 8–14 first</button></div></div>`);
  }
  const unlockChunk15=()=>{
    B04_STATE.chunk8Expanded=true;
    syncLongBottom();
    const ph15=$('.b04-seg-ph[data-chunk="15"]');if(ph15){ph15.disabled=false;ph15.textContent='Days 15–20 · Xi’an · Chengdu'}
    const b15=$('[data-chunkbox="15"]');
    if(b15){
      $('p',b15).textContent='Ready to expand with AI or open as blank editable days.';
      $$('button',b15).forEach(x=>{x.disabled=false});
      $('[data-chunk="15"]',b15).textContent='Expand Days 15–20';
    }
  };
  $$('[data-xday]').forEach(b=>b.onclick=()=>{$(`#b04-xd-${b.dataset.xday}`)?.scrollIntoView({block:'start',behavior:'smooth'})});
  $$('[data-blankchunk]').forEach(b=>b.onclick=()=>{
    const box=$(`[data-chunkbox="${b.dataset.blankchunk}"]`);if(!box)return;
    const is8=b.dataset.blankchunk==='8';
    const card=document.createElement('article');card.className='daypanel is-flash';
    card.innerHTML=`<div class="day-card-body"><div class="day-section-head"><div class="daysum"><b>${is8?'Days 8–14 · Blank days ready':'Days 15–20 · Blank days ready'}</b><div class="day-meta-pills"><span class="b04-attr-tag is-ok">0 AI credits · Manual edit</span></div></div></div><div class="b04-empty-day"><strong>Blank days opened</strong><p>Add stops or bookings directly — works even when daily AI limit is reached.</p><div class="b04-empty-acts"><button type="button" class="btn btn--s btn--brand-soft" data-bk-add>Add stops</button></div></div></div>`;
    box.replaceWith(card);
    $('[data-bk-add]',card).onclick=()=>openAddDrawer(3,'items');
    if(is8)unlockChunk15();
    pushReceipt(`Opened ${is8?'Days 8–14':'Days 15–20'} as blank editable days`);
  });
  $$('[data-chunk]').forEach(b=>b.onclick=()=>{
    const box=$(`[data-chunkbox="${b.dataset.chunk}"]`);if(!box)return;
    const is8=b.dataset.chunk==='8';
    const btn=$('[data-chunk]',box);if(btn){btn.disabled=true;btn.textContent=`Expanding Days ${is8?'8–14':'15–20'}…`}
    setTimeout(()=>{
      const card=document.createElement('article');card.className='daypanel is-flash';
      card.innerHTML=`<div class="day-card-body"><div class="day-section-head"><div class="daysum"><b>${is8?'Day 8 · Suzhou classical gardens':'Day 15 · Xi’an ancient wall'}</b><div class="day-meta-pills"><span class="b04-attr-tag is-ok">Reference schedule added · active quote unaffected</span></div></div></div><ol class="stops">${DVTRIP.renderStopCard({id:`b04-exp-${b.dataset.chunk}`,move:true,noChev:true,ic:'pin',extraCls:'is-custom',name:is8?'Humble Administrator’s Garden & Pingjiang Road':'Xi’an Ancient City Wall & Muslim Quarter',time:'09:30 AM – 4:00 PM',endHtml:'<span class="sub">Reference</span>'})}</ol></div>`;
      box.replaceWith(card);
      if(is8)unlockChunk15();
      mountPersistentAiBar($('.day-card-body',card),`Expanded ${is8?'Days 8–14':'Days 15–20'} · Active quote unaffected`,()=>toast('Undid chunk expansion'));
    },460);
  });
  const calBtn=$('#it-mode-cal');
  calBtn?.addEventListener('click',()=>setTimeout(()=>{
    const cols=$('#cal-view .cal-cols');if(!cols||cols.dataset.long)return;cols.dataset.long='1';cols.classList.add('is-long');
    const c2=cols.children[1];if(c2&&$('#b04-d2-fail')){$$('.cal-item',c2).forEach(x=>x.remove());c2.insertAdjacentHTML('beforeend',`<button type="button" class="cal-item b04-cal-fail" data-calfail>${ic('i-alert')}<span class="nm">Generation issue · Retry Day 2</span></button>`);$('[data-calfail]',c2).onclick=()=>{$('#it-mode-cards')?.click();$('#b04-d2-retry')?.click()}}
    cols.insertAdjacentHTML('beforeend',Object.entries(XD).map(([n,[city,a,b]])=>`<div class="cal-col"><div class="cal-col-head num">Day ${n}</div><div class="cal-stay">${city}</div><button type="button" class="cal-item" data-xcal="${n}"><span class="tm num">9:30 AM</span><span class="nm">${a}</span></button><button type="button" class="cal-item" data-xcal="${n}"><span class="tm num">2:30 PM</span><span class="nm">${b}</span></button></div>`).join('')+
      `<div class="cal-col b04-cal-ph"><div class="cal-col-head num">Days 8–14</div><button type="button" class="cal-item" data-chunk="8"><span class="nm">Not expanded · Expand</span></button></div><div class="cal-col b04-cal-ph"><div class="cal-col-head num">Days 15–20</div><button type="button" class="cal-item" data-chunk="15"><span class="nm">Expand Days 8–14 first</span></button></div>`);
    $$('[data-xcal]',cols).forEach(b=>b.onclick=()=>{$('#it-mode-cards')?.click();setTimeout(()=>$(`#b04-xd-${b.dataset.xcal}`)?.scrollIntoView({block:'start',behavior:'smooth'}),60)});
    $$('[data-chunk]',cols).forEach(b=>b.onclick=()=>{$('#it-mode-cards')?.click();setTimeout(()=>$(`[data-chunkbox="${b.dataset.chunk}"] [data-chunk]`)?.click(),60)});
  },40));
  const hl=$('.hero-lead');if(hl)hl.textContent='20 days across 6 cities. Days 1–7 are expanded; Days 8–20 expand sequentially or open as blank days.';
  $$('[data-name]').forEach(e=>e.textContent='20-day China grand loop');
  if($('#segdates'))$('#segdates').firstChild.textContent='Dec 9–28 · 20 days';
  syncLongBottom();
  scrollToDays();
}

/* ───────── 7c. v2.0 新增 3 态：#b04=localai / #b04=overload / #b04=lifecycle ───────── */
function renderB04LocalAi(){
  mountCompanionBars(false);
  // 标记 Day 2 全部非锁节点为已手改（L3），方便实测 S17 满 L3 量化拦截与 S16 3 胶囊原地快换
  $$('#day-2 .stops > li.stop').forEach(li=>{
    if(['activity','dining'].includes(stopType(li))){
      li.dataset.edited='1';
      const row=$('.stop-meta-row',li);
      if(row&&!$('.b04-attr-tag',row))row.insertAdjacentHTML('beforeend','<span class="b04-attr-tag is-ok">Edited</span>');
    }
  });
  stateNote('Swap any stop right on the card','Pick a direction on the right to swap a single stop, or replan Day 2 while keeping your edits safe.',[['quick','Quick swap'],['replan','Replan Day 2'],['cap','Daily limit']]);
  const run=k=>{
    $$('#b04-sub .chip').forEach(x=>x.classList.toggle('is-on',x.dataset.sub===k));
    DV.closeLayer(true,true);
    B04_STATE.aiCapReached=(k==='cap');
    $('#b04-replan-box')?.remove();
    if(k==='quick'){
      const li=$('#day-2 .stop[data-id="huangling"],#day-2 .stop[data-id="terraces"]');
      const b=li?.querySelector('[data-stop-more]');
      if(li&&b){li.scrollIntoView({block:'center',behavior:'instant'});setTimeout(()=>openQuickSwapPop(li,b),120)}
    }else if(k==='replan'){
      openDayReplanBar(2);
    }else if(k==='cap'){
      toast('Daily AI limit (60) reached · Manual edits, drawers & PDF stay open',{info:true});
    }
  };
  $$('#b04-sub .chip').forEach(b=>b.onclick=()=>run(b.dataset.sub));
  scrollToDays();
  setTimeout(()=>run(['quick','replan','cap'].includes(SUB)?SUB:'quick'),480);
}

function renderB04Overload(){
  const curRng=($('#it-city-dates')?.textContent||'Jan 13–15').split('·')[0].trim();
  stateNote('Updated to 5 travellers','Your 4-seat sedan can’t fit everyone — switch to a larger vehicle on the right or ask suppliers to quote.',[['unpaid','5 guests · Sedan'],['paid','12 guests · Paid MPV']]);
  const run=k=>{
    $$('#b04-sub .chip').forEach(x=>x.classList.toggle('is-on',x.dataset.sub===k));
    const hRoom=$('#day-1 .stop--hotel .dc-hotel-room'),hPr=$('#day-1 .stop--hotel .dc-hotel-price strong'),hSub=$('#day-1 .stop--hotel .dc-hotel-price small');
    const rvPr=$('#day-1 .stop[data-id="river"] .dc-price-col strong'),rvSub=$('#day-1 .stop[data-id="river"] .dc-price-col small');
    if(k==='unpaid'){
      B04_STATE.demoPax=5;
      if($('#segpax'))$('#segpax').firstChild.textContent='5 travellers';
      if($('#tcmeta'))$('#tcmeta').textContent=`${curRng} · 5 travellers`;
      if($('#factcost')){$('#factcost').dataset.usdOrig='About US$1,140–1,390 for 5';$('#factcost').textContent='About US$1,140–1,390 for 5'}
      if(hRoom)hRoom.textContent='2 Courtyard rooms · Breakfast included';
      if(hPr){hPr.dataset.usdOrig='US$344';hPr.textContent='US$344'}
      if(hSub)hSub.textContent='2 nights · 2 rooms';
      if(rvPr){rvPr.dataset.usdOrig='about US$60';rvPr.textContent='about US$60'}
      if(rvSub)rvSub.textContent='Est. · 5 guests';
      B04_STATE.companions={1:[{id:'ov-4',type:'car',seats:4,label:'4-seat Comfort Sedan',price:'US$85/day'}],2:[],3:[]};
      mountCompanionBars(false);
      if($('#total')){$('#total').dataset.usdOrig='US$1,140–1,390';$('#total').textContent='US$1,140–1,390'}
      if($('#bsub'))$('#bsub').textContent='Estimate for 5 travellers · Switch vehicle to book directly';
    }else{
      B04_STATE.demoPax=12;
      if($('#segpax'))$('#segpax').firstChild.textContent='12 travellers';
      if($('#tcmeta'))$('#tcmeta').textContent=`${curRng} · 12 travellers`;
      if($('#factcost')){$('#factcost').dataset.usdOrig='Group custom quote (12 guests)';$('#factcost').textContent='Group custom quote (12 guests)'}
      if(hRoom)hRoom.textContent='6 Courtyard rooms · Group allocation';
      if(hPr){hPr.dataset.usdOrig='Quote';hPr.textContent='Quote'}
      if(hSub)hSub.textContent='12 guests · 2 nights';
      B04_STATE.companions={1:[{id:'ov-7p',type:'car',seats:7,paid:true,label:'Private 7-seat MPV',price:'US$120/day'}],2:[],3:[]};
      mountCompanionBars(false);
      if($('#total')){$('#total').dataset.usdOrig='Group quote required';$('#total').textContent='Group quote required'}
      if($('#bsub'))$('#bsub').textContent='12 travellers · Paid 7-seat MPV locked (add extra vehicle)';
    }
    syncCur();
    setTimeout(()=>$('#day-1 .day-section-head')?.scrollIntoView({block:'start',behavior:'instant'}),100);
  };
  $$('#b04-sub .chip').forEach(b=>b.onclick=()=>run(b.dataset.sub));
  run(['unpaid','paid'].includes(SUB)?SUB:'unpaid');
}

function renderB04Lifecycle(){
  mountCompanionBars(false);
  stateNote('Trip status & privacy','Past days stay readable for drivers and orders, and expired trips prompt for updated dates.',[['past','Past day'],['expired','Expired dates'],['s19','Paid separately'],['blur401','Session expired']]);
  const clearAll=()=>{
    B04_STATE.inProgressPastDay1=false;
    B04_STATE.expiredNoRedate=false;
    B04_STATE.s19StayPin=false;
    $('#day-1')?.classList.remove('b04-day-past');
    $('#b04-past-tag')?.remove();
    $('#b04-s19-pin')?.remove();
    $('#b04-s19-note')?.remove();
    $('#b04-veil')?.remove();
    $('#s-days')?.classList.remove('b04-blurred');
    if($('#bottom'))$('#bottom').hidden=false;
    closeB04Drawer(true);
  };
  const run=k=>{
    $$('#b04-sub .chip').forEach(x=>x.classList.toggle('is-on',x.dataset.sub===k));
    clearAll();
    if(k==='past'){
      B04_STATE.inProgressPastDay1=true;
      $('#day-1')?.classList.add('b04-day-past');
      $('#day-1 .day-meta-pills')?.insertAdjacentHTML('beforeend','<span class="b04-attr-tag" id="b04-past-tag">Past day · Read-only</span>');
      mountCompanionBars(false);
      decorateDrag();
      scrollToDays();
    }else if(k==='expired'){
      B04_STATE.expiredNoRedate=true;
      mountCompanionBars(false);
      setTimeout(()=>openAddDrawer(2,'items'),120);
    }else if(k==='s19'){
      B04_STATE.s19StayPin=true;
      mountCompanionBars(false);
      $('#s-days .sec-head')?.after(Object.assign(document.createElement('div'),{
        id:'b04-s19-pin',className:'b04-s19-pin',
        innerHTML:`<div class="b04-pkg-l"><div class="b04-pkg-top"><span class="b04-pkg-pill">${ic('i-lock')}<span>Paid separately</span></span><strong>Lakeside Guesthouse · Order B-204518 (Dec 9–11)</strong></div><p>Kept under your original quote terms. Same-night draft stay checkout is paused to prevent double payment.</p></div><div class="b04-pkg-acts"><a class="btn btn--s btn--line" href="order.html#id=B-204518">Open order</a></div>`
      }));
      const hCard=$('#day-1 .stop--hotel .stop-meta-row');
      if(hCard)hCard.insertAdjacentHTML('beforeend','<span class="b04-attr-tag is-warn" id="b04-s19-note">Paid stay on these nights (see top)</span>');
      scrollToDays();
    }else if(k==='blur401'){
      mountCompanionBars(false);
      $('#s-days')?.classList.add('b04-blurred');
      if($('#bottom'))$('#bottom').hidden=true;
      $('#s-days')?.insertAdjacentHTML('beforebegin',`<div class="b04-veil-box" id="b04-veil" role="region" aria-label="Session expired"><strong>Session expired — private trip hidden</strong><p>Sign in again to restore this itinerary and continue editing.</p><div class="b04-veil-acts"><button type="button" class="btn btn--m btn--brand" id="b04-v-login">Sign in to restore</button><a class="btn btn--m btn--line" href="home.html">Back to Home</a></div></div>`);
      $('#b04-v-login').onclick=()=>{clearAll();toast('Signed in · Private itinerary restored')};
    }
  };
  $$('#b04-sub .chip').forEach(b=>b.onclick=()=>run(b.dataset.sub));
  run(['past','expired','s19','blur401'].includes(SUB)?SUB:'past');
}

function checkShrinkLock(newDays,oldDays,onUnbound){
  if(newDays>=oldDays)return 'ok';
  // 检查被裁掉的尾部天是否含 L1 已付项，或缩短天数破坏 L1 已付连住酒店晚数
  for(let n=newDays+1;n<=oldDays;n++){
    const p=panelOf(n);
    if(p&&(hasPaid(p)||stayPaidCovers(n))){
      const paidName=stayPaidCovers(n)&&!hasPaid(p)
        ?`${B04_STATE.curStay.name} (paid ${B04_STATE.curStay.nights}-night stay)`
        :(p.querySelector('.stop.is-conflict h4,.stop[data-id="pickup"] h4,.stop[data-paid] h4')?.textContent.trim()||'a paid booking');
      modal('Cannot shorten paid days',`<h2>Day ${n} includes a paid booking</h2><p class="sub"><strong>${esc(paidName)}</strong> is paid and locked. Manage cancellation in Bookings before shortening this trip.</p><div class="layer-foot"><a class="btn btn--m btn--line" href="order.html#id=B-204517">Open order</a><button type="button" class="btn btn--m btn--brand" data-close>Keep dates</button></div>`);
      return 'blocked';
    }
  }
  if(B04_STATE.curStay.paid&&Math.max(0,newDays-1)<B04_STATE.curStay.nights){
    modal('Cannot shorten paid stay',`<h2>Paid stay covers ${B04_STATE.curStay.nights} nights</h2><p class="sub"><strong>${esc(B04_STATE.curStay.name)}</strong> is paid and locked. Manage cancellation in Bookings before shortening this trip.</p><div class="layer-foot"><a class="btn btn--m btn--line" href="order.html#id=B-204517">Open order</a><button type="button" class="btn btn--m btn--brand" data-close>Keep dates</button></div>`);
    return 'blocked';
  }
  if($('#b04-pkg-banner')&&newDays<3){
    pkgGate(newDays+1,'shorten',()=>{if(typeof onUnbound==='function')onUnbound()});
    return 'confirm';
  }
  return 'ok';
}

function bindEmptyDayCard(card,dayNum,cityLabel){
  $('[data-ed-add]',card)?.addEventListener('click',()=>openAddDrawer(dayNum,'items'));
  $('[data-ed-ai]',card)?.addEventListener('click',()=>runLocalAiFillDay(card,cityLabel||'Wuyuan'));
}

/* ───────── 8. 挂载与路由分发 ───────── */
window.DVB04={openPdfModal,openItineraryPdfSheet,openAddDrawer,openHotelSwapDrawer,openRailSwapDrawer,openDriverCard:openB04DriverCard,dismissLocalAiBar,checkShrinkLock,bindEmptyDayCard};
setTimeout(()=>{
  wireDayMenu();
  wireDrag();
  if(matchMedia('(max-width:767px)').matches){
    const mSvg=$('#s-days .it-map-svg');
    if(mSvg)mSvg.setAttribute('preserveAspectRatio','xMidYMid meet');
  }

  $$('.addstop').forEach(b=>b.onclick=()=>{
    const day=+(b.closest('.daypanel')?.dataset.panel||1);
    openAddDrawer(day,'items');
  });

  // 发起询价/结账推进时自动收起局部 AI 常驻撤销条（S16 防撤穿交易态）
  $('#cta')?.addEventListener('click',()=>dismissLocalAiBar(),true);

  const b03Param=H.get('b03')||'';
  const isWuyuanDefault=!b03Param&&!H.get('stage')&&!H.get('intent')&&(!H.get('tid')||H.get('tid')==='wuyuan');
  if(isWuyuanDefault||b03Param==='readonly'||b03Param==='readonly-client'||B04){
    mountCompanionBars(false);
  }

  if(B04==='cards'){scrollToDays();return}
  if(B04==='atomic'){renderB04Atomic();return}
  if(B04==='add'){scrollToDays();setTimeout(()=>openAddDrawer(2,'items'),120);return}
  if(B04==='hotelswap'){scrollToDays();setTimeout(()=>openHotelSwapDrawer(),120);return}
  if(B04==='railswap'){const t=T();if(t&&!t.S.city){t.S.city='Shanghai';t.renderAll();t.renderMoney(false)}scrollToDays();setTimeout(()=>openRailSwapDrawer(),120);return}
  if(B04==='package'){renderB04Package();return}
  if(B04==='bizday'){renderB04BizDay();return}
  if(B04==='gaps'){renderB04Gaps();return}
  if(B04==='calendar'){scrollToDays();setTimeout(()=>$('#it-mode-cal')?.click(),120);return}
  if(B04==='pdf'){scrollToDays();setTimeout(()=>openPdfModal(),120);return}
  if(B04==='pdf-preview'){scrollToDays();setTimeout(()=>openItineraryPdfSheet({includePrice:true,includeDriver:true,preparedBy:''}),120);return}
  if(B04==='nodes'){renderB04Nodes();return}
  if(B04==='deldays'){renderB04DelDays();return}
  if(B04==='pkgedit'){renderB04PkgEdit();return}
  if(B04==='nopax'){renderB04NoPax();return}
  if(B04==='long'){renderB04Long();return}
  if(B04==='localai'){renderB04LocalAi();return}
  if(B04==='overload'){renderB04Overload();return}
  if(B04==='lifecycle'){renderB04Lifecycle();return}
},260);
})();
