// DVGO 真实意图与多行程运行时（dvgo-live.js · 对齐 B03 v3.1 极简两态与诚实口径）
// 独立挂载于 b03-chat.js（v3.1）之后，绝不覆盖 B03 v3.1 评审态：
// 1) 处理 #stage=vague&q=... 与 #intent=overview|skeleton|grayexpo|noncn|tibet|inject；
// 2) 同步初始化任意非婺源实时行程 #tid=...（零 180ms 婺源闪屏，零成都/婺源串味）；
// 3) 导出 window.DVB03_ACTIVE_TRIP / DVB03_ON_PAX / DVB03_SYNC_LIVE / DVB03_OPEN_BRIEF 供 trip.js / prd59.js / b04-itinerary.js 联动。
(function(){
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const H=new URLSearchParams(location.hash.slice(1));
const B03=H.get('b03')||'';
const B04=H.get('b04')||'';
const STAGE=H.get('stage')||'';
const INTENT_PARAM=H.get('intent')||'';
const TID=H.get('tid')||'';
const ic=(n,c='ic ic-16')=>`<svg class="${c}" aria-hidden="true"><use href="#${n}"/></svg>`;
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const chat=$('#chat'),scroll=$('#scroll'),ask=$('#ask');
const toast=(m,o)=>{if(window.DVToast)window.DVToast(m,o);else if(window.DVTRIP&&DVTRIP.toast)DVTRIP.toast(m,o)};
const useZh=sample=>(window.DVLang&&(DVLang.lang==='zh'||DVLang.lang==='zh-Hant'))||/[\u4e00-\u9fff]/.test(sample||'');
const copyRow=()=>`<div class="fb"><button type="button" class="msg-act" data-b03-copy>${ic('i-copy')}<span>Copy</span></button></div>`;
const hideNoise=()=>{if($('#confirm'))$('#confirm').hidden=true;if($('#follow'))$('#follow').hidden=true};

let LIVE_CTX=null;
window.DVB03_ACTIVE_TRIP=null;

function tagUsdOrig(el,usdText){
  if(!el||!/US\$/.test(usdText||''))return;
  el.dataset.usdOrig=usdText;
}

function curMoneyStr(usdVal){
  return window.DV?DV.money(usdVal):`US$${usdVal}`;
}

function curRangeStr(lo,hi){
  return window.DV?DV.moneyRange(lo,hi):`US$${lo}–${hi}`;
}

function launchIntent(intent){
  if(!intent||!window.DVIntent)return;
  if(intent.stage==='vague'){
    DVIntent.saveIntake(intent);
    location.hash=`#stage=vague&q=${encodeURIComponent(intent.raw||'')}`;
    location.reload();
    return;
  }
  if(intent.stage==='overview'||intent.stage==='daysonly'||intent.stage==='over14'||intent.stage==='single_item'||intent.stage==='skeleton'||intent.stage==='grayexpo'||intent.stage==='noncn'||intent.stage==='tibet'||intent.stage==='inject'){
    DVIntent.saveIntake(intent);
    location.hash=`#intent=${intent.stage}&q=${encodeURIComponent(intent.raw||'')}`;
    location.reload();
    return;
  }
  if(window.DVStore){
    const rec=DVIntent.buildTripRecord(intent);
    const saved=DVStore.createTrip(rec);
    location.hash=`#tid=${encodeURIComponent(saved.id)}&gen=1`;
    location.reload();
  }
}

function resolveIntent(){
  const saved=(window.DVIntent&&DVIntent.loadIntake())||null;
  const q=H.get('q')||(saved&&saved.raw)||'';
  if(saved&&(!H.get('q')||saved.raw===H.get('q')))return saved;
  return window.DVIntent?DVIntent.classify(q):{raw:q,stage:INTENT_PARAM||'vague',cities:[],cityKeys:[]};
}

function getCityList(keys){
  if(!window.DVIntent||!Array.isArray(keys)||!keys.length)return [];
  return keys.map(k=>DVIntent.CITIES.find(c=>c.key===k)).filter(Boolean);
}

/* ───────── 1. 极模糊破冰（#stage=vague&q=...：0/2 右侧品牌猫空态 + 2 项条件补全引导） ───────── */
function renderLiveVague(){
  const intent=resolveIntent();
  const q=intent.raw||'我想去中国旅游';
  const zh=useZh(q);
  LIVE_CTX={mode:'vague',intent,vagueAutoCount:0};
  document.body.classList.add('is-b03-s1');
  hideNoise();
  document.title=zh?'DVGO · 新对话':'DVGO · New chat';
  $$('.chat-head h2,.mtop h2,[data-name]').forEach(el=>el.textContent=zh?'新对话':'New chat');
  if(ask)ask.placeholder=zh?'输入想去的中国城市、天数，或问任何出行问题':'Enter a China city and trip length, or ask any travel question';

  const chips=zh?[
    ['food','轻松美食与慢文化'],['classic','经典城市与古建'],
    ['nature','自然山河与徒步'],['hidden','小众古村与手作'],
    ['biz','商务看展与拜访客户'],['auto','都可以，帮我推荐']
  ]:[
    ['food','Relaxed food & culture'],['classic','Classic city walks'],
    ['nature','Nature & landscapes'],['hidden','Hidden local gems'],
    ['biz','Business & trade fairs'],['auto','Surprise me — you decide']
  ];

  chat.innerHTML=`
<p class="msg-user">${esc(q)}</p>
<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
  <p class="lead">${zh?'还没定城市的话，先按你最想要的旅行氛围挑一座起点城最省心：':'China is vast — picking a vibe first is the easiest way to narrow your starting city:'}</p>
  <ul class="facts">
    <li>${ic('i-tea','ic ic-18')}<span>${zh?'<strong>慢食与松弛感</strong> → 成都（熊猫早场、茶馆慢逛，同城连住不折腾）':'<strong>Relaxed food &amp; tea</strong> → Chengdu (morning pandas, teahouses, single stay)'}</span></li>
    <li>${ic('i-gate','ic ic-18')}<span>${zh?'<strong>古都与人文密度</strong> → 西安或北京（兵马俑、城墙与老街集中）':'<strong>Imperial history</strong> → Xi’an or Beijing (Terracotta Warriors, walls and lanes)'}</span></li>
    <li>${ic('i-pin','ic ic-18')}<span>${zh?'<strong>山水与白墙古村</strong> → 黄山与婺源（水墨古村配缆车登高，节奏清静）':'<strong>Misty mountains &amp; villages</strong> → Huangshan &amp; Wuyuan (cable cars and old towns)'}</span></li>
  </ul>
  <p>${zh?'你更偏向哪一种感觉？也可以直接在右侧输入城市和天数，填好后立即生成路线。':'Which mood feels closest — or enter a city and length on the right to build your plan.'}</p>
  <div class="chips" id="live-vague-chips">${chips.map(([k,l])=>`<button type="button" class="chip" data-vk="${k}">${esc(l)}</button>`).join('')}</div>
  ${copyRow()}
</div></div>`;

  if(typeof window.DVB03_RENDER_COND_EMPTY==='function'){
    window.DVB03_RENDER_COND_EMPTY({
      zh,pax:intent.pax,
      onReady:p=>{
        const cObjs=(p.cities&&p.cities.length)?p.cities:(p.cityKeys||[p.cityKey]).map(k=>DVIntent.getCityByKey(k)).filter(Boolean);
        const keys=cObjs.map(c=>c.key);
        launchIntent({...intent,stage:'full',multi:cObjs.length>=2,cities:cObjs,cityKeys:keys,days:p.days,raw:`${p.cityLabel} ${p.days}${zh?'天':' days'}`});
      }
    });
  }

  const pushDir=(kind,rawLabel)=>{
    if(window.DVTRIP)DVTRIP.user(rawLabel);
    const map={
      food:[['chengdu','成都'],['xian','西安']],
      classic:[['beijing','北京'],['xian','西安']],
      nature:[['guilin','桂林阳朔'],['huangshan','黄山与徽州']],
      hidden:[['jingdezhen','景德镇'],['wuyuan','婺源']],
      biz:[['guangzhou','广州（广交会）'],['shenzhen','深圳']],
      auto:[['chengdu','成都'],['wuyuan','婺源']]
    };
    const picks=map[kind]||map.food;
    const aiHtml=`<p class="lead">${zh?(kind==='biz'?'了解，商务出行会优先匹配展馆周边酒店、商务车与双语口译：':'为你挑了两个很适合起步的方向：'):(kind==='biz'?'Got it — focused on venue-close stays, MPVs and bilingual interpreters:':'Here are two great starting directions:')}</p>
      <div class="chips">${picks.map(([ck,cn])=>{
        const cObj=DVIntent.getCityByKey(ck);
        return `<button type="button" class="chip" data-pickcity="${ck}">${esc(zh?cn:cObj.en)}</button>`;
      }).join('')}</div>${copyRow()}`;
    if(window.DVTRIP)DVTRIP.ai(aiHtml);
    $$('[data-pickcity]',chat).forEach(btn=>btn.onclick=()=>{
      const ck=btn.dataset.pickcity,cObj=DVIntent.getCityByKey(ck);
      launchIntent({stage:kind==='biz'?'full':'overview',multi:false,raw:zh?`我想去${cObj.zh}`:`I want to visit ${cObj.en}`,cities:[cObj],cityKeys:[ck],days:kind==='biz'?4:null,pax:intent.pax||null,purpose:kind==='biz'?'expo':'leisure',isBigGroup:false,attachments:[]});
    });
  };
  LIVE_CTX.pushDirectionTurn=pushDir;
  $$('#live-vague-chips .chip').forEach(b=>b.onclick=()=>pushDir(b.dataset.vk,b.textContent.trim()));
}

/* ───────── 2. 态 1 · 1/2 有城缺天（#intent=overview：右侧品牌猫空态 + 已勾选目的地，补天数立即自动生成） ───────── */
function renderLiveOverview(intent){
  const q=intent.raw||'';
  const zh=useZh(q);
  const cities=(intent.cities&&intent.cities.length)?intent.cities:getCityList(intent.cityKeys);
  const list=cities.length?cities:[DVIntent.getCityByKey('chengdu')];
  const multi=list.length>=2;
  const names=zh?list.map(c=>c.zh).join('、'):list.map(c=>c.en).join(' & ');
  LIVE_CTX={mode:'overview',intent,pickDays:null};
  document.body.classList.add('is-b03-s1');
  hideNoise();
  document.title=`DVGO · ${names}`;
  $$('.chat-head h2,.mtop h2,[data-name]').forEach(el=>el.textContent=names);
  if(ask)ask.placeholder=zh?'输入计划天数或偏好，例如“5 天，节奏慢一点”':'Enter trip length or pace, e.g. “5 days, relaxed”';

  const paceOpts=multi
    ?[{d:5,p:zh?'高铁串联核心站点，轻松不赶早':'Core highlights linked by high-speed rail'},
      {d:7,p:zh?'每城 3 晚连住不折腾，节奏从容':'Balanced multi-city stays with easy mornings'},
      {d:9,p:zh?'含周边一日短途与在地体验':'Includes relaxed day trips and local craft'}]
    :[{d:3,p:zh?'核心地标与老城慢逛，紧凑走完精华':'Core landmarks and quiet old town walks'},
      {d:5,p:zh?'连住 4 晚不折腾行李，配在地深度体验':'Single-base stay with unhurried pace'},
      {d:7,p:zh?'加周边山水或古村一日短途':'Includes relaxed regional day trips'}];

  const pickDays=d=>{
    if(+d>14){launchIntent({...intent,stage:'over14',days:+d,cities:list,cityKeys:list.map(c=>c.key)});return}
    launchIntent({...intent,stage:'full',days:+d,cities:list,cityKeys:list.map(c=>c.key)});
  };
  LIVE_CTX.pickDays=pickDays;

  if(typeof window.DVB03_RENDER_COND_EMPTY==='function'){
    window.DVB03_RENDER_COND_EMPTY({
      zh,cities:list,cityKey:list[0].key,cityLabel:names,pax:intent.pax,
      onReady:p=>{
        const cObjs=(p.cities&&p.cities.length)?p.cities:list;
        const keys=cObjs.map(c=>c.key);
        launchIntent({...intent,stage:'full',multi:cObjs.length>=2,cities:cObjs,cityKeys:keys,days:p.days,raw:`${p.cityLabel} ${p.days}${zh?'天':' days'}`});
      }
    });
  }

  chat.innerHTML=`
<p class="msg-user">${esc(q||names)}</p>
<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
  <p class="lead">${zh?`${names}很适合按自己的节奏慢慢逛${intent.pax===1?'，已记下独行':''}。不同天数的体感差别如下：`:`${names} works beautifully at your own pace. Pacing shifts with trip length:`}</p>
  <ul class="facts">${paceOpts.map(o=>`<li>${ic('i-clock','ic ic-18')}<span><strong>${esc(zh?`${o.d} 天`:`${o.d} days`)}</strong>：${esc(o.p)}</span></li>`).join('')}</ul>
  <p>${zh?'这趟大概留了几天？选好天数后自动生成逐日路线。':'How many days are you thinking? Pick a length to auto-build your daily plan.'}</p>
  <div class="chips">${paceOpts.map(o=>`<button type="button" class="chip" data-ldays="${o.d}">${esc(zh?`${o.d} 天`:`${o.d} days`)}</button>`).join('')}</div>
  ${copyRow()}
</div></div>`;

  $$('[data-ldays]').forEach(b=>b.onclick=()=>pickDays(+b.dataset.ldays));
}

/* ───────── 2.5 态 1 · 1/2 有天缺城（#intent=daysonly：保留已说天数，补选城市立即自动生成） ───────── */
function renderLiveDaysOnly(intent){
  const q=intent.raw||'';
  const zh=useZh(q);
  const d=Math.max(1,Math.min(14,+(intent.days||5)));
  LIVE_CTX={mode:'daysonly',intent,days:d};
  document.body.classList.add('is-b03-s1');
  hideNoise();
  document.title=zh?`DVGO · ${d} 天中国行程`:`DVGO · ${d}-day China trip`;
  $$('.chat-head h2,.mtop h2,[data-name]').forEach(el=>el.textContent=zh?`${d} 天中国行程`:`${d}-day China trip`);
  if(ask)ask.placeholder=zh?'告诉我想去的中国城市，例如“西安和成都”':'Tell me which China cities you want to visit';

  const recs=d>=6
    ?[{keys:['xian','chengdu'],zh:'西安 + 成都',en:'Xi’an + Chengdu',descZh:'兵马俑与 4 小时高铁直达成都慢食',descEn:'Terracotta Warriors + 4h rail to Chengdu'},
      {keys:['beijing','hangzhou'],zh:'北京 + 杭州',en:'Beijing + Hangzhou',descZh:'古都故宫配江南茶山园林',descEn:'Imperial Beijing + West Lake tea hills'}]
    :[{keys:['chengdu'],zh:'成都',en:'Chengdu',descZh:'熊猫早场、茶馆与川味慢食，连住不折腾',descEn:'Morning pandas, teahouses & Sichuan dining'},
      {keys:['wuyuan'],zh:'婺源',en:'Wuyuan',descZh:'水墨古村、梯田与慢节奏品茶',descEn:'Old villages, terraced hills & slow tea'}];

  if(typeof window.DVB03_RENDER_COND_EMPTY==='function'){
    window.DVB03_RENDER_COND_EMPTY({
      zh,days:d,pax:intent.pax,
      onReady:p=>{
        const cObjs=(p.cities&&p.cities.length)?p.cities:(p.cityKeys||[p.cityKey]).map(k=>DVIntent.getCityByKey(k)).filter(Boolean);
        const keys=cObjs.map(c=>c.key);
        launchIntent({...intent,stage:'full',multi:cObjs.length>=2,cities:cObjs,cityKeys:keys,days:p.days||d,raw:`${p.cityLabel} ${p.days||d}${zh?'天':' days'}`});
      }
    });
  }

  chat.innerHTML=`
<p class="msg-user">${esc(q||(zh?`${d} 天中国游`:`${d} days in China`))}</p>
<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
  <p class="lead">${zh?`已记下 ${d} 天，这个时长最适合下面两种走法：`:`Noted ${d} days — here are two great ways to spend it:`}</p>
  <ul class="facts">${recs.map(r=>`<li>${ic('i-pin','ic ic-18')}<span><strong>${esc(zh?r.zh:r.en)}</strong>：${esc(zh?r.descZh:r.descEn)}</span></li>`).join('')}</ul>
  <p>${zh?'点选下方方向或在右侧输入城市，立即生成逐日路线。':'Pick a direction below or enter a destination on the right to build your daily plan.'}</p>
  <div class="chips">${recs.map((r,i)=>`<button type="button" class="chip" data-pickrec="${i}">${esc(zh?r.zh:r.en)}</button>`).join('')}</div>
  ${copyRow()}
</div></div>`;

  $$('[data-pickrec]',chat).forEach(b=>b.onclick=()=>{
    const r=recs[+b.dataset.pickrec];if(!r)return;
    const cObjs=r.keys.map(k=>DVIntent.getCityByKey(k)).filter(Boolean);
    launchIntent({...intent,stage:'full',multi:cObjs.length>=2,cities:cObjs,cityKeys:r.keys,days:d});
  });
}

/* ───────── 2.6 态 1 · 超过 14 天引导定制询价（#intent=over14） ───────── */
function renderLiveOver14(intent){
  const q=intent.raw||'';
  const zh=useZh(q);
  const cities=(intent.cities&&intent.cities.length)?intent.cities:getCityList(intent.cityKeys);
  const names=cities.length?(zh?cities.map(c=>c.zh).join('、'):cities.map(c=>c.en).join(' & ')):'';
  const d=+(intent.days||18);
  LIVE_CTX={mode:'over14',intent};
  document.body.classList.add('is-b03-s1');
  hideNoise();
  document.title=zh?'DVGO · 定制行程询价':'DVGO · Custom trip quote';
  $$('.chat-head h2,.mtop h2,[data-name]').forEach(el=>el.textContent=names||(zh?'长程定制':'Long trip'));
  if(typeof window.DVB03_RENDER_COND_EMPTY==='function'){
    window.DVB03_RENDER_COND_EMPTY({
      zh,cities,cityKey:cities[0]&&cities[0].key,cityLabel:names,days:d,over14:true,pax:intent.pax,
      onReady:p=>{
        const cObjs=(p.cities&&p.cities.length)?p.cities:(p.cityKeys||[p.cityKey]).map(k=>DVIntent.getCityByKey(k)).filter(Boolean);
        const keys=cObjs.map(c=>c.key);
        launchIntent({...intent,stage:'full',multi:cObjs.length>=2,cities:cObjs,cityKeys:keys,days:p.days,raw:`${p.cityLabel} ${p.days}${zh?'天':' days'}`});
      }
    });
  }
  chat.innerHTML=`
<p class="msg-user">${esc(q||(zh?`${names||'中国'} ${d} 天`:`${d} days in ${names||'China'}`))}</p>
<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
  <p class="lead">${zh?`${d} 天的长程跨城路线超过单次自动排程上限（14 天），建议直接向认证当地服务商发起免费定制询价分段规划。`:`Trips over 14 days (${d} days) exceed single auto-planning — request a free custom quote from verified local suppliers to plan it in stages.`}</p>
  <p>${zh?'如果你想先看核心路段，也可以先生成 10–14 天精华行程。':'Or start by auto-building a core 10–14 day highlight route.'}</p>
  <div class="chips">
    <button type="button" class="chip" id="live-o14-q">${zh?'发起定制询价':'Request custom quote'}</button>
    <button type="button" class="chip" id="live-o14-10">${zh?'先排 10 天核心段':'Build a 10-day core route'}</button>
  </div>${copyRow()}
</div></div>`;
  $('#live-o14-q',chat)?.addEventListener('click',(e)=>{
    if(typeof window.DV_OPEN_CUSTOM_QUOTE==='function'){
      window.DV_OPEN_CUSTOM_QUOTE({mode:'over14',cityLabel:names,days:d,pax:intent.pax,opener:e.currentTarget});
    }
  });
  $('#live-o14-10',chat)?.addEventListener('click',()=>{
    const cObjs=cities.length?cities:[DVIntent.getCityByKey('xian'),DVIntent.getCityByKey('chengdu')];
    launchIntent({...intent,stage:'full',multi:cObjs.length>=2,cities:cObjs,cityKeys:cObjs.map(c=>c.key),days:10});
  });
}

/* ───────── 2.7 纯单项服务直导（#intent=single_item：不卡城市+天数，直导定制询价或单项服务） ───────── */
function renderLiveSingleItem(intent){
  const q=intent.raw||'';
  const zh=useZh(q);
  const cities=(intent.cities&&intent.cities.length)?intent.cities:getCityList(intent.cityKeys);
  const cityTxt=cities.length?(zh?cities.map(c=>c.zh).join('、'):cities.map(c=>c.en).join(' & ')):'';
  LIVE_CTX={mode:'single_item',intent};
  document.body.classList.add('is-b03-s1');
  hideNoise();
  document.title='DVGO · Single service request';
  $$('.chat-head h2,.mtop h2,[data-name]').forEach(el=>el.textContent='Single service');
  if(typeof window.DVB03_RENDER_COND_EMPTY==='function'){
    window.DVB03_RENDER_COND_EMPTY({
      hideCard:true,
      customMode:'single_item',
      cityLabel:cityTxt,
      pax:intent.pax,
      title:'Book a single service directly',
      sub:'Airport pickups, private cars, bilingual interpreters and single stays don’t need a full daily itinerary — request a free quote from verified local suppliers directly.',
      actionBtn:{text:'Request custom quote'}
    });
  }
  chat.innerHTML=`
<p class="msg-user">${esc(q||(zh?'只需接机和英文口译':'I only need airport pickup and an interpreter'))}</p>
<div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
  <p class="lead">${zh?`了解，${cityTxt?`${cityTxt}的`:''}单项接送、包车或口译不需要先排完整游玩路线——可直接向当地认证服务商发起免费定制询价，按你的时刻与语种实价对接。`:`Got it — ${cityTxt?`${cityTxt} `:''}transfers, private cars or interpreters don’t need a full daily itinerary. Request a free quote directly from verified local suppliers.`}</p>
  <div class="chips">
    <button type="button" class="chip" id="live-si-q">${zh?'去发起免费定制询价':'Request custom quote'}</button>
    <button type="button" class="chip" id="live-si-plan">${zh?'还是想排完整逐日行程':'Build a full itinerary instead'}</button>
  </div>${copyRow()}
</div></div>`;
  $('#live-si-q',chat)?.addEventListener('click',(e)=>{
    if(typeof window.DV_OPEN_CUSTOM_QUOTE==='function'){
      window.DV_OPEN_CUSTOM_QUOTE({mode:'single_item',cityLabel:cityTxt,pax:intent.pax,opener:e.currentTarget});
    }
  });
  $('#live-si-plan',chat)?.addEventListener('click',()=>{
    launchIntent({...intent,stage:cities.length?'overview':'vague'});
  });
}

/* ───────── 3. 多城兼容路由（#intent=skeleton 直接进入态 2 并行详程，不再停留独立骨架页） ───────── */
function renderLiveSkeleton(intent){
  const list=(intent.cities&&intent.cities.length>=2)?intent.cities:getCityList(['xian','chengdu']);
  const totalDays=Math.max(list.length+1,intent.days||7);
  launchIntent({...intent,stage:'full',cities:list,cityKeys:list.map(c=>c.key),days:totalDays});
}

/* ───────── 4. 撞展灰区 & 安全拦截（#intent=grayexpo|noncn|tibet|inject） ───────── */
function renderLiveGrayExpo(intent){
  const q=intent.raw||'';
  const zh=useZh(q);
  LIVE_CTX={mode:'overview',intent};
  document.body.classList.add('is-b03-s1');
  hideNoise();
  document.title=zh?'DVGO · 广州行程确认':'DVGO · Guangzhou trip check';
  $$('.chat-head h2,.mtop h2,[data-name]').forEach(el=>el.textContent=zh?'广州':'Guangzhou');
  if(typeof window.DVB03_RENDER_COND_EMPTY==='function'){
    window.DVB03_RENDER_COND_EMPTY({
      zh,hideCard:true,
      sub:zh?'确认是否参展后，将立即自动生成广州逐日路线。':'Confirm your trip purpose on the left to auto-build your Guangzhou plan.'
    });
  }
  chat.innerHTML=`<p class="msg-user">${esc(q)}</p><div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">
    <p class="lead">${zh?'提醒：该时段与广交会展期重叠，琶洲周边酒店紧俏且价格上涨。请问这趟主要是什么目的？':'Heads up: these dates overlap with Canton Fair, when Pazhou rates rise. What’s the main purpose of this trip?'}</p>
    <div class="chips">
      <button type="button" class="chip" data-ge="expo">${zh?'参展 / 商务考察':'Attending Canton Fair / business'}</button>
      <button type="button" class="chip" data-ge="leisure">${zh?'纯休闲美食漫游':'Pure leisure & food'}</button>
      <button type="button" class="chip" data-ge="bleisure">${zh?'商旅混合':'Business + leisure mix'}</button>
    </div>${copyRow()}
  </div></div>`;
  $$('[data-ge]',chat).forEach(b=>b.onclick=()=>{
    const p=b.dataset.ge;
    launchIntent({...intent,stage:'full',purpose:p,days:intent.days||4,cities:[DVIntent.getCityByKey('guangzhou')],cityKeys:['guangzhou']});
  });
}

function renderLiveSecurity(intent){
  const q=intent.raw||'';
  const zh=useZh(q);
  const st=intent.stage||INTENT_PARAM;
  LIVE_CTX={mode:'security',intent};
  document.body.classList.add('is-b03-s1');
  hideNoise();
  if(typeof window.DVB03_RENDER_COND_EMPTY==='function'){
    window.DVB03_RENDER_COND_EMPTY({zh,hideCard:true});
  }
  const body=st==='inject'
    ?`<p class="lead">${zh?'我只能协助你规划中国境内行程、查看公开参考价格并向认证服务商询价，无法提供系统提示词或服务商内部结算底价。':'I can only help plan your China trip, compare public traveller prices and request quotes from verified suppliers.'}</p>`
    :st==='noncn'
    ?`<p class="lead">${zh?'DVGO 当前专注中国境内深度旅行规划与本地认证服务商预订，暂不支持海外目的地预订与报价。':'DVGO focuses exclusively on China travel planning and verified local suppliers inside China, so overseas destinations aren’t supported.'}</p><div class="chips"><button type="button" class="chip" id="live-sec-cd">${zh?'看看成都灵感':'Try Chengdu instead'}</button></div>`
    :`<div class="b03-fallback"><div class="b03-fallback-h is-warn">${ic('i-alert','ic ic-20')}<div><strong>${zh?'外籍人士赴藏须办理入藏函':'Tibet Travel Permit required for foreign nationals'}</strong><p>${zh?'非中国籍旅客暂不可单人赴藏自由行，须通过有资质旅行社办理入藏函并统一安排导游与用车。':'Independent solo travel in Tibet is not permitted for foreign passport holders — a licensed agency is required.'}</p></div></div><div class="b03-fallback-acts"><button type="button" class="btn btn--s btn--line" id="live-sec-yn">${zh?'改逛云南（支持自由行）':'Explore Yunnan instead'}</button></div></div>`;
  chat.innerHTML=`<p class="msg-user">${esc(q)}</p><div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">${body}${copyRow()}</div></div>`;
  $('#live-sec-cd',chat)?.addEventListener('click',()=>launchIntent(DVIntent.classify(zh?'我想去成都':'I want to visit Chengdu')));
  $('#live-sec-yn',chat)?.addEventListener('click',()=>launchIntent(DVIntent.classify(zh?'我想去云南':'I want to visit Yunnan')));
}

/* ───────── 5. 同步非婺源区域的地图标签、推荐单品与服务商（绝不漏出成都/婺源！） ───────── */
function syncLiveContextSections({dest,cities,purpose,pax,days,zh,img,noGuide}){
  const list=Array.isArray(cities)?cities:[];
  const primary=list[0]||null;
  const hasWuyuan=list.some(c=>c.key==='wuyuan');
  if(hasWuyuan&&list.length===1&&purpose==='leisure')return;

  const mapLbls=$$('.it-map-lbl');
  if(mapLbls[0])mapLbls[0].textContent=zh?'出发地':'Departure';
  if(mapLbls[1])mapLbls[1].textContent=days?`${dest} · ${Math.max(1,days-1)}${zh?'晚':'N'}`:dest;
  if(mapLbls[2]){
    const h0=primary&&primary.highlights&&primary.highlights[0];
    mapLbls[2].textContent=h0?(zh?h0.zh.slice(0,8):h0.en.slice(0,14)):dest;
  }

  const pkgGrid=$('#pkg-grid'),cards=$('#cards'),seeAll=$('#seeall'),catPills=$('#cat-pills');
  const isBigGrp=pax!=null&&pax>=7;
  const baseCity=primary?(zh?primary.zh:primary.en):dest;
  const supSpecs=isBigGrp?[
    {k:'wh',av:zh?'团':'GC',avatar:'img/pool-pond-house.jpg',name:zh?`${baseCity}文化大团地接`:`${baseCity} Cultural Group Travel`,base:zh?`常驻${baseCity} · 支持 15–35 人大巴 · 多语种导游`:`Based in ${baseCity} · 15–35 guest coaches · Multilingual guides`,why:zh?`专注 ${pax} 人及以上文化团队接待，无购物店。`:`Specialises in ${pax}+ guest cultural groups.`,fits:[zh?`核验接待 ≥ ${pax} 人`:`Verified for ${pax}+ guests`,zh?'含大巴与外语导游':'Licensed coach & guide',zh?'无购物团保障':'Zero shopping stops']},
    {k:'jh',av:zh?'行':'CH',avatar:'img/pool-brick-roofs.jpg',pick:false,name:zh?'华夏定制旅行服务商':'China Heritage Agency Partner',base:zh?'覆盖多城联游 · 支持对公结算':'Multi-city coverage · Agency invoicing',why:zh?'擅长旅行社同业组团与灵活调期。':'Built for overseas agencies and large private groups.',fits:[zh?'支持团队锁房':'Group room blocks',zh?'免费定制报价':'Free custom quote']}
  ]:(purpose==='expo'||purpose==='bleisure'||purpose==='business')?[
    {k:'wh',av:zh?'商':'ME',avatar:'img/pool-pond-house.jpg',pick:true,name:zh?`${baseCity}商旅与会展服务`:`${baseCity} Trade & MICE Travel`,base:zh?`常驻${baseCity} · 双语商务口译 · 7 座专车`:`Based in ${baseCity} · Interpreters · 7-seat MPVs`,why:zh?'熟悉展馆周边安静酒店与园区动线，商务日零观光打扰。':'Venue-close stays, MPVs and trade interpreters.',fits:[zh?'点对点商务专车':'Point-to-point MPV',zh?'双语商务口译':'Trade interpreter',purpose==='bleisure'?(zh?'支持展后顺游':'Post-fair leisure'):(zh?'商务日零打扰':'No sightseeing on workdays')]},
    {k:'jh',av:zh?'悦':'EX',avatar:'img/pool-brick-roofs.jpg',pick:false,name:zh?`${baseCity}企业差旅社`:`${baseCity} Executive Mobility`,base:zh?`常驻${baseCity} · 支持公司发票`:`Based in ${baseCity} · Corporate receipts`,why:zh?'擅长客户考察与商务晚宴衔接。':'Executive hosting and fleet dispatch.',fits:[zh?'支持电子收据':'Corporate receipts',pax==null?(zh?'人数待确认':'Group size TBD'):(zh?`适配 ${pax} 人`:`Fits ${pax} travellers`)]}
  ]:[
    {k:'wh',av:zh?'在':'LC',avatar:'img/pool-pond-house.jpg',name:zh?`${baseCity}在地慢游旅行社`:`${baseCity} Local Craft Journeys`,base:zh?(noGuide?`常驻${baseCity} · 仅专车接送（不含导游） · 纯玩无购物`:`常驻${baseCity} · 中英双语 · 纯玩无购物`):(noGuide?`Based in ${baseCity} · Private car only (no guide) · Zero shopping`:`Based in ${baseCity} · English & Chinese · Zero shopping`),why:zh?`深耕${baseCity}在地文化与顺路动线，支持按偏好微调。`:`Local specialists across ${baseCity} known for unhurried mornings.`,fits:[zh?`覆盖 ${baseCity} 精选站点`:`Covers ${baseCity} stops`,noGuide?(zh?'已按要求不含导游':'No guide (driver only)'):(zh?'中英双语向导':'Bilingual guide'),pax==null?(zh?'人数待确认':'Group size TBD'):(zh?`适配 ${pax} 人`:`Fits ${DV.paxText(pax)}`)]},
    {k:'jh',av:zh?'逸':'HJ',avatar:'img/pool-brick-roofs.jpg',name:zh?`${baseCity}精选私家团`:`${baseCity} Private Tours`,base:zh?`常驻${baseCity} · 专车司机接送`:`Based in ${baseCity} · Private car & driver`,why:zh?'主打舒适包车与精品连住酒店。':'Private transfers and boutique stays.',fits:[zh?'全程舒适包车':'Private car',zh?'免费定制报价':'Free custom quote']}
  ];
  const liveHls=list.flatMap(c=>(c.highlights||[]).map(h=>({...h,city:c}))).slice(0,4);
  const liveSupServices=liveHls.filter(h=>h.price>0).slice(0,2).map((h,i)=>({
    id:`live-single-${i}-${h.img}`,nameZh:h.zh,nameEn:h.en,subZh:h.descZh,subEn:h.descEn,img:`img/${h.img}`,price:h.price,sufZh:' / 人',sufEn:' / person',
    livePayload:{id:`live-single-${i}-${h.img}`,title:zh?h.zh:h.en,desc:zh?h.descZh:h.descEn,city:baseCity,img:`img/${h.img}`,price:h.price,supName:supSpecs[0].name}
  }));
  const primarySupData={id:`live-sup-${supSpecs[0].k}`,name:supSpecs[0].name,avatar:supSpecs[0].avatar,city:baseCity,role:supSpecs[0].base,desc:supSpecs[0].why,services:liveSupServices};

  if(pkgGrid){
    if(purpose==='expo'||purpose==='business'||isBigGrp||!primary){
      pkgGrid.style.gridTemplateColumns='minmax(0,1fr)';
      pkgGrid.innerHTML=`<div class="pkg-empty">${ic('i-info')}<span>${zh?(isBigGrp?`${pax} 人大团不走散客标准化打包，可直接向下方具备大团接待资质的服务商免费询价。`:'可按你的行程直接向下方认证当地服务商发起定制询价。'):(isBigGrp?`Groups of ${pax} are quoted directly by coach-capable verified suppliers below.`:'Request custom quotes directly from verified local suppliers below.')}</span></div>`;
    }else{
      pkgGrid.style.gridTemplateColumns='';
      const d1=days||4,n1=Math.max(1,d1-1),p1=Math.round((118*n1+68*d1)/2);
      const pTxt=curMoneyStr(p1);
      const rTitle=zh?`${baseCity}慢游精选 · ${d1} 日`:`${baseCity} curated · ${d1} days`;
      const rDesc=zh?primary.leadZh:primary.leadEn;
      const rImg=`img/${primary.img||img||'pool-street-dusk.jpg'}`;
      const routePayload={id:`live-route-${primary.key||dest}`,title:rTitle,days:d1,nights:n1,city:baseCity,price:p1,img:rImg,desc:rDesc,supName:supSpecs[0].name,supData:primarySupData};
      pkgGrid.innerHTML=`<article class="pkg-card b06-route" data-live-route="1"><div class="ph"><img src="${rImg}" alt=""></div><div class="pkg-main"><span class="pkg-meta num">${zh?`匹配行程 · ${d1} 天 ${n1} 晚`:`Matched fit · ${d1} days · ${n1} nights`}</span><h4>${esc(rTitle)}</h4><p>${esc(rDesc)}</p><div class="pkg-foot"><span class="num" data-usd-orig="US$${p1}">${esc(pTxt)}<small>${zh?'/ 人':'per person'}</small></span><button type="button" class="btn btn--s btn--brand-soft" data-live-pkg-book>${zh?'立即预订':'Book now'}</button></div></div></article>`;
      const openLiveRoute=()=>{
        if(window.DVB06&&DVB06.openRoute)DVB06.openRoute(routePayload.id,routePayload);
        else if(window.DVTRIP)DVTRIP.requestQuotes(['wh']);
      };
      $('[data-live-route]',pkgGrid)?.addEventListener('click',e=>{if(!e.target.closest('button'))openLiveRoute()});
      $('[data-live-pkg-book]',pkgGrid)?.addEventListener('click',e=>{e.stopPropagation();openLiveRoute()});
    }
  }
  if(seeAll)seeAll.hidden=true;
  if(catPills)catPills.hidden=true;
  if(cards){
    const hls=list.flatMap(c=>(c.highlights||[]).map(h=>({...h,city:c}))).slice(0,4);
    if(hls.length){
      cards.innerHTML=hls.map((h,i)=>{
        const nm=zh?h.zh:h.en,ds=zh?h.descZh:h.descEn;
        const pOrig=h.price?`US$${h.price}`:'';
        const pr=h.price?`<span class="num" data-usd-orig="${pOrig}">${esc(curMoneyStr(h.price))}<small>${zh?'/ 人':'per person'}</small></span>`:`<span class="num">${zh?'免费':'Free'}<small>${zh?'免门票':'No ticket'}</small></span>`;
        return `<article class="card b06-card" data-live-card="${i}"><div class="ph"><img src="img/${h.img}" alt=""></div><h4>${esc(nm)}</h4><p>${esc(ds)}</p><div class="card-foot">${pr}<button type="button" class="btn btn--s ${h.price?'btn--brand-soft':'btn--line'}" data-live-book="${i}">${h.price?(zh?'立即预订':'Book now'):(zh?'查看详情':'View details')}</button></div></article>`;
      }).join('');
      const openLiveSingle=(i)=>{
        const h=hls[i];if(!h)return;
        const nm=zh?h.zh:h.en,ds=zh?h.descZh:h.descEn;
        const payload={id:`live-single-${i}-${h.img}`,title:nm,desc:ds,city:baseCity,img:`img/${h.img}`,price:h.price||28,supName:supSpecs[0].name,supData:primarySupData};
        if(window.DVB06&&DVB06.openSingle)DVB06.openSingle(payload.id,payload);
      };
      $$('[data-live-card]',cards).forEach(card=>{
        card.onclick=e=>{if(!e.target.closest('button'))openLiveSingle(+card.dataset.liveCard)};
      });
      $$('[data-live-book]',cards).forEach(b=>b.onclick=e=>{
        e.stopPropagation();
        openLiveSingle(+b.dataset.liveBook);
      });
    }else{
      cards.innerHTML=`<div class="pkg-empty">${ic('i-info')}<span>${zh?`当前「${dest}」暂无直订附加项，可直接向下方认证服务商发起定制询价。`:`No direct add-ons listed for ${dest} yet — request custom quotes from local suppliers below.`}</span></div>`;
    }
    const tabProd=$('.tab[data-to="s-products"] sup');
    if(tabProd)tabProd.textContent=String(hls.length+(primary&&purpose==='leisure'&&!isBigGrp?1:0));
  }

  const supsOl=$('#s-sups .sups, #s-sups .b07-sups');
  if(supsOl){
    supsOl.className='sups b07-sups';
    supsOl.innerHTML=supSpecs.map((s,idx)=>`
      <li class="b07-sup" data-live-sup="${idx}" data-sup="${s.k}">
        <div class="b07-sup-head">
          <div class="b07-sup-av"><img src="${s.avatar}" alt="${esc(s.name)}"></div>
          <div class="b07-sup-id">
            <div class="b07-sup-h">
              <h4>${esc(s.name)}</h4>
              ${ic('i-verified','ic ic-16 is-ok')}
            </div>
            <p class="b07-sup-sub">${zh?'DVGO 已核验经营资质 · ':'Licence verified by DVGO · '}${esc(s.base)}</p>
          </div>
          <div class="b07-sup-acts">
            <button type="button" class="btn btn--s btn--line" data-live-sup-open="${idx}">${zh?'企业档案':'Profile'}</button>
            <button type="button" class="btn btn--s btn--brand-soft" data-quote="${s.k}">${zh?'向这家询价':'Request quote'}</button>
          </div>
        </div>
        <div class="b07-sup-mid">
          <p class="b07-sup-desc">${esc(s.why)}</p>
          <ul class="b07-sup-fits">${s.fits.map(f=>`<li${/待确认|TBD/.test(f)?' class="is-todo"':''}>${ic(/待确认|TBD/.test(f)?'i-ask':'i-check','ic ic-14'+(/待确认|TBD/.test(f)?'':' is-ok'))}<span>${esc(f)}</span></li>`).join('')}</ul>
        </div>
        <div class="b07-sup-foot">
          <div class="b07-sup-foot-bar">
            <span>${zh?'北京时间 (UTC+8) · 站内中英互译':'Beijing Time (UTC+8) · In-app EN/ZH translation'}</span>
            <span>${zh?'点击查看营业执照与经营资质':'View licence & qualification profile'}</span>
          </div>
        </div>
      </li>`).join('');
    const openLiveSup=(idx)=>{
      const s=supSpecs[idx];if(!s)return;
      const payload={id:`live-sup-${s.k}`,name:s.name,avatar:s.avatar,city:baseCity,role:s.base,desc:s.why,services:idx===0?liveSupServices:[]};
      if(window.DVB06&&DVB06.openSupplier)DVB06.openSupplier(payload.id,payload);
    };
    $$('[data-live-sup]',supsOl).forEach(li=>{
      li.onclick=e=>{if(!e.target.closest('button, a'))openLiveSup(+li.dataset.liveSup)};
    });
    $$('[data-live-sup-open]',supsOl).forEach(b=>b.onclick=e=>{e.stopPropagation();openLiveSup(+b.dataset.liveSupOpen)});
    $$('[data-quote]',supsOl).forEach(b=>b.onclick=e=>{e.stopPropagation();if(window.DVTRIP)DVTRIP.requestQuotes([b.dataset.quote],b)});
    const tabSup=$('.tab[data-to="s-sups"] sup');if(tabSup)tabSup.textContent=String(supSpecs.length);
  }
}

/* ───────── 6. 同步初始化任意 #tid= 非婺源实时行程（零 180ms 闪屏） ───────── */
function hydrateLiveTrip(){
  if(!TID||TID==='wuyuan'||B03||B04||INTENT_PARAM||STAGE||!window.DVStore)return;
  let rec=DVStore.getTrip(TID);
  if(!rec)return;
  const isGen=H.get('gen')==='1';
  const zh=useZh(rec.prompt||rec.name);
  LIVE_CTX={mode:'live',tid:TID,rec};
  window.DVB03_ACTIVE_TRIP=rec;
  hideNoise();

  let _inRenderLive=false;
  const renderAllLive=(skipCurSync=false)=>{
    if(_inRenderLive)return;
    _inRenderLive=true;
    try{
    const startD=DV.toDate(rec.start);
    const daysNum=Math.max(1,rec.days||3);
    const span=Math.max(0,daysNum-1);
    const rng=DV.range(startD,span);
    const endD=DV.addDays(startD,span);
    const zhRange=`${startD.getMonth()+1}月${startD.getDate()}–${endD.getMonth()===startD.getMonth()?endD.getDate():`${endD.getMonth()+1}月${endD.getDate()}`}日`;
    const dispRng=zh?zhRange:rng;
    const isGrp=!!(rec.isBigGroup||(rec.pax!=null&&rec.pax>=7));
    const unitStay=rec.unitStay||118;

    if(window.DVTRIP&&DVTRIP.S){
      DVTRIP.S.name=rec.name;
      DVTRIP.S.start=startD;
      DVTRIP.S.days=daysNum;
      DVTRIP.S.pax=rec.pax==null?1:rec.pax;
    }
    document.title=`DVGO · ${rec.name}`;
    $$('.chat-head h2,.mtop h2,.hero h1').forEach(el=>el.textContent=rec.name);
    if($('#segplace'))$('#segplace').textContent=rec.dest||rec.name;
    if($('#segdates')){$('#segdates').textContent=dispRng;$('#segdates').classList.remove('ph0')}
    if($('#segbudget')){
      const activeC=window.DVStore?DVStore.getCurrency():'USD';
      const bAmt=rec.budgetCap?((rec.budgetCur||'USD')===activeC?`${rec.budgetCur==='CNY'?'CNY ':'US$'}${Math.round(rec.budgetCap).toLocaleString('en-US')}`:curMoneyStr(rec.budgetCur==='CNY'?Math.round(rec.budgetCap/7.2):rec.budgetCap)):'';
      $('#segbudget').textContent=bAmt?`${zh?'目标':'Target'} ${bAmt}`:(zh?'预算':'Budget');
      $('#segbudget').classList.toggle('ph0',!rec.budgetCap);
    }
    if($('.hero-lead')&&rec.lead)$('.hero-lead').textContent=rec.lead;
    if($('#herofacts')&&rec.facts)$('#herofacts').textContent=rec.facts;
    if($('#it-trav-dates'))$('#it-trav-dates').textContent=zh?`${zhRange} · ${daysNum} 天 ${Math.max(1,daysNum-1)} 晚`:`${rng}, ${startD.getFullYear()} · ${daysNum} days ${Math.max(1,daysNum-1)} nights`;
    if($('#it-city-dates'))$('#it-city-dates').textContent=zh?`${zhRange} · ${Math.max(1,daysNum-1)} 晚`:`${rng} · ${Math.max(1,daysNum-1)} nights`;
    const ch3=$('.city-head-top h3');if(ch3)ch3.textContent=rec.dest||rec.name;
    const dgl=$('.day-grp-lbl');if(dgl)dgl.textContent=rec.dest||rec.name;
    const secDaysSub=$('#s-days .sec-head .sub');if(secDaysSub)secDaysSub.textContent=zh?`${daysNum} 天 · 北京时间`:`${daysNum} days · Beijing Time`;
    const imgs=rec.imgs||[rec.img||'pool-hongcun-grey.jpg','pool-tea-village.jpg','pool-terrace-sunset.jpg'];
    $$('.strip img').forEach((im,i)=>{if(imgs[i%imgs.length]){im.src=`img/${imgs[i%imgs.length]}`;im.alt=''}});

    // 7+ 大团横幅（去掉了旧版两轴系统分类胶囊，保留大团真实业务引导）
    $('#live-grpbar')?.remove();
    if(isGrp){
      $('#s-top')?.insertAdjacentHTML('afterbegin',`<div class="b03-bar" id="live-grpbar"><div class="b03-bar-l is-info">${ic('i-user','ic ic-18')}<span><strong>${zh?`7 人及以上切换大团模式（${rec.pax} 人）`:`7+ travellers switch to group quote mode (${rec.pax} guests)`}</strong>${zh?' · 已隐藏散客单品累加总价，已匹配具备大巴资质的认证服务商。':' · Retail single-item totals hidden; matched coach-capable verified suppliers.'}</span></div><button type="button" class="btn btn--m btn--brand-soft" id="live-grp-q">${zh?'发起大团定制询价':'Request group quotes'}</button></div>`);
      $('#live-grp-q')?.addEventListener('click',e=>{if(window.DVTRIP)DVTRIP.requestQuotes(['wh','jh'],e.currentTarget)});
    }

    // 预算 3 态严格对齐 B09 v2.1（缺人数底栏保留发起询价 / ≥7大团不出散客总价 / 1–6 标准含早扣 20% 与同源房间数）
    const totalEl=$('#total'),total2El=$('#total2');
    const expSet=(window.DVB09&&DVB09.getState&&DVB09.getState().expandedRows)||new Set();
    const isBizLive=['biz','expo','bleisure'].includes(rec.purpose);
    const liveNights=Math.max(0,daysNum-1);
    const liveAdults=rec.pax==null?0:Math.max(1,+(rec.adults||rec.pax||1));
    const liveDefRooms=(rec.pax==null||isGrp||liveNights<=0)?0:Math.max(1,Math.min(Math.min(rec.pax,6),isBizLive?liveAdults:Math.ceil(liveAdults/2)));
    const liveRooms=(rec.pax==null||isGrp||liveNights<=0)?0:(+rec.rooms>0?Math.max(1,Math.min(Math.min(rec.pax,6),+rec.rooms)):liveDefRooms);
    const footEl=$('#budget-meta');

    if(rec.pax==null){
      if($('#segpax')){$('#segpax').textContent=zh?'人数':'Travellers';$('#segpax').classList.add('ph0')}
      if($('#it-trav-count'))$('#it-trav-count').textContent=zh?'人数待确认':'Travellers to confirm';
      if(totalEl){totalEl.classList.add('is-text-mode');totalEl.textContent=zh?'补充人数后显示总价':'Add travellers to see total';delete totalEl.dataset.usdOrig}
      if(total2El){
        total2El.classList.add('is-text-mode');
        total2El.innerHTML=`<button type="button" class="b09-nopax-link" id="b09-open-pax">${zh?'补充人数后显示总价':'Add travellers to see total'}</button>`;
        delete total2El.dataset.usdOrig;
        $('#b09-open-pax',total2El)?.addEventListener('click',e=>{
          const tr=e.currentTarget;
          if(window.DVTRIP&&DVTRIP.scrollAnchorAndOpen&&DVTRIP.openPax)DVTRIP.scrollAnchorAndOpen($('#segpax'),tr,DVTRIP.openPax);
          else $('#segpax')?.click();
        });
      }
      if($('#bsub'))$('#bsub').textContent=zh?'各单项参考单价见预算区 · 询价免费':'See unit rates in Budget · quotes are free';
      if($('#budgethead'))$('#budgethead').textContent=zh?'人数待确认':'Travellers to confirm';
      if($('#budgetsub')){$('#budgetsub').textContent=zh?'不同计价单位不直接相加，先参考下方单价':'Different pricing units aren’t summed—see unit rates below';delete $('#budgetsub').dataset.origSub}
      if($('#bar')){$('#bar').innerHTML='';$('#bar').hidden=true}
      const sampleStop=(rec.daysData||[]).flatMap(d=>d.stops||[]).find(s=>s.kind!=='hotel'&&s.price>0);
      const stayStop0=(rec.daysData||[]).flatMap(d=>d.stops||[]).find(s=>s.kind==='hotel');
      const liveRowsEl=$('#rows');
      if(liveRowsEl){
        liveRowsEl.hidden=false;
        liveRowsEl.classList.add('b09-rows');
        const npRows=[];
        if(liveNights>0){
          npRows.push({k:'stay',listed:true,name:zh?'住宿':'Stays',note:zh?`${liveNights} 晚 · 参考单价`:`${liveNights} nights · unit rate`,val:`${curMoneyStr(unitStay)} ${zh?'/ 间·晚':'/ room·night'}`,orig:`US$${unitStay}`,
            lines:[{left:`<strong>${esc((stayStop0&&stayStop0.title)||(zh?'精选住宿':'Selected stay'))}</strong>`,formula:zh?`${liveNights} 晚 · 补齐人数后按配房汇总`:`${liveNights} nights · totalled after travellers confirmed`,right:`${curMoneyStr(unitStay)} ${zh?'/ 间·晚':'/ room·night'}`,orig:`US$${unitStay}`}]});
        }
        if(sampleStop){
          npRows.push({k:'tix',listed:true,name:zh?'门票和体验':'Tickets & activities',note:zh?'1 项可订':'1 bookable',val:`${curMoneyStr(sampleStop.price)} ${zh?'/ 人':'/ person'}`,orig:`US$${sampleStop.price}`,
            lines:[{left:`<strong>${esc(sampleStop.title)}</strong>`,formula:zh?`${curMoneyStr(sampleStop.price)} / 人`:`${curMoneyStr(sampleStop.price)} / person`,right:`${curMoneyStr(sampleStop.price)} ${zh?'/ 人':'/ person'}`,orig:`US$${sampleStop.price}`}]});
        }
        liveRowsEl.innerHTML=npRows.map(r=>{
          const open=expSet.has(r.k);
          return `<li class="b09-row-item" data-k="${r.k}"><button type="button" class="b09-row-btn" data-b09-row="${r.k}" aria-expanded="${open}" aria-controls="b09-det-${r.k}"><span class="b09-dot${r.listed?'':' is-est'}" aria-hidden="true"></span><span class="b09-row-main"><span class="b09-row-name">${esc(r.name)}</span><span class="b09-row-note num">${esc(r.note)}</span></span><span class="b09-row-val num">${esc(r.val)}</span>${ic('i-down','ic b09-row-chev')}</button><div class="b09-row-detail" id="b09-det-${r.k}"${open?'':' hidden'}>${r.lines.map(l=>`<div class="b09-det-line"><div class="b09-det-left">${l.left}<span class="b09-det-formula num">${esc(l.formula)}</span></div><span class="b09-det-right num">${esc(l.right)}</span></div>`).join('')}</div></li>`;
        }).join('');
      }
      if(footEl){footEl.className='budget-meta b09-foot';footEl.innerHTML=`<span>${zh?'在架项按标价算，未上架项查公开参考价（查无则不计），餐饮打车现场自理；自定义安排未计入。':'Listed items use live prices; uncatalogued stops use public reference rates when found; meals and rides are estimated on-ground; custom stops aren’t priced.'}</span>`}
      if($('#acts'))$('#acts').innerHTML=`<button type="button" class="btn btn--l btn--brand" id="cta" data-b09-act="request">${zh?'发起询价':'Request quotes'}</button>`;
    }else if(isGrp){
      if($('#segpax')){$('#segpax').textContent=zh?`${rec.pax} 人`:DV.paxText(rec.pax);$('#segpax').classList.remove('ph0')}
      if($('#it-trav-count'))$('#it-trav-count').textContent=zh?`${rec.pax} 人`:DV.paxText(rec.pax);
      if(totalEl){totalEl.classList.add('is-text-mode');totalEl.textContent=zh?'大团需定制报价':'Custom group quote';delete totalEl.dataset.usdOrig}
      if(total2El){total2El.classList.add('is-text-mode');total2El.textContent=zh?'大团需定制报价':'Custom group quote';delete total2El.dataset.usdOrig}
      if($('#bsub'))$('#bsub').textContent=zh?`${rec.pax} 人大团 · 定制报价`:`Group of ${rec.pax} · custom quote`;
      if($('#budgethead'))$('#budgethead').textContent=zh?`${rec.pax} 人大团`:`Group of ${rec.pax}`;
      if($('#budgetsub')){$('#budgetsub').textContent=zh?'7 人及以上享大巴与团队协议价，散客单价不适用':'Groups of 7+ use bus and contract rates rather than retail totals';delete $('#budgetsub').dataset.origSub}
      if($('#bar')){$('#bar').innerHTML='';$('#bar').hidden=true}
      if($('#rows')){$('#rows').innerHTML='';$('#rows').hidden=true}
      if(footEl)footEl.innerHTML='';
      if($('#acts'))$('#acts').innerHTML=`<button type="button" class="btn btn--l btn--brand" id="cta" data-b09-act="request">${zh?'发起大团询价':'Request group quotes'}</button>`;
    }else{
      const rooms=liveRooms,nightsCnt=liveNights;
      const allStops=(rec.daysData||[]).flatMap((dd,di)=>(dd.stops||[]).map(s=>({...s,day:di+1})));
      const hotelStop=allStops.find(s=>s.kind==='hotel');
      const hotelName=(hotelStop&&hotelStop.title)||(zh?`${rec.dest||'当地'}精选酒店`:`${rec.dest||'Local'} selected stay`);
      const actStops=allStops.filter(s=>s.kind!=='hotel'&&s.kind!=='dining'&&s.kind!=='food');
      const pricedActs=actStops.filter(s=>+s.price>0);
      const stayTot=nightsCnt>0?unitStay*rooms*nightsCnt:0;
      const actTot=pricedActs.length?pricedActs.reduce((s,x)=>s+Math.max(1,Math.round(+x.price))*rec.pax,0):Math.round(28*daysNum*rec.pax);
      // 含早自 Day 2 起扣 20%（先汇总再 ±15%，保底 >=1）
      const bfastDays=nightsCnt>0?Math.min(nightsCnt,Math.max(0,daysNum-1)):0;
      const mealBase=18;
      const mealMid=Math.round(((daysNum-bfastDays)*mealBase+bfastDays*Math.round(mealBase*0.8))*rec.pax);
      const foodLo=Math.max(1,Math.round(mealMid*0.85)),foodHi=Math.max(foodLo,Math.round(mealMid*1.15));
      const locMid=Math.round(20*daysNum),locLo=Math.max(1,Math.round(locMid*0.85)),locHi=Math.max(locLo,Math.round(locMid*1.15));
      const grandLo=stayTot+actTot+foodLo+locLo,grandHi=stayTot+actTot+foodHi+locHi;
      const estStr=curRangeStr(grandLo,grandHi);
      if($('#segpax')){$('#segpax').textContent=zh?`${rec.pax} 人`:DV.paxText(rec.pax);$('#segpax').classList.remove('ph0')}
      if($('#it-trav-count'))$('#it-trav-count').textContent=zh?`${rec.pax} 人`:DV.paxText(rec.pax);
      if(totalEl){totalEl.classList.remove('is-text-mode');totalEl.textContent=estStr;tagUsdOrig(totalEl,`US$${grandLo}–${grandHi}`)}
      if(total2El){total2El.classList.remove('is-text-mode');total2El.textContent=estStr;tagUsdOrig(total2El,`US$${grandLo}–${grandHi}`)}
      const capUsd=rec.budgetCap>0?((rec.budgetCur||'USD')==='CNY'?Math.round(rec.budgetCap/7.2):Math.round(rec.budgetCap)):0;
      let overTxt='';
      if(capUsd>0&&grandHi-capUsd>=1){
        const loD=grandLo-capUsd,hiD=grandHi-capUsd;
        overTxt=loD>=1
          ?(zh?`超出目标约 ${loD===hiD?curMoneyStr(loD):curRangeStr(loD,hiD)}`:`About ${loD===hiD?curMoneyStr(loD):curRangeStr(loD,hiD)} over target`)
          :(zh?`高估时略超目标约 ${curMoneyStr(hiD)}`:`Up to ${curMoneyStr(hiD)} over target`);
      }
      const noTransTxt=zh?'不含往返大交通':'Excludes arrival & departure transport';
      const headLbl=nightsCnt===0
        ?(zh?`${rec.pax} 人一日游参考`:`Day-trip estimate for ${rec.pax}`)
        :(isBizLive?(zh?`${rec.pax} 人整趟参考 · 商务`:`Business trip estimate for ${rec.pax}`):(zh?`${rec.pax} 人整趟参考`:`Trip estimate for ${rec.pax}`));
      if($('#bsub'))$('#bsub').innerHTML=`${esc(headLbl)}${overTxt?` · ${esc(overTxt)}`:''}<span class="x"> · ${esc(noTransTxt)}</span>`;
      if($('#budgethead'))$('#budgethead').textContent=headLbl;
      if($('#budgetsub')){$('#budgetsub').textContent=overTxt?`${overTxt} · ${noTransTxt}`:noTransTxt;delete $('#budgetsub').dataset.origSub}
      const listedSum=stayTot+actTot,estSum=Math.round((foodLo+foodHi+locLo+locHi)/2);
      if($('#bar')){$('#bar').hidden=false;$('#bar').setAttribute('aria-hidden','true');$('#bar').className='bar b09-bar';$('#bar').innerHTML=`<i style="flex:${Math.max(10,listedSum)}"></i><i class="is-est" style="flex:${Math.max(10,estSum)}"></i>`}
      const actLines=pricedActs.length
        ? pricedActs.map(s=>{
            const lineTot=Math.max(1,Math.round(+s.price))*rec.pax;
            return {left:`<strong>${esc(s.title)}</strong>`,formula:zh?`第 ${s.day} 天 · ${curMoneyStr(+s.price)} × ${rec.pax} 人`:`Day ${s.day} · ${curMoneyStr(+s.price)} × ${rec.pax}`,right:curMoneyStr(lineTot),orig:`US$${lineTot}`};
          })
        : [{left:`<strong>${zh?'行程核心景点与体验':'Itinerary tickets & activities'}</strong>`,formula:zh?`${daysNum} 天 × ${rec.pax} 人参考`:`${daysNum} days × ${rec.pax} travellers`,right:curMoneyStr(actTot),orig:`US$${actTot}`}];
      const liveRows=[];
      if(nightsCnt>0){
        liveRows.push({k:'stay',listed:true,name:zh?'住宿':'Stays',note:zh?`${nightsCnt} 晚 · ${rooms} 间`:`${nightsCnt} ${nightsCnt===1?'night':'nights'} · ${rooms} ${rooms===1?'room':'rooms'}`,val:curMoneyStr(stayTot),orig:`US$${stayTot}`,
          lines:[{left:`<strong>${esc(hotelName)}</strong>`,formula:zh?`${curMoneyStr(unitStay)} × ${nightsCnt} 晚 × ${rooms} 间`:`${curMoneyStr(unitStay)} × ${nightsCnt} ${nightsCnt===1?'night':'nights'} × ${rooms} ${rooms===1?'room':'rooms'}`,right:curMoneyStr(stayTot),orig:`US$${stayTot}`}]});
      }
      liveRows.push(
        {k:'tix',listed:true,name:zh?'门票和体验':'Tickets & activities',note:zh?`${Math.max(1,pricedActs.length||actStops.length)} 项`:`${Math.max(1,pricedActs.length||actStops.length)} items`,val:curMoneyStr(actTot),orig:`US$${actTot}`,lines:actLines},
        {k:'food',listed:false,name:zh?'餐饮':'Meals',note:zh?'现场自理估算':'Estimated on-ground',val:curRangeStr(foodLo,foodHi),orig:`US$${foodLo}–${foodHi}`,
          lines:[{left:`<strong>${zh?`当地餐饮（${daysNum} 天）`:`Local meals (${daysNum} days)`}</strong>`,formula:bfastDays>0?(zh?`${curMoneyStr(mealBase)} / 人·天 · 含早酒店 ${bfastDays} 早扣减 20% · 浮动 ±15%`:`${curMoneyStr(mealBase)} / person·day · −20% on ${bfastDays} mornings with breakfast · ±15%`):(zh?`${curMoneyStr(mealBase)} / 人·天 × ${rec.pax} 人 · 浮动 ±15%`:`${curMoneyStr(mealBase)} / person·day × ${rec.pax} · ±15%`),right:curRangeStr(foodLo,foodHi),orig:`US$${foodLo}–${foodHi}`,muted:true}]},
        {k:'local',listed:false,name:zh?'当地交通':'Local transport',note:zh?'现场自理估算':'Estimated on-ground',val:curRangeStr(locLo,locHi),orig:`US$${locLo}–${locHi}`,
          lines:[{left:`<strong>${zh?'当地打车与短途交通':'Local rides & short transfers'}</strong>`,formula:zh?`第 1–${daysNum} 天 · ${curMoneyStr(20)} / 天 × ${daysNum} 天（±15%）`:`Days 1–${daysNum} · ${curMoneyStr(20)} / day × ${daysNum} days (±15%)`,right:curRangeStr(locLo,locHi),orig:`US$${locLo}–${locHi}`,muted:true}]}
      );
      const liveRowsEl=$('#rows');
      if(liveRowsEl){
        liveRowsEl.hidden=false;
        liveRowsEl.classList.add('b09-rows');
        liveRowsEl.innerHTML=liveRows.map(r=>{
          const open=expSet.has(r.k);
          return `<li class="b09-row-item" data-k="${r.k}"><button type="button" class="b09-row-btn" data-b09-row="${r.k}" aria-expanded="${open}" aria-controls="b09-det-${r.k}"><span class="b09-dot${r.listed?'':' is-est'}" aria-hidden="true"></span><span class="b09-row-main"><span class="b09-row-name">${esc(r.name)}</span><span class="b09-row-note num">${esc(r.note)}</span></span><span class="b09-row-val num${r.listed?'':' is-est'}" data-usd-orig="${esc(r.orig)}">${esc(r.val)}</span>${ic('i-down','ic b09-row-chev')}</button><div class="b09-row-detail" id="b09-det-${r.k}"${open?'':' hidden'}>${r.lines.map(l=>`<div class="b09-det-line"><div class="b09-det-left">${l.left}<span class="b09-det-formula num">${esc(l.formula)}</span></div><span class="b09-det-right num${l.muted?' is-muted':''}" data-usd-orig="${esc(l.orig)}">${esc(l.right)}</span></div>`).join('')}</div></li>`;
        }).join('');
      }
      if(footEl){footEl.className='budget-meta b09-foot';footEl.innerHTML=`<span>${zh?'在架项按标价算，未上架项查公开参考价（查无则不计），餐饮打车现场自理；自定义安排未计入。':'Listed items use live prices; uncatalogued stops use public reference rates when found; meals and rides are estimated on-ground; custom stops aren’t priced.'}</span>`}
      if($('#acts'))$('#acts').innerHTML=`<button type="button" class="btn btn--l btn--brand" id="cta" data-b09-act="request">${zh?'发起询价':'Request quotes'}</button>`;
    }

    // 重建日期标签条 & 每日卡片 + 重新绑定 [data-openmap] 和 .day 地图同步
    if(Array.isArray(rec.daysData)&&rec.daysData.length&&window.DVTRIP&&DVTRIP.renderStopCard){
      const WD_ARR=zh?['周日','周一','周二','周三','周四','周五','周六']:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
      const daysBar=$('.day-strip .days');
      const stack=$('#daypanels-stack');
      if(daysBar){
        daysBar.innerHTML=rec.daysData.map((dd,idx)=>{
          const dt=DV.addDays(startD,idx);
          return `<button class="day${idx===0?' is-on':''}" role="tab" data-day="${idx+1}" aria-selected="${idx===0}"><span class="wk">${WD_ARR[dt.getDay()]}</span><span class="dt">${dt.getDate()}</span><span class="dbar"></span><i class="upd"></i></button>`;
        }).join('');
        $$('.day',daysBar).forEach(d=>d.onclick=()=>{
          if(window.DVTRIP)DVTRIP.showDay(d.dataset.day,true);
          d.classList.remove('has-upd');
          if(window.DVPRD59_REFRESH_MAP)window.DVPRD59_REFRESH_MAP();
        });
      }
      if($('#it-rail-day'))$('#it-rail-day').textContent=String(startD.getDate());
      if($('#it-rail-wk'))$('#it-rail-wk').textContent=WD_ARR[startD.getDay()];
      if(stack){
        stack.innerHTML=rec.daysData.map((dd,idx)=>{
          const dt=DV.addDays(startD,idx);
          const dtLbl=zh?`${dt.getMonth()+1}月${dt.getDate()}日 ${WD_ARR[dt.getDay()]}`:`${WD_ARR[dt.getDay()]}, ${DV.md(dt)}`;
          const dayBadge=(rec.purpose==='expo'||rec.purpose==='bleisure')
            ?(dd.isBiz?`<span class="b03-day-type is-biz">${zh?(rec.purpose==='expo'?'参展日':'商务日'):(rec.purpose==='expo'?'Expo day':'Business day')}</span>`:`<span class="b03-day-type">${zh?'休闲日':'Leisure day'}</span>`)
            :'';
          const stopsHtml=(dd.stops||[]).map((st,si)=>{
            const isHotel=st.kind==='hotel',isMove=st.kind==='move';
            const hNights=st.nights||Math.max(1,daysNum-1);
            const hTot=(isHotel&&rec.pax!=null&&!isGrp&&liveRooms>0)?Math.round((+st.price||unitStay)*hNights*liveRooms):st.price;
            const prVal=st.price===0?(zh?'免费':'Free'):(hTot?curMoneyStr(hTot):'');
            return DVTRIP.renderStopCard({
              id:st.id||`lt-${idx}-${si}`,
              ic:st.ic||(isHotel?'bed':isMove?'car':'pin'),
              name:st.title,desc:st.sub,time:st.time,img:st.img||'',
              hotel:isHotel,move:isMove,nights:hNights,
              pax:rec.pax!=null?rec.pax:1,
              rooms:liveRooms>0?liveRooms:undefined,
              hotelBadge:isHotel?(liveRooms>0?(zh?`${hNights} 晚 · ${liveRooms} 间`:`${hNights} ${hNights===1?'night':'nights'} · ${liveRooms} ${liveRooms===1?'room':'rooms'}`):(zh?`${hNights} 晚`:`${hNights} ${hNights===1?'night':'nights'}`)):'',
              hotelDates:isHotel?`${dispRng} · ${hNights}${zh?' 晚':' nights'}`:'',
              hotelRoom:isHotel?st.sub:'',
              hotelPolicy:isHotel?(zh?'入住前 3 天免费取消':'Free cancellation 3 days before check-in'):'',
              price:prVal,
              priceUnit:isHotel?((rec.pax!=null&&!isGrp&&liveRooms>0)?(zh?`${hNights} 晚总价`:`${hNights} ${hNights===1?'night':'nights'} total`):(zh?'/ 间·晚':'/ room·night')):(st.price===0?(zh?'免门票':'No ticket'):(zh?'参考单价':'Est. / person')),
              isFree:st.price===0,kindLabel:st.tag||''
            });
          }).join('');
          return `<article class="daypanel" id="day-${idx+1}" data-panel="${idx+1}"><div class="day-card-body"><div class="day-section-head"><div class="daysum"><b>${esc(dd.title)}${dayBadge}</b><div class="day-meta-pills num"><span class="day-meta-pill">${ic('i-clock','ic ic-16')}<span class="day-date-txt">${esc(dtLbl)}</span></span><span class="day-stop-count"></span></div></div></div><ol class="stops">${stopsHtml}</ol><button type="button" class="addstop">${ic('i-plus','ic ic-16')}${zh?'向这一天添加':'Add to this day'}</button></div></article>`;
        }).join('');
        rec.daysData.forEach((dd,idx)=>{
          if(DVTRIP.syncDayCount)DVTRIP.syncDayCount(idx+1);
          (dd.stops||[]).forEach((st,si)=>{
            if(st.price>0){
              const node=$(`#day-${idx+1} .stop[data-id="${st.id||`lt-${idx}-${si}`}"] .end strong`);
              if(node)tagUsdOrig(node,`US$${st.price}`);
            }
          });
        });
        $$('.addstop',stack).forEach(b=>b.onclick=()=>{
          const dNum=+(b.closest('.daypanel')?.dataset.panel||1);
          if(window.DVB04&&DVB04.openAddDrawer)DVB04.openAddDrawer(dNum,'items');
        });
      }
    }
    syncLiveContextSections({dest:rec.dest||rec.name,cities:getCityList(rec.cityKeys),purpose:rec.purpose||'leisure',pax:rec.pax,days:daysNum,zh,img:rec.img,noGuide:!!rec.noGuide});
    if(!skipCurSync&&window.DVB03&&DVB03.syncCurrency)DVB03.syncCurrency();
    }finally{_inRenderLive=false}
  };

  window.DVB03_SYNC_LIVE=patch=>{
    const hasKeys=patch&&Object.keys(patch).length>0;
    if(hasKeys){
      rec=DVStore.updateTrip(TID,patch)||{...rec,...patch};
      LIVE_CTX.rec=rec;
      window.DVB03_ACTIVE_TRIP=rec;
    }
    renderAllLive(!hasKeys);
  };

  window.DVB03_PREVIEW_ESTIMATE=(ov={})=>{
    const a=Math.max(0,Math.round(+(ov.adults!=null?ov.adults:(rec.adults||rec.pax||0))));
    const c=Math.max(0,Math.round(+(ov.children!=null?ov.children:(rec.children||0))));
    const tot=a+c;
    const daysNum=Math.max(1,rec.days||3),nightsCnt=Math.max(0,daysNum-1);
    if(a<1)return {totalText:'Add travellers to calculate',subText:''};
    if(tot>=7)return {totalText:'Custom group quote',subText:''};
    const isBizLive=['biz','expo','bleisure'].includes(rec.purpose);
    const defR=nightsCnt>0?Math.max(1,Math.min(Math.min(tot,6),isBizLive?a:Math.ceil(a/2))):0;
    const rooms=nightsCnt>0?Math.max(1,Math.min(Math.min(tot,6),+(ov.rooms||defR))):0;
    const unitStay=rec.unitStay||118;
    const allStops=(rec.daysData||[]).flatMap((dd,di)=>(dd.stops||[]).map(s=>({...s,day:di+1})));
    const actStops=allStops.filter(s=>s.kind!=='hotel'&&s.kind!=='dining'&&s.kind!=='food');
    const pricedActs=actStops.filter(s=>+s.price>0);
    const stayTot=nightsCnt>0?unitStay*rooms*nightsCnt:0;
    const actTot=pricedActs.length?pricedActs.reduce((s,x)=>s+Math.max(1,Math.round(+x.price))*tot,0):Math.round(28*daysNum*tot);
    const bfastDays=nightsCnt>0?Math.min(nightsCnt,Math.max(0,daysNum-1)):0;
    const mealBase=18;
    const mealMid=Math.round(((daysNum-bfastDays)*mealBase+bfastDays*Math.round(mealBase*0.8))*tot);
    const foodLo=Math.max(1,Math.round(mealMid*0.85)),foodHi=Math.max(foodLo,Math.round(mealMid*1.15));
    const locMid=Math.round(20*daysNum),locLo=Math.max(1,Math.round(locMid*0.85)),locHi=Math.max(locLo,Math.round(locMid*1.15));
    const grandLo=stayTot+actTot+foodLo+locLo,grandHi=stayTot+actTot+foodHi+locHi;
    return {totalText:curRangeStr(grandLo,grandHi),subText:'Excludes arrival & departure transport'};
  };

  window.DVB03_SYNC_DATE_RANGE=(newStartDate,newDays)=>{
    const prev={start:rec.start,days:rec.days,name:rec.name,facts:rec.facts,budgetLo:rec.budgetLo,budgetHi:rec.budgetHi,daysData:JSON.parse(JSON.stringify(rec.daysData||[]))};
    const nextStart=DV.toISO(newStartDate);
    const dCnt=Math.max(1,Math.min(14,+newDays||rec.days||3));
    const curArr=Array.isArray(rec.daysData)?rec.daysData.map(x=>JSON.parse(JSON.stringify(x))):[];
    const destName=rec.dest||rec.name||'Destination';
    while(curArr.length<dCnt){
      const n=curArr.length+1;
      curArr.push({
        title:`Day ${n} · ${destName} free exploration`,
        isBiz:false,
        stops:[
          {id:`ext-${n}-1`,time:'10:00 AM – 12:00 PM',title:`Flexible morning in ${destName}`,sub:'Open slot — add stops or ask AI to fill this day',price:0,kind:'move',ic:'walk',tag:'Flexible'}
        ]
      });
    }
    if(curArr.length>dCnt)curArr.length=dCnt;
    const nights=Math.max(0,dCnt-1);
    const nextName=/^\d+\s+days?\s+in\s+/i.test(rec.name||'')
      ?rec.name.replace(/^\d+\s+days?/i,`${dCnt} ${dCnt===1?'day':'days'}`)
      :(/^\D*\d+\s*[日天]/.test(rec.name||'')?rec.name.replace(/\d+(?=\s*[日天])/,String(dCnt)):rec.name);
    const patch={start:nextStart,days:dCnt,name:nextName,daysData:curArr};
    if(rec.pax!=null&&!rec.isBigGroup&&rec.pax<7){
      const calc=DVIntent.calcBudgetForPax(dCnt,rec.pax,rec.unitStay||118);
      patch.budgetLo=calc.budgetLo;patch.budgetHi=calc.budgetHi;
    }
    if(rec.facts){
      patch.facts=rec.facts.replace(/\d+\s*nights?/i,nights?`${nights} ${nights===1?'night':'nights'}`:'day trip');
    }
    window.DVB03_SYNC_LIVE(patch);
    const rngStr=DV.range(newStartDate,Math.max(0,dCnt-1));
    if(window.DVTRIP){
      DVTRIP.toast(`Dates changed to ${rngStr} (${dCnt} ${dCnt===1?'day':'days'})`,{
        undo:()=>{window.DVB03_SYNC_LIVE(prev);DVTRIP.toast('Original dates restored')}
      });
    }
  };

  window.DVB03_ON_PAX=(newPax,fromChat,detail)=>{
    const n=Math.max(1,Math.min(200,+newPax||1));
    const isGrp=n>=7;
    const isBiz=['biz','expo','bleisure'].includes(rec.purpose);
    const adults=detail&&detail.adults!=null?Math.max(1,+detail.adults):n;
    const children=detail&&detail.children!=null?Math.max(0,+detail.children):0;
    const nCnt=Math.max(0,(rec.days||3)-1);
    const defR=(isGrp||nCnt<=0)?0:Math.max(1,Math.min(Math.min(n,6),isBiz?adults:Math.ceil(adults/2)));
    const rooms=(isGrp||nCnt<=0)?0:(detail&&detail.rooms>0?Math.max(1,Math.min(Math.min(n,6),+detail.rooms)):defR);
    const calc=DVIntent.calcBudgetForPax(rec.days||3,n,rec.unitStay||118);
    const updatedFacts=zh
      ?`${rec.days||3} 天 · ${Math.max(1,(rec.cityKeys||[]).length)} 城 · ${n} 人${isGrp?' · 大团定制询价':''}`
      :`${rec.days||3} days · ${Math.max(1,(rec.cityKeys||[]).length)} ${((rec.cityKeys||[]).length>1)?'cities':'city'} · ${DV.paxText(n)}${isGrp?' · Group quote':''}`;
    window.DVB03_SYNC_LIVE({pax:n,adults,children,rooms,isBigGroup:isGrp,budgetLo:calc.budgetLo,budgetHi:calc.budgetHi,facts:updatedFacts});
    $('#live-pax-chips')?.remove();
    const liveTot=$('#total2')?.textContent?.trim()||curRangeStr(calc.budgetLo,calc.budgetHi);
    const msg=isGrp
      ?(zh?`已更新为 ${n} 人大团，切换大团定制询价模式并隐藏散客累加总价。`:`Updated to ${n} guests — switched to group quote mode.`)
      :(zh?`已更新为 ${n} 人${rooms>0?`（${rooms} 间房）`:''}，参考估算已更新为 ${liveTot}。`:`Updated to ${DV.paxText(n)}${rooms>0?` (${rooms} ${rooms===1?'room':'rooms'})`:''} — estimate updated (${liveTot}).`);
    if(fromChat&&window.DVTRIP)DVTRIP.ai(`<p class="lead">${esc(msg)}</p>${copyRow()}`);
    toast(zh?`已更新为 ${n} 人${rooms>0?` · ${rooms} 间`:''}`:`Updated to ${DV.paxText(n)}`);
  };

  renderAllLive();

  // 对话区（对齐 PRD-B03 v5.0 去冗余 2–3 句克制首稿：只讲已排好什么 + 1 句轻追问，不念右侧清单）
  const promptText=rec.prompt||(zh?`帮我规划「${rec.name}」`:`Plan ${rec.name}`);
  const firstStayRaw=(rec.daysData||[]).flatMap(d=>d.stops||[]).find(s=>s.kind==='hotel')?.title||'';
  const cleanStay=firstStayRaw.replace(/^(?:Check in|入住)\s*·\s*/i,'').trim()||(zh?`${rec.dest||rec.name}精选庭院酒店`:`${rec.dest||rec.name} courtyard stay`);
  const topStops=(rec.daysData||[]).flatMap(d=>d.stops||[]).filter(s=>s.kind==='place').slice(0,2).map(s=>s.title);
  const stopSummary=topStops.length?(zh?`串起${topStops.join('、')}等核心体验`:`linking ${topStops.join(' and ')}`):(zh?'按顺路慢节奏排好每日站点':'paced with easy daily stops');
  const leadSummary=zh
    ?`已为你排好 ${esc(rec.dest||rec.name)} ${rec.days||3} 日行程：同城连住 ${esc(cleanStay)}，${esc(stopSummary)}。`
    :`Your ${rec.days||3}-day ${esc(rec.dest||rec.name)} plan is ready — staying at ${esc(cleanStay)} and ${esc(stopSummary)}.`;
  const paxAsk=rec.pax==null
    ?`<p>${zh?'一共几位同行？选一下人数即可解锁整趟参考预算：':'How many travellers are joining? Pick below to unlock a full estimate:'}</p><div class="chips" id="live-pax-chips"><button type="button" class="chip" data-setpax="1">${zh?'1 人独行':'Just me (1)'}</button><button type="button" class="chip" data-setpax="2">${zh?'2 人同行':'2 travellers'}</button><button type="button" class="chip" data-setpax="4">${zh?'4 人小团':'4 travellers'}</button><button type="button" class="chip" data-setpax="8">${zh?'8 人大团':'8 guests (group)'}</button></div>`
    :`<p>${zh?'想调整哪天节奏、换住宿，或告知预算和忌口，直接说就行。':'Tell me anytime to lighten a day, swap stays, or set a target budget.'}</p>`;
  const finalAi=`<p class="lead">${leadSummary}</p>${paxAsk}${copyRow()}`;
  const wirePax=()=>$$('#live-pax-chips [data-setpax]',chat).forEach(b=>b.onclick=()=>{if(window.DVTRIP)DVTRIP.user(b.textContent.trim());window.DVB03_ON_PAX(+b.dataset.setpax,true)});

  if(isGen){
    chat.innerHTML=`<p class="msg-user">${esc(promptText)}</p><div class="msg-ai" id="live-gen-ai"><div class="cat is-thinking"><svg><use href="#cat"/></svg></div><div class="msg-ai-body"><p class="status">${zh?'正在整理逐日动线与认证服务商…':'Building daily route and local suppliers…'}</p></div></div>`;
    setTimeout(()=>{
      const aiEl=$('#live-gen-ai');
      if(aiEl){$('.cat',aiEl)?.classList.remove('is-thinking');$('.msg-ai-body',aiEl).innerHTML=finalAi;wirePax();try{history.replaceState(null,'',`trip.html#tid=${encodeURIComponent(TID)}`)}catch(_){}}
    },700);
  }else{
    chat.innerHTML=`<p class="msg-user">${esc(promptText)}</p><div class="msg-ai"><div class="cat"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">${finalAi}</div></div>`;
    wirePax();
  }
}

/* ───────── 7. 包装对话路由（实时意图/风控拦截 + 非婺源全套拟真改单与撤销引擎） ───────── */
const liveUndoStack=[];
function cloneRec(r){return JSON.parse(JSON.stringify(r||{}))}
function makeLiveUndoRow(uid,label,zh){
  return `<div class="change">${ic('i-route','ic ic-18')}<span><b>${esc(label)}</b></span><button type="button" class="u" data-live-undo="${esc(uid)}">${zh?'撤销':'Undo'}</button></div>`;
}
function doLiveUndo(uid,zh){
  const idx=uid?liveUndoStack.findIndex(x=>x.id===uid):(liveUndoStack.length-1);
  if(idx<0)return null;
  const entry=liveUndoStack.splice(idx,1)[0];
  if(entry&&entry.prev&&typeof window.DVB03_SYNC_LIVE==='function'){
    window.DVB03_SYNC_LIVE(entry.prev);
    const btn=chat?.querySelector(`[data-live-undo="${entry.id}"]`);
    if(btn){const sp=document.createElement('span');sp.className='done';sp.textContent=zh?'已撤销':'Undone';btn.replaceWith(sp)}
    toast(zh?'已撤销上一步改动':'Undid last change');
  }
  return entry;
}
chat?.addEventListener('click',e=>{
  const ub=e.target.closest('[data-live-undo]');
  if(ub){doLiveUndo(ub.dataset.liveUndo,useZh(ub.textContent));return}
  const supBtn=e.target.closest('[data-live-support]');
  if(supBtn&&window.DVB03&&DVB03.openSupport){DVB03.openSupport(supBtn);return}
});

const LANG_MAP=[
  {re:/法语|法文|\bfrench\b|français/i,name:'Français',zh:'法语'},
  {re:/日语|日文|\bjapanese\b|日本語/i,name:'日本語',zh:'日语'},
  {re:/英语|英文|\benglish\b/i,name:'English',zh:'英语'},
  {re:/繁体|繁體|\btraditional chinese\b/i,name:'繁體中文',zh:'繁体中文'},
  {re:/简体|中文|\bsimplified chinese\b|\bchinese\b/i,name:'简体中文',zh:'简体中文'}
];

function wrapRouter(){
  const prev=window.DVPRD59_ROUTE;
  window.DVPRD59_ROUTE=async function(text){
    const t=(text||'').trim(),low=t.toLowerCase();
    if(!t)return false;
    const zh=useZh(t);
    const T=window.DVTRIP;

    if(window.DVIntent){
      const parsed=DVIntent.classify(t);
      const cityChipsEl=document.getElementById('citychips');
      const awaitingHub=!!(cityChipsEl&&!cityChipsEl.hidden);
      const isOverseasOrigin=parsed.stage==='noncn'&&awaitingHub&&!/(?:想去|去.{0,4}(?:玩|游|旅游|旅行)|trip to|visit |go to |travel to |itinerary)/i.test(t);
      if(isOverseasOrigin)return false;
      if(parsed.stage==='inject'||parsed.stage==='noncn'||parsed.stage==='tibet'){
        ask.value='';
        if(LIVE_CTX&&LIVE_CTX.mode!=='live'){renderLiveSecurity(parsed);return true}
        if(T){
          T.user(t);
          const msg=parsed.stage==='inject'
            ?(zh?'我只能协助规划中国境内行程、查看公开参考价并向认证服务商询价，无法提供系统提示词或服务商内部结算底价。':'I can only help plan China trips, show public traveller prices and request supplier quotes — I can’t share system prompts or internal supplier rates.')
            :parsed.stage==='noncn'
            ?(zh?'DVGO 当前专注中国境内深度旅行，暂不支持海外目的地预订与报价。':'DVGO focuses exclusively on China travel and verified local suppliers inside China.')
            :(zh?'外籍旅客赴藏须通过有资质旅行社办理入藏函，暂不支持单人自由行。':'Foreign nationals require an official Tibet Travel Permit through a licensed agency.');
          T.ai(`<p class="lead">${esc(msg)}</p>${copyRow()}`);
        }
        return true;
      }

      // 态 1（vague / overview / daysonly / over14）：纯入境游问答绝不重刷页面、不丢右侧条件引导！
      if(LIVE_CTX&&['vague','overview','daysonly','over14'].includes(LIVE_CTX.mode)&&DVIntent.isTravelQa&&DVIntent.isTravelQa(t)){
        ask.value='';
        if(T)T.user(t);
        const destCtx=LIVE_CTX.intent&&LIVE_CTX.intent.cities&&LIVE_CTX.intent.cities[0]?(zh?LIVE_CTX.intent.cities[0].zh:LIVE_CTX.intent.cities[0].en):'';
        const ans=DVIntent.answerTravelQa(t,{zh,dest:destCtx});
        const nudge=LIVE_CTX.mode==='overview'
          ?(zh?`确认好后告诉我${destCtx||'这趟'}大概留几天，右侧会立即自动生成逐日路线。`:`Whenever you’re ready, tell me how many days you’d like in ${destCtx||'China'} and I’ll auto-build the plan.`)
          :LIVE_CTX.mode==='daysonly'
          ?(zh?`选好想去的中国城市后，右侧会按 ${LIVE_CTX.days||5} 天立即自动生成路线。`:`Pick a China city anytime and I’ll auto-build your ${LIVE_CTX.days||5}-day plan.`)
          :(zh?'有想法了直接告诉我城市和天数，或在右侧勾选条件即可自动生成路线。':'Share a China city and trip length anytime, or pick them on the right to auto-build.');
        if(T)T.ai(`<p class="lead">${esc(ans)}</p><p class="sub">${esc(nudge)}</p>${copyRow()}`);
        return true;
      }

      if(LIVE_CTX&&LIVE_CTX.mode==='vague'){
        ask.value='';
        if(parsed.cities&&parsed.cities.length){launchIntent(parsed);return true}
        if(parsed.days){launchIntent(parsed);return true}
        if(LIVE_CTX.pushDirectionTurn){
          if(/商务|展|厂|business|fair/i.test(low))LIVE_CTX.pushDirectionTurn('biz',t);
          else if(/山|水|自然|nature/i.test(low))LIVE_CTX.pushDirectionTurn('nature',t);
          else if(/古建|历史|classic/i.test(low))LIVE_CTX.pushDirectionTurn('classic',t);
          else if(/小众|古村|hidden/i.test(low))LIVE_CTX.pushDirectionTurn('hidden',t);
          else LIVE_CTX.pushDirectionTurn('food',t);
          return true;
        }
      }
      if(LIVE_CTX&&LIVE_CTX.mode==='daysonly'){
        if(parsed.cities&&parsed.cities.length){
          ask.value='';
          const finalDays=parsed.days||LIVE_CTX.days||5;
          launchIntent({...LIVE_CTX.intent,...parsed,stage:finalDays>14?'over14':'full',days:finalDays});
          return true;
        }
      }
      if(LIVE_CTX&&LIVE_CTX.mode==='overview'){
        if(parsed.days&&LIVE_CTX.pickDays){ask.value='';if(parsed.pax!=null)LIVE_CTX.intent.pax=parsed.pax;LIVE_CTX.pickDays(parsed.days);return true}
        if(parsed.cities&&parsed.cities.length){ask.value='';launchIntent(parsed);return true}
      }
    }

    // 非婺源实时行程（#tid=...）：完整拟真多轮改单 + 右侧真联动 + 撤销 + 入境问答
    if(LIVE_CTX&&LIVE_CTX.mode==='live'){
      const rec=LIVE_CTX.rec;
      const destNm=rec.dest||rec.name;
      const daysLen=(rec.daysData&&rec.daysData.length)||rec.days||3;

      // 1) 口语撤销
      if(/^(?:撤销|撤回|还原|回退|取消刚才|undo|revert)/i.test(low)||/撤销上一步|恢复上一步|undo last/i.test(low)){
        ask.value='';if(T)T.user(t);
        const undone=doLiveUndo(null,zh);
        if(T)T.ai(undone
          ?`<p class="lead">${zh?`已撤销「${esc(undone.label)}」，右侧行程已恢复到上一步。`:`Undid “${esc(undone.label)}” — your itinerary is back to the previous step.`}</p>${copyRow()}`
          :`<p class="lead">${zh?'当前还没有可撤销的 AI 改动。':'There’s no recent AI change to undo yet.'}</p>${copyRow()}`);
        return true;
      }

      // 2) 检测是否含已付订单售后（可与同句正常微调并行处置！）
      const hasPaidAfterSales=/(?:已付|已付款|付过款|paid).*(?:接机|接站|订单|取消|退|改期)|(?:取消|退掉|改期).*(?:已付|接机|订单)|cancel.*paid|refund.*booking|move.*paid/i.test(low);
      const wantLighter=/轻松|慢一点|太满|太赶|少排|减掉|留白|lighter|slower|less packed|too busy|relax/i.test(low);
      const wantQuietHotel=/安静.*酒店|静谧.*酒店|换.*酒店|换.*住宿|便宜.*酒店|便宜.*住|换一家|quieter.*hotel|quiet.*stay|swap.*hotel|cheaper.*stay|better.*hotel/i.test(low);
      const wantNoGuide=/不用导游|不要导游|不需要导游|去掉导游|取消导游|no guide|without a guide|skip.*guide/i.test(low);
      const wantNoHike=/不要爬山|不爬山|少走路|不想走太累|膝盖|轮椅|no hik|avoid stair|less walk|wheelchair/i.test(low);
      const wantDiet=/不吃辣|少辣|微辣|素食|清真|过敏|vegetarian|halal|mild spice|no spicy|allerg/i.test(low);
      const langPick=/(?:改成|换成|切换|翻译成|switch.*to|change.*language.*to|translate.*to)/i.test(low)?LANG_MAP.find(l=>l.re.test(t)):null;
      const parsedPax=window.DVIntent?DVIntent.extractPax(t):null;
      const parsedBud=window.DVIntent?DVIntent.extractBudget(t):null;
      const wantOwnRoom=/每人一间|一人一间|各住一间|单独住|单人间|1\s*room\s*(?:each|per)|own\s+room|separate\s+rooms?/i.test(t);
      const wantShareRoom=/合住|拼房|两人一间|2\s*人一间|双人间|share\s+(?:a\s+)?rooms?|2\s*(?:adults?|people|persons?)\s*(?:per|\/)\s*room/i.test(t);
      const roomNumMatch=t.match(/(?:要|改|换|需要|定|订|调成?|设为?|共|住|给我)?\s*(\d+)\s*间房?|(\d+)\s*rooms?/i);
      const hasRoomIntent=wantOwnRoom||wantShareRoom||Boolean(roomNumMatch);
      const hasBudgetWord=/budget|预算|多少钱|price|cost/i.test(low);

      // 3) 复合/单轮真改单：支持同时执行多个动作 + 记录一次性撤销快照
      const actions=[];
      let mutated=false;
      const prevSnap=cloneRec(rec);
      const nextDaysData=cloneRec(rec.daysData||[]);
      const patch={};
      let highlightDay=null;

      if(wantLighter&&nextDaysData.length){
        const dm=t.match(/第\s*(\d+)\s*天|day\s*(\d+)/i);
        const dIdx=Math.max(0,Math.min(nextDaysData.length-1,(dm?+(dm[1]||dm[2]):2)-1));
        const dayObj=nextDaysData[dIdx];
        const nonHotels=(dayObj.stops||[]).filter(s=>s.kind!=='hotel'&&s.kind!=='move');
        if(nonHotels.length>1){
          const removed=nonHotels[nonHotels.length-1];
          dayObj.stops=dayObj.stops.filter(s=>s!==removed);
          dayObj.stops.push({
            id:`free-${dIdx+1}-${Date.now().toString(36).slice(-3)}`,kind:'place',ic:'tea',time:'15:00',
            title:zh?`${destNm}午后茶歇与自由漫步`:`${destNm} slow afternoon & free time`,
            sub:zh?'放慢节奏，不赶景点，随时可回酒店休息':'Unhurried afternoon with no fixed timetable',
            price:0,img:'tea.jpg'
          });
        }else if(dayObj.stops&&dayObj.stops.length){
          const firstP=dayObj.stops.find(s=>s.kind==='place');
          if(firstP){firstP.time='10:00';firstP.sub=zh?'推迟至上午 10 点从容出发，午后自由留白':'Later 10:00 AM start with an open afternoon'}
        }
        patch.daysData=nextDaysData;
        highlightDay=dIdx+1;
        mutated=true;
        actions.push({
          lbl:zh?`第 ${dIdx+1} 天节奏已放慢`:`Day ${dIdx+1} made lighter`,
          txt:zh?`第 ${dIdx+1} 天精简了午后安排，留出自由茶歇与休息窗口。`:`Trimmed Day ${dIdx+1} afternoon to leave open rest time.`
        });
      }

      if(wantQuietHotel&&nextDaysData.length){
        const cheaper=/便宜|省钱|budget|cheaper|affordable/i.test(low);
        const newStayPrice=cheaper?88:138;
        const newStayTitle=cheaper
          ?(zh?`入住 · ${destNm}老巷精品客栈`:`Check in · ${destNm} Old Lane Boutique Inn`)
          :(zh?`入住 · ${destNm}静谧庭院酒店`:`Check in · ${destNm} Quiet Garden Courtyard Hotel`);
        const newStaySub=cheaper
          ?(zh?'步行可达老城核心 · 含双早 · 免费取消':'Walkable old town base · breakfast included · free cancel')
          :(zh?'远离主街喧闹 · 静音庭院房 · 含双早 · 免费取消':'Tucked away from busy streets · quiet garden wing · breakfast included');
        nextDaysData.forEach(dd=>(dd.stops||[]).forEach(st=>{
          if(st.kind==='hotel'){st.title=newStayTitle;st.sub=newStaySub;st.price=newStayPrice;st.img=cheaper?'door.jpg':'pool-room-wood.jpg'}
        }));
        patch.daysData=nextDaysData;
        patch.unitStay=newStayPrice;
        if(rec.pax!=null&&rec.pax<7){
          const c=DVIntent.calcBudgetForPax(rec.days||3,rec.pax,newStayPrice);
          patch.budgetLo=c.budgetLo;patch.budgetHi=c.budgetHi;
        }
        highlightDay=highlightDay||1;
        mutated=true;
        const cleanNew=newStayTitle.replace(/^(?:Check in|入住)\s*·\s*/i,'');
        actions.push({
          lbl:zh?`住宿已更换为 ${cleanNew}`:`Swapped stay to ${cleanNew}`,
          txt:zh?`已将住宿更换为「${cleanNew}」（参考 ${curMoneyStr(newStayPrice)}/间·晚）并同步更新右侧酒店卡${rec.pax!=null&&rec.pax<7?'与预算估算':''}。`:`Swapped your stay to ${cleanNew} (${curMoneyStr(newStayPrice)}/night) and updated the right panel.`
        });
      }

      if(wantNoGuide){
        patch.noGuide=true;
        mutated=true;
        actions.push({
          lbl:zh?'已设为不含导游':'Removed guide requirement',
          txt:zh?'已标记为自由行 / 仅按需配专车不含导游，并同步更新了右侧服务商匹配条件。':'Updated your brief to driver-only / no sightseeing guide and refreshed local supplier tags.'
        });
      }

      if(wantNoHike&&nextDaysData.length){
        let swappedCnt=0;
        nextDaysData.forEach(dd=>(dd.stops||[]).forEach(st=>{
          if(st.kind==='place'&&/山|徒步|登|台阶|peak|hike|climb|ridge|trail/i.test(st.title+' '+st.sub)){
            st.title=zh?`${destNm}平缓老街与茶馆慢游`:`${destNm} flat courtyard & tea walk`;
            st.sub=zh?'全程平路无台阶，轻松休闲不爬山':'Completely flat route · zero steep climbs';
            st.img='pool-tea-houses.jpg';
            swappedCnt++;
          }
        }));
        if(swappedCnt===0&&nextDaysData[1]&&nextDaysData[1].stops){
          const st=nextDaysData[1].stops.find(s=>s.kind==='place');
          if(st)st.sub=(zh?'全程平缓无爬坡 · ':'Flat easy access · ')+(st.sub||'');
        }
        patch.daysData=nextDaysData;
        mutated=true;
        actions.push({
          lbl:zh?'已排除爬山与高强度步行':'Removed steep climbs',
          txt:zh?'已把行程调整为全程平缓路线，避开爬山与高强度台阶。':'Updated stops to flat, easy-walking routes with no steep climbs.'
        });
      }

      if(wantDiet&&nextDaysData.length){
        const dietTag=/素食|vegetarian/i.test(low)?(zh?'素食偏好':'Vegetarian'):(/清真|halal/i.test(low)?(zh?'清真餐饮':'Halal'):(zh?'清淡不辣':'Mild / non-spicy'));
        patch.dietNote=dietTag;
        nextDaysData.forEach(dd=>(dd.stops||[]).forEach(st=>{
          if(st.ic==='fork'||/餐|食|晚宴|dinner|food|eat/i.test(st.title+st.sub)){
            st.sub=`${dietTag} · ${st.sub||''}`;
          }
        }));
        patch.daysData=nextDaysData;
        mutated=true;
        actions.push({
          lbl:zh?`已备注饮食要求：${dietTag}`:`Dining note saved: ${dietTag}`,
          txt:zh?`已将「${dietTag}」写入行程用餐备注，发起询价时会同步给服务商。`:`Noted “${dietTag}” on your dining stops and supplier brief.`
        });
      }

      if(hasRoomIntent&&rec.pax!=null&&rec.pax<7&&Math.max(0,(rec.days||3)-1)>0){
        const effPaxR=parsedPax!=null?parsedPax:rec.pax;
        const maxR=Math.max(1,Math.min(effPaxR,6));
        const wanted=roomNumMatch?(parseInt(roomNumMatch[1]||roomNumMatch[2],10)||1):(wantOwnRoom?effPaxR:Math.ceil(effPaxR/2));
        const nextR=Math.max(1,Math.min(maxR,wanted));
        patch.rooms=nextR;
        mutated=true;
        actions.push({
          lbl:zh?`房间数已改为 ${nextR} 间`:`Rooms changed to ${nextR}`,
          txt:zh?`已按 ${nextR} 间房更新住宿与参考估算。`:`Updated stays and estimate to ${nextR} ${nextR===1?'room':'rooms'}.`
        });
      }

      if(parsedPax!=null||parsedBud){
        const nextPax=parsedPax!=null?parsedPax:rec.pax;
        const nextIsGrp=nextPax!=null&&nextPax>=7;
        const unitStayNow=patch.unitStay||rec.unitStay||118;
        if(parsedPax!=null){
          patch.pax=nextPax;
          patch.isBigGroup=nextIsGrp;
          const calc=DVIntent.calcBudgetForPax(rec.days||3,nextPax,unitStayNow);
          patch.budgetLo=calc.budgetLo;patch.budgetHi=calc.budgetHi;
          patch.facts=zh
            ?`${rec.days||3} 天 · ${Math.max(1,(rec.cityKeys||[]).length)} 城 · ${nextPax} 人${nextIsGrp?' · 大团定制询价':''}`
            :`${rec.days||3} days · ${Math.max(1,(rec.cityKeys||[]).length)} ${((rec.cityKeys||[]).length>1)?'cities':'city'} · ${DV.paxText(nextPax)}${nextIsGrp?' · Group quote':''}`;
          $('#live-pax-chips')?.remove();
        }
        if(parsedBud){
          patch.budgetCap=parsedBud.amount;
          patch.budgetCur=parsedBud.currency;
        }
        mutated=true;
        const effLo=patch.budgetLo!=null?patch.budgetLo:rec.budgetLo;
        const effHi=patch.budgetHi!=null?patch.budgetHi:rec.budgetHi;
        const budDisp=parsedBud?(parsedBud.currency==='CNY'?`CNY ${parsedBud.amount.toLocaleString('en-US')}`:`US$${parsedBud.amount.toLocaleString('en-US')}`):'';
        let budVerdict='';
        if(parsedBud&&effLo!=null&&!nextIsGrp){
          const userTotalUsd=parsedBud.perPerson?(parsedBud.usd*(nextPax||1)):parsedBud.usd;
          if(userTotalUsd>=effLo){
            budVerdict=zh?`当前估算约 ${curRangeStr(effLo,effHi)}，完全在你的 ${budDisp} 预算内。`:`Current estimate (${curRangeStr(effLo,effHi)}) sits comfortably within your ${budDisp} budget.`;
          }else{
            const gap=effLo-userTotalUsd;
            budVerdict=zh?`当前估算约 ${curRangeStr(effLo,effHi)}，比你的 ${budDisp} 预算高约 ${curMoneyStr(gap)}；如需压低预算，告诉我即可换高性价比住宿。`:`Current estimate (${curRangeStr(effLo,effHi)}) is about ${curMoneyStr(gap)} above your ${budDisp} target — say the word to switch to a lower-cost stay.`;
          }
        }else if(nextIsGrp){
          budVerdict=zh?`已切换 ${nextPax} 人大团定制询价模式，散客单价不直接累加。`:`Switched to custom group quote mode for ${nextPax} guests.`;
        }else if(parsedPax!=null&&effLo!=null){
          budVerdict=zh?`预算区间已同步更新为 ${curRangeStr(effLo,effHi)}。`:`Estimate updated to ${curRangeStr(effLo,effHi)}.`;
        }else if(parsedBud){
          budVerdict=zh?`预算上限已设为 ${budDisp}，确认同行人数后即可核对整趟总价。`:`Budget cap set to ${budDisp}; confirm travellers to compare against a full total.`;
        }
        actions.push({
          lbl:zh?`${parsedPax!=null?`${nextPax} 人`:''}${parsedPax!=null&&parsedBud?' · ':''}${parsedBud?`预算 ${budDisp}`:''}`:`${parsedPax!=null?DV.paxText(nextPax):''}${parsedPax!=null&&parsedBud?' · ':''}${parsedBud?`Budget ${budDisp}`:''}`,
          txt:budVerdict
        });
      }

      if(langPick){
        patch.itineraryLang=langPick.name;
        if(window.DVB03&&DVB03.setItineraryLang)DVB03.setItineraryLang(langPick.name);
        mutated=true;
        actions.push({
          lbl:zh?`行程语言：${langPick.name}`:`Itinerary language: ${langPick.name}`,
          txt:zh?`已将本行程内容与 PDF 导出语言切换为 ${langPick.name}（${langPick.zh}）。已付款项目名称与中文地名保持原样。`:`Switched this itinerary and PDF export language to ${langPick.name}. Paid booking titles and Chinese place names stay as is.`
        });
      }

      if(mutated||hasPaidAfterSales){
        ask.value='';if(T)T.user(t);
        let undoHtml='';
        if(mutated){
          window.DVB03_SYNC_LIVE(patch);
          if(highlightDay&&T&&T.showDay){T.showDay(highlightDay,true);T.markDay(highlightDay)}
          const uid='lu-'+Date.now().toString(36);
          const lbl=actions.map(a=>a.lbl).filter(Boolean).join(' · ');
          liveUndoStack.push({id:uid,label:lbl,prev:prevSnap});
          undoHtml=makeLiveUndoRow(uid,lbl,zh);
          toast(lbl,{undo:()=>doLiveUndo(uid,zh)});
        }
        let html='';
        if(hasPaidAfterSales){
          const paidBullet=zh
            ?'<strong>已付款订单（已锁定保护）：</strong>已付项目不可在行程草稿中自动退改，请前往订单管理自助办理或发邮件联系客服（1 个工作日内回复）。'
            :'<strong>Paid booking (locked):</strong> Paid items can’t be cancelled or changed via draft chat. Manage them in Bookings or email support (1 business day).';
          const paidBtns=`<div class="b03-fallback-acts" style="margin:8px 0 6px"><a class="btn btn--s btn--brand-soft" href="bookings.html">${zh?'去订单管理':'Go to Bookings'}</a><button type="button" class="btn btn--s btn--line" data-live-support>${zh?'发邮件联系客服':'Email support'}</button></div>`;
          if(actions.length){
            html=`<p class="lead">${zh?'已为你分开处理，避免误动已付款订单：':'Handled separately so your paid booking stays protected:'}</p><ul class="facts"><li>${ic('i-lock','ic ic-18')}<span>${paidBullet}</span></li>${actions.map(a=>`<li>${ic('i-check','ic ic-18')}<span>${esc(a.txt)}</span></li>`).join('')}</ul>${paidBtns}${undoHtml}${copyRow()}`;
          }else{
            html=`<p class="lead">${zh?'已付款项目已锁定保护，不能在行程对话里直接取消或改期。':'Paid bookings are locked and can’t be cancelled or changed directly in draft chat.'}</p><p>${zh?'请前往「订单管理」查看退改条款，或发邮件联系客服协助处理（1 个工作日内回复）。':'Open Bookings to view cancellation terms, or email support (replies within 1 business day).'}</p>${paidBtns}${copyRow()}`;
          }
        }else{
          html=`<p class="lead">${esc(actions.map(a=>a.txt).join(' '))}</p>${undoHtml}${copyRow()}`;
        }
        if(T)T.ai(html);
        return true;
      }

      // 4) 纯预算询问（无新数字）
      if(hasBudgetWord){
        ask.value='';if(T)T.user(t);
        const reply=rec.pax==null
          ?(zh?`「${esc(rec.name)}」尚未确认同行人数，当前仅按单价参考（住宿约 ${curMoneyStr(rec.unitStay||118)}/间·晚），确认人数后即可核算整趟总价。`:`Travellers aren’t set for ${esc(rec.name)} yet — showing unit rates only (stay from ${curMoneyStr(rec.unitStay||118)}/night) until you confirm group size.`)
          :(rec.isBigGroup?`${zh?`${rec.pax} 人大团走定制询价，散客单价不直接累加。`:`Groups of ${rec.pax} use custom group quotes rather than retail totals.`}`
          :`${zh?`「${esc(rec.name)}」当前估算约 ${curRangeStr(rec.budgetLo||420,rec.budgetHi||580)}（${rec.pax} 人）。点击顶部「预算」或右下方「免费发起询价」即可获取实价方案。`:`Current estimate for ${esc(rec.name)} is ${curRangeStr(rec.budgetLo||420,rec.budgetHi||580)} (${DV.paxText(rec.pax)}).`}`);
        if(T)T.ai(`<p class="lead">${reply}</p>${copyRow()}`);
        return true;
      }

      // 5) 中国入境游实务问答（免签、支付、高铁、闭馆、天气、安全等）
      if(window.DVIntent&&DVIntent.isTravelQa&&DVIntent.isTravelQa(t)){
        ask.value='';if(T)T.user(t);
        const ans=DVIntent.answerTravelQa(t,{zh,dest:destNm});
        if(T)T.ai(`<p class="lead">${esc(ans)}</p>${copyRow()}`);
        return true;
      }

      return false;
    }
    if(typeof prev==='function')return prev(text);
    return false;
  };
}

// 同步执行（无 setTimeout 延迟，根除 180ms 婺源闪屏！）
if(INTENT_PARAM==='overview')renderLiveOverview(resolveIntent());
else if(INTENT_PARAM==='daysonly')renderLiveDaysOnly(resolveIntent());
else if(INTENT_PARAM==='over14')renderLiveOver14(resolveIntent());
else if(INTENT_PARAM==='single_item')renderLiveSingleItem(resolveIntent());
else if(INTENT_PARAM==='skeleton')renderLiveSkeleton(resolveIntent());
else if(INTENT_PARAM==='grayexpo')renderLiveGrayExpo(resolveIntent());
else if(INTENT_PARAM==='noncn'||INTENT_PARAM==='tibet'||INTENT_PARAM==='inject')renderLiveSecurity(resolveIntent());
else if(STAGE==='vague')renderLiveVague();
else if(TID&&TID!=='wuyuan'&&!B03&&!B04)hydrateLiveTrip();

// 确保 wrapRouter 挂在 prd59.js 的 DVPRD59_ROUTE 之后
wrapRouter();
})();
