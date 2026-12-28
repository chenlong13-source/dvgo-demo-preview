// DVGO 前台左侧导航（基于 v0.17 + 定稿精简版）：
// 仅保留：品牌与收起按钮 → Home → Inbox（通知，归入顶部主导航区，展开/收起顺序一致）→ 标志性品牌（Signature brands）→ 最近（Recent）→ 底部个人中心（点击弹出浮层菜单，收口 Bookings / All trips / Supplier workspace / 5语切换 / Help & privacy / Sign out）。
// 展开 264px / 收起 72px，保留 FLIP 图标滑动、干活类页面默认收起+浮起阴影覆盖、⌘. / Ctrl+. 快捷键与读屏无障碍。
(function(){
const rail=document.querySelector('aside.rail[data-cur]');if(!rail)return;
const C=Object.assign({
  items:[{key:'home',href:'home.html',label:'Home',icon:'home',focus:'#ask'}],
  parents:{order:'you',quote:'you',checkout:'you',bookings:'you',trips:'you'},
  brands:[],
  brandsTitle:'Signature brands',
  supplierWorkspace:null,
  recentTitle:'Recent',
  recent:[],
  inbox:{key:'inbox',href:'inbox.html',label:'Inbox',icon:'bell'},
  account:{key:'you',href:'you.html',name:'Kai Lin',email:'kai.lin@dvgo.travel',signedIn:true},
  skipTo:'main,[role=main],.chat',
  storageKey:'dvgo-nav',pushAt:1600,
  hideBelow:{page:768,work:1024}
},window.DVNAV||{});
const cur=rail.dataset.cur;
const app=rail.closest('.app');
const isPage=app.classList.contains('app--page');
const section=C.parents[cur]||cur;
const isMac=/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent);
const KBD=isMac?'⌘.':'Ctrl+.';
const ic=(n,c='ic ic-22')=>`<svg class="${c}" aria-hidden="true"><use href="#${n}"/></svg>`;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const initial=n=>{const p=String(n||'').trim().split(/\s+/).filter(Boolean);if(!p.length)return'';if(p.length>=2&&/^[A-Za-z]/.test(p[0])&&/^[A-Za-z]/.test(p[p.length-1]))return(p[0][0]+p[p.length-1][0]).toUpperCase();return p[0][0].toUpperCase()};
const maskEmail=em=>{const s=String(em||'').trim(),at=s.indexOf('@');if(at<=0)return s;const l=s.slice(0,at),d=s.slice(at);return l.length<=2?l[0]+'***'+d:l[0]+'***'+l[l.length-1]+d};
const maskPhone=ph=>{const s=String(ph||'').replace(/\s+/g,'').trim();if(s.length<7)return s;return s.slice(0,3)+'****'+s.slice(-4)};
const displayIdentity=u=>{const n=String((u&&u.name)||'').trim();if(n)return n;const em=maskEmail(u&&u.email);if(em)return em;const ph=maskPhone(u&&u.phone);if(ph)return ph;return'DVGO user'};
const recentList=(C.recent||[]).slice(0,20);
const hasMoreRecent=(C.recentTotal||((C.recent||[]).length))>20;

const item=it=>{const on=section===it.key,here=cur===it.key;
  return `<a class="rail-item${here?' is-on':on?' is-in':''}" href="${it.href}" data-nav-key="${it.key}"${here?' aria-current="page"':on?' aria-current="true"':''}>`+
    `<span class="rail-ic">${ic(`n-${it.icon}-${on?'fill':'line'}`)}</span><span class="rail-label">${esc(it.label)}</span></a>`};
const trip=(t,idx)=>{const here=t.current===cur,on=here||(t.within||[]).includes(cur);
  return `<li class="rail-trip-row${idx>=5?' is-extra':''}"><a class="rail-trip${on?' is-on':''}" href="${t.href}"${here?' aria-current="page"':on?' aria-current="true"':''}><span class="rail-thumb">${t.img?`<img src="${t.img}" alt="">`:''}</span><span class="rail-tname"${t.sync?' data-name':''}>${esc(t.name)}</span></a><button type="button" class="rail-rmore" data-rmore="${idx}" aria-label="Trip options" aria-haspopup="menu"><svg class="ic ic-16" aria-hidden="true"><use href="#i-more"/></svg></button></li>`};
const brandItem=b=>{const mark=b.logo?`<span class="rail-bmark"><img src="${b.logo}" alt=""></span>`:b.wordmark?`<span class="rail-bmark rail-bmark--word" aria-hidden="true">${esc(b.wordmark)}</span>`:`<span class="rail-thumb">${b.img?`<img src="${b.img}" alt="">`:''}</span>`;
  return `<li><a class="rail-trip rail-bitem" href="${b.href}" target="_blank" rel="noopener">${mark}<span class="rail-tname">${esc(b.name)}</span></a></li>`};
const A=C.account,meHere=cur===A.key,meIn=section===A.key&&!meHere;
const I=C.inbox;
const inbox=()=>{if(!I)return'';const here=cur===I.key;
  const inner=`<span class="rail-ic">${ic(`n-${I.icon}-${here?'fill':'line'}`)}</span><span class="rail-label">${esc(I.label)}</span><span class="rail-badge num" aria-hidden="true" hidden></span>`;
  return here?`<a class="rail-item rail-inbox is-on" href="${I.href}" aria-current="page">${inner}</a>`
    :`<button type="button" class="rail-item rail-inbox" data-href="${I.href}" aria-haspopup="dialog" aria-expanded="false">${inner}</button>`};

rail.innerHTML=`<div class="rail-in" id="sidenav">
 <a class="rail-skip" href="#">Skip to content</a>
 <div class="rail-top">
  <span class="rail-brand" aria-hidden="true"><svg class="rail-logo"><use href="#cat"/></svg><svg class="rail-word"><use href="#wordmark"/></svg></span>
  <button type="button" class="rail-toggle" aria-controls="sidenav" aria-keyshortcuts="${isMac?'Meta+.':'Control+.'}">
   <svg class="rail-logo rail-toggle-cat" aria-hidden="true"><use href="#cat"/></svg>${ic('i-panel','ic rail-toggle-ic')}</button>
 </div>
 <nav class="rail-nav" aria-label="Main">${C.items.map(item).join('')}${inbox()}</nav>
 ${C.brands&&C.brands.length?`<section class="rail-brands" aria-labelledby="rail-brands-h"><div class="rail-recent-h" id="rail-brands-h">${esc(C.brandsTitle)}</div><ul>${C.brands.map(brandItem).join('')}</ul></section>`:''}
 <section class="rail-recent" aria-labelledby="rail-recent-h"${recentList.length?'':' hidden'}><div class="rail-recent-head"><div class="rail-recent-h" id="rail-recent-h">${esc(C.recentTitle)}</div>${recentList.length>5?'<button type="button" class="rail-expand" id="rail-expand" aria-expanded="false">Show more</button>':''}</div><ul>${recentList.map(trip).join('')}</ul>${hasMoreRecent?'<a class="b01-recent-all" href="trips.html">View all trips</a>':''}</section>
 <button type="button" class="rail-me${meHere?' is-on':meIn?' is-in':''}" id="me" aria-haspopup="menu" aria-expanded="false"><span class="rail-av" aria-hidden="true"></span><span class="rail-label rail-me-name" aria-hidden="true"></span>${ic('i-chev','ic ic-16 rail-me-chev')}</button>
</div>`;

const toggle=rail.querySelector('.rail-toggle'),list=rail.querySelector('.rail-recent ul'),meBtn=rail.querySelector('#me');
const reduce=matchMedia('(prefers-reduced-motion:reduce)');
const hidden=()=>innerWidth<(isPage?C.hideBelow.page:C.hideBelow.work);
let open;
const forceP=new URLSearchParams(location.hash.slice(1));
const force=forceP.get('nav');
if(force==='open'||force==='closed')open=force==='open';
else if(isPage&&innerWidth>=1024){let v=null;try{v=localStorage.getItem(C.storageKey)}catch(_){}open=v?v==='open':true}
else open=false;

// 桌面宽屏（≥1024px）浏览页默认展开并推开画布；平板（768–1023px）与任意屏宽（含 ≥1600px）双栏工作台/详情页一律默认收起 72px，点击展开时浮起大阴影覆盖、绝不推挤内容
const docked=()=>isPage&&innerWidth>=1024;
let t1=0,t2=0;
function label(){const l=open?'Close sidebar':'Open sidebar';
  toggle.setAttribute('aria-label',l);toggle.setAttribute('aria-expanded',String(open));toggle.dataset.tip=l;toggle.dataset.kbd=KBD}
function frame(){const dock=docked();
  app.classList.toggle('nav-open',open);app.classList.toggle('nav-float',open&&!dock);
  document.documentElement.style.setProperty('--nav-w',open&&dock?'264px':'72px');
}
function fade(){if(list)list.classList.toggle('is-overflow',list.scrollHeight>list.clientHeight+1)}
function apply(){clearTimeout(t1);clearTimeout(t2);app.classList.add('nav-still');
  rail.classList.remove('is-quiet');rail.classList.toggle('is-collapsed',!open);frame();label();fade();
  requestAnimationFrame(()=>requestAnimationFrame(()=>app.classList.remove('nav-still')));
}
const glyphs=()=>[...rail.querySelectorAll('.rail-ic,.rail-av')];
function animate(){clearTimeout(t1);clearTimeout(t2);label();
  rail.classList.add('is-quiet');
  t1=setTimeout(()=>{
    const els=glyphs(),before=els.map(e=>e.getBoundingClientRect());
    rail.classList.toggle('is-collapsed',!open);frame();
    els.forEach((e,i)=>{const a=before[i],b=e.getBoundingClientRect(),dx=a.left-b.left,dy=a.top-b.top;
      if(!dx&&!dy)return;e.style.transition='none';e.style.transform=`translate(${dx}px,${dy}px)`;e.getBoundingClientRect();
      e.style.transition='transform var(--dur-3,250ms) var(--ease-std)';e.style.transform=''});
    t2=setTimeout(()=>{rail.classList.remove('is-quiet');els.forEach(e=>{e.style.transition='';e.style.transform=''});fade()},250)},100);
}
function set(v,{save=true}={}){
  if(open===v)return;open=v;hideTip(true);closeAccountPop(false);rail.dispatchEvent(new CustomEvent('dvnav:toggle',{bubbles:true}));
  if(!v&&rail.querySelector('.rail-recent').contains(document.activeElement))toggle.focus({preventScroll:true});
  if(reduce.matches)apply();else animate();
  if(save&&isPage&&!force){try{localStorage.setItem(C.storageKey,v?'open':'closed')}catch(_){}}
}
toggle.addEventListener('click',()=>set(!open));
addEventListener('resize',()=>{closeAccountPop(false);if(hidden()&&!isPage)open=false;apply()});

const modal=()=>!!((window.DV&&DV.layer)||document.querySelector('.layer:not(.is-closing):not([hidden]),.dialog,[aria-modal=true]:not([hidden])'));
const float=()=>open&&app.classList.contains('nav-float')&&!hidden();
document.addEventListener('keydown',e=>{
  if((e.metaKey||e.ctrlKey)&&!e.altKey&&!e.shiftKey&&e.key==='.'){
    if(hidden()||modal())return;e.preventDefault();if(!e.repeat)set(!open);return}
  if(e.key==='Escape'&&float()&&!modal()){const inside=rail.contains(document.activeElement);set(false);if(inside)toggle.focus({preventScroll:true})}
});
let eat=false,railDown=0;
document.addEventListener('pointerdown',e=>{eat=false;if(rail.contains(e.target)){railDown=Date.now();return}
  if(float()){eat=true;set(false)}},true);
document.addEventListener('click',e=>{if(eat){eat=false;e.preventDefault();e.stopPropagation()}},true);
rail.addEventListener('focusout',e=>{if(!float())return;
  if(e.relatedTarget){if(!rail.contains(e.relatedTarget))set(false);return}
  setTimeout(()=>{if(float()&&!rail.contains(document.activeElement)&&Date.now()-railDown>400)set(false)},0)});

rail.querySelector('.rail-skip').addEventListener('click',e=>{e.preventDefault();const t=document.querySelector(C.skipTo);
  if(t){if(!t.hasAttribute('tabindex'))t.setAttribute('tabindex','-1');t.focus()}});

// Home 在首页点击时直接聚焦主输入框（兼作新行程起点）
const homeLink=rail.querySelector('[data-nav-key="home"]');
if(homeLink)homeLink.addEventListener('click',e=>{
  const ta=document.querySelector('#ask');
  if(ta&&cur==='home'){e.preventDefault();ta.focus();ta.scrollIntoView({block:'center',behavior:'smooth'})}
});

// 名称提示：只给没有字的两处——收起按钮（带快捷键）、收起时的头像
const tip=document.createElement('div');tip.className='navtip';tip.setAttribute('aria-hidden','true');tip.id='navtip';tip.hidden=true;document.body.append(tip);
let tipT=0,tipAt=0,tipFor=null;
function showTip(el){
  const text=el.dataset.tip;if(!text||rail.classList.contains('is-quiet'))return;
  tip.innerHTML=esc(text)+(el.dataset.kbd?`<kbd>${el.dataset.kbd}</kbd>`:'');
  tip.hidden=false;const r=el.getBoundingClientRect(),h=tip.offsetHeight;
  tip.style.left=Math.round(r.right+10)+'px';tip.style.top=Math.round(r.top+r.height/2-h/2)+'px';
  tip.classList.add('is-on');tipFor=el;
}
function hideTip(now){clearTimeout(tipT);if(tipFor){tipFor=null;tipAt=Date.now()}
  tip.classList.remove('is-on');if(now)tip.hidden=true;else setTimeout(()=>{if(!tip.classList.contains('is-on'))tip.hidden=true},120)}
const wants=el=>el&&!hidden()&&(el===toggle||(el.classList.contains('rail-me')&&rail.classList.contains('is-collapsed')&&meBtn.getAttribute('aria-expanded')!=='true'));
rail.addEventListener('pointerover',e=>{const el=e.target.closest('[data-tip]');if(!wants(el)||el===tipFor)return;
  clearTimeout(tipT);if(tipFor||Date.now()-tipAt<500)showTip(el);else tipT=setTimeout(()=>showTip(el),300)});
rail.addEventListener('pointerout',e=>{const el=e.target.closest('[data-tip]');if(el&&!el.contains(e.relatedTarget))hideTip()});
rail.addEventListener('focusin',e=>{const el=e.target.closest('[data-tip]');if(wants(el)&&el.matches(':focus-visible'))showTip(el)});
rail.addEventListener('focusout',()=>hideTip());
rail.addEventListener('click',()=>hideTip(true));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&tipFor)hideTip(true)});

