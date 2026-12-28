// DVGO C 端消息通知引擎重构版（B12 v2.0 · DVGO v4.0 基线 · 100% 沿用 PRD-52 后端逻辑与既有变量槽位）
// 覆盖四大触达载体与 S01–S14 正交状态机：
//   1. 未读红点同步（桌面左栏首页正下方红底角标 + 手机顶栏铃铛，1–99 / 99+ / 0 隐藏；未登录隐藏；同浏览器跨标签仅同步轻信号不落盘正文）
//   2. 桌面 416px 快捷抽屉（最近 10 条、单条原地标已读不跳页、无未读快切与邮件设置、底部唯一通栏 .btn--brand-soft、滚动新消息胶囊、5 态兜底）
//   3. 通知中心全页（4 分组防乱序切换 + 全部标已读仅清当前组 + 本地时区今天/昨天/更早纯时段头 + 12 类事件五语精简模板 + 分页去重保列表 + 全量异常态）
//   4. 跨页 348px 实时提醒卡（普通 5s / 高优 8s 左侧语义竖条 + 底边暂停进度条 + 固定 30s 同询价聊天合并[不与高优报价合并] + 5s 行程预算合并 + 护高优/悬停上限 3 张 + 三类页前台可见静默已读 + 连环模态弹窗 0.3s 排队高优释放 + 断网/重连不刷屏）
//
// 评审演示直达参数（URL hash）：
//   #demo=loading | loadfail | empty | group | pagefail | login | offline | gone
//   #inbox=open | loading | loadfail | empty | offline
//   #live=1 | #live=3 (固定 30s 3 条合并) | #live=hi (高优报价 8s) | #live=refund (高优拒单退款 8s) | #live=merge5 (5s 行程+预算合并) | #live=queue (4 张连发护高优) | #live=modal (模态弹窗排队延迟)
(function(){
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const svg=(n,c='ic')=>`<svg class="${c}" aria-hidden="true"><use href="#${n}"/></svg>`;
const uiTag=(text,cls='nt-tag')=>(window.DV&&DV.ui&&DV.ui.tag)?DV.ui.tag({text,cls}):`<span class="${cls}">${esc(text)}</span>`;
const H=new URLSearchParams(location.hash.slice(1));
const reduce=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const page=document.body.dataset.page;
const T0=Date.now();
const isPageDemoZero=page==='inbox'&&(H.get('demo')==='empty'||H.get('demo')==='loadfail');

/* ───────── 一、C 端 12 类核心业务事件全集（100% 沿用 PRD-52 既有变量槽位 + 附录 A 精简模板） ───────── */
const GROUPS=[['all','All'],['book','Bookings'],['quote','Quotes'],['trip','Trips']];
const GLABEL={book:'Bookings',quote:'Quotes',trip:'Trips'};
const DAYS=['Today','Yesterday','Earlier'];
const O=window.DVORD,relMin=O.relMin,relBJ=O.relBJ;

// 严格对齐 PRD-B12 v2.0 附录 A（仅使用 PRD-52 既有变量：无银行卡尾号、无额外人数/预算区间、⑨ 统一单模板）
const BASE=[
 {id:'n1',g:'quote',icon:'i-msg',tone:'neutral',at:relMin(-12),
  title:'2 new messages from Qilu Journeys',
  body:'Open chat to view latest replies.',
  ref:'Q-530914',act:'Open chat',href:'quote.html#id=Q-530914&at=chat',about:'quote:Q-530914',unread:1},
 {id:'n2',g:'quote',icon:'i-file',tone:'brand',hi:1,mail:1,at:relMin(-60),
  title:'New quote from Qilu Journeys',
  body:`7 days in Shandong for Spring Festival · Total ${DV.usd(2860)}.`,
  ref:'Q-530914',act:'View quote',href:'quote.html#id=Q-530914&at=quote',about:'quote:Q-530914',unread:1},
 {id:'n3',g:'book',icon:'i-ok',tone:'ok',at:relMin(-180),
  title:'Booking confirmed',
  body:'Porcelain painting workshop (Jan 17) · e-voucher ready.',
  ref:'B-204518',act:'View order',href:'order.html#id=B-204518',about:'order:B-204518',unread:1},
 {id:'n4',g:'book',icon:'i-cancelled',tone:'danger',hi:1,at:relMin(-310),
  title:'Booking declined · full refund started',
  body:'Sunrise tea garden walk (#B-204520) · seasonal closure. Full refund initiated.',
  ref:'B-204520',act:'View refund',href:'bookings.html',about:'order:B-204520',unread:1},
 {id:'n5',g:'trip',icon:'i-alert',tone:'danger',hi:1,at:relMin(-380),
  title:'Plan generation interrupted',
  body:'5-day Guilin plan didn’t finish — open to retry.',
  ref:'5 days in Guilin',act:'Retry plan',href:'trip.html#id=guilin',about:'trip:guilin',unread:1},
 {id:'n6',g:'book',icon:'i-wait',tone:'warn',at:relBJ(-1,18,40),
  title:'Payment received · awaiting confirmation',
  body:'Kiln Lane Guesthouse (#B-204517) · waiting for supplier confirmation.',
  ref:'B-204517',act:'View order',href:'order.html#id=B-204517',about:'order:B-204517'},
 {id:'n7',g:'book',icon:'i-wait',tone:'warn',hi:1,at:relBJ(-1,14,20),
  title:'Escalated to DVGO support',
  body:'Bamboo raft ride · no reply in 24h, support stepped in.',
  ref:'B-204490',act:'View status',href:'bookings.html',about:'order:B-204490'},
 {id:'n8',g:'trip',icon:'n-trips-line',tone:'neutral',at:relBJ(-1,9,12),
  title:'Plan and budget ready',
  body:`3-day Wuyuan · est. ${DV.usd(350)}.`,
  ref:'3 days in Wuyuan',act:'View trip',href:'trip.html#s-days',about:'trip:wuyuan'},
 {id:'n9',g:'quote',icon:'i-ok',tone:'ok',at:relBJ(-6,16,45),
  title:'Custom quote paid',
  body:`Custom plan with Qilu Journeys (${DV.usd(1240)}) confirmed.`,
  ref:'B-198330',act:'View order',href:'quote.html#id=Q-530914&at=quote',about:'order:B-198330'},
 {id:'n10',g:'book',icon:'i-cancelled',tone:'danger',hi:1,at:relBJ(-11,11,0),
  title:'Booking expired · full refund issued',
  body:'West Lake evening boat (#B-199102) not confirmed in time. Full refund initiated.',
  ref:'B-199102',act:'View refund',href:'bookings.html',about:'order:B-199102'},
 {id:'n11',g:'book',icon:'i-ok',tone:'ok',at:relBJ(-23,0,0),
  title:'Trip service completed',
  body:'Jiangxi villages by private car (#B-198330) completed. Thanks for travelling with DVGO.',
  ref:'B-198330',act:'View order',href:'order.html#id=B-198330',about:'order:B-198330'},
 {id:'n12',g:'book',icon:'i-ok',tone:'ok',hi:1,at:relBJ(-27,16,2),
  title:'Cancellation approved',
  body:`Refund of ${DV.usd(36)} initiated.`,
  ref:'B-198334',act:'View refund',href:'order.html#id=B-198334',about:'order:B-198334'},
 {id:'n13',g:'book',icon:'i-cancelled',tone:'danger',hi:1,at:relBJ(-34,17,10),
  title:'Cancellation declined',
  body:'Jingdezhen private studio visit · tap to view reason.',
  ref:'B-198311',act:'View status',href:'bookings.html',about:'order:B-198311'},
 {id:'n14',g:'trip',icon:'n-trips-line',tone:'neutral',at:relBJ(-52,11,30),
  title:'Budget estimate ready',
  body:`Est. ${DV.usd(550)}.`,
  ref:'Huangshan in autumn',act:'View trip',href:'trips.html',about:'trip:huangshan',simGone:1}
];

// 严格遵循 R1 零落盘泄密：localStorage 仅存轻信号（已读 ID 与脱敏账号标），绝不写入任何通知正文或金额；
// 实时推送新增项 memExtra 与本会话失效标记 sessionGone 仅存页面内存，退登或切号瞬间清空。
const SIG_KEY='dvgo-b12-read-v2';
const curUid=()=>((window.DVStore&&DVStore.getUser().email)||'kai.lin@dvgo.travel');
let sig={read:{},uid:curUid()};
let memExtra=[];
let sessionGone={};
let busyMark={};
let batchSeq=0;

function loadSig(){
  try{
    const raw=JSON.parse(localStorage.getItem(SIG_KEY));
    if(raw&&raw.uid===curUid())sig={read:raw.read||{},uid:raw.uid};
    else sig={read:{},uid:curUid()};
  }catch(_){sig={read:{},uid:curUid()}}
}
loadSig();
const saveSig=()=>{try{localStorage.setItem(SIG_KEY,JSON.stringify({read:sig.read,uid:curUid(),ts:Date.now()}))}catch(_){}};

// 清理历史旧键防残留正文
try{localStorage.removeItem('dvgo-b12-inbox-v1')}catch(_){}

const all=()=>{
  const seenIds=new Set();
  return [...memExtra,...BASE].filter(n=>{if(seenIds.has(n.id))return false;seenIds.add(n.id);return true}).map(n=>{
    const isUnread=!!n.unread&&!sig.read[n.id];
    const isGone=!!sessionGone[n.id];
    return {...n,unread:isUnread,gone:isGone,when:O.rel(n.at),day:Math.min(2,O.ago(n.at))};
  }).sort((a,b)=>a.at<b.at?1:a.at>b.at?-1:0);
};

const unread=g=>all().filter(n=>n.unread&&(!g||g==='all'||n.g===g)).length;
const markRead=id=>{sig.read[id]=1;saveSig();sync()};
const markAll=g=>{
  batchSeq++;
  all().forEach(n=>{if(g==='all'||n.g===g)sig.read[n.id]=1});
  saveSig();sync();
};
const seen=about=>{
  let k=0;
  all().forEach(n=>{if(n.about===about&&n.unread){sig.read[n.id]=1;k++}});
  if(k){saveSig();sync()}
};

addEventListener('storage',e=>{
  if(e.key===SIG_KEY){
    const prevUid=sig.uid;
    loadSig();
    if(prevUid&&sig.uid!==prevUid){clearSessionMemory()}
    sync();
  }
});

/* ───────── 二、设备断网状态与重连防刷屏（T7 / S13） ───────── */
let isOffline=H.get('demo')==='offline'||H.get('inbox')==='offline';
let isReconnecting=false;
let onlineFlash=false;
let pendingOfflineCount=isOffline?1:0;

function setOffline(off){
  isOffline=!!off;
  isReconnecting=false;
  if(!off){
    onlineFlash=true;
    if(pendingOfflineCount>0){
      const now=Date.now();
      memExtra.unshift({id:'off'+now,g:'quote',icon:'i-msg',tone:'neutral',at:new Date(Date.parse(O.NOW)+(now-T0)).toISOString(),
        title:'New message from Taishan Trails',body:'“We have rooms available for Feb 15–17. Happy to share a quote.”',
        ref:'Q-530914',act:'Open chat',href:'quote.html#id=Q-530914&at=chat',about:'quote:Q-530914',unread:1,t:now,firstAt:now,fresh:1});
      pendingOfflineCount=0;
    }
    sync();
    setTimeout(()=>{onlineFlash=false;sync()},2000);
  }else{
    pendingOfflineCount=1;
    sync();
  }
}
function triggerReconnect(){
  if(isReconnecting)return;
  if(navigator.onLine===false){
    toast('Still offline — check your connection',{info:true});
    return;
  }
  isReconnecting=true;
  sync();
  setTimeout(()=>{setOffline(false)},500);
}
addEventListener('offline',()=>setOffline(true));
addEventListener('online',()=>setOffline(false));

/* ───────── 三、未读角标同步与退登/切号清屏（R1 / S14） ───────── */
const signedIn=()=>!window.DVNav||DVNav.signedIn;
$$('[data-mbell]').forEach(el=>{el.outerHTML=`<a class="mbell" href="inbox.html">${svg('n-bell-line','ic ic-22')}<span class="mbell-n num" aria-hidden="true" hidden></span></a>`});

function clearSessionMemory(){
  memExtra=[];
  sessionGone={};
  busyMark={};
  queue=[];
  clearTimeout(qDelayT);qDelayT=0;
  clearInterval(qPollT);qPollT=0;
  if(live){$$('.live-card',live).forEach(c=>c.remove())}
  closePop(false);
}

function sync(){
  const n=(popMode==='empty'||isPageDemoZero)?0:unread();
  if(window.DVNav)DVNav.badge(signedIn()?n:0);
  $$('.mbell').forEach(a=>{
    a.hidden=!signedIn();
    const b=$('.mbell-n',a);b.textContent=n>99?'99+':String(n);b.hidden=!n;
    a.setAttribute('aria-label',n?`Inbox, ${n} unread`:'Inbox');
  });
  document.dispatchEvent(new CustomEvent('dvinbox:change'));
  if(pop&&!pop.hidden)renderPop();
}
document.addEventListener('dvnav:account',e=>{
  if(e&&e.detail&&e.detail.signedIn===false)clearSessionMemory();
  loadSig();
  sync();
});

function arrows(bar){bar.onkeydown=e=>{const t=$$('[role=tab]',bar),i=t.indexOf(document.activeElement);if(i<0)return;
  const j={ArrowRight:(i+1)%t.length,ArrowLeft:(i-1+t.length)%t.length,Home:0,End:t.length-1}[e.key];if(j===undefined)return;e.preventDefault();t[j].click();const n=$$('[role=tab]',bar)[j];if(n)n.focus()}}
window.DVArrows=arrows;

/* ───────── 单条通知渲染（抽屉与全页共用原子；仅未读渲染原地标已读按钮，已读无按钮） ───────── */
function row(n,{inPop=false,hideGroupTag=false}={}){
  const toneCls=n.gone?'tone-gone':`tone-${n.tone||'neutral'}`;
  const isBusy=!!busyMark[n.id];
  const itemCls=['nt-item',n.unread?'is-new':'',n.hi?'is-hi':'',toneCls,n.gone?'is-gone':'',n.fresh?'is-fresh':'',isBusy?'is-busy':''].filter(Boolean).join(' ');
  const iconName=n.icon||(n.g==='book'?'n-book-line':n.g==='quote'?'i-msg':'n-trips-line');
  const metaParts=[];
  if(!hideGroupTag)metaParts.push(uiTag(GLABEL[n.g]||'Updates','nt-tag'));
  metaParts.push(`<span class="num">${esc(n.when)}</span>`);
  if(n.gone){
    metaParts.push(uiTag('Trip deleted','nt-tag nt-tag--gone'));
  }else if(n.ref){
    metaParts.push(`<span class="nt-sep" aria-hidden="true">·</span><span class="nt-ref num">${esc(n.ref)}</span>`);
  }
  const markBtn=n.unread?`<button type="button" class="nt-mark" data-mark="${n.id}" aria-label="Mark as read" title="Mark as read"${isBusy?' disabled':''}>${isBusy?'<i class="spin" aria-hidden="true"></i>':`<span class="nt-dot" aria-hidden="true"></span>${svg('i-check','ic nt-mark-ic')}`}</button>`:'';
  return `<li class="${itemCls}" data-item-id="${n.id}">
    <a class="nt" href="${n.href}" data-id="${n.id}"${n.gone||n.simGone?' data-simgone':''}>
      <span class="nt-ic ${toneCls}">${svg(iconName,'ic ic-18')}</span>
      <span class="nt-main">
        <span class="nt-t">${n.unread?'<span class="vh">Unread: </span>':''}${esc(n.title)}</span>
        <span class="nt-b">${esc(n.body)}</span>
        <span class="nt-m">${metaParts.join('')}</span>
      </span>
      ${!inPop&&n.act&&!n.gone?`<span class="nt-go">${esc(n.act)}</span>`:''}
    </a>
    ${markBtn}
  </li>`;
}
const toast=(m,o)=>{if(window.DVToast)DVToast(m,o)};

function handleInlineMarkRead(id){
  if(busyMark[id])return;
  if(isOffline){toast('Offline — try again when connected',{info:true});return}
  const startBatch=batchSeq;
  busyMark[id]=1;
  sync();
  setTimeout(()=>{
    delete busyMark[id];
    if(batchSeq>startBatch){sync();return}
    markRead(id);
    toast('Marked as read');
  },160);
}

function openItem(a,e){
  const id=a.dataset.id;
  if(busyMark[id]){e.preventDefault();return}
  const item=all().find(n=>n.id===id);
  // 同号核验（S10 / B02 S17）
  if(!signedIn()){e.preventDefault();clearSessionMemory();sync();return}
  markRead(id);
  if(a.hasAttribute('data-simgone')||(item&&item.gone)){
    e.preventDefault();
    sessionGone[id]=1;
    sync();
    toast('This trip was deleted and can’t be opened',{info:true});
    const b=document.querySelector(`.nt[data-id="${id}"]`);if(b)b.focus();
    return;
  }
  closePop(false);
}

/* ───────── 四、桌面快捷抽屉面板（.ibx · 416px · 无未读快切/无设置链 · 底部唯一 .btn--brand-soft） ───────── */
let pop=null,btn=null,popMode=H.get('inbox')||'',popBatchBusy=false;
let popNewWaiting=0;
const navBtn=()=>document.querySelector('.rail-inbox');

function ensurePop(){
  if(pop)return pop;
  pop=document.createElement('div');pop.className='ibx layer layer--pop';pop.id='inbox-pop';pop.hidden=true;
  pop.setAttribute('role','dialog');pop.setAttribute('aria-labelledby','ibx-h');pop.tabIndex=-1;
  (window.DVNav&&DVNav.rail||document.body).append(pop);
  pop.addEventListener('click',e=>{
    const m=e.target.closest('[data-mark]');
    if(m){e.preventDefault();e.stopPropagation();handleInlineMarkRead(m.dataset.mark);return}
    const a=e.target.closest('.nt');if(a){openItem(a,e);return}
    if(e.target.closest('[data-all]')){
      if(popBatchBusy||isOffline)return;
      popBatchBusy=true;renderPop();
      setTimeout(()=>{popBatchBusy=false;markAll('all');toast('All marked read');const h=$('#ibx-h',pop);if(h)h.focus()},180);
      return;
    }
    if(e.target.closest('[data-retry]')){popMode='loading';renderPop();setTimeout(()=>{popMode='';renderPop()},600);return}
    if(e.target.closest('[data-reconnect]')){triggerReconnect();return}
    if(e.target.closest('[data-jump-top]')){const ul=$('.ibx-list',pop);if(ul)ul.scrollTo({top:0,behavior:reduce()?'auto':'smooth'});popNewWaiting=0;renderPop();return}
    if(e.target.closest('.ibx-more'))closePop(false);
  });
  return pop;
}

function renderPop(){
  const prevUl=$('.ibx-list',pop);
  const prevScroll=prevUl?prevUl.scrollTop:0;
  const f=document.activeElement,keep=pop.contains(f)?(f.dataset.id?`.nt[data-id="${f.dataset.id}"]`:f.dataset.mark?`[data-mark="${f.dataset.mark}"]`:f.matches('[data-all]')?'[data-all]':f.matches('.ibx-more')?'.ibx-more':f.matches('[data-retry]')?'[data-retry]':'#ibx-h'):null;
  const raw=all();
  const n=popMode==='empty'?0:unread();
  const list=raw.slice(0,10);
  const busy=popMode==='loading'||popMode==='loadfail'||popBatchBusy;
  let body;
  const cat=(k,sz='lg')=>(window.DV&&DV.ui&&DV.ui.emptyCat)?DV.ui.emptyCat(k,{size:sz}):'';
  if(popMode==='loading'){
    body=`<div class="ibx-sk" aria-busy="true"><span class="vh">Loading</span>${'<div class="nt-sk"><i class="sk-b"></i><div class="nt-sk-lines"><i class="sk-b"></i><i class="sk-b"></i><i class="sk-b"></i></div></div>'.repeat(3)}</div>`;
  }else if(popMode==='loadfail'){
    body=`<div class="ibx-fail" role="alert">${cat('offline','sm')}<strong>Couldn’t load updates</strong><p>Your bookings and quotes are safe. Please retry.</p><button type="button" class="btn btn--s btn--line" data-retry>Try again</button></div>`;
  }else if(popMode==='empty'||(!raw.length)){
    body=`<div class="ibx-empty">${cat('inbox','sm')}<strong>No new updates</strong><p>Booking changes, supplier quotes and trip updates appear here.</p></div>`;
  }else{
    body=`<div class="ibx-body"><ul class="ibx-list">${list.map(x=>row(x,{inPop:true})).join('')}</ul>${popNewWaiting?`<button type="button" class="ibx-newpill num" data-jump-top>${popNewWaiting} new ${popNewWaiting===1?'update':'updates'}</button>`:''}</div>`;
  }
  const netHtml=isOffline?`<div class="ibx-net" role="status">${svg('i-alert','ic ic-16')}<span>Offline · showing cached updates</span><button type="button" class="u" data-reconnect${isReconnecting?' disabled':''}>${isReconnecting?'Connecting…':'Reconnect'}</button></div>`:'';
  pop.innerHTML=`<div class="ibx-head">
      <h2 id="ibx-h" tabindex="-1">Inbox</h2>
      ${popMode==='empty'?'':`<button type="button" class="u ibx-all" data-all${n&&!busy&&!isOffline?'':' disabled'}>${popBatchBusy?'Marking…':'Mark all read'}</button>`}
    </div>
    ${netHtml}${body}
    <div class="ibx-foot"><a class="btn btn--m btn--brand-soft ibx-more" href="inbox.html">See all updates</a></div>`;
  const newUl=$('.ibx-list',pop);
  if(newUl){
    if(prevScroll>0)newUl.scrollTop=prevScroll;
    const syncFade=()=>newUl.classList.toggle('is-overflow',newUl.scrollHeight>newUl.clientHeight+4&&newUl.scrollTop+newUl.clientHeight<newUl.scrollHeight-4);
    newUl.addEventListener('scroll',syncFade,{passive:true});
    requestAnimationFrame(syncFade);
  }
  if(keep){const t=$(keep,pop);(t&&!t.disabled?t:$('#ibx-h',pop)).focus({preventScroll:true})}
}
function place(){
  const r=DVNav.rail.querySelector('.rail-in').getBoundingClientRect();
  pop.style.left=Math.round(r.right+12)+'px';pop.style.top='12px';
}
function openPop(b){
  if(window.DVNav&&DVNav.closeAccountPop)DVNav.closeAccountPop(false);
  ensurePop();btn=b;popNewWaiting=0;renderPop();pop.hidden=false;place();
  pop.classList.remove('is-closing');b.setAttribute('aria-expanded','true');
  $('#ibx-h',pop).focus({preventScroll:true});
  document.addEventListener('pointerdown',onDown,true);document.addEventListener('keydown',onKey,true);addEventListener('resize',onResize);
}
function closePop(refocus=true){
  if(!pop||pop.hidden)return;
  pop.hidden=true;popNewWaiting=0;if(btn)btn.setAttribute('aria-expanded','false');
  document.removeEventListener('pointerdown',onDown,true);document.removeEventListener('keydown',onKey,true);removeEventListener('resize',onResize);
  if(refocus&&btn&&btn.isConnected&&!btn.hidden)btn.focus({preventScroll:true});
}
function onDown(e){if(!pop.contains(e.target)&&!(btn&&btn.contains(e.target)))closePop(false)}
function onKey(e){
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closePop(true);return}
  if(e.key==='Tab'){
    const f=$$('button:not(:disabled),a[href]',pop),a=f[0],z=f[f.length-1];
    if((e.shiftKey&&(document.activeElement===a||document.activeElement===$('#ibx-h',pop)))){e.preventDefault();closePop(true)}
    else if(!e.shiftKey&&document.activeElement===z)setTimeout(()=>{if(!pop.contains(document.activeElement))closePop(false)},0);
  }
}
function onResize(){const b=navBtn();if(!b||!b.offsetParent)closePop(false);else place()}
document.addEventListener('dvnav:toggle',()=>closePop(false));
function toggle(b){if(pop&&!pop.hidden)closePop(true);else if(signedIn())openPop(b)}

/* ───────── 五、跨页实时提醒卡（348px · 5s/8s · 护高优/悬停上限 3 张 · 连环弹窗 0.3s 队列 · 三类页前台静默已读） ───────── */
let live=null,seq=0,queue=[],qPollT=0,qDelayT=0;
const closedCards=new Set();
const modalOpen=()=>!!document.querySelector('.scrim .dialog,.layer--modal:not([hidden]),[aria-modal=true]:not([hidden])');

function flushQueue(){
  if(modalOpen()){clearTimeout(qDelayT);qDelayT=0;return}
  const valid=queue.filter(r=>!sig.read[r.id]);
  queue=[];
  // 高优优先，按最新排序，总数封顶 3 张（T6）
  const hi=valid.filter(r=>r.hi).slice(-3);
  const norm=valid.filter(r=>!r.hi).slice(-(3-hi.length));
  [...hi,...norm].slice(0,3).forEach(card);
}
function armQueuePoll(){
  if(qPollT)return;
  qPollT=setInterval(()=>{
    if(modalOpen()){clearTimeout(qDelayT);qDelayT=0;return}
    clearInterval(qPollT);qPollT=0;
    clearTimeout(qDelayT);
    // 关窗满 0.3 秒无新弹窗才释放（T6 连环弹窗防压顶）
    qDelayT=setTimeout(()=>{qDelayT=0;if(modalOpen()){armQueuePoll();return}flushQueue()},300);
  },180);
}
function show(rec){
  if(isOffline)return;
  if(modalOpen()||qDelayT){
    queue.push(rec);
    // 内存队列上限 20 条，超出裁旧保高优（T6）
    if(queue.length>20){
      const idx=queue.findIndex(x=>!x.hi);
      queue.splice(idx>=0?idx:0,1);
    }
    armQueuePoll();
    return;
  }
  card(rec);
}

// 三类页前台可见静默已读（S13：订单/询价/行程工作台 + 标签前台可见）
const here=href=>{
  if(document.visibilityState&&document.visibilityState!=='visible')return false;
  const u=new URL(href,location.href);
  if(u.pathname!==location.pathname)return false;
  const targetId=new URLSearchParams(u.hash.slice(1)).get('id')||'';
  const curId=H.get('id')||'';
  return targetId===curId;
};
function liveHost(){if(!live){live=document.createElement('div');live.className='live';live.setAttribute('role','region');live.setAttribute('aria-label','New updates');
  live.innerHTML='<div class="vh" aria-live="polite" id="live-say"></div>';document.body.append(live)}return live}

// T4 护高优/悬停淘汰策略
function pickVictim(host,incomingHi){
  const cs=$$('.live-card',host);
  if(cs.length<3)return null;
  const isHi=el=>el.classList.contains('is-hi');
  const isPinned=el=>el.matches(':hover')||el.contains(document.activeElement);
  let v=cs.find(el=>!isHi(el)&&!isPinned(el));
  if(v)return v;
  v=cs.find(el=>!isHi(el));
  if(v)return v;
  if(!incomingHi)return false; // 3 张全高优且新来为普通卡 → 跳过弹卡留抽屉/全页
  return cs.find(el=>!isPinned(el))||cs[0];
}

function card(n){
  const h=liveHost();
  let c=h.querySelector(`.live-card[data-id="${n.id}"]`);
  const fresh=!c;
  const toneCls=`tone-${n.tone||'neutral'}`;
  const life=n.hi?8000:5000;
  if(fresh){
    const victim=pickVictim(h,!!n.hi);
    if(victim===false)return;
    if(victim)bye(victim,true);
    c=document.createElement('div');
    c.className=`live-card${n.hi?' is-hi':''} ${toneCls}`;
    c.dataset.id=n.id;
    c.style.setProperty('--live-ms',life+'ms');
    h.append(c);
  }else{
    c.classList.remove('is-bumped');void c.offsetWidth;c.classList.add('is-bumped');
  }
  const iconName=n.icon||(n.g==='book'?'n-book-line':n.g==='quote'?'i-msg':'n-trips-line');
  const note=n.mail?'Also emailed':'';
  c.innerHTML=`<a class="live-main" href="${n.href}">
      <span class="nt-ic ${toneCls}">${svg(iconName,'ic ic-18')}</span>
      <span class="nt-main">
        <span class="nt-t">${esc(n.title)}</span>
        <span class="nt-b">${esc(n.body)}</span>
        <span class="live-foot"><span class="live-act">${esc(n.act||'Open')}</span>${note?`<span class="live-note">${esc(note)}</span>`:''}</span>
      </span>
    </a>
    <button type="button" class="iconbtn live-x" aria-label="Dismiss">${svg('i-x','ic ic-18')}</button>
    <div class="live-bar" aria-hidden="true"><i></i></div>`;
  $('#live-say',h).textContent=`${n.title}. ${n.body}`;
  let remaining=life,started=Date.now(),t=0;
  const arm=(ms=life)=>{clearTimeout(t);remaining=ms;started=Date.now();t=setTimeout(()=>{closedCards.add(n.id);bye(c)},remaining)};
  const pause=()=>{clearTimeout(t);remaining=Math.max(400,remaining-(Date.now()-started))};
  const resume=()=>{started=Date.now();clearTimeout(t);t=setTimeout(()=>{closedCards.add(n.id);bye(c)},remaining)};
  c._arm=arm;
  if(fresh){
    c.addEventListener('mouseenter',pause);
    c.addEventListener('mouseleave',resume);
    c.addEventListener('focusin',pause);
    c.addEventListener('focusout',e=>{if(!c.contains(e.relatedTarget))resume()});
    c.addEventListener('click',e=>{
      if(e.target.closest('.live-x')){
        closedCards.add(n.id);
        const had=c.contains(document.activeElement);bye(c,had);
        if(had){const target=[navBtn(),...$$('.mbell')].find(x=>x&&x.offsetParent);if(target)target.focus()}
        return;
      }
      if(e.target.closest('.live-main')){
        if(!signedIn()){e.preventDefault();clearSessionMemory();sync();return}
        markRead(n.id);bye(c,true);
      }
    });
  }
  arm(life);
}
function bye(c,now){if(!c.isConnected)return;if(now||reduce()){c.remove();return}c.classList.add('is-leaving');setTimeout(()=>c.remove(),180)}

function push(n){
  if(!signedIn())return;
  const now=Date.now();
  // T5 固定 30 秒同询价聊天合并（严禁合并高优 ⑨ 报价，自首条起算固定 30s 封口）
  let rec=!n.hi&&n.thread&&memExtra.find(x=>!x.hi&&x.thread===n.thread&&now-x.firstAt<30000&&!sig.read[x.id]);
  // T5 5 秒行程+预算合并（仅前条仍未读时合并）
  let tripMerge=!rec&&!n.hi&&n.mergeKey&&memExtra.find(x=>!x.hi&&x.mergeKey===n.mergeKey&&now-x.firstAt<=5000&&!sig.read[x.id]);
  let isNewIndependent=false;
  if(rec){
    rec.count++;rec.msgs.push(n.msg);
    rec.title=`${rec.count} new messages from ${n.from}`;
    rec.body='Open chat to view latest replies.';
    rec.at=new Date(Date.parse(O.NOW)+(now-T0)).toISOString();
    rec.t=now;rec.fresh=1;
  }else if(tripMerge){
    tripMerge.title='Plan and budget ready';
    tripMerge.body=n.mergedBody||tripMerge.body;
    tripMerge.at=new Date(Date.parse(O.NOW)+(now-T0)).toISOString();
    tripMerge.t=now;tripMerge.fresh=1;
    rec=tripMerge;
  }else{
    isNewIndependent=true;
    rec={about:n.thread||n.about,id:'x'+now+'-'+(++seq),g:n.g,icon:n.icon,tone:n.tone||'neutral',hi:n.hi||0,mail:n.mail||0,
      at:new Date(Date.parse(O.NOW)+(now-T0)).toISOString(),title:n.title,body:n.body,ref:n.ref,href:n.href,act:n.act,
      unread:1,t:now,firstAt:now,thread:n.thread,mergeKey:n.mergeKey,from:n.from,count:1,msgs:n.msg?[n.msg]:[],fresh:1};
    memExtra.unshift(rec);
  }
  if(isNewIndependent&&pop&&!pop.hidden){
    const ul=$('.ibx-list',pop);
    if(ul&&ul.scrollTop>48)popNewWaiting++;
  }
  document.dispatchEvent(new CustomEvent('dvinbox:arrive',{detail:{rec,msg:n.msg}}));
  if(here(rec.href)){markRead(rec.id);return}
  sync();
  // 原卡已关或自然消失后，固定 30s 窗内续发仅静默刷新列表不二次弹卡（T5）
  if(!isNewIndependent&&closedCards.has(rec.id))return;
  show(rec);
}

// 评审演示触发器（S12 / S13）
const MSGS=['Kai, the family room in Tai’an has two double beds. Does that work for you?','I can also book the 07:30 cable car so you’re up before the crowds.','Let me know and I’ll update the quote today.'];
function demoChat(k){
  let i=0;
  const one=()=>push({g:'quote',icon:'i-msg',tone:'neutral',thread:'quote:Q-530914',from:'Qilu Journeys',ref:'Q-530914',
    title:'New message from Qilu Journeys',body:`“${MSGS[i]}”`,msg:MSGS[i],href:'quote.html#id=Q-530914&at=chat',act:'Open chat'});
  const go=()=>{one();i++;if(i<k)setTimeout(go,900)};setTimeout(go,400);
}
const liveParam=H.get('live');
if(liveParam==='1'||liveParam==='2'||liveParam==='3')demoChat(Math.min(3,+liveParam));
else if(liveParam==='hi'){
  setTimeout(()=>push({g:'quote',icon:'i-file',tone:'brand',hi:1,mail:1,ref:'Q-530914',
    title:'New quote from Qilu Journeys',body:`7 days in Shandong for Spring Festival · Total ${DV.usd(2740)}.`,
    href:'quote.html#id=Q-530914&at=quote',act:'View quote'}),350);
}else if(liveParam==='refund'){
  setTimeout(()=>push({g:'book',icon:'i-cancelled',tone:'danger',hi:1,mail:1,ref:'B-204520',
    title:'Booking declined · full refund started',body:'Sunrise tea garden walk (#B-204520) · seasonal closure. Full refund initiated.',
    href:'bookings.html',act:'View refund'}),350);
}else if(liveParam==='merge5'){
  setTimeout(()=>push({g:'trip',icon:'n-trips-line',tone:'neutral',mergeKey:'trip:yunnan',ref:'6 days in Yunnan',
    title:'Your itinerary is ready',body:'6-day Yunnan plan ready to view.',
    href:'trip.html#s-days',act:'View trip'}),350);
  setTimeout(()=>push({g:'trip',icon:'n-trips-line',tone:'neutral',mergeKey:'trip:yunnan',ref:'6 days in Yunnan',
    title:'Budget estimate ready',body:`Est. ${DV.usd(1320)}.`,
    mergedBody:`6-day Yunnan · est. ${DV.usd(1320)}.`,
    href:'trip.html#s-days',act:'View trip'}),1800);
}else if(liveParam==='queue'){
  const items=[
    {g:'quote',icon:'i-file',tone:'brand',hi:1,mail:1,ref:'Q-530914',title:'New quote from Qilu Journeys',body:`7 days in Shandong for Spring Festival · Total ${DV.usd(2860)}.`,href:'quote.html#id=Q-530914&at=quote',act:'View quote'},
    {g:'book',icon:'i-ok',tone:'ok',ref:'B-204519',title:'Booking confirmed',body:'Ancient kiln museum ticket (Jan 16) · e-voucher ready.',href:'order.html#id=B-204519',act:'View order'},
    {g:'trip',icon:'n-trips-line',tone:'neutral',ref:'6 days in Yunnan',title:'Your itinerary is ready',body:'6-day Yunnan plan ready to view.',href:'trip.html#s-days',act:'View trip'},
    {g:'book',icon:'i-cancelled',tone:'danger',hi:1,ref:'B-204520',title:'Booking declined · full refund started',body:'Sunrise tea garden walk (#B-204520) · seasonal closure. Full refund initiated.',href:'bookings.html',act:'View refund'}
  ];
  items.forEach((it,idx)=>setTimeout(()=>push(it),250+idx*650));
}else if(liveParam==='modal'){
  setTimeout(()=>{
    if(window.DV&&DV.openHelpModal)DV.openHelpModal(document.body);
    setTimeout(()=>push({g:'quote',icon:'i-file',tone:'brand',hi:1,mail:1,ref:'Q-530914',
      title:'New quote from Qilu Journeys',body:`7 days in Shandong for Spring Festival · Total ${DV.usd(2860)}.`,
      href:'quote.html#id=Q-530914&at=quote',act:'View quote'}),400);
  },300);
}

/* ───────── 六、通知中心全页（inbox.html · S01 / S05–S11 / S13） ───────── */
function inboxPage(){
  const demoArg=H.get('demo')||'';
  const signedOutLive=window.DVStore&&DVStore.getUser().signedIn===false;
  let mode=({loading:'loading',loadfail:'loadfail',empty:'empty',login:'login'})[demoArg]||(signedOutLive?'login':'ready');
  let g=demoArg==='group'?'trip':'all';
  let pageSize=10;
  let pageLoading=false;
  let pageFailOnce=demoArg==='pagefail';
  let pageErr=demoArg==='pagefail';
  let batchBusy=false;
  let switchToken=0;
  const groupDemo=demoArg==='group';
  const mback=$('#ibx-mback');
  if(mback)mback.onclick=()=>{if(history.length>1)history.back();else location.href='home.html'};
  const area=$('#area'),segEl=$('#seg'),allBtn=$('#markall'),
        headActs=$('#head-acts'),pageSub=$('#page-sub'),toolbar=$('#toolbar'),banner=$('#offline-banner'),retention=$('#retention'),h1=$('h1');

  const rawList=()=>{
    let items=all();
    if(groupDemo)items=items.filter(n=>n.g!=='trip');
    return items;
  };
  if(mode==='login'&&window.DVNav)DVNav.account(false);

  function renderBanner(){
    if(mode==='login'){banner.hidden=true;return}
    if(isOffline){
      banner.hidden=false;banner.className='ibx-banner';
      banner.innerHTML=`${svg('i-alert','ic ic-18')}<span><strong>You’re offline.</strong> Showing cached updates — new ones sync when reconnected.</span><button type="button" class="btn btn--s btn--line" data-reconnect${isReconnecting?' disabled':''}>${isReconnecting?'Connecting…':'Reconnect'}</button>`;
      $('[data-reconnect]',banner).onclick=()=>triggerReconnect();
    }else if(onlineFlash){
      banner.hidden=false;banner.className='ibx-banner is-ok';
      banner.innerHTML=`${svg('i-ok','ic ic-18')}<span><strong>Back online.</strong> Updates synced.</span>`;
    }else{
      banner.hidden=true;
    }
  }

  function counts(hideNums){
    const base=rawList();
    segEl.innerHTML=GROUPS.map(([k,l])=>{
      const c=hideNums?0:base.filter(n=>n.unread&&(k==='all'||n.g===k)).length;
      return `<button type="button" class="day${k===g?' is-on':''}" role="tab" aria-selected="${k===g}" data-f="${k}"${batchBusy?' disabled':''}>${l}${c?`<span class="cnt num">${c>99?'99+':c}</span><span class="vh"> unread</span>`:''}</button>`;
    }).join('');
    $$('.day',segEl).forEach(b=>b.onclick=()=>{
      if(batchBusy)return;
      switchToken++;
      g=b.dataset.f;pageSize=10;pageErr=false;pageLoading=false;
      if(mode==='loadfail')mode='ready';
      render();
      const target=$(`.day[data-f="${g}"]`,segEl);if(target)target.focus();
    });
    arrows(segEl);
  }

  function render(){
    const busy=mode==='loading'||batchBusy;
    const hideChrome=mode==='empty'||mode==='login';
    // 失败态保留 4 分组工具栏可切他组（S06）
    toolbar.hidden=hideChrome;
    headActs.hidden=hideChrome;
    if(pageSub)pageSub.hidden=mode==='login';
    retention.hidden=true;
    area.setAttribute('aria-busy',mode==='loading');
    renderBanner();
    counts(mode==='loading'||mode==='loadfail');

    const base=rawList();
    const n=(mode!=='ready')?0:base.filter(x=>x.unread&&(g==='all'||x.g===g)).length;
    allBtn.disabled=busy||mode!=='ready'||isOffline||!n;
    allBtn.textContent=batchBusy?'Marking…':'Mark all read';

    const cat=(k,sz='lg')=>(window.DV&&DV.ui&&DV.ui.emptyCat)?DV.ui.emptyCat(k,{size:sz}):'';
    if(mode==='loading'){
      area.innerHTML=`<div class="nlist" data-state="loading"><span class="vh">Loading your updates</span>${'<div class="nt-sk"><i class="sk-b"></i><div class="nt-sk-lines"><i class="sk-b"></i><i class="sk-b"></i><i class="sk-b"></i></div></div>'.repeat(5)}</div>`;
      return;
    }
    if(mode==='loadfail'){
      area.innerHTML=`<div class="state state--cat" data-state="loadfail" role="alert">${cat('offline','md')}<h2>Couldn’t load updates</h2><p>Your bookings and quotes are safe. Please retry.</p><div class="state-act"><button type="button" class="btn btn--m btn--line" data-retry>Try again</button></div></div>`;
      $('[data-retry]',area).onclick=()=>{const tok=++switchToken;mode='loading';render();setTimeout(()=>{if(tok!==switchToken)return;mode='ready';render();h1.focus()},600)};
      return;
    }
    if(mode==='login'){
      area.innerHTML=`<div class="state state--cat" data-state="login"><span class="ibx-state-ic">${svg('n-bell-line','ic ic-24')}</span><h2>Sign in to view updates</h2><p>Booking changes, supplier quotes and trip updates appear here.</p><div class="state-act"><button type="button" class="btn btn--m btn--brand" data-signin>Sign in</button></div></div>`;
      $('[data-signin]',area).onclick=()=>{
        if(window.DVAuth){DVAuth.open({mode:'normal',opener:$('[data-signin]',area),onSuccess:()=>{location.hash='';location.reload()}});return}
        location.href='auth.html?return=inbox.html#entry';
      };
      return;
    }
    if(mode==='empty'){
      area.innerHTML=`<div class="state state--cat" data-state="empty">${cat('inbox','lg')}<h2>No new updates</h2><p>Booking changes, supplier quotes and trip updates appear here.</p><div class="state-act"><a class="btn btn--m btn--brand" href="home.html">Plan a trip</a></div></div>`;
      return;
    }

    const shown=base.filter(x=>g==='all'||x.g===g);
    if(!shown.length){
      const l=GROUPS.find(x=>x[0]===g)[1].toLowerCase().replace(/s$/,'');
      area.innerHTML=`<div class="state state--cat" data-state="group">${cat('search','md')}<h2>No ${l} updates yet.</h2><div class="state-act"><button type="button" class="btn btn--s btn--brand-soft" data-clear>Show all updates</button></div></div>`;
      $('[data-clear]',area).onclick=()=>{g='all';render();$('.day.is-on',segEl).focus()};
      return;
    }

    const totalLen=shown.length;
    const sliced=shown.slice(0,pageSize);
    const hasMore=totalLen>pageSize;
    const f=document.activeElement,keep=area.contains(f)&&(f.dataset.id?`.nt[data-id="${f.dataset.id}"]`:f.dataset.mark?`[data-mark="${f.dataset.mark}"]`:null);
    const hideGroupTag=g!=='all';

    // 段头仅展示纯时段标题（Today / Yesterday / Earlier），不展示跨页算不平的该段未读数（P0-2 修复）
    area.innerHTML=DAYS.map((d,i)=>{
      const r=sliced.filter(x=>x.day===i);
      if(!r.length)return '';
      return `<section class="nday" aria-labelledby="d${i}"><div class="nday-head"><h2 class="nday-h" id="d${i}">${d}</h2></div><ul class="nlist">${r.map(x=>row(x,{inPop:false,hideGroupTag})).join('')}</ul></section>`;
    }).join('')+(hasMore?`<div class="ibx-more-wrap">${pageErr?`<p class="ibx-page-err" role="alert">${svg('i-alert','ic ic-16')}<span>Couldn’t load earlier updates, try again</span></p>`:''}<button type="button" class="btn btn--m btn--line" id="load-more"${pageLoading?' disabled':''}>${pageLoading?'Loading…':'Load earlier'}</button></div>`:'');

    retention.hidden=hasMore;
    const moreBtn=$('#load-more',area);
    if(moreBtn)moreBtn.onclick=()=>{
      if(pageLoading)return;
      if(isOffline){toast('Offline — try again when connected',{info:true});return}
      pageLoading=true;pageErr=false;render();
      setTimeout(()=>{
        pageLoading=false;
        if(pageFailOnce){pageFailOnce=false;pageErr=true;render();return}
        pageSize+=20;render();
      },350);
    };
    if(keep){const t=$(keep,area);if(t)t.focus({preventScroll:true})}
  }

  area.addEventListener('click',e=>{
    const m=e.target.closest('[data-mark]');
    if(m){e.preventDefault();e.stopPropagation();handleInlineMarkRead(m.dataset.mark);return}
    const a=e.target.closest('.nt');if(a)openItem(a,e);
  });
  allBtn.onclick=()=>{
    if(batchBusy||isOffline)return;
    batchBusy=true;render();
    setTimeout(()=>{
      batchBusy=false;
      markAll(g);render();
      toast(g==='all'?'All marked read':`${GROUPS.find(x=>x[0]===g)[1]} marked read`);
      allBtn.blur();h1.focus();
    },180);
  };
  document.addEventListener('dvinbox:change',()=>{if(mode==='ready')render();else renderBanner()});
  render();
  if(demoArg==='gone'){
    setTimeout(()=>{
      sessionGone['n14']=1;
      markRead('n14');
      pageSize=20;render();
      toast('This trip was deleted and can’t be opened',{info:true});
    },250);
  }
}

window.DVInbox={toggle,push,unread,all,markRead,seen,setOffline,demoChat,clearSessionMemory,get extras(){return memExtra}};
sync();
if(page==='inbox')inboxPage();
if(popMode&&navBtn()&&navBtn().offsetParent&&navBtn().tagName==='BUTTON'){
  if(popMode==='open'||popMode==='offline')popMode='';
  openPop(navBtn());
}
})();