// 未读数：1–99，过百写 99+，0 时不显示
const ib=rail.querySelector('.rail-inbox');
function badge(n){if(!ib)return;const b=ib.querySelector('.rail-badge');n=Math.max(0,n|0);
  b.textContent=n>99?'99+':String(n);b.hidden=!n;ib.setAttribute('aria-label',n?`${I.label}, ${n} unread`:I.label)}

const expBtn=rail.querySelector('#rail-expand');
if(expBtn){const rSec=rail.querySelector('.rail-recent');expBtn.addEventListener('click',()=>{const on=rSec.classList.toggle('is-expanded');expBtn.setAttribute('aria-expanded',String(on));expBtn.textContent=on?'Show fewer':'Show more';fade()})}

function openRenameModal(idx,opener,{simErr}={}){
 const t=recentList[idx];if(!t||!window.DV||!DV.openLayer)return;
 const rm=opener||rail.querySelector(`[data-rmore="${idx}"]`)||toggle;
 const m=DV.openLayer({kind:'modal',label:'Rename trip',opener:rm,html:`${DV.X}<h3>Rename trip</h3><div class="field"><label for="r-nm">Trip name</label><input class="input input--l" id="r-nm" maxlength="55" value="${esc(t.name)}"><p class="field-err" id="r-err" hidden><svg class="ic" aria-hidden="true"><use href="#i-alert"/></svg><span></span></p></div><div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Cancel</button><button type="button" class="btn btn--m btn--brand" id="r-save">Save</button></div>`});
 const inp=m.querySelector('#r-nm'),err=m.querySelector('#r-err'),saveBtn=m.querySelector('#r-save');
 const syncSave=()=>{const v=inp.value.trim();saveBtn.disabled=!v||v===t.name};
 syncSave();
 inp.focus();inp.select();
 const commit=(force)=>{
  if(saveBtn.disabled&&!force)return;
  const v=inp.value.trim();
  if(!v){err.hidden=false;err.querySelector('span').textContent='Give the trip a name';inp.classList.add('is-err');inp.focus();return}
  if(v.length>50){err.hidden=false;err.querySelector('span').textContent='Keep the name within 50 characters';inp.classList.add('is-err');inp.focus();return}
  if(v===t.name){DV.closeLayer();return}
  saveBtn.disabled=true;saveBtn.textContent='Saving…';inp.disabled=true;
  setTimeout(()=>{
   t.name=v;const row=rm&&rm.closest&&rm.closest('li')&&rm.closest('li').querySelector('.rail-tname');if(row)row.textContent=v;
   if(window.DVStore&&t.id)DVStore.updateTrip(t.id,{name:v});
   if(t.sync){const tr=DV.load()||DV.fresh();tr.name=v;DV.save(tr);document.querySelectorAll('[data-name],#cont-name').forEach(x=>x.textContent=v)}
   DV.closeLayer();window.DVToast&&DVToast('Trip renamed');
  },180);
 };
 inp.addEventListener('input',()=>{err.hidden=true;inp.classList.remove('is-err');syncSave()});
 inp.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&!ev.isComposing){ev.preventDefault();commit(false)}});
 saveBtn.onclick=()=>commit(false);
 if(simErr){inp.value='';syncSave();commit(true)}
}
function openDeleteModal(idx,opener,{simErr,forcePaid}={}){
 const t=recentList[idx];if(!t||!window.DV||!DV.openLayer)return;
 const rm=opener||rail.querySelector(`[data-rmore="${idx}"]`)||toggle;
 const hasPaid=forcePaid||t.hasOrder||t.st==='booked'||t.id==='jdz'||t.id==='shandong';
 const warnHtml=hasPaid?`<div class="b01-del-warn" role="alert"><svg class="ic ic-18" aria-hidden="true"><use href="#i-alert"/></svg><span><strong>Deleting removes this plan and chat only</strong> — paid or pending orders won’t be cancelled or refunded automatically. Manage them in Bookings &amp; quotes.</span></div>`:'';
 const m=DV.openLayer({kind:'modal',label:'Delete trip',opener:rm,html:`${DV.X}<h3>Delete “${esc(t.name)}”?</h3><p class="sub">Active share links stop immediately. Sent quote requests stay valid.</p>${warnHtml}<p class="field-err" id="d-err" hidden><svg class="ic" aria-hidden="true"><use href="#i-alert"/></svg><span></span></p><div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Cancel</button><button type="button" class="btn btn--m btn--danger" id="r-del">Delete trip</button></div>`});
 const cancelBtn=m.querySelector('[data-close]');if(cancelBtn)cancelBtn.focus({preventScroll:true});
 const delBtn=m.querySelector('#r-del'),de=m.querySelector('#d-err');
 delBtn.onclick=()=>{
  if(delBtn.disabled)return;
  delBtn.disabled=true;delBtn.textContent='Deleting…';
  setTimeout(()=>{
   if(window.B01_SIM_DEL_ERR||simErr){
    delBtn.disabled=false;delBtn.textContent='Delete trip';
    de.hidden=false;de.querySelector('span').textContent='Couldn’t delete. Nothing changed — try again.';
    return;
   }
   if(window.DVStore&&t.id)DVStore.deleteTrip(t.id);
   const li=rm&&rm.closest&&rm.closest('li');if(li)li.remove();
   DV.closeLayer();window.DVToast&&DVToast('Trip deleted · link revoked',{info:true});
   if(t.current===cur)setTimeout(()=>{location.href='home.html'},600);
  },220);
 };
 if(simErr){de.hidden=false;de.querySelector('span').textContent='Couldn’t delete. Nothing changed — try again.'}
}

rail.addEventListener('click',e=>{const rm=e.target.closest('[data-rmore]');if(!rm)return;e.preventDefault();e.stopPropagation();const idx=+rm.dataset.rmore,t=recentList[idx];if(!t||!window.DV||!DV.openLayer)return;
 const el=DV.openLayer({kind:'pop',cls:'layer--menu',label:'Trip options',anchor:rm,align:'right',html:`<button type="button" class="menu-item" role="menuitem" data-ra="rename"><svg class="ic ic-18" aria-hidden="true"><use href="#i-pencil"/></svg>Rename</button><div class="menu-sep"></div><button type="button" class="menu-item menu-item--danger" role="menuitem" data-ra="del"><svg class="ic ic-18" aria-hidden="true"><use href="#i-trash"/></svg>Delete</button>`});
 el.querySelector('[data-ra=rename]').onclick=()=>{DV.closeLayer(true);openRenameModal(idx,rm)};
 el.querySelector('[data-ra=del]').onclick=()=>{DV.closeLayer(true);openDeleteModal(idx,rm)}});

if(ib&&ib.tagName==='BUTTON')ib.addEventListener('click',()=>{closeAccountPop(false);if(window.DVInbox&&DVInbox.toggle)DVInbox.toggle(ib);else location.href=ib.dataset.href});

// 个人中心浮层菜单（收口 Bookings / All trips / Supplier workspace / 5语切换 / Help & privacy / Sign out）
let accPop=null;
function closeAccountPop(refocus){
  if(!accPop||accPop.hidden)return;
  accPop.hidden=true;meBtn.setAttribute('aria-expanded','false');
  document.removeEventListener('pointerdown',accDown,true);
  document.removeEventListener('keydown',accKey,true);
  if(refocus&&meBtn.isConnected)meBtn.focus({preventScroll:true});
}
function accDown(e){
  if(accPop&&accPop.contains(e.target))return;
  if(meBtn.contains(e.target))return;
  const lm=document.querySelector('.langmenu');if(lm&&lm.contains(e.target))return;
  closeAccountPop(false);
}
function accKey(e){
  if(e.key==='Escape'){
    if(document.querySelector('.langmenu'))return;
    e.preventDefault();e.stopPropagation();closeAccountPop(true);return;
  }
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    const its=[...accPop.querySelectorAll('a,button')];if(!its.length)return;
    e.preventDefault();const i=its.indexOf(document.activeElement);
    its[(i+(e.key==='ArrowDown'?1:-1)+its.length)%its.length].focus();
  }
}
function openAccountPop(){
  if(accPop&&!accPop.hidden){closeAccountPop(true);return}
  hideTip(true);
  const ibPop=document.getElementById('inbox-pop');if(ibPop&&!ibPop.hidden&&ib)ib.click();
  if(!accPop){
    accPop=document.createElement('div');
    accPop.className='account-pop layer layer--pop layer--menu';
    accPop.id='account-pop';
    accPop.setAttribute('role','menu');
    accPop.setAttribute('aria-label','Account');
    rail.append(accPop);
  }
  const langName=window.DVLang?DVLang.names[DVLang.lang]:'English';
  const langHtml=window.DVLang?`<button type="button" class="menu-item" role="menuitem" data-acc-lang aria-haspopup="menu" aria-expanded="false">${ic('i-globe','ic ic-18')}<span>Language</span><span class="menu-item-val" lang="${DVLang.htmlLang||'en'}">${esc(langName)}</span></button>`:'';
  if(signedIn){
    const u=window.DVStore?DVStore.getUser():A;
    const rawName=String(u.name||'').trim();
    const name=displayIdentity(u);
    const mail=u.email?maskEmail(u.email):(u.phone?maskPhone(u.phone):'Signed in with connected account');
    const avHtml=rawName?esc(initial(rawName)):ic('n-you-line','ic ic-18');
    const supHtml=C.supplierWorkspace?`<button type="button" class="menu-item" role="menuitem" data-acc-sup>${ic('i-shop','ic ic-18')}<span>${esc(C.supplierWorkspace.label)}</span></button>`:'';
    accPop.innerHTML=`<a class="acc-head" role="menuitem" href="${A.href}"><span class="rail-av" aria-hidden="true">${avHtml}</span><span class="acc-head-info"><strong>${esc(name)}</strong><span>${esc(mail)}</span></span>${ic('i-chev','ic ic-16')}</a>
<div class="menu-sep" role="separator"></div>
<a class="menu-item" role="menuitem" href="bookings.html">${ic('n-book-line','ic ic-18')}<span>Bookings</span></a>
<a class="menu-item" role="menuitem" href="trips.html">${ic('n-trips-line','ic ic-18')}<span>All trips</span></a>
${supHtml}
<div class="menu-sep" role="separator"></div>
${langHtml}
<button type="button" class="menu-item" role="menuitem" data-acc-help>${ic('i-shield','ic ic-18')}<span>Help &amp; privacy</span></button>
<div class="menu-sep" role="separator"></div>
<button type="button" class="menu-item" role="menuitem" data-acc-signout>${ic('i-logout','ic ic-18')}<span>Sign out</span></button>`;
  }else{
    accPop.innerHTML=`<button type="button" class="menu-item" role="menuitem" data-acc-signin>${ic('n-you-line','ic ic-18')}<strong>Sign in</strong></button>
<div class="menu-sep" role="separator"></div>
${langHtml}
<button type="button" class="menu-item" role="menuitem" data-acc-help>${ic('i-shield','ic ic-18')}<span>Help &amp; privacy</span></button>`;
  }
  accPop.hidden=false;
  const r=meBtn.getBoundingClientRect(),railR=rail.querySelector('.rail-in').getBoundingClientRect();
  const w=accPop.offsetWidth,h=accPop.offsetHeight;
  if(open){
    accPop.style.left=Math.max(12,railR.left+12)+'px';
    accPop.style.top=Math.max(12,r.top-h-8)+'px';
  }else{
    accPop.style.left=Math.min(innerWidth-w-12,railR.right+10)+'px';
    accPop.style.top=Math.max(12,Math.min(innerHeight-h-12,r.bottom-h))+'px';
  }
  meBtn.setAttribute('aria-expanded','true');
  const lb=accPop.querySelector('[data-acc-lang]');
  if(lb&&window.DVLang)lb.onclick=e=>{e.stopPropagation();DVLang.menu(lb)};
  const sp=accPop.querySelector('[data-acc-sup]');
  if(sp)sp.onclick=()=>{
    if(sp.disabled)return;
    sp.disabled=true;const lbl=sp.querySelector('span');if(lbl)lbl.textContent='Opening…';
    setTimeout(()=>{
      closeAccountPop(false);
      if(window.DV&&DV.openSupplierModal)DV.openSupplierModal(meBtn,{requireVerify:forceP.get('demo')==='supplier-verify'});
    },180);
  };
  const hp=accPop.querySelector('[data-acc-help]');
  if(hp)hp.onclick=()=>{closeAccountPop(false);if(window.DV&&DV.openHelpModal)DV.openHelpModal(meBtn);else location.href=`${A.href}#h-more`};
  const so=accPop.querySelector('[data-acc-signout]');
  if(so)so.onclick=()=>{closeAccountPop(false);if(window.DVStore)DVStore.signOut();location.href='home.html'};
  const si=accPop.querySelector('[data-acc-signin]');
  if(si)si.onclick=()=>{
    closeAccountPop(false);
    if(window.DVAuth){
      DVAuth.open({mode:'normal',opener:meBtn,onSuccess:()=>{if(location.hash.includes('demo=new')||location.hash.includes('demo=login')||location.hash.includes('demo=signedout')){location.hash='';location.reload()}}});
      return;
    }
    const ret=(window.DV&&DV.authReturnUrl)?DV.authReturnUrl('home.html'):`auth.html?return=${encodeURIComponent((location.pathname.split('/').pop()||'home.html')+(location.hash||''))}#entry`;location.href=ret;
  };
  document.addEventListener('pointerdown',accDown,true);
  document.addEventListener('keydown',accKey,true);
  const first=accPop.querySelector('a,button');if(first)first.focus({preventScroll:true});
}
meBtn.addEventListener('click',openAccountPop);

let signedIn=true;
function account(isIn,name){
  const av=meBtn.querySelector('.rail-av'),lab=meBtn.querySelector('.rail-me-name');
  if(isIn){
    const u=window.DVStore?DVStore.getUser():A;
    const rawName=String(name!==undefined?name:(u.name||'')).trim();
    const shown=rawName||displayIdentity(u);
    A.name=rawName;
    av.classList.remove('is-guest');
    if(rawName)av.textContent=initial(rawName);
    else av.innerHTML=ic('n-you-line','ic ic-18');
    lab.textContent=shown;meBtn.dataset.tip=shown;meBtn.setAttribute('aria-label',shown);
  }else{
    av.classList.add('is-guest');
    av.innerHTML=ic('n-you-line','ic ic-18');lab.textContent='Sign in';meBtn.dataset.tip='Sign in';meBtn.setAttribute('aria-label','Sign in');
  }
  rail.querySelector('.rail-recent').hidden=!isIn||!recentList.length;fade();
  if(ib)ib.hidden=!isIn;setSigned(isIn);
  if(accPop&&!accPop.hidden){closeAccountPop(false);openAccountPop()}
}
function setSigned(v){signedIn=v;document.dispatchEvent(new CustomEvent('dvnav:account',{detail:{signedIn:v}}))}
account(A.signedIn!==false,A.name);
apply();
window.DVNav={set:v=>set(v),get open(){return open},account,badge,closeAccountPop,openAccountPop,openRenameModal,openDeleteModal,get signedIn(){return signedIn},get rail(){return rail}};
const demoArg=forceP.get('demo')||'';
if(forceP.get('acc')==='open')addEventListener('load',()=>requestAnimationFrame(()=>openAccountPop()));
if(demoArg==='rename-err'&&recentList.length)addEventListener('load',()=>setTimeout(()=>openRenameModal(0,null,{simErr:true}),120));
if(demoArg==='del-err'&&recentList.length)addEventListener('load',()=>setTimeout(()=>{const jIdx=Math.max(0,recentList.findIndex(x=>x.id==='jdz'||x.st==='booked'));openDeleteModal(jIdx,null,{simErr:true,forcePaid:true})},120));
if(demoArg==='supplier-verify')addEventListener('load',()=>setTimeout(()=>{if(window.DV&&DV.openSupplierModal)DV.openSupplierModal(meBtn,{requireVerify:true})},120));
})();
