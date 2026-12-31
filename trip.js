// 对话加行程：交互与状态。设计稿用的假数据，不发任何请求、不存任何输入。
// 直达某个状态：trip.html#demo=名字（名字见文件末尾 DEMOS），可叠加 #day=2、#at=s-sups、#view=chat。
// 这份行程的状态存在 sessionStorage 里（shared.js），去详情页再回来、或从列表页点进来时接着上次的样子；带 #demo= 打开时从头开始。
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const {REF,STAYS,TIX,usd,MON,WD,toDate,toISO,addDays,md,openLayer,closeLayer,closePop,X,pickDate}=DV;
const scroll=$('#scroll'), chat=$('#chat');
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const wait=ms=>new Promise(r=>setTimeout(r,reduce?Math.min(ms,60):ms));
const isMobile=DV.isMobile;
const h=new URLSearchParams(location.hash.slice(1));
const ic=(n,c='ic')=>`<svg class="${c}"><use href="#i-${n}"/></svg>`;
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const nw=s=>`<span class="nw">${s}</span>`;
const pl=(n,w)=>`${n} ${w}${n===1?'':'s'}`;   // 数量为 1 时用单数   // 价格区间、参考号不许断在中间

// ───────── 状态 ─────────
const S={name:'3 days in Wuyuan',start:toDate(DV.fresh().start),days:3,pax:1,city:null,lighter:false,
  teaGone:false,teaSwapped:false,expired:false,repriced:false,loggedIn:window.DVStore?DVStore.getUser().signedIn!==false:true,sent:[],offline:false,building:false,
  added:[],cook:false,stay:'lakeside',room:{lakeside:0,inn:0},tix:{},budget:0,budgetCur:'',all:false,retPrev:null};
let customMoney=null;
const KEEP=['name','days','pax','city','lighter','cook','teaSwapped','repriced','stay','room','tix','added','sent','budget','budgetCur','retPrev'];
const BUDGET_PRESETS={USD:[500,1000,2500,5000],CNY:[3500,7000,18000,35000]};
const curCode=()=>window.DVStore?DVStore.getCurrency():'USD';
const fmtCap=(amt,storedCur)=>{
  if(!amt)return '';
  const active=curCode(),src=storedCur||'USD';
  if(active===src)return src==='CNY'?`CNY ${Math.round(amt).toLocaleString('en-US')}`:`US$${Math.round(amt).toLocaleString('en-US')}`;
  const usdVal=src==='CNY'?Math.round(amt/7.2):amt;
  return DV.money(usdVal);
};
const budgetSegText=(amt,cur)=>amt>0?`Target ${fmtCap(amt,cur)}`:'Budget';
const stored=(h.get('demo')||h.get('b09'))?(DV.clear(),null):DV.load();
if(stored){for(const k of KEEP)if(k in stored)S[k]=stored[k];S.days=Math.max(1,Math.min(14,+(S.days||3)));S.start=toDate(stored.start);if(stored.chat)chat.innerHTML=stored.chat}
let deleted=false;
const snapshot=()=>{const o={start:toISO(S.start)};for(const k of KEEP)o[k]=JSON.parse(JSON.stringify(S[k]));return o};
const applyShared=o=>{for(const k of KEEP)if(k in o)S[k]=JSON.parse(JSON.stringify(o[k]));if(o.start)S.start=toDate(o.start)};
const persist=()=>{if(deleted)return DV.clear();DV.save({...snapshot(),chat:S.building?null:chat.innerHTML,ret:null,
  ui:{view:document.body.dataset.view,day:+$('.day.is-on').dataset.day,top:scroll.scrollTop,chatTop:chat.scrollTop}})};   // ui：离开时在哪一栏、哪一天、滚到哪，回来时恢复
const CITY={Shanghai:{fare:38,dur:'3h 5m',out:'10:05 AM – 1:10 PM',back:'1:20 PM – 4:25 PM',t:605},
  Hangzhou:{fare:24,dur:'2h 10m',out:'11:00 AM – 1:10 PM',back:'1:20 PM – 3:30 PM',t:660},
  Beijing:{fare:92,dur:'6h 15m',out:'7:35 AM – 1:50 PM',back:'1:20 PM – 7:35 PM',t:455},
  Nanchang:{fare:17,dur:'1h 35m',out:'11:35 AM – 1:10 PM',back:'1:20 PM – 2:55 PM',t:695}};
const OVERSEAS_CITY_RE=/\b(london|new york|nyc|los angeles|san francisco|chicago|boston|seattle|toronto|vancouver|paris|berlin|frankfurt|munich|amsterdam|zurich|milan|rome|madrid|barcelona|tokyo|osaka|seoul|singapore|bangkok|kuala lumpur|sydney|melbourne|auckland|dubai)\b|伦敦|纽约|洛杉矶|旧金山|芝加哥|波士顿|西雅图|多伦多|温哥华|巴黎|柏林|法兰克福|慕尼黑|阿姆斯特丹|苏黎世|米兰|罗马|马德里|巴塞罗那|东京|大阪|首尔|新加坡|曼谷|吉隆坡|悉尼|墨尔本|奥克兰|迪拜/i;
const SUPS={wh:{av:'WH',name:'Wuyuan Hillside Travel',base:'Based in Wuyuan · English, Chinese',pick:true},
  jh:{av:'JH',name:'Jiangxi Heritage Tours',base:'Based in Nanchang · English, Chinese, Japanese'},
  hs:{av:'HS',name:'Huizhou Slow Journeys',base:'Based in Wuyuan · Chinese'}};
const tripDays=()=>Math.max(1,Math.min(14,+(S.days||3)));
const range=(a=S.start)=>DV.range(a,Math.max(0,tripDays()-1));
const paxText=(n=S.pax)=>DV.paxText(n);
const nightly=()=>STAYS[S.stay].rooms[S.room[S.stay]].p+(S.repriced&&S.stay==='lakeside'&&S.room.lakeside===0?4:0), stayName=()=>STAYS[S.stay].name;
// 推荐产品（共 9 个）：加入后按时间排进对应那天。t 是开始时间（从零点起的分钟数）；pre 是到它之前那段路，leg 是它之后那段路
const ADD=[
  {k:'walk',name:'Terrace sunrise walk',desc:'Guided · 1h 30m · 6:15 AM',price:18,unit:'per person',img:'terraces',ic:'terrace',day:2,t:375,time:'6:15 AM – 7:45 AM',loc:'terraces',legOut:'25 min drive back for breakfast',go:'detail.html#item=sunrise'},
  {k:'pick',name:'Tea picking with a grower',desc:'1h 45m · Small group',price:34,unit:'per person',img:'pool-tea-path',ic:'tea',day:2,t:975,time:'4:15 PM – 6:00 PM',loc:'teahill',tail:'20 min drive back to the old town',go:'detail.html#item=teapicking'},
  {k:'inn',name:'Old Street Courtyard Inn',price:72,unit:'per night',img:'door',go:'detail.html#item=inn'},
  {k:'bridge',name:'Covered bridge and stream walk',desc:'Guided · 1h 15m · Day 1',price:12,unit:'per person',img:'pool-stone-bridge',ic:'walk',day:1,t:900,time:'3:00 PM – 4:15 PM',loc:'bridge'},
  {k:'lantern',name:'Lantern-lit old street walk',desc:'Guided · 1 hour · Day 1 evening',price:9,unit:'per person',img:'pool-street-lantern',ic:'walk',day:1,t:1215,time:'8:15 PM – 9:15 PM',loc:'street'},
  {k:'opera',name:'Huizhou opera night',desc:'Ancestral hall · 1 hour · Day 2',price:16,unit:'per person',img:'pool-street-dusk',ic:'ticket',day:2,t:1200,time:'8:00 PM – 9:00 PM',loc:'hall'},
  {k:'market',name:'Morning market walk',desc:'With a local cook · 1 hour · Day 3',price:8,unit:'per person',img:'pool-alley-buckets',ic:'fork',day:3,t:465,time:'7:45 AM – 8:45 AM',loc:'market',legOut:'10 min walk back to your stay'},
  {k:'guide',name:'English-speaking guide',desc:'All of Day 2 · Meets you at your stay',price:45,unit:'per group',flat:1,img:'pool-terrace-person',ic:'user',day:2,t:-1,time:'All day',svc:1},
  {k:'pickup',name:'Station pickup by the hosts',desc:'Private car · 20 min · Day 1',price:28,unit:'per trip',flat:1,img:'pool-village-reflect2',ic:'car',day:1,t:869,time:'On arrival · 20 min to your stay',loc:'station',legOut:null,move:1,svc:1}];
const addon=k=>ADD.find(a=>a.k===k);
const tixSum=k=>S.tix[k]&&S.tix[k].reduce((s,q,i)=>s+q*TIX[k][i],0);
const addCost=a=>tixSum(a.k)||(a.flat?a.price:a.price*S.pax);

// ───────── 价格 ─────────
function money(){
  if(typeof customMoney==='function'){const ov=customMoney();if(ov)return ov}
  const dCnt=tripDays(),nights=Math.max(0,dCnt-1);
  const n=S.pax,rooms=Math.ceil(n/2),night=nightly();
  const adds=S.added.map(addon),items=2+adds.length+(S.cook?1:0);
  const rows=[];
  if(nights>0)rows.push({k:'stay',name:'Stay',note:`${pl(nights,'night')} × US$${night}${rooms>1?` × ${rooms} rooms`:''}`,lo:nights*night*rooms});
  const baseMeals=(S.lighter?2:3)-(S.cook?1:0);
  const meals=dCnt===3?baseMeals:Math.max(1,Math.round(baseMeals*(dCnt/3)));
  const foodLo=dCnt===3?((S.lighter?22:36)-(S.cook?12:0))*n:Math.round((((S.lighter?22:36)-(S.cook?12:0))*dCnt/3))*n;
  const locLo=dCnt===3?53:Math.max(18,Math.round(53*dCnt/3));
  const locHi=dCnt===3?133:Math.max(45,Math.round(133*dCnt/3));
  rows.push(
    {k:'tix',name:'Tickets and experiences',note:n>1?`${pl(items,'item')} for ${n}`:pl(items,'item'),lo:(tixSum('huangling')||20*n)+(dCnt>=3?(S.teaSwapped?32*n:tixSum('tea')||29*n):0)+(S.cook?26*n:0)+adds.reduce((s,a)=>s+addCost(a),0)},
    {k:'food',name:'Food',note:`${pl(meals,'meal')}, estimated`,lo:foodLo},
    {k:'local',name:'Local transfers',note:'estimated',lo:locLo,hi:locHi});
  if(S.city)rows.push({k:'train',name:'Trains',note:`${S.city} – Wuyuan, both ways`,lo:CITY[S.city].fare*2*n});
  const lo=rows.reduce((s,r)=>s+r.lo,0),hi=rows.reduce((s,r)=>s+(r.hi||r.lo),0);
  return{rows,text:`US$${lo}–${hi}`};
}
let shown=money().text,wasT=0;
function renderMoney(changed){
  if(window.DVB09&&(DVB09.hasScenarioOverride()||(!window.DVB03_ACTIVE_TRIP&&!(DVB09.isYielding&&DVB09.isYielding())))){
    renderFacts();
    DVB09.render(!!changed);
    return;
  }
  const m=money(),t=$('#total'),b=$('#bottom');
  const isGroup=S.pax>=7;
  const totalDisp=isGroup?'Group quote':m.text;
  if(changed&&totalDisp!==shown){$('#was').textContent=shown;$('#was').hidden=isGroup;clearTimeout(wasT);wasT=setTimeout(()=>{$('#was').hidden=true},5000);   // 划掉的旧价只陪着这次改动的轻提示，5 秒后一起消失
    t.classList.remove('is-changed');void t.offsetWidth;t.classList.add('is-changed')}
  if(changed===false)$('#was').hidden=true;
  shown=totalDisp;t.textContent=totalDisp;$('#total2').textContent=totalDisp;
  t.classList.toggle('is-struck',!isGroup&&S.expired);$('#total2').classList.toggle('is-struck',!isGroup&&S.expired);
  if(S.expired||isGroup)$('#was').hidden=true;
  renderFacts();
  $('#bar').innerHTML=isGroup?'':m.rows.map(r=>`<i style="flex:${r.lo}"></i>`).join('');
  $('#rows').innerHTML=isGroup?'':m.rows.map(r=>`<li data-k="${r.k}"><i></i><p>${r.name}<span>${r.note}</span></p><b>US$${r.lo}${r.hi?'–'+r.hi:''}</b></li>`).join('');
  const tr=S.city?`with trains from ${S.city}`:'transport not included yet';
  $('#bsub').innerHTML=isGroup?`7+ travellers (${S.pax}) · custom group quote`:S.expired?'Prices may have changed':S.sent.length?`<span class="x">Quote requested · Reference </span><span class="xn">Ref. </span>${nw(REF)}`:`Estimate for ${paxText()}<span class="x"> · ${tr}</span>`;
  $('#budgetsub').textContent=isGroup?'7+ travellers switch to group quote mode — retail single-item totals are hidden.':S.expired?'Prices may have changed':S.city?`With trains from ${S.city}`:'Transport to Wuyuan not included yet';
  $('#budgethead').textContent=isGroup?`Group quote · ${S.pax} travellers`:`Estimate for ${S.pax===1?'one':paxText()} · nothing is charged yet`;
  // 底部按钮：生成中不可点；报价过期多一个刷新；已询价换成查看入口加参考号
  const a=$('#acts');b.classList.toggle('is-building',S.building);b.classList.toggle('has-two',!isGroup&&S.expired);b.classList.toggle('is-sent',S.sent.length>0&&!S.expired);
  if(S.building){$('#bsub').innerHTML='<i class="spin"></i>Building your trip…';a.innerHTML='<button class="btn btn--l btn--brand" id="cta" disabled>Request quotes</button>';return}
  const off=S.offline?' disabled':'';
  a.innerHTML=(!isGroup&&S.expired?`<button class="btn btn--l btn--line btn--plain" id="refresh"${off}>Refresh prices</button>`:'')+
    (S.sent.length?`<button class="btn btn--l btn--line btn--plain" id="cta" data-sent>View quote requests</button>`
      :`<button class="btn btn--l btn--brand" id="cta"${off}>${isGroup?'Request group quotes':'Request quotes'}</button>`);
}

// ───────── 每天的安排 ─────────
// 每天是一串站点，推荐产品按开始时间插进去。相邻两站之间那段路的文字由两站的位置算出来（legText），
// 所以换住处、增删站点、调整顺序之后会跟着变。loc 是位置；老城里的几处按沿老街的米数排
function dayStops(){
  const dCnt=tripDays(),nights=Math.max(0,dCnt-1);
  const c=S.city&&CITY[S.city],night=nightly(),dLast=md(addDays(S.start,Math.max(0,dCnt-1))),st=STAYS[S.stay];
  const d1=[],d3l=[];
  if(c)d1.push({id:'trainOut',move:1,train:1,ic:'train',name:`${S.city} to Wuyuan`,time:`${c.out} · ${c.dur} · Direct train`,price:`about US$${c.fare}`,priceUnit:'One-way / person',t:c.t,loc:'station'});
  if(nights>0)d1.push({id:'stayIn',hotel:1,img:st.img,ic:'bed',name:`Check in · ${st.name}`,time:'2:30 PM',hotelDates:`${range()} · ${pl(nights,'night')}`,hotelRoom:`${STAYS[S.stay].rooms[S.room[S.stay]].n} · Breakfast included`,hotelPolicy:'Free cancellation 3 days before check-in',nights,listedStay:Boolean(st.listedSingleId),price:`US$${night*nights*Math.ceil(S.pax/2)}`,priceUnit:`${pl(nights,'night')} total`,in:1,upd:S.stay==='inn',go:st.listedSingleId?`#listed-stay-${st.listedSingleId}`:'',attrs:st.listedSingleId?`data-listed-stay="${st.listedSingleId}"`:'',t:870,loc:S.stay});
  d1.push(
    {id:'street',img:'street',ic:'walk',name:'Old street walk',desc:'White-walled lanes, wooden tea shops and quiet river views along the old town.',kindLabel:'Place',pickTag:'Pick',time:'4:30 PM – 5:30 PM',t:990,loc:'street'},
    S.cook?{id:'cook',img:'lunch',ic:'fork',name:'Home cooking class and dinner',desc:'Cook three seasonal Jiangxi dishes with a local family host.',kindLabel:'Direct add-on',pickTag:'Bookable',priceUnit:'Direct',time:'5:45 PM – 8:00 PM',price:'US$26',in:1,upd:1,t:1065,loc:'cookhome'}
      :{id:'river',img:'river',ic:'fork',name:'Dinner by the river',desc:'Local freshwater fish, stir-fried greens and rice wine beside the stream.',kindLabel:'Dining',pickTag:'Pick',priceUnit:'Est.',time:'6:30 PM – 8:00 PM',price:'about US$12',t:1110,loc:'river'});
  const hu={id:'huangling',img:'huangling',ic:'gate',name:'Huangling Village',desc:'Hillside Huizhou village known for stepped gables, cable car views and drying terraces.',kindLabel:'Direct add-on',pickTag:'Bookable',priceUnit:'Direct',price:usd(tixSum('huangling')||20),in:1,go:'detail.html#type=ticket',loc:'huangling'},
    lu={id:'lunch',img:'lunch',ic:'fork',name:'Lunch in the village',desc:'Relaxed farmhouse meal overlooking the valley terraces.',kindLabel:'Dining',pickTag:'Pick',priceUnit:'Est.',price:'about US$10',loc:'lunch'},
    te={id:'terraces',img:'terraces',ic:'terrace',name:'Terraced fields walk',desc:'Gentle ridge loop through golden rice terraces with wide valley views.',kindLabel:'Place',pickTag:'Pick',price:'Free',isFree:1,loc:'terraces'};
  const d2=S.lighter?[{...te,time:'9:00 AM – 10:30 AM',upd:1,t:540},{...hu,time:'11:00 AM – 2:00 PM',t:660},{...lu,time:'2:15 PM – 3:15 PM',t:855,tail:'Afternoon free · 25 min drive back when you’re ready'}]
    :[{...hu,time:'9:00 AM – 12:00 PM',t:540},{...lu,time:'12:30 PM – 1:30 PM',t:750},{...te,time:'2:30 PM – 4:00 PM',t:870},
      {id:'dinner',img:'door',ic:'fork',name:'Set dinner near your stay',desc:'Seasonal clay-pot dishes a short walk from your guesthouse.',kindLabel:'Dining',pickTag:'Pick',priceUnit:'Est.',time:'6:30 PM',price:'about US$14',t:1110,loc:'dinner'}];
  d3l.push(S.teaSwapped?{id:'tea2',img:'pool-tea-pour',ic:'tea',name:'Tea tasting at a hillside tea house',desc:'Small-batch Wuyuan green tea poured beside the mountain garden.',kindLabel:'Direct add-on',pickTag:'Bookable',priceUnit:'Direct',time:'9:30 AM – 11:30 AM',price:'US$32',in:1,upd:1,t:570,loc:'teahouse2'}
    :{id:'tea',img:'tea',ic:'tea',name:'Tea tasting at a courtyard teahouse',desc:'Guided tasting of three Wuyuan harvests in a quiet timber courtyard.',kindLabel:'Experience',pickTag:'Bookable',priceUnit:'',time:'9:30 AM – 11:30 AM',price:usd(tixSum('tea')||29),in:!S.teaGone,gone:S.teaGone&&`No longer available on ${dLast}`,go:!S.teaGone&&'detail.html#item=tea',t:570,loc:'teahouse'},
    {id:'stayOut',img:st.img,ic:'bed',name:`Check out · ${st.name}`,desc:'Store bags at the front desk anytime before your departure.',kindLabel:'Stay',pickTag:'',time:'12:00 PM',go:st.href,out:1,t:720,loc:S.stay});
  if(c)d3l.push({id:'trainBack',move:1,train:1,ic:'train',name:`Wuyuan to ${S.city}`,time:`${c.back} · ${c.dur} · Direct train`,price:`about US$${c.fare}`,priceUnit:'One-way / person',t:800,loc:'station'});
  let days=[d1,d2,d3l];
  if(dCnt===2){
    d2.push({id:'stayOut',img:st.img,ic:'bed',name:`Check out · ${st.name}`,desc:'Store bags at the front desk anytime before your departure.',kindLabel:'Stay',pickTag:'',time:'12:00 PM',go:st.href,out:1,t:720,loc:S.stay});
    if(c)d2.push({id:'trainBack',move:1,train:1,ic:'train',name:`Wuyuan to ${S.city}`,time:`${c.back} · ${c.dur} · Direct train`,price:`about US$${c.fare}`,priceUnit:'One-way / person',t:800,loc:'station'});
    days=[d1,d2];
  }else if(dCnt===1){
    if(c)d1.push({id:'trainBack',move:1,train:1,ic:'train',name:`Wuyuan to ${S.city}`,time:`${c.back} · ${c.dur} · Direct train`,price:`about US$${c.fare}`,priceUnit:'One-way / person',t:800,loc:'station'});
    days=[d1];
  }
  for(const a of S.added.map(addon)){const list=days[a.day-1];if(!list)continue;let i=list.findIndex(o=>o.t>a.t);if(i<0)i=list.length;
    list.splice(i,0,{id:a.k,img:a.img,ic:a.ic,name:a.name,desc:a.desc||'Local add-on synced with your trip.',kindLabel:'Experience',pickTag:'Bookable',priceUnit:'',time:a.time,price:usd(addCost(a)),in:1,go:a.go,t:a.t,loc:a.loc,legOut:a.legOut,tail:a.tail,move:a.move,svc:a.svc,added:1})}
  return days;
}
function legText(a,b){
  if(a.legOut!==undefined)return a.legOut;
  if(!a.loc||!b.loc||a.loc===b.loc)return null;
  const sp=S.stay==='inn'?450:0,POS={lakeside:0,bridge:300,inn:450,street:450,cookhome:600,market:700,hall:850,river:1100,dinner:sp+150};
  const grp=l=>l in POS?'old':['huangling','lunch','terraces'].includes(l)?'hl':l,ga=grp(a.loc),gb=grp(b.loc);
  if(ga==='old'&&gb==='old'){const m=Math.abs(POS[a.loc]-POS[b.loc]);return m<80?'Right outside · 1 min walk':`${m} m · ${Math.ceil(m/75)} min walk`}
  if(ga==='hl'&&gb==='hl')return '600 m · 8 min walk';
  const t={'hl|old':'25 min drive','old|teahouse':'2.1 km · 8 min drive','old|teahouse2':'3.4 km · 12 min drive','hl|teahill':'10 min drive','old|teahill':'20 min drive','old|station':'20 min taxi'}[[ga,gb].sort().join('|')]||'30 min drive';
  return t+(ga==='station'&&gb==='old'?' to your stay':gb==='station'?' to the station':gb==='old'&&(ga==='hl'||ga==='teahill')?' back to the old town':'');
}
// 画的时候把站点和它们之间的路摊平；一天最后一站可以带一句收尾（tail）
const dayData=()=>dayStops().map(list=>list.flatMap((o,i)=>{const t=i<list.length-1?legText(o,list[i+1]):o.tail;return t?[o,{leg:t}]:[o]}));
// 由每天的站点算出来的几句话：一天几站、有没有早起、一共几个地方。增删站点后跟着变
function facts(){
  const days=dayStops(),n=days.map(l=>l.filter(o=>!o.move&&!o.svc).length),lo=Math.min(...n),hi=Math.max(...n);
  const early=days.map((l,i)=>l.some(o=>!o.move&&o.t>=0&&o.t<540)?i+1:0).filter(Boolean);
  return{stops:lo===hi?`${pl(lo,'stop')} a day`:`${lo}–${hi} stops a day`,places:days.flat().filter(o=>!o.move&&!o.svc&&!o.out).length,
    early:!early.length?'nothing before 9 AM':early.length===1?`one early start on Day ${early[0]}`:`early starts on Day ${early.join(' and Day ')}`};
}
function renderFacts(){
  const f=facts(),dCnt=tripDays(),nights=Math.max(0,dCnt-1);
  $('#herofacts').textContent=`${pl(f.places,'place')} · ${nights?`${pl(nights,'night')} in one stay`:'day trip'} · ${f.early}`;
  const hl=$('.hero-lead');
  if(hl&&!isCustomTrip()&&h.get('b04')!=='long'){
    hl.textContent=dCnt===3
      ?'Hill villages, old streets and a slow tea morning. You stay in the old town for both nights, so there is no repacking.'
      :(nights===0
        ?'Hill villages, old streets and a slow tea morning — an unhurried Wuyuan day trip.'
        :`Hill villages, old streets and a slow tea morning. You stay in the old town for all ${pl(nights,'night')}, so there is no repacking.`);
  }
  if($('#factstops'))$('#factstops').textContent=`${f.stops}, ${f.early}`;
  if($('#factcost'))$('#factcost').innerHTML=`About ${nw(money().text)} for ${S.pax===1?'one':paxText()}`;
  $$('[data-places]').forEach(e=>e.textContent=f.places===1?'The 1 place':`All ${f.places} places`);
}
const stopHTML=(o,fresh=[])=>{
  if(!o.id&&o.leg)return `<li class="leg"><i></i><span>${o.leg}</span></li>`;
  const icName=o.ic||'pin';
  const node=`<span class="rail-node-dot" aria-hidden="true">${ic(icName)}</span>`;
  const updTag=o.upd?`<span class="tag--upd${fresh.includes(o.id)?'':' is-still'}">Updated</span>`:'';
  const titleEl=o.go?`<a class="golink" href="${o.go}">${o.name}</a>`:o.name;
  const extraCls=o.extraCls?` ${o.extraCls}`:'';
  const extraAttrs=o.attrs?` ${o.attrs}`:'';
  const idAttr=o.domId?` id="${o.domId}"`:'';
  const dataIdAttr=o.id?` data-id="${o.id}"`:'';
  // Archetype A: Transport bar / compact no-photo card (custom stop, business anchor, paid pickup, external flight)
  if(o.move||(!o.hotel&&!o.img)){
    const moveEnd=o.endHtml!=null
      ?o.endHtml
      :`${o.price?`<span class="dc-price-col num"><strong${o.gone?' class="struck"':''}>${o.price}</strong>${o.priceUnit?`<small>${o.priceUnit}</small>`:''}</span>`:''}${o.noChev?'':ic('chev','ic ic-16')}`;
    const metaRow=(o.time||o.kindLabel||o.metaExtraHtml||updTag)
      ?`<div class="stop-meta-row">${(o.time||o.kindLabel||updTag)?`<p class="time num">${o.time?`<span class="time-t">${o.time}</span>`:''}${o.kindLabel?`<span class="stop-kind">${o.kindLabel}</span>`:''}${updTag}</p>`:''}${o.metaExtraHtml||''}</div>`:'';
    return `<li class="stop stop--move${o.svc?' stop--svc':''}${o.gone?' is-gone':''}${extraCls}"${idAttr}${dataIdAttr}${extraAttrs}>${node}<div class="dc-move-info"><h4>${ic(icName,'ic ic-16')}${titleEl}</h4>${o.desc?`<p class="dc-place-sub">${o.desc}</p>`:''}${metaRow}${o.noteHtml?`<p class="note">${o.noteHtml}</p>`:''}</div><div class="end">${moveEnd}</div></li>`;
  }
  const normImg=im=>!im?'':(/^img\//i.test(im)?im:(/\.(?:jpg|jpeg|png|webp)$/i.test(im)?`img/${im}`:`img/${im}.jpg`));
  // Archetype B: Hotel check-in card (elevated pure white card, zero border, 204x136 3:2 photo, honest data — no fake ratings)
  if(o.hotel){
    const effPax=o.pax!=null?o.pax:(S.pax||1);
    const rooms=o.rooms!=null?o.rooms:((window.DVB09&&DVB09.getRooms&&DVB09.getRooms())||Math.ceil(effPax/2));
    const nCnt=o.nights||2;
    const nTxt=`${nCnt} ${nCnt===1?'night':'nights'}`;
    const badge=o.hotelBadge||(rooms>1?`${nTxt} · ${rooms} rooms`:`${nTxt} · 1 room`);
    const isListedHotel=Boolean(o.listedStay||(o.attrs&&/data-listed-stay=/.test(o.attrs)));
    const stayKindTag=`<span class="dc-stay-tag${isListedHotel?' is-bookable':' is-ref'}">${isListedHotel?'Bookable':'Reference stay'}</span>`;
    return `<li class="stop stop--hotel${o.gone?' is-gone':''}${extraCls}"${idAttr}${dataIdAttr}${extraAttrs}>${node}<div class="ph"><img src="${normImg(o.img)}" alt=""></div><div class="dc-card-body"><div class="dc-hotel-top"><div><h4>${titleEl}</h4><div class="stop-meta-row"><p class="time num"><span class="time-t">${o.hotelDates||o.time}</span>${updTag}</p>${stayKindTag}</div></div><span class="dc-hotel-badge">${badge}</span></div><div class="dc-hotel-bottom"><div style="min-width:0;flex:1"><div class="dc-hotel-room">${o.hotelRoom||''}</div><p class="sub" style="font-size:12px;line-height:16px;margin-top:2px">${o.hotelPolicy||''}</p></div><div class="end"><span class="dc-price-col dc-hotel-price num"><strong>${o.price||''}</strong><small>${o.priceUnit||`${nTxt} total`}</small></span></div></div></div></li>`;
  }
  // Archetype C: Place / Bookable add-on / Dining card (neutral recessed #F5F5F5 r18, 204x136 3:2 photo + 2.5px #44B885 meta line)
  const imgSrc=normImg(o.img);
  const priceBlock=o.isFree
    ?`<span class="dc-price-col num"><strong>Free</strong><small>No ticket</small></span>`
    :o.price?`<span class="dc-price-col num">${o.priceStruck?`<span class="struck">${o.priceStruck}</span>`:''}<strong${o.gone?' class="struck"':''}>${o.price}</strong>${o.priceUnit?`<small>${o.priceUnit}</small>`:(o.pickTag==='Bookable'?'':'<small>Est.</small>')}</span>`:'';
  const placeEnd=o.endHtml!=null
    ?o.endHtml
    :`${priceBlock}${o.gone?'<button class="btn btn--s btn--line" data-replace>Replace</button>':''}`;
  const hasMeta=o.time||o.kindLabel||o.pickTag||o.metaExtraHtml||updTag;
  const noteBlock=o.noteHtml?`<p class="note">${o.noteHtml}</p>`:(o.gone&&typeof o.gone==='string'?`<p class="note num">${ic('alert')}<span>${o.gone}</span></p>`:'');
  return `<li class="stop stop--place${o.svc?' stop--svc':''}${o.gone?' is-gone':''}${extraCls}"${idAttr}${dataIdAttr}${extraAttrs}>${node}<div class="ph"><img src="${imgSrc}" alt=""></div><div class="dc-card-body"><div class="dc-place-info"><h4>${titleEl}</h4>${o.desc?`<p class="dc-place-sub">${o.desc}</p>`:''}${hasMeta?`<div class="stop-meta-row"><p class="time num">${o.time?`<span class="time-t">${o.time}</span>`:''}${o.kindLabel?`<span class="stop-kind">${o.kindLabel}</span>`:''}${o.pickTag?`<span class="stop-pick">${o.pickTag}</span>`:''}${updTag}</p>${o.metaExtraHtml||''}</div>`:''}${noteBlock}</div><div class="end">${placeEnd}</div></div></li>`;
};
function syncDayCount(day){
  const p=$(`.daypanel[data-panel="${day}"]`);if(!p)return;
  const n=$$('.stops>.stop:not(.stop--move):not(.stop--svc)',p).length+$$('.stops>.stop.is-custom',p).length;
  const hasTrain=!!$('.stops>.stop[data-id*="train"]',p)||$$('.stops>.stop.stop--move',p).some(x=>/rail|train/i.test(x.textContent));
  const cnt=$('.day-stop-count',p);if(cnt)cnt.textContent=`${pl(n,'stop')}${hasTrain?' · 1 train':''}`;
}
// Calendar mode renderer synced with live dayStops()
let itMode='cards';
const isCustomTrip=()=>!!window.DVB03_ACTIVE_TRIP||!!(h.get('tid')&&h.get('tid')!=='wuyuan');
function renderCalendarView(){
  const box=$('#cal-view');if(!box)return;
  if(isCustomTrip()){
    const ps=$$('#daypanels-stack .daypanel');
    const hdr=($('#segdates')?.textContent||'').trim();
    box.innerHTML=`<div class="cal-head-row"><h4>${esc(hdr)}</h4><span class="sub">Click any block to jump to that day card</span></div><div class="cal-cols">${ps.map((p,i)=>{
      const ttl=($('.day-date-txt',p)?.textContent||`Day ${i+1}`).trim();
      const stayEl=$('.stop--hotel h4',p);
      const stNm=stayEl?stayEl.textContent.replace(/^Check in\s*·\s*/i,'').trim():'';
      const items=$$('.stops > li.stop',p).map(li=>({tm:($('.time-t',li)?.textContent||'').trim(),nm:($('h4',li)?.textContent||'').trim(),htl:li.classList.contains('stop--hotel')}));
      return `<div class="cal-col"><div class="cal-col-head num">${esc(ttl)}</div>${stNm?`<div class="cal-stay">${esc(stNm)}</div>`:''}${items.map(o=>`<button type="button" class="cal-item${o.htl?' is-hotel':''}" data-calday="${i+1}"><span class="tm num">${esc(o.tm)}</span><span class="nm">${esc(o.nm)}</span></button>`).join('')}</div>`;
    }).join('')}</div>`;
    $$('[data-calday]',box).forEach(b=>b.onclick=()=>{setItMode('cards');showDay(b.dataset.calday,true)});
    return;
  }
  const days=dayStops(),st=STAYS[S.stay],dCnt=tripDays(),nights=Math.max(0,dCnt-1);
  const colsHtml=Array.from({length:dCnt},(_,i)=>{
    const dt=addDays(S.start,i),list=days[i]||[];
    const stayBar=nights===0?'':(i<nights?`<div class="cal-stay">${st.name}</div>`:`<div class="cal-stay" style="background:var(--fill);color:var(--ink-2)">Check out</div>`);
    const itemsHtml=list.length
      ?list.map(o=>`<button type="button" class="cal-item${o.hotel?' is-hotel':''}" data-calday="${i+1}"><span class="tm num">${o.time||''}</span><span class="nm">${o.name}</span></button>`).join('')
      :`<button type="button" class="cal-item" data-calday="${i+1}"><span class="tm num">Flexible</span><span class="nm">Open day · Add stops</span></button>`;
    return `<div class="cal-col"><div class="cal-col-head num">${WD[dt.getDay()]}, ${md(dt)}</div>${stayBar}${itemsHtml}</div>`;
  }).join('');
  box.innerHTML=`<div class="cal-head-row"><h4>${range()}, ${S.start.getFullYear()}</h4><span class="sub">Click any block to jump to that day card</span></div><div class="cal-cols${dCnt>5?' is-long':''}">${colsHtml}</div>`;
  $$('[data-calday]',box).forEach(b=>b.onclick=()=>{setItMode('cards');showDay(b.dataset.calday,true)});
}
function setItMode(m){
  itMode=m;
  const cal=$('#cal-view'),city=$('#it-city-block');
  if(cal)cal.hidden=m!=='calendar';
  if(city)city.hidden=m==='calendar';
  $$('[data-itmode]').forEach(b=>{const on=b.dataset.itmode===m;b.classList.toggle('is-active',on);b.setAttribute('aria-selected',String(on))});
  if(m==='calendar')renderCalendarView();
}
function syncDayPanels(dCnt){
  if(isCustomTrip()||h.get('b04')==='long')return;
  const stack=$('#daypanels-stack'),bar=$('.day-strip .days'),st=STAYS[S.stay];
  for(let n=1;n<=3;n++){const p=$(`.daypanel[data-panel="${n}"]`);if(p)p.hidden=n>dCnt}
  // 清理多余的扩展日卡
  $$('.daypanel[data-extra-day]',stack||document).forEach(p=>{if(+p.dataset.panel>dCnt)p.remove()});
  // 按需追加 Day 4..dCnt 扩展日卡（复用 B04 空天组件）
  if(stack&&dCnt>3){
    for(let n=4;n<=dCnt;n++){
      let p=$(`.daypanel[data-panel="${n}"]`,stack);
      const dt=addDays(S.start,n-1),dtTxt=`${WD[dt.getDay()]}, ${md(dt)}`;
      if(!p){
        p=document.createElement('article');
        p.className='daypanel';p.id=`day-${n}`;p.dataset.panel=String(n);p.dataset.extraDay='1';
        p.innerHTML=`<div class="day-card-body"><div class="day-section-head"><div class="daysum"><b>Day ${n} · Wuyuan</b><div class="day-meta-pills num"><span class="day-meta-pill">${ic('clock','ic ic-16')}<span class="day-date-txt">${dtTxt}</span></span><span class="day-meta-pill">${ic('bed','ic ic-16')}<span>Inherits ${esc(st.name)}</span></span></div></div></div><div class="b04-empty-day"><strong>Empty day ready</strong><p>Add stops yourself, or let AI fill this day.</p><div class="b04-empty-acts"><button type="button" class="btn btn--s btn--brand-soft" data-ed-add>Add stops</button><button type="button" class="btn btn--s btn--line" data-ed-ai>Plan with AI</button></div></div></div>`;
        stack.append(p);
        if(window.DVB04&&DVB04.bindEmptyDayCard)DVB04.bindEmptyDayCard(p,n,'Wuyuan');
        else setTimeout(()=>{if(window.DVB04&&DVB04.bindEmptyDayCard)DVB04.bindEmptyDayCard(p,n,'Wuyuan')},320);
      }else{
        const dTxt=$('.day-date-txt',p);if(dTxt)dTxt.textContent=dtTxt;
      }
    }
  }
  if(bar){
    const curOn=Math.min(dCnt,Math.max(1,+($('.day.is-on',bar)?.dataset.day||1)));
    const curBtns=$$('.day',bar);
    if(curBtns.length!==dCnt){
      bar.innerHTML=Array.from({length:dCnt},(_,i)=>{
        const dt=addDays(S.start,i),n=i+1,on=n===curOn;
        return `<button class="day${on?' is-on':''}" role="tab" data-day="${n}" aria-selected="${on}"><span class="wk">${WD[dt.getDay()]}</span><span class="dt">${dt.getDate()}</span><span class="dbar"></span><i class="upd"></i></button>`;
      }).join('');
      $$('.day',bar).forEach(d=>d.onclick=()=>{showDay(d.dataset.day,true);d.classList.remove('has-upd')});
    }else{
      curBtns.forEach((d,i)=>{const dt=addDays(S.start,i),dot=d.classList.contains('has-upd');d.innerHTML=`<span class="wk">${WD[dt.getDay()]}</span><span class="dt">${dt.getDate()}</span><span class="dbar"></span><i class="upd"></i>`;d.classList.toggle('has-upd',dot)});
    }
  }
}
// 重画并把还在的条目从旧位置滑到新位置；fresh 里的条目浅绿底闪一次
function renderDays(fresh=[],flip=fresh.length>0){
  const dCnt=tripDays(),nights=Math.max(0,dCnt-1);
  syncDayPanels(dCnt);
  const old=new Map($$('.daypanel .stop').map(e=>[e.dataset.id,e.getBoundingClientRect().top]));
  const animate=old.size&&flip;
  dayData().forEach((list,i)=>{const p=$(`.daypanel[data-panel="${i+1}"]`);if(!p)return;
    const ol=$('.stops',p);if(ol)ol.innerHTML=list.map(o=>stopHTML(o,fresh)).join('');
    const n=list.filter(o=>o.id&&!o.move&&!o.svc).length,t=list.some(o=>o.train);
    const cnt=$('.day-stop-count',p);if(cnt)cnt.textContent=`${pl(n,'stop')}${t?' · 1 train':''}`;
    const dt=addDays(S.start,i),dTxt=$('.day-date-txt',p);if(dTxt)dTxt.textContent=`${WD[dt.getDay()]}, ${md(dt)}`;
    const firstNonMove=list.find(o=>o.id&&!o.move&&o.time),clk=$('.day-clock-txt',p);
    if(clk&&firstNonMove)clk.textContent=(firstNonMove.time.split('–')[0]||'').trim();
  });
  const d0=S.start;
  if($('#it-rail-day'))$('#it-rail-day').textContent=String(d0.getDate());
  if($('#it-rail-wk'))$('#it-rail-wk').textContent=WD[d0.getDay()];
  if($('#it-city-dates'))$('#it-city-dates').textContent=nights?`${range()} · ${pl(nights,'night')}`:`${range()} · 1 day`;
  if($('#it-trav-count'))$('#it-trav-count').textContent=paxText();
  if($('#it-trav-dates'))$('#it-trav-dates').textContent=`${range()}, ${S.start.getFullYear()} · ${pl(dCnt,'day')}${nights?` ${pl(nights,'night')}`:''}`;
  const secSub=$('#s-days .sec-head .sub');if(secSub&&!isCustomTrip()&&h.get('b04')!=='long')secSub.textContent=`${pl(dCnt,'day')} · Beijing Time`;
  if(itMode==='calendar')renderCalendarView();
  if(animate)for(const e of $$('.daypanel .stop')){
    const was=old.get(e.dataset.id),dy=was==null?null:was-e.getBoundingClientRect().top;
    if(dy==null)e.animate(reduce?[{opacity:0},{opacity:1}]:[{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'none'}],{duration:250,easing:'cubic-bezier(.2,0,0,1)'});
    else if(Math.abs(dy)>1&&!reduce)e.animate([{transform:`translateY(${dy}px)`},{transform:'none'}],{duration:520,easing:'cubic-bezier(.2,0,0,1)'});
  }
  for(const id of fresh)$$(`.stop[data-id="${id}"]`).forEach(e=>e.classList.add('is-flash'));
}
function renderMeta(){
  if(isCustomTrip()){
    const rec=window.DVB03_ACTIVE_TRIP;
    if(rec){$$('[data-name]').forEach(e=>e.textContent=S.name||rec.name);document.title=`DVGO · ${S.name||rec.name}`}
    if(window.DVNav)DVNav.account(S.loggedIn);
    return;
  }
  $$('[data-name]').forEach(e=>e.textContent=S.name);document.title=`DVGO · ${S.name}`;
  const sd=$('#segdates'),sp=$('#segpax'),sb=$('#segbudget'),tc=$('#tcmeta'),td=$('#teadate'),wh=$('#whywh');
  if(sd&&sd.firstChild)sd.firstChild.textContent=range();
  if(sp&&sp.firstChild)sp.firstChild.textContent=paxText();
  if(sb){const hasBud=!!S.budget;sb.textContent=budgetSegText(S.budget,S.budgetCur);sb.classList.toggle('ph0',!hasBud)}
  if(tc)tc.textContent=`${range()} · ${paxText()}`;
  if(td)td.textContent=`Tea tasting on ${md(addDays(S.start,Math.min(2,tripDays()-1)))}`;
  $$('.sup-fit li').forEach(li=>{const t=li.lastChild;if(t&&/Solo travellers|Groups of/.test(t.textContent))t.textContent=S.pax===1?'Solo travellers':`Groups of ${S.pax}`});
  if(wh)wh.textContent=S.pax===1?'Runs slow village walks for solo travellers, which is what you asked for.':`Runs slow village walks for small groups like your ${S.pax}, at the pace you asked for.`;
  if(window.DVNav)DVNav.account(S.loggedIn);
}
function renderSups(){
  $$('[data-quote]').forEach(b=>{const on=S.sent.includes(b.dataset.quote);
    if(on){b.className='btn btn--m btn--added';b.innerHTML=`<i>${ic('check')}</i>Quote requested`;b.disabled=true}
    else b.disabled=S.offline});
  const ak=$('#askall');if(ak)ak.hidden=S.sent.length===3;
}
const renderAll=()=>{renderMeta();renderCards();renderDays();renderMoney();renderSups();syncChat()};
// 对话里跟着状态走的项：补出发城市问题与胶囊（已停问刹车或已填城市时自动隐藏）。正在跑一件事或生成中时不动
function syncChat(){if(job||S.building)return;const c=!!S.city;if(confirmBox)confirmBox.hidden=c;const hideAsk=c||!!window.DVPRD59_FOLLOW_PAUSED;if($('#citychips')){$('#citychips').hidden=hideAsk;$('#askcity').hidden=hideAsk}}

// ───────── 页签、日期条、手机上的 Chat / Trip ─────────
let tabLockUntil=0,suppressScrollCloseUntil=0;
$$('.tab').forEach(t=>t.onclick=()=>{
  const sec=$('#'+t.dataset.to);if(!sec)return;
  tabLockUntil=Date.now()+650;
  $$('.tab').forEach(x=>x.classList.toggle('is-on',x===t));
  const targetTop=Math.max(0,sec.offsetTop-16);
  scroll.scrollTo({top:targetTop,behavior:reduce?'auto':'smooth'});
});
scroll.addEventListener('scroll',()=>{if(Date.now()>=suppressScrollCloseUntil)closePop();if(Date.now()<tabLockUntil)return;
  const ids=['s-top','s-days','s-products','s-sups','s-budget'].filter(id=>{const el=$('#'+id);return el&&!el.hidden&&el.offsetHeight>0});
  const atEnd=scroll.scrollTop+scroll.clientHeight>=scroll.scrollHeight-24;
  let cur=atEnd?(ids[ids.length-1]||'s-top'):'s-top';
  if(!atEnd){const y=scroll.scrollTop+140;for(const id of ids)if($('#'+id).offsetTop<=y)cur=id;}
  $$('.tab').forEach(t=>{const on=t.dataset.to===cur;if(on&&!t.classList.contains('is-on'))t.scrollIntoView({block:'nearest',inline:'nearest'});t.classList.toggle('is-on',on)})},{passive:true});
const tabsNav=$('.tabs-nav');
function syncTabsFade(){
  if(!tabsNav)return;
  tabsNav.classList.toggle('has-more-l',tabsNav.scrollLeft>2);
  tabsNav.classList.toggle('has-more-r',tabsNav.scrollLeft+tabsNav.clientWidth<tabsNav.scrollWidth-2);
}
if(tabsNav){
  tabsNav.addEventListener('scroll',syncTabsFade,{passive:true});
  if(window.ResizeObserver){const ro=new ResizeObserver(syncTabsFade);ro.observe(tabsNav);$$('.tab',tabsNav).forEach(t=>ro.observe(t));}
  window.addEventListener('resize',syncTabsFade,{passive:true});
  syncTabsFade();
}
function showDay(n,doScroll){
  $$('.day').forEach(d=>{const on=d.dataset.day==n;d.classList.toggle('is-on',on);d.setAttribute('aria-selected',on)});
  $$('.daypanel').forEach(p=>p.hidden=false);
  if(doScroll){if(itMode==='calendar')setItMode('cards');$(`#day-${n}`)?.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'})}
}
$$('.day').forEach(d=>d.onclick=()=>{showDay(d.dataset.day,true);d.classList.remove('has-upd')});
$$('[data-itmode]').forEach(b=>b.onclick=()=>setItMode(b.dataset.itmode));
const wb=$('#it-weather-btn');if(wb)wb.onclick=()=>{const f=$('#it-forecast'),open=f.hidden;f.hidden=!open;wb.setAttribute('aria-expanded',String(open))};
const te=$('#it-trav-edit');if(te)te.onclick=()=>$('#segpax')?.click();
const markDay=n=>$(`.day[data-day="${n}"]`).classList.add('has-upd');
function setView(v){document.body.dataset.view=v;$$('.vseg button').forEach(b=>{const on=b.dataset.view===v;b.classList.toggle('is-on',on);b.setAttribute('aria-selected',on);if(on)b.classList.remove('has-upd')});if(v==='chat')chat.scrollTop=chat.scrollHeight}
$$('.vseg button').forEach(b=>b.onclick=()=>setView(b.dataset.view));
const tripChanged=()=>{if(document.body.dataset.view==='chat')$('.vseg [data-view=trip]').classList.add('has-upd')};
chat.addEventListener('click',e=>{if(e.target.closest('[data-go=top]')){setView('trip');scroll.scrollTo({top:0});$('#s-top h1').focus({preventScroll:true})}});
// 撤销之后收干净：日期分段和手机 Trip 上的绿点、底部划掉的旧价都不留
function tidy(...days){$$('.day').forEach(d=>{if(!days.length||days.includes(+d.dataset.day))d.classList.remove('has-upd')});$$('.vseg button').forEach(d=>d.classList.remove('has-upd'));$('#was').hidden=true}
// ───────── 推荐产品：前 3 个，See all 9 展开成全部；加入后真的进行程 ─────────
function renderCards(){
  const less=STAYS.lakeside.rooms[S.room.lakeside].p-72;
  $('#cards').innerHTML=(S.all?ADD:ADD.slice(0,3)).map(a=>{const inn=a.k==='inn',on=inn?S.stay==='inn':S.added.includes(a.k);
    const desc=inn?(on?'Your stay for both nights':less>0?`US$${less} less per night`:'On the old street · Breakfast'):a.desc;
    const btn=on?`<button class="btn btn--s btn--added" data-in="${a.k}" aria-haspopup="menu" aria-label="${a.name} is in your trip. Options"><i>${ic('check')}</i>In your trip</button>`
      :inn?`<a class="btn btn--s btn--line" href="${a.go}" aria-label="Compare ${a.name}">Compare</a>`:`<button class="btn btn--s btn--line" data-add="${a.k}" aria-label="Add ${a.name} to trip">Add to trip</button>`;
    return `<article class="card" data-card="${a.k}">${a.go?`<a class="golink" href="${a.go}">`:''}<div class="ph"><img src="img/${a.img}.jpg" alt=""></div><h4>${a.name}</h4><p>${desc}</p>${a.go?'</a>':''}<div class="card-foot"><span class="num">US$${a.price}<small>${a.unit}</small></span>${btn}</div></article>`}).join('');
  $('#seeall').textContent=S.all?'Show fewer':`See all ${ADD.length}`;$('#seeall').setAttribute('aria-expanded',S.all);
}
$('#seeall').onclick=()=>{S.all=!S.all;renderCards();if(!S.all)$('#s-products').scrollIntoView({block:'start'})};
function addItem(k,quiet){
  const a=addon(k);if(S.added.includes(k))return;S.added.push(k);
  renderCards();renderDays([k],true);renderMoney(true);$('#rows [data-k=tix]').classList.add('is-flash');markDay(a.day);tripChanged();
  if(!quiet)logChange({icon:a.ic,label:`${a.name} added`,key:`add:${k}`,lead:`Added ${a.name} to Day ${a.day}.`,toastMsg:`${a.name} added to Day ${a.day}`});
}
function removeItem(k){
  const a=addon(k);
  if(k==='inn'){S.stay='lakeside'}else{S.added=S.added.filter(x=>x!==k);delete S.tix[k]}
  renderCards();renderDays([],true);renderMoney(true);tripChanged();
  logChange(k==='inn'?{icon:'bed',label:'Stay changed back to Lakeside Guesthouse',key:'stay:inn',lead:'You’re back at Lakeside Guesthouse.',toastMsg:`${a.name} removed from your trip`}
    :{icon:a.ic,label:`${a.name} removed`,key:`remove:${k}`,lead:`Removed ${a.name} from Day ${a.day}.`,toastMsg:`${a.name} removed from your trip`});
}
$('#cards').addEventListener('click',e=>{
  const add=e.target.closest('[data-add]'),inn=e.target.closest('[data-in]');
  if(add)addItem(add.dataset.add);
  if(inn)menu(inn,'In your trip',`<button class="menu-item" role="menuitem" data-act="remove" data-k="${inn.dataset.in}">${ic('x','ic ic-18')}Remove from trip</button>`);
});
// Add a stop：把光标放进对话输入框，预填是哪一天
$$('.addstop').forEach(b=>b.onclick=()=>{const n=b.closest('.daypanel').dataset.panel;if(isMobile())setView('chat');ask.value=`Add a stop to Day ${n}: `;ask.focus();ask.setSelectionRange(ask.value.length,ask.value.length)});

// ───────── 轻提示：样子在 base.css；普通的 2 秒，带 Undo 的 5 秒 ─────────
let toastTimer=0;
window.DVToast=(m,o)=>{toast(m,o&&typeof o.undo==='function'?{undo:o.undo}:undefined);if(o&&o.info){const t=[...document.querySelectorAll('.toast')].pop();const s=t&&t.querySelector('svg');if(s)s.remove()}};   // 通知（inbox.js）也用这一个；只是告知时不配绿勾   // 通知（inbox.js）也用这一个
function toast(text,{undo}={}){clearTimeout(toastTimer);const t=document.createElement('div');t.className='toast';t.innerHTML=ic('okfill','ic ic-18')+`<span>${text}</span>`+(undo?'<button class="u">Undo</button>':'');const r=$('#trip').getBoundingClientRect(),box=$('#toasts');box.style.left=(r.width?r.left+r.width/2:innerWidth/2)+'px';box.replaceChildren(t);
  const hide=()=>{t.classList.add('is-closing');setTimeout(()=>t.remove(),220)};
  if(undo)$('button',t).onclick=()=>{clearTimeout(toastTimer);t.remove();undo()};
  toastTimer=setTimeout(hide,undo?5000:2000)}

// ───────── 悬浮层的开关、焦点和 Esc 在 shared.js（DV.openLayer / closeLayer） ─────────
// 按钮加载中：宽度不变，文字前一个转圈，文字换成正在做的事
function loading(btn,text){btn.style.minWidth=btn.offsetWidth+'px';btn.dataset.label=btn.innerHTML;btn.classList.add('is-loading');btn.setAttribute('aria-busy','true');btn.innerHTML=`<i class="spin"></i>${text}`}
function loaded(btn){btn.classList.remove('is-loading');btn.removeAttribute('aria-busy');btn.innerHTML=btn.dataset.label;btn.style.minWidth=''}

// ───────── 对话 ─────────
const toEnd=()=>{chat.scrollTop=chat.scrollHeight};
const user=t=>{const u=document.createElement('p');u.className='msg-user';u.textContent=t;chat.append(u);toEnd()};
const ai=(html,thinking)=>{const d=document.createElement('div');d.className='msg-ai';d.innerHTML=`<div class="cat${thinking?' is-thinking':''}"><svg><use href="#cat"/></svg></div><div class="msg-ai-body">${html}</div>`;chat.append(d);toEnd();return d};
const settle=(m,html)=>{$('.cat',m).classList.remove('is-thinking');$('.msg-ai-body',m).innerHTML=html;toEnd()};
// 一次只跑一件事；跑的时候发送按钮变成停止
let job=null;
const send=$('#send'),ask=$('#ask');
function setBusy(j){job=j;send.innerHTML=ic(j?'stop':'up',j?'ic ic-16':'ic');send.setAttribute('aria-label',j?'Stop':'Send');$$('#citychips .chip').forEach(c=>c.disabled=!!j||S.offline)}
function begin(onStop){const j={stopped:false,msg:null,onStop};setBusy(j);return j}
const end=j=>{if(job===j)setBusy(null)};
function stop(){const j=job;if(!j)return;j.stopped=true;if(j.onStop)j.onStop();if(!j.msg)j.msg=ai('',true);settle(j.msg,'<p class="status">Stopped. Nothing was changed.</p>'+(j.after||''));setBusy(null)}
// 分阶段的状态文字；被停下就返回 false
async function stage(j,text,ms){if(j.stopped)return false;if(!j.msg)j.msg=ai('<p class="status"></p>',true);$('.status',j.msg).textContent=text;await wait(ms);return !j.stopped}
// 改动记录：所有改行程的操作（AI 改、补城市、加产品、移除、换房、改期、改人数、改预算）都在对话里留一条，可撤销，撤销后写 Undone。
// 记录里只写改了什么，不写当时的总价（总价只在底部价格条和预算里），这样不管按什么顺序撤销，页面上都没有过期的数字。
// 撤销按 “种类:参数” 查下面这张表，不靠当时的闭包，所以从详情页回来、对话被恢复之后也还能撤。
const UNDO={
  lighter(){S.lighter=false;showDay(2)},
  city(){S.city=null;cityIn.value=''},
  cook(){S.cook=false;showDay(1)},
  stay(prev){S.stay=prev},
  add(k){S.added=S.added.filter(x=>x!==k);delete S.tix[k]},
  remove(k){if(!S.added.includes(k))S.added.push(k)},
  pax(n,a,c,rm){
    S.pax=+n;
    if(window.DVB09&&DVB09.onPaxChanged){
      const adults=a!=null&&a!==''?+a:S.pax;
      const children=c!=null&&c!==''?+c:0;
      const rooms=rm!=null&&rm!==''?(rm==='null'?null:+rm):null;
      DVB09.onPaxChanged(adults,children,rooms);
    }
  },
  rooms(rm){
    if(window.DVB09&&DVB09.setRooms)DVB09.setRooms(rm===''||rm==='null'?null:+rm);
  },
  dates(iso,daysN,oldName){S.start=toDate(iso);if(daysN)S.days=Math.max(1,Math.min(14,+daysN));if(oldName)S.name=decodeURIComponent(oldName)},
  budget(n,cur){S.budget=+n||0;S.budgetCur=cur||'';if(window.DVB09&&DVB09.onBudgetUpdated)DVB09.onBudgetUpdated(S.budget,S.budgetCur)},
  room(stay,i){S.room[stay]=+i},
  tix(k,v){const c=JSON.parse(decodeURIComponent(v));if(c)S.tix[k]=c;else delete S.tix[k]},
  tea(){S.teaSwapped=false;S.teaGone=true}
};
const undoBtn=key=>$$('[data-undo]',chat).find(b=>b.dataset.undo===key);
const record=(icon,label,key)=>({html:`<div class="change">${ic(icon,'ic ic-18')}<span><b>${label}</b></span><button class="u" data-undo="${key}">Undo</button></div>`,bind(){}});
// 同一样东西又改了一次：更早那条就不能再撤了（不然两条撤销会互相打架）
function retire(key){const p=key.split(':'),same=p[0]==='add'||p[0]==='remove'?[`add:${p[1]}`,`remove:${p[1]}`]:[p[0]==='room'||p[0]==='tix'?p.slice(0,2).join(':')+':':p[0]+':',p[0]];
  $$('[data-undo]',chat).forEach(b=>{const k=b.dataset.undo;if(same.some(x=>x.endsWith(':')?k.startsWith(x):k===x))b.remove()})}
// 不经过 AI 的改动（加产品、移除、信息栏里改日期人数预算、从详情带回来的）：对话里留一条记录，再出一条带 Undo 的轻提示
function logChange({icon='route',label,key,lead,toastMsg}){retire(key);ai(`<p class="lead">${lead}</p>`+record(icon,label,key).html);
  if(toastMsg)toast(toastMsg,{undo:()=>undoBtn(key)?.click()})}
chat.addEventListener('click',e=>{const b=e.target.closest('[data-undo]');if(!b||job)return;const [kind,...a]=b.dataset.undo.split(':');
  UNDO[kind](...a);renderAll();renderMoney(false);tidy();
  const s=document.createElement('span');s.className='done';s.textContent='Undone';b.replaceWith(s);toEnd()});

// 改行程：第 2 天轻一点
async function makeLighter(){
  if(job||S.lighter)return;if($('#lighter'))$('#lighter').hidden=true;
  user('Make Day 2 lighter');
  const j=begin(()=>{if($('#lighter'))$('#lighter').hidden=false;if(S.lighter){S.lighter=false;renderDays([],true);renderMoney(false);tidy(2)}});
  await wait(350);
  if(!await stage(j,'Reading Day 2…',900))return;
  $('.status',j.msg).textContent='Moving the terraces walk to the morning…';
  showDay(2);$('#s-days').scrollIntoView({block:'start'});
  await wait(900);if(j.stopped)return;
  S.lighter=true;renderDays(['terraces']);
  if(!await stage(j,'Updating the estimate…',800))return;
  renderMoney(true);markDay(2);tripChanged();
  await wait(500);if(j.stopped)return;
  retire('lighter');const r=record('route','Day 2 changed','lighter');
  settle(j.msg,'<p class="lead">Done. Day 2 is lighter now.</p><p>I moved the terraces walk to 9 AM while it’s cool, and took out the set dinner so the evening is yours.</p>'+r.html);r.bind(j.msg);
  end(j);
}
if($('#lighter'))$('#lighter').onclick=makeLighter;
// 加一节做饭课、换便宜一点的住处：和上面同一个节奏，改完留一条可撤销的记录
async function aiChange({chip,say,stages,apply,revert,day,fresh,icon,label,lead,body,key}){
  if(job||chip?.hidden)return;if(chip)chip.hidden=true;let done=false;
  user(say);
  const j=begin(()=>{if(chip)chip.hidden=false;if(done){revert();renderCards();renderDays([],true);renderMoney(false);tidy(day)}});
  await wait(350);
  if(!await stage(j,stages[0],900))return;
  $('.status',j.msg).textContent=stages[1];
  showDay(day);$('#s-days').scrollIntoView({block:'start'});
  await wait(900);if(j.stopped)return;
  apply();done=true;renderCards();renderDays(fresh);
  if(!await stage(j,'Updating the estimate…',800))return;
  renderMoney(true);markDay(day);tripChanged();
  await wait(500);if(j.stopped)return;
  retire(key);const r=record(icon,label,key);
  settle(j.msg,`<p class="lead">${lead}</p><p class="num">${body}</p>`+r.html);r.bind(j.msg);
  end(j);
}
const addCooking=()=>aiChange({chip:$('#cook'),say:'Add a cooking class',stages:['Looking for a class near your stay…','Adding it to the evening of Day 1…'],
  apply:()=>{S.cook=true},revert:()=>{S.cook=false},day:1,fresh:['cook'],icon:'fork',label:'Cooking class added',key:'cook',
  lead:'Done. Day 1 now ends with a cooking class.',body:'You cook three local dishes with a family near the old street from 5:45 PM, then eat what you made. It takes the place of the dinner by the river and costs US$26 per person.'});
const cheaperStay=()=>S.stay==='inn'?null:aiChange({chip:$('#cheap'),say:'Find a cheaper stay',stages:['Comparing stays for your dates…','Switching to Old Street Courtyard Inn…'],
  apply:()=>{S.stay='inn'},revert:()=>{S.stay='lakeside'},day:1,fresh:['stayIn'],icon:'bed',label:'Stay changed',key:'stay:lakeside',
  lead:'Done. You’re now at Old Street Courtyard Inn.',body:'It’s on the old street itself, with breakfast, and costs less per night than Lakeside Guesthouse.'});
if($('#cook'))$('#cook').onclick=addCooking;if($('#cheap'))$('#cheap').onclick=cheaperStay;

// 补出发城市：对话里的胶囊、面板里的快捷项、输入框加 Add，三个入口走同一个结果
const confirmBox=$('#confirm'),cityIn=$('#city'),cityList=$('#citylist'),cityErr=$('#cityerr');
function applyCity(c){
  S.city=c;confirmBox.classList.add('is-leaving');setTimeout(()=>{confirmBox.hidden=true;confirmBox.classList.remove('is-leaving')},reduce?0:200);
  $('#citychips').hidden=true;$('#askcity').hidden=true;
  renderDays(['trainOut','trainBack']);renderMoney(true);markDay(1);markDay(3);tripChanged();
}
function undoCity(){S.city=null;confirmBox.hidden=false;cityIn.value='';$('#citychips').hidden=false;$('#askcity').hidden=false;renderDays([],true);renderMoney(false);tidy(1,3)}
function cityReply(m,c){retire('city');const r=record('train',`Trains from ${c} added`,'city');
  const html=`<p class="lead">Added trains from ${c} on Day 1 and Day 3.</p><p class="num">${CITY[c].dur} each way, direct. The estimate below now includes them.</p>`+r.html;
  if(m)settle(m,html);else m=ai(html);r.bind(m)}
async function cityFromChat(c){
  if(job||S.city)return;user(c);$('#citychips').hidden=true;
  const j=begin(()=>{$('#citychips').hidden=false});
  await wait(350);
  if(!await stage(j,`Adding trains from ${c}…`,1000))return;
  showDay(1);applyCity(c);$('#s-days').scrollIntoView({block:'start'});
  if(!await stage(j,'Updating the estimate…',600)){undoCity();return}
  cityReply(j.msg,c);end(j);
}
async function cityFromPanel(c){
  if(job||S.city)return;const b=$('#cityadd');cityIn.value=c;closeCombo();loading(b,'Adding…');cityIn.disabled=true;
  await wait(700);loaded(b);cityIn.disabled=false;
  showDay(1);applyCity(c);$('#s-days').scrollIntoView({block:'start'});cityReply(null,c);
}
const cityError=t=>{cityErr.hidden=!t;cityErr.innerHTML=t?ic('alert','ic ic-16')+`<span>${t}</span>`:'';cityIn.classList.toggle('is-err',!!t);cityIn.setAttribute('aria-invalid',!!t);if(t)inView()};
const inView=()=>{const r=confirmBox.getBoundingClientRect(),b=$('#bottom').getBoundingClientRect();if(r.bottom+190>b.top)confirmBox.scrollIntoView({block:'center'})};
const openCombo=()=>{inView();cityList.hidden=false;cityIn.setAttribute('aria-expanded','true')};
const closeCombo=()=>{cityList.hidden=true;cityIn.setAttribute('aria-expanded','false');$$('[data-city]',cityList).forEach(l=>l.classList.remove('is-cur'))};
cityIn.onfocus=openCombo;cityIn.onclick=openCombo;
cityIn.oninput=()=>{cityError('');const q=cityIn.value.trim().toLowerCase();let any=false;$$('[data-city]',cityList).forEach(l=>{const on=l.dataset.city.toLowerCase().startsWith(q);l.hidden=!on;any=any||on});cityList.hidden=!any};
cityIn.onblur=()=>setTimeout(closeCombo,120);
cityIn.onkeydown=e=>{
  const items=$$('[data-city]:not([hidden])',cityList),i=items.findIndex(l=>l.classList.contains('is-cur'));
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();openCombo();items.forEach(l=>l.classList.remove('is-cur'));const n=items[(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length];if(n)n.classList.add('is-cur')}
  else if(e.key==='Enter'){if(i>-1)cityFromPanel(items[i].dataset.city);else $('#cityadd').click()}
  else if(e.key==='Escape'&&!cityList.hidden){e.stopPropagation();closeCombo()}
};
$$('[data-city]',cityList).forEach(l=>l.onmousedown=e=>{e.preventDefault();cityFromPanel(l.dataset.city)});
$('#cityadd').onclick=()=>{const v=cityIn.value.trim(),zhMap={'上海':'Shanghai','杭州':'Hangzhou','北京':'Beijing','南昌':'Nanchang'},c=Object.keys(CITY).find(k=>k.toLowerCase()===v.toLowerCase())||zhMap[v];
  if(!v){cityError('Enter the Chinese city you’re arriving in or starting from.');cityIn.focus();closeCombo();return}
  if(!c){
    if(OVERSEAS_CITY_RE.test(v))cityError('International flights aren’t booked here yet. Pick a China arrival hub like Shanghai, Hangzhou or Beijing.');
    else cityError('Enter a China hub with direct trains to Wuyuan, such as Shanghai, Hangzhou or Beijing.');
    cityIn.focus();closeCombo();return;
  }
  cityFromPanel(c)};
$$('#citychips .chip[data-city]').forEach(b=>b.onclick=()=>{if(b.dataset.city)cityFromChat(b.dataset.city);else{confirmBox.hidden=false;setView('trip');scroll.scrollTo({top:0});setTimeout(()=>{cityIn.focus();openCombo()},isMobile()?50:300)}});

// 输入框：回车发送；跑着的时候同一个按钮是停止
function buildContextualReply(t){
  const low=t.toLowerCase(),isZh=/[\u4e00-\u9fff]/.test(t)||(window.DVLang&&DVLang.zh);
  const rec=window.DVB03_ACTIVE_TRIP;
  if(rec){
    const tripTitle=rec.name||S.name;
    const stayH4=($('#day-1 .stop--hotel h4')?.textContent||'').replace(/^(?:Check in|入住)\s*·\s*/i,'').trim();
    const stLbl=stayH4||(isZh?`${rec.dest||tripTitle}精选住宿`:`${rec.dest||tripTitle} stay`);
    const estTxt=rec.pax==null
      ?(isZh?`仅按单价参考（住宿约 ${DV.money(rec.unitStay||118)}/间·晚）`:`unit rates only (stay from ${DV.money(rec.unitStay||118)}/night)`)
      :(rec.isBigGroup?(isZh?`${rec.pax} 人大团定制询价`:`group quote for ${rec.pax} travellers`)
      :DV.moneyRange(rec.budgetLo||420,rec.budgetHi||580));
    if(/cancel|refund|pay|price|cost|budget|取消|退款|付款|价格|预算|多少钱/.test(low)){
      return isZh
        ?`<p class="lead">当前「${esc(tripTitle)}」${estTxt}。现在发送询价完全免费，所有单品和报价都会在付款前展示精确退改截止时间。</p>`
        :`<p class="lead">Current status for “${esc(tripTitle)}”: ${esc(estTxt)}. Requesting supplier quotes is free, and exact cancellation deadlines are shown before payment.</p>`;
    }
    if(/weather|rain|cold|warm|pack|cloth|天气|下雨|冷|穿|带什么/.test(low)){
      return isZh
        ?`<p class="lead">建议按 ${esc(rec.dest||tripTitle)} 当季气候准备轻便防风外套和舒适步行鞋，早晚注意添衣。</p>`
        :`<p class="lead">Pack a light layer and comfortable walking shoes suited for ${esc(rec.dest||tripTitle)} — mornings and evenings are usually cooler.</p>`;
    }
    if(/stay|hotel|cheap|换一家|便宜|住宿/.test(low)){
      return isZh
        ?`<p class="lead">你可以直接点击右侧酒店卡上的「··· → 更换同城住宿」，即时对比「${esc(rec.dest||tripTitle)}」不同档位住宿并重算每晚差价。</p>`
        :`<p class="lead">Click the hotel card options menu on the right to compare stays in ${esc(rec.dest||tripTitle)} and see live per-night differences.</p>`;
    }
    return isZh
      ?`<p class="lead">已为你记下「${esc(t.slice(0,42))}${t.length>42?'…':''}」。当前「${esc(tripTitle)}」住宿为 ${esc(stLbl)}（${esc(estTxt)}）。</p><p>可以直接告诉我调整哪天节奏、换住宿或补齐同行人数，右侧会实时同步。</p>`
      :`<p class="lead">Noted “${esc(t.slice(0,48))}${t.length>48?'…':''}” for ${esc(tripTitle)} (${esc(stLbl)}, ${esc(estTxt)}).</p><p>Tell me if you’d like to lighten a day, swap stays, update travellers, or request free supplier quotes.</p>`;
  }
  const stNameRaw=STAYS[S.stay]?STAYS[S.stay].name:'Lakeside Guesthouse';
  const stNameZh={ 'Lakeside Guesthouse':'湖畔民宿（婺源古城）', 'Old Street Courtyard Inn':'老街庭院客栈' }[stNameRaw]||stNameRaw;
  const stName=isZh?stNameZh:stNameRaw;
  const tripNameDisp=isZh&&/^(\d+)\s+days?\s+in\s+Wuyuan$/i.test(S.name)?`婺源 ${S.name.match(/^(\d+)/)[1]} 日慢游`:S.name;
  const paxDisp=isZh?`${S.pax} 人`:paxText();
  const est=(window.DVB09&&DVB09.getEstimate&&!(DVB09.isYielding&&DVB09.isYielding()))?(DVB09.getEstimate().totalText||money().text):money().text;
  if(/weather|rain|cold|warm|pack|cloth|天气|下雨|冷|穿|带什么/.test(low)){
    return isZh
      ?`<p class="lead">建议准备轻便防风外套和舒适防滑步行鞋——古村石板路与梯田山道早晚偏凉。</p><p>若遇小雨，第 2 天梯田步行可顺延至午后或调整为古村茶室体验，不会影响核心安排。</p>`
      :`<p class="lead">Pack a light windproof layer and comfortable walking shoes with grip — village flagstones and hillside terraces are cool in the morning and evening.</p><p>If rain rolls in, Day 2’s terrace walk shifts smoothly to a covered teahouse or village studio visit.</p>`;
  }
  if(/food|eat|dinner|lunch|restaurant|veg|halal|吃|美食|晚餐|午餐|素食|餐厅/.test(low)){
    return isZh
      ?`<p class="lead">行程中已为每日留出充裕的用餐窗口，当地特色以徽派清蒸荷包红鲤、山笋炖土鸡与时令野菜为主。</p><p>如果你偏好素食、不辣或需要安排私房菜/商务宴请，可以直接告诉我人数和忌口，我帮你标入行程并同步给服务商。</p>`
      :`<p class="lead">Each day leaves relaxed meal windows for local Hui-style dishes, bamboo shoots and seasonal mountain vegetables.</p><p>Let me know if you prefer vegetarian, mild spice or a private courtyard dinner — I’ll note it on your brief for suppliers.</p>`;
  }
  if(/driver|car|train|station|pickup|transfer|taxi|包车|司机|高铁|接站|交通|专车/.test(low)){
    return isZh
      ?`<p class="lead">古村与梯田之间车程约 20–30 分钟，建议配一辆本地专车含接送站，节奏最从容。</p><p>你可以直接在右上角「预订与添加」或右侧每日清单中查看接站与包车选项，或在询价时让当地服务商一并报价。</p>`
      :`<p class="lead">Drives between the old town and hillside villages take 20–30 minutes, so a local car with driver keeps the pace effortless.</p><p>You can add station pickup or a private day car directly from “Book and add”, or include it in your supplier quote request.</p>`;
  }
  if(/kid|child|family|senior|elder|wheelchair|孩子|小孩|亲子|老人|父母|轮椅/.test(low)){
    return isZh
      ?`<p class="lead">已记下同行人节奏偏好。我们可以优先选择索道上下山、减少高强度台阶，并安排步行 5 分钟可达的安静住宿（${esc(stName)}）。</p><p>需要同时调整出行人数或房型配置吗？</p>`
      :`<p class="lead">Noted — we can prioritise cable cars over steep stairs, keep walking segments short, and stay at a quiet ground-floor courtyard (${esc(stName)}).</p><p>Would you like me to update the traveller count or room setup too?</p>`;
  }
  if(/cancel|refund|pay|price|cost|budget|取消|退款|付款|价格|预算|多少钱/.test(low)){
    return isZh
      ?`<p class="lead">当前「${esc(tripNameDisp)}」参考预算约 <span class="num">${esc(est)}</span>（${esc(paxDisp)}）。现在发送询价完全免费，所有单品和报价都会在付款前展示精确退改截止时间。</p>`
      :`<p class="lead">Your current estimate for “${esc(tripNameDisp)}” is <span class="num">${esc(est)}</span> (${esc(paxDisp)}). Requesting supplier quotes is free, and exact cancellation deadlines are always shown before payment.</p>`;
  }
  return isZh
    ?`<p class="lead">已为你记下「${esc(t.slice(0,42))}${t.length>42?'…':''}」。当前「${esc(tripNameDisp)}」包含 ${esc(stName)} 住宿与每日精选站点，参考预算约 <span class="num">${esc(est)}</span>。</p><p>你可以继续告诉我具体想增减的景点、出发城市或节奏偏好，也可以直接向右侧当地服务商发送免费询价，获取实价方案。</p>`
    :`<p class="lead">Got it — I’ve noted “${esc(t.slice(0,48))}${t.length>48?'…':''}” for ${esc(tripNameDisp)} (currently staying at ${esc(stName)}, estimate <span class="num">${esc(est)}</span>).</p><p>Tell me if you’d like to swap a stop, add your departure city, adjust the pace, or request free quotes from local suppliers on the right.</p>`;
}

async function freeText(){
  const t=ask.value.trim();if(!t||job||S.offline)return;
  if(typeof window.DVPRD59_ROUTE==='function'&&await window.DVPRD59_ROUTE(t))return;
  ask.value='';
  if(!isCustomTrip()){
    const zhCities={'上海':'Shanghai','杭州':'Hangzhou','北京':'Beijing','南昌':'Nanchang'};
    const c=Object.keys(CITY).find(k=>new RegExp(`\\b${k}\\b`,'i').test(t))||Object.entries(zhCities).find(([z])=>t.includes(z))?.[1];
    if(c&&!S.city)return cityFromChat(c);
    if(!S.city&&OVERSEAS_CITY_RE.test(t)){
      user(t);const j=begin();await wait(320);
      if(!await stage(j,'Checking China arrival hubs…',680))return;
      const isZh=/[\u4e00-\u9fff]/.test(t)||(window.DVLang&&DVLang.zh);
      const html=isZh
        ?`<p class="lead">DVGO 专注中国境内高铁与地面行程，暂不含国际机票。</p><p>你计划飞抵哪座中国入境枢纽？选下方城市即可补上往返高铁，或直接上传国际航班确认单。</p><div class="chips"><button class="chip" data-hub="Shanghai">上海</button><button class="chip" data-hub="Hangzhou">杭州</button><button class="chip" data-hub="Beijing">北京</button></div>`
        :`<p class="lead">DVGO covers trains and local travel inside China, not international flights.</p><p>Which Chinese arrival hub are you flying into? Pick one below to add return trains, or upload your flight confirmation.</p><div class="chips"><button class="chip" data-hub="Shanghai">Shanghai</button><button class="chip" data-hub="Hangzhou">Hangzhou</button><button class="chip" data-hub="Beijing">Beijing</button></div>`;
      settle(j.msg,html);
      $$('[data-hub]',j.msg).forEach(b=>b.onclick=()=>{b.closest('.chips').hidden=true;cityFromChat(b.dataset.hub)});
      end(j);return;
    }
    if(/lighter|slower|轻松|慢一点|少走/i.test(t)&&!S.lighter)return makeLighter();
    if(/cook|做菜|烹饪|美食课/i.test(t)&&!S.cook)return addCooking();
    if(/cheaper|budget stay|便宜|省钱|换一家/i.test(t)&&S.stay!=='inn')return cheaperStay();
  }
  user(t);const j=begin();await wait(320);
  if(!await stage(j,'Updating your notes…',780))return;
  settle(j.msg,buildContextualReply(t));end(j);
}
send.onclick=()=>{if(job)stop();else if(ask.value.trim())freeText();else ask.focus()};
ask.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();freeText()}};
ask.oninput=()=>{ask.style.height='';ask.style.height=Math.min(ask.scrollHeight,104)+'px'};
$('.composer').onclick=e=>{if(!e.target.closest('button'))ask.focus()};

// 赞和踩：踩了就地问原因
chat.addEventListener('click',e=>{
  const b=e.target.closest('[data-fb]'),why=e.target.closest('[data-why]');
  if(why){const box=why.closest('.fb-why');box.outerHTML='<p class="fb-thanks" role="status">Thanks, noted.</p>';return}
  if(!b)return;const fb=b.parentElement,on=b.getAttribute('aria-pressed')!=='true';
  $$('button',fb).forEach(x=>{x.classList.remove('is-on');x.setAttribute('aria-pressed','false')});
  const nx=fb.nextElementSibling;if(nx&&/fb-why|fb-thanks/.test(nx.className))nx.remove();
  if(!on)return;b.classList.add('is-on');b.setAttribute('aria-pressed','true');
  if(b.dataset.fb==='down'){fb.insertAdjacentHTML('afterend','<div class="fb-why"><p>What was off?</p><div class="chips"><button class="chip" data-why>Not what I asked for</button><button class="chip" data-why>Wrong details</button><button class="chip" data-why>Too much to read</button></div></div>');toEnd()}
});

// ───────── 改日期、改人数（含第 3 行房间数）：就地小面板（支持滚顶露胶囊后再锚定弹出 + Esc 焦点回退） ─────────
function scrollAnchorAndOpen(anchorEl,openerEl,openFn){
  const trigger=(openerEl&&openerEl.nodeType===1)?openerEl:anchorEl;
  if(!anchorEl){openFn(trigger);return}
  const isVis=()=>{
    const ar=anchorEl.getBoundingClientRect();
    if(ar.width===0&&ar.height===0)return true;
    if(isMobile())return ar.top>=64&&ar.bottom<=innerHeight-80;
    const sr=scroll?scroll.getBoundingClientRect():{top:0,bottom:innerHeight};
    return ar.top>=sr.top+8&&ar.bottom<=sr.bottom-24;
  };
  if(isVis()){suppressScrollCloseUntil=Date.now()+140;openFn(trigger);return}
  closePop();
  suppressScrollCloseUntil=Date.now()+1500;
  const beh=reduce?'auto':'smooth';
  if(scroll)scroll.scrollTo({top:0,behavior:beh});
  if(window.scrollY>0)window.scrollTo({top:0,behavior:beh});
  if(reduce){requestAnimationFrame(()=>{suppressScrollCloseUntil=Date.now()+180;openFn(trigger)});return}
  let done=false,stable=0,lastTop=scroll?scroll.scrollTop:window.scrollY;
  const finish=()=>{
    if(done)return;done=true;
    if(!isVis()){
      if(scroll)scroll.scrollTo({top:0,behavior:'instant'});
      if(window.scrollY>0)window.scrollTo({top:0,behavior:'instant'});
    }
    suppressScrollCloseUntil=Date.now()+220;
    openFn(trigger);
  };
  const step=()=>{
    if(done)return;
    const curTop=scroll?scroll.scrollTop:window.scrollY;
    if(isVis()&&(curTop<=2||Math.abs(curTop-lastTop)<0.5)){
      stable++;
      if(stable>=2){finish();return}
    }else{stable=0}
    lastTop=curTop;
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  setTimeout(finish,950);
}
function openDates(opener){
  const triggerEl=(opener&&opener.nodeType===1)?opener:$('#segdates');
  const rec=window.DVB03_ACTIVE_TRIP;
  const origStart=isCustomTrip()&&rec?toDate(rec.start):new Date(S.start);
  const origDays=Math.max(1,Math.min(14,isCustomTrip()&&rec?+(rec.days||3):tripDays()));
  const origEnd=addDays(origStart,origDays-1);
  const today0=new Date();today0.setHours(0,0,0,0);
  pickDate({
    anchor:$('#segdates'),
    opener:triggerEl,
    label:'Change dates',
    range:true,
    start:origStart,
    end:origEnd,
    minDays:1,
    maxDays:14,
    minDate:today0,
    sum:(s,e,dCnt,picking)=>picking?`<b>${DV.md(s)}</b> · <span>Pick end date</span>`:`<b>${DV.range(s,dCnt-1)}</b> · <span>${pl(dCnt,'day')}</span>`,
    note:(s,e,dCnt,picking)=>{
      if(picking)return 'Up to 14 days (for longer trips, request a tailored quote).';
      const unchanged=+s===+origStart&&dCnt===origDays;
      if(unchanged)return 'Pick start and end dates (up to 14 days).';
      if(dCnt===origDays)return `Dates shift; your ${dCnt}-day plan stays intact.`;
      if(dCnt>origDays)return `Adds ${pl(dCnt-origDays,'day')} via AI rebuild.`;
      return `Shortens your plan by ${pl(origDays-dCnt,'day')}.`;
    },
    onOk:(s,ch,e,newDays)=>{
      if(!ch)return;
      const commitDates=()=>{
        const rngStr=DV.range(s,newDays-1);
        if(isCustomTrip()){
          if(newDays===origDays&&typeof window.DVB03_SYNC_LIVE==='function'){
            window.DVB03_SYNC_LIVE({start:toISO(s)});flashSeg('#segdates');toast(`Dates changed to ${rngStr}`);return;
          }
          if(typeof window.DVB03_SYNC_DATE_RANGE==='function'){
            window.DVB03_SYNC_DATE_RANGE(s,newDays);flashSeg('#segdates');return;
          }
        }
        const prevIso=toISO(S.start),prevDays=tripDays(),prevName=S.name;
        S.start=s;S.days=newDays;
        if(window.DVB09&&DVB09.onDatesUpdated)DVB09.onDatesUpdated();
        if(/^\d+\s+days?\s+in\s+Wuyuan$/i.test(S.name))S.name=`${pl(newDays,'day')} in Wuyuan`;
        if(newDays===prevDays){
          renderMeta();renderDays();flashSeg('#segdates');tripChanged();
          logChange({label:`Dates changed to ${rngStr}`,key:`dates:${prevIso}:${prevDays}:${encodeURIComponent(prevName)}`,lead:`Moved the trip to ${rngStr}.`,toastMsg:`Dates changed to ${rngStr}`});
        }else{
          renderAll();renderMoney(true);flashSeg('#segdates');tripChanged();
          const diff=newDays-prevDays;
          const lead=diff>0
            ?`Extended to ${rngStr} (${pl(newDays,'day')}) and updated the added days.`
            :`Updated to ${rngStr} (${pl(newDays,'day')}).`;
          logChange({label:`Dates changed to ${rngStr} · ${pl(newDays,'day')}`,key:`dates:${prevIso}:${prevDays}:${encodeURIComponent(prevName)}`,lead,toastMsg:`Updated to ${rngStr} · ${pl(newDays,'day')}`});
        }
      };
      if(newDays<origDays&&window.DVB04&&typeof DVB04.checkShrinkLock==='function'){
        const gate=DVB04.checkShrinkLock(newDays,origDays,commitDates);
        if(gate!=='ok')return;
      }
      commitDates();
    }
  });
}
function openPax(opener){
  const triggerEl=(opener&&opener.nodeType===1)?opener:$('#segpax');
  const liveRec=window.DVB03_ACTIVE_TRIP;
  const b09St=(window.DVB09&&DVB09.getState&&!(DVB09.isYielding&&DVB09.isYielding()))?DVB09.getState():null;
  const wasNoPax=Boolean((b09St&&b09St.noPax)||(liveRec&&liveRec.pax==null));
  const curDays=liveRec?Math.max(1,+(liveRec.days||3)):tripDays();
  const nights=Math.max(0,curDays-1);
  const purpose=(b09St&&b09St.purpose)||(liveRec&&(liveRec.purpose==='biz'||liveRec.purpose==='expo'||liveRec.purpose==='bleisure')?'Business':'Leisure');
  const isBiz=purpose==='Business'||purpose==='Mixed';
  let adults=wasNoPax?1:(b09St?Math.max(1,+b09St.adults||1):Math.max(1,Math.min(200,(liveRec?(+liveRec.adults||+liveRec.pax||1):S.pax)||1)));
  let children=wasNoPax?0:(b09St?Math.max(0,+b09St.children||0):(liveRec?Math.max(0,+liveRec.children||0):0));
  const defaultRoomsFor=(a,c)=>{
    const tot=a+c;
    if(nights<=0||tot<1||tot>=7)return 0;
    const raw=isBiz?a:Math.ceil(a/2);
    return Math.max(1,Math.min(Math.min(tot,6),raw));
  };
  let rooms=wasNoPax
    ?defaultRoomsFor(1,0)
    :(b09St&&DVB09.getRooms?DVB09.getRooms():(liveRec&&+liveRec.rooms>0?+liveRec.rooms:defaultRoomsFor(adults,children)));
  const prevRooms=rooms;
  const roomsSub=isBiz?'1 per adult · business':'Default · 2 adults/room';
  const el=openLayer({kind:'pop',label:'Change travellers',anchor:$('#segpax'),opener:triggerEl,html:`<div class="stepper-row"><p>Adults<span>At least 1</span></p><div class="stepper stepper--edit"><button type="button" data-a-step="-1" aria-label="Remove one adult">${ic('minus','ic ic-18')}</button><input class="input stepper-in num" id="pax-adults" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" value="${adults}" aria-label="Number of adults" data-focus><button type="button" data-a-step="1" aria-label="Add one adult">${ic('plus','ic ic-18')}</button></div></div><div class="stepper-row"><p>Children<span>Ages 0–17</span></p><div class="stepper stepper--edit"><button type="button" data-c-step="-1" aria-label="Remove one child">${ic('minus','ic ic-18')}</button><input class="input stepper-in num" id="pax-children" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" value="${children}" aria-label="Number of children"><button type="button" data-c-step="1" aria-label="Add one child">${ic('plus','ic ic-18')}</button></div></div><div class="stepper-row stepper-row--rooms" id="pax-rooms-row"><p>Rooms<span>${roomsSub}</span></p><div class="stepper stepper--edit"><button type="button" data-r-step="-1" aria-label="Remove one room">${ic('minus','ic ic-18')}</button><input class="input stepper-in num" id="pax-rooms" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" value="${rooms||1}" aria-label="Number of rooms"><button type="button" data-r-step="1" aria-label="Add one room">${ic('plus','ic ic-18')}</button></div></div><p class="sub pax-note" id="paxcap" hidden>Up to 200 travellers.</p><p class="sub pax-note" id="paxgroup" hidden></p><div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Cancel</button><button type="button" class="btn btn--m btn--brand" data-ok>Update</button></div>`});
  const aIn=$('#pax-adults',el),cIn=$('#pax-children',el),rRow=$('#pax-rooms-row',el),rIn=$('#pax-rooms',el),gn=$('#paxgroup',el),capNote=$('#paxcap',el),okBtn=$('[data-ok]',el);
  const aMin=$('[data-a-step="-1"]',el),aPlus=$('[data-a-step="1"]',el),cMin=$('[data-c-step="-1"]',el),cPlus=$('[data-c-step="1"]',el),rMin=$('[data-r-step="-1"]',el),rPlus=$('[data-r-step="1"]',el);
  const sync=(resetRooms=false)=>{
    adults=Math.max(1,Math.min(200,adults||1));
    children=Math.max(0,Math.min(200-adults,children||0));
    const tot=adults+children;
    const showRooms=nights>0&&tot>=1&&tot<=6;
    const maxRooms=Math.max(1,Math.min(tot,6));
    if(resetRooms){rooms=showRooms?defaultRoomsFor(adults,children):0}
    else if(showRooms){rooms=Math.max(1,Math.min(maxRooms,rooms||defaultRoomsFor(adults,children)))}
    else{rooms=0}
    aIn.value=String(adults);cIn.value=String(children);
    aMin.disabled=adults<=1;aPlus.disabled=tot>=200;
    cMin.disabled=children<=0;cPlus.disabled=tot>=200;
    if(rRow){
      rRow.hidden=!showRooms;
      if(showRooms){
        rIn.value=String(rooms);
        rMin.disabled=rooms<=1;
        rPlus.disabled=rooms>=maxRooms;
      }
    }
    okBtn.disabled=false;
    gn.hidden=tot<7;
    if(tot>=7)gn.textContent=`${tot} guests · group quote mode`;
  };
  sync(false);
  const commit=()=>{
    if(okBtn.disabled)return;
    const tot=adults+children;
    const showRooms=nights>0&&tot>=1&&tot<=6;
    const finalRooms=showRooms?rooms:0;
    if(typeof window.DVB03_ON_PAX==='function'){closeLayer();window.DVB03_ON_PAX(tot,false,{adults,children,rooms:finalRooms});return}
    const prev=S.pax;
    const prevA=b09St?b09St.adults:prev,prevC=b09St?b09St.children:0;
    const paxChanged=wasNoPax||tot!==S.pax||adults!==prevA||children!==prevC;
    const roomsChanged=!paxChanged&&showRooms&&finalRooms!==prevRooms;
    const ch=paxChanged||roomsChanged;
    S.pax=tot;closeLayer();
    if(ch){
      if(window.DVB09&&DVB09.onPaxChanged)DVB09.onPaxChanged(adults,children,showRooms?finalRooms:null);
      renderAll();renderMoney(true);flashSeg('#segpax');tripChanged();
      if(roomsChanged){
        logChange({icon:'bed',label:`Rooms changed to ${finalRooms}`,key:`rooms:${prevRooms}`,lead:`Updated stays to ${pl(finalRooms,'room')}.`,toastMsg:`Updated stays to ${pl(finalRooms,'room')}`});
      }else{
        logChange({icon:'user',label:`Travellers changed to ${tot}`,key:`pax:${prev}:${prevA}:${prevC}:${prevRooms}`,lead:`Now planning for ${paxText()}.`,toastMsg:`Travellers changed to ${tot}`});
      }
    }
  };
  $$('[data-a-step]',el).forEach(b=>b.onclick=()=>{capNote.hidden=true;adults=Math.max(1,Math.min(200-children,adults+(+b.dataset.aStep)));sync(true)});
  $$('[data-c-step]',el).forEach(b=>b.onclick=()=>{capNote.hidden=true;children=Math.max(0,Math.min(200-adults,children+(+b.dataset.cStep)));sync(true)});
  $$('[data-r-step]',el).forEach(b=>b.onclick=()=>{
    const maxR=Math.max(1,Math.min(adults+children,6));
    rooms=Math.max(1,Math.min(maxR,(rooms||1)+(+b.dataset.rStep)));
    sync(false);
  });
  aIn.oninput=()=>{
    const raw=aIn.value.replace(/\D/g,'');
    if(!raw){aIn.value='';okBtn.disabled=true;return}
    const v=parseInt(raw,10);
    if(v<1){aIn.value='0';okBtn.disabled=true;return}
    if(v+children>200){adults=200-children;capNote.hidden=false}else{adults=v;capNote.hidden=true}
    sync(true);
  };
  cIn.oninput=()=>{
    const raw=cIn.value.replace(/\D/g,'');
    if(!raw){cIn.value='';children=0;okBtn.disabled=false;sync(true);return}
    const v=parseInt(raw,10);
    if(adults+v>200){children=200-adults;capNote.hidden=false}else{children=v;capNote.hidden=true}
    sync(true);
  };
  if(rIn){
    rIn.oninput=()=>{
      const raw=rIn.value.replace(/\D/g,'');
      if(!raw){rIn.value='';return}
      const maxR=Math.max(1,Math.min(adults+children,6));
      rooms=Math.max(1,Math.min(maxR,parseInt(raw,10)||1));
      sync(false);
    };
    rIn.onblur=()=>{if(!rIn.value)sync(false)};
  }
  aIn.onblur=()=>{if(!aIn.value||+aIn.value<1)sync(false)};
  cIn.onblur=()=>{if(!cIn.value)sync(false)};
  [aIn,cIn,rIn].filter(Boolean).forEach(inp=>inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();commit()}});
  okBtn.onclick=commit;
}
// 目的地、目标预算：和日期、人数同一种极简就地浮层
function openPlace(){
  const curDest=($('#segplace')?.textContent||'Wuyuan').trim();
  const isWy=/wuyuan|婺源/i.test(curDest);
  openLayer({kind:'pop',label:'Destination',anchor:$('#segplace'),html:`<div class="pop-info"><p class="pop-title">${esc(isWy?'Wuyuan, Jiangxi':curDest)}</p><p class="sub">${isWy?'This plan covers Wuyuan old town, Huangling and the terraces. To add another place, ask in chat.':'To add another city or change destinations, tell me in chat.'}</p></div><div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Close</button><a class="btn btn--m btn--brand" href="home.html">Plan another trip</a></div>`});
}
function openBudget(){
  const rec=window.DVB03_ACTIVE_TRIP;
  const activeCur=curCode();
  const curSym=activeCur==='CNY'?'CNY':'US$';
  const rawAmt=rec?(rec.budgetCap||0):(S.budget||0);
  const prevCur=rec?(rec.budgetCur||''):(S.budgetCur||'');
  let val=rawAmt>0?((prevCur||'USD')===activeCur?Math.round(rawAmt):(activeCur==='CNY'?Math.round(rawAmt*7.2):Math.round(rawAmt/7.2))):0;
  const presets=activeCur==='CNY'?[3500,7000,18000,35000]:[500,1000,2500,5000];
  const fmtChip=n=>activeCur==='CNY'?`CNY ${n.toLocaleString('en-US')}`:`US$${n.toLocaleString('en-US')}`;
  const ph=activeCur==='CNY'?'e.g. 7,000':'e.g. 1,000';
  const el=openLayer({kind:'pop',label:'Target budget',anchor:$('#segbudget'),html:`<div class="pop-budget"><div class="pop-head"><p class="pop-title" id="budgett">Target budget</p><span class="sub">Follows ${activeCur}</span></div><span class="pop-lbl">Quick presets</span><div class="bud-tiers num" role="group" aria-label="Quick presets">${presets.map(n=>`<button type="button" class="chip" data-bud-preset="${n}" aria-pressed="${val===n}">${fmtChip(n)}</button>`).join('')}</div><div class="bud-custom"><label class="pop-lbl" for="bud-in">Or enter amount</label><div class="input-group bud-input"><span class="bud-cur num" translate="no">${curSym}</span><input class="input num" id="bud-in" type="text" inputmode="numeric" autocomplete="off" value="${val||''}" placeholder="${ph}" aria-label="Target budget amount" data-focus></div></div><p class="sub bud-note">Reference only — shows a quiet note in Budget if exceeded.</p><div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Cancel</button><button type="button" class="btn btn--m btn--brand" data-ok>Update</button></div></div>`});
  const inp=$('#bud-in',el);
  const chips=$$('[data-bud-preset]',el);
  const syncChips=()=>chips.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.budPreset===val)));
  chips.forEach(b=>b.onclick=()=>{
    const n=+b.dataset.budPreset;
    val=(val===n)?0:n;
    inp.value=val?String(val):'';
    syncChips();
  });
  inp.oninput=()=>{
    const clean=inp.value.replace(/\D/g,'').slice(0,6);
    if(inp.value!==clean)inp.value=clean;
    const n=parseInt(clean,10);
    val=(!Number.isNaN(n)&&n>0)?n:0;
    syncChips();
  };
  const submit=()=>{
    const nextAmt=val>0?val:0;
    const nextCur=nextAmt>0?activeCur:'';
    closeLayer();
    if(rec&&typeof window.DVB03_SYNC_LIVE==='function'){
      window.DVB03_SYNC_LIVE({budgetCap:nextAmt,budgetCur:nextCur});flashSeg('#segbudget');
      toast(nextAmt?`Target budget updated to ${fmtCap(nextAmt,nextCur)}`:'Target budget removed');return;
    }
    const ch=nextAmt!==S.budget||(nextAmt>0&&nextCur!==(S.budgetCur||'USD'));
    S.budget=nextAmt;S.budgetCur=nextCur;
    if(window.DVB09&&DVB09.onBudgetUpdated)DVB09.onBudgetUpdated(nextAmt,nextCur);
    if(ch){
      renderMeta();flashSeg('#segbudget');
      toast(nextAmt?`Target budget updated to ${fmtCap(nextAmt,nextCur)}`:'Target budget removed');
    }
  };
  inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();submit()}};
  $('[data-ok]',el).onclick=submit;
}
const flashSeg=s=>{const b=$(s);b.classList.remove('is-flash');void b.offsetWidth;b.classList.add('is-flash')};
$('#segdates').onclick=openDates;$('#segpax').onclick=openPax;$('#segplace').onclick=openPlace;$('#segbudget').onclick=openBudget;

// ───────── 登录（原地弹起 B02 登录浮窗，保留当前上下文）、询价 ─────────
function openLogin(scene='rfq',opener){
  if(window.DVAuth){
    DVAuth.open({mode:'guest',scene,opener,onSuccess:()=>{if(window.DVNav)DVNav.account(true,window.DVStore?DVStore.getUser().name:'Kai Lin')}});
    return;
  }
  const ret=(window.DV&&DV.authReturnUrl)?DV.authReturnUrl('trip.html'):`auth.html?return=${encodeURIComponent('trip.html'+(location.hash||''))}#entry`;
  location.href=ret;
}
function activeSupsMap(){
  if(!isCustomTrip())return SUPS;
  const out={};
  $$('#s-sups .sup[data-sup]').forEach(li=>{
    const k=li.dataset.sup;
    const av=($('.sup-av',li)?.textContent||'SP').trim();
    const h4=$('h4',li);
    const name=h4?(h4.childNodes[0]?.textContent||h4.textContent).trim():'Local supplier';
    const base=($('.sup-base',li)?.textContent||'').replace(/^(?:Licence verified by DVGO|DVGO 已核验经营资质)\s*·?\s*/,'').trim();
    out[k]={av,name,base,pick:!!$('.pick',li)};
  });
  return Object.keys(out).length?out:SUPS;
}
function requestQuotes(pre,opener){
  if(S.offline)return;opener=opener||document.activeElement;
  if(!S.loggedIn)return openLogin();
  openQuote(pre,opener);
}
function openQuote(pre,opener){
  const supMap=activeSupsMap();
  const custom=isCustomTrip();
  const rec=window.DVB03_ACTIVE_TRIP;
  const dCnt=custom&&rec?Math.max(1,rec.days||3):tripDays();
  const dateLbl=custom&&rec?DV.range(DV.toDate(rec.start),Math.max(0,dCnt-1)):range();
  const paxLbl=custom&&rec?(rec.pax==null?'Travellers TBD':DV.paxText(rec.pax)):paxText();
  const budgetLbl=custom&&rec?(rec.pax==null?'Unit rates only':(rec.isBigGroup?`Group quote (${rec.pax} guests)`:DV.moneyRange(rec.budgetLo||420,rec.budgetHi||580))):money().text;
  const sentList=custom?(rec&&rec.sentSups||[]):S.sent;
  const el=openLayer({label:'Request quotes',opener,html:`${X}<h3>Request quotes</h3><p class="sub">Suppliers quote from your day-by-day plan for ${esc(dateLbl)}, ${esc(paxLbl)}.</p>
<div class="pick-list">${Object.entries(supMap).map(([k,s])=>{const was=sentList.includes(k),on=was||pre.includes(k);return (DV.ui&&DV.ui.pickRow)?DV.ui.pickRow({value:k,avatar:s.av,title:s.name,sub:was?'Quote already requested':s.base,pick:!!s.pick,checked:on,disabled:was}):`<label class="pickrow${on?' is-on':''}"><span class="chk"><input type="checkbox" value="${k}"${on?' checked':''}${was?' disabled':''}><span class="chk-box" aria-hidden="true">${ic('chk-off','ic chk-off')}${ic('chk-on','ic chk-on')}${ic('chk-indet','ic chk-indet')}</span></span><span class="av">${esc(s.av)}</span><span><b>${esc(s.name)}${s.pick?'<span class="pick">DVGO’s pick</span>':''}</b><small>${was?'Quote already requested':esc(s.base)}</small></span></label>`}).join('')}</div>
<p class="sub q-note" id="qnote">Quotes are free. You only pay after you accept one.</p>
<button class="btn btn--l btn--brand btn--block" data-send>Send request</button>`});
  const btn=$('[data-send]',el),picked=()=>$$('input:checked:not(:disabled)',el).map(i=>i.value);
  const sync=()=>{$$('.pickrow',el).forEach(r=>r.classList.toggle('is-on',$('input',r).checked));const n=picked().length;btn.disabled=!n;$('#qnote').textContent=n?'Quotes are free. You only pay after you accept one.':'Choose at least one supplier to send your request.'};
  $$('input',el).forEach(i=>i.onchange=sync);sync();
  btn.onclick=async()=>{const ids=picked();loading(btn,'Sending…');$$('input',el).forEach(i=>i.disabled=true);
    await wait(900);if(!btn.isConnected)return;
    const curTid=h.get('tid')||'wuyuan';
    const qRef=curTid==='wuyuan'?REF:('Q-'+String(Math.floor(700000+Math.random()*299999)));
    const nextSent=[...new Set([...sentList,...ids])];
    if(custom&&rec){
      rec.sentSups=nextSent;
      if(window.DVStore)DVStore.updateTrip(curTid,{st:'quote',sentSups:nextSent});
      ids.forEach(k=>{const b=$(`[data-quote="${k}"]`);if(b){b.className='btn btn--m btn--added';b.innerHTML=`<i>${ic('check')}</i>Quote requested`;b.disabled=true}});
    }else{
      S.sent=[...S.sent,...ids];renderMoney();renderSups();
    }
    quoteCard(supMap,nextSent,qRef);tripChanged();
    if(window.DVStore){
      const nowIso=new Date().toISOString();
      const sD=custom&&rec?DV.toDate(rec.start):DV.toDate(S.start);
      DVStore.addQuote(qRef,{
        trip:custom&&rec?rec.name:S.name,img:(custom&&rec&&rec.img)||'hero.jpg',sent:nowIso,
        sum:`${dateLbl}, ${sD.getFullYear()} · ${paxLbl} · ${budgetLbl}`,
        ask:[['Dates',`${dateLbl}, ${sD.getFullYear()} · ${dCnt} ${dCnt===1?'day':'days'}`],['Travellers',paxLbl],['Estimated budget',budgetLbl],['Plan','Your day-by-day plan from the chat']],
        sups:nextSent,
        supInfo:Object.fromEntries(nextSent.map(k=>{const s=supMap[k]||SUPS[k]||{av:'SP',name:k,base:''};return[k,{av:s.av,name:s.name,base:s.base||''}]})),
        quote:{},
        msgs:Object.fromEntries(nextSent.map(k=>[k,[{who:'sys',at:nowIso,text:`You sent your request to ${(supMap[k]||SUPS[k]||{name:k}).name}`}]]))
      });
      DVStore.updateTrip(curTid,{st:'quote'});
    }
    const who=ids.length===1?(supMap[ids[0]]?.name||'Supplier'):`${ids.length} suppliers`;
    const firstSup=supMap[ids[0]]||SUPS.wh;
    const d=openLayer({label:'Request sent',opener:$('#cta'),html:`<div class="done-view"><svg class="cheer" viewBox="0 0 56 56" aria-hidden="true"><path d="M18.5 28.5l6.5 6.5 12.5-13.5"/></svg><h3>Request sent</h3><p>${esc(who)} received your plan. We’ll notify you as soon as a quote arrives.</p><p class="sub num">Reference ${nw(qRef)}</p></div><div class="layer-foot" style="justify-content:stretch"><a class="btn btn--l btn--brand" style="flex:1" href="quote.html#id=${encodeURIComponent(qRef)}">View quote request</a><button type="button" class="btn btn--l btn--line" data-close data-focus>Done</button></div>`});
    d.setAttribute('aria-live','polite');
    if(window.DVInbox&&DVInbox.push){
      setTimeout(()=>DVInbox.push({g:'quote',icon:'i-msg',tone:'brand',ref:qRef,thread:`${qRef}:${ids[0]}`,from:firstSup.name,
        title:`${firstSup.name} received your request`,
        body:`We’re checking availability for ${custom&&rec?rec.name:S.name} and will send a detailed quote shortly.`,
        href:`quote.html#id=${encodeURIComponent(qRef)}&at=chat`,act:'Open chat'}),3800);
    }
  };
}
// 对话里的询价状态卡：再发一次就更新同一张
function quoteCard(supMap=SUPS,sentIds=S.sent,qRef=REF){
  const rows=sentIds.map(k=>{const s=supMap[k]||SUPS[k]||{av:'SP',name:k};return`<li><span class="av">${esc(s.av)}</span><span>${esc(s.name)}<small>${ic('clock')}Waiting for a reply</small></span></li>`}).join('');
  const card=`<div class="qcard" id="qcard"><p class="qcard-h">${ic('send','ic ic-18')}<b>Quote requests sent</b></p><ul>${rows}</ul><p class="qcard-f num">Reference ${nw(qRef)}</p></div>`;
  if($('#qcard')){$('#qcard').outerHTML=card;return}
  const firstNm=(supMap[sentIds[0]]||SUPS[sentIds[0]]||{name:'Supplier'}).name;
  ai(`<p class="lead">Sent. ${sentIds.length===1?esc(firstNm)+' has':'They have'} your day-by-day plan.</p><p>I’ll tell you here when a quote comes in. Nothing is charged until you accept one.</p>${card}`);
}
$('#bottom').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='refresh')return refreshPrices(b);
  if(b.id!=='cta')return;
  if(b.dataset.sent!=null){setView('chat');const q=$('#qcard');q.scrollIntoView({block:'center'});q.classList.remove('is-flash');void q.offsetWidth;q.classList.add('is-flash')}
  else requestQuotes(['wh'],b);
});
$$('[data-quote]').forEach(b=>b.onclick=()=>requestQuotes([b.dataset.quote],b));
if($('#askall'))$('#askall').onclick=e=>requestQuotes(Object.keys(activeSupsMap()),e.currentTarget);

// ───────── 分享、更多、改名、删除 ─────────
const item=(act,icon,label,danger)=>`<button class="menu-item${danger?' menu-item--danger':''}" role="menuitem" data-act="${act}">${ic(icon,'ic ic-18')}${label}</button>`;
const ACTS={
  copy(){closeLayer();toast('Link copied')},
  rename(o){const el=openLayer({label:'Rename trip',opener:o,html:`${X}<h3>Rename trip</h3><form novalidate><div class="field"><label for="newname">Trip name</label><input class="input input--l" id="newname" maxlength="60" autocomplete="off" data-focus><p class="field-err" role="alert" hidden></p></div><div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Cancel</button><button class="btn btn--m btn--brand" type="submit">Save</button></div></form>`});
    const i=$('#newname',el),er=$('.field-err',el);i.value=S.name;i.select();
    $('form',el).onsubmit=e=>{e.preventDefault();const v=i.value.trim();if(!v){er.hidden=false;er.innerHTML=ic('alert','ic ic-16')+'<span>Give the trip a name.</span>';i.classList.add('is-err');i.focus();return}S.name=v;const curTid=h.get('tid')||'wuyuan';if(window.DVStore)DVStore.updateTrip(curTid,{name:v});renderMeta();closeLayer()}},
  dup(){closeLayer();const curTid=h.get('tid')||'wuyuan';if(window.DVStore)DVStore.duplicateTrip(curTid);toast(`Copy of ${esc(S.name)} added to Trips`)},
  remove(o,b){closeLayer(true,true);removeItem(b.dataset.k);$(`[data-card="${b.dataset.k}"] .btn`)?.focus()},
  del(o){const hasPaid=!!(S.hasPaid||S.sent.length);const el=openLayer({label:'Delete trip',opener:o,html:`${X}<h3>Delete “${esc(S.name)}”?</h3><p class="sub">Removes this plan, chat and shared links permanently.</p>${hasPaid?'<div class="b03-del-warn" role="alert">'+ic('alert','ic ic-18')+'<span><strong>Paid bookings aren’t cancelled or refunded.</strong> Manage them anytime in Bookings.</span></div>':''}<div class="layer-foot"><button class="btn btn--m btn--line" data-close data-focus>Cancel</button><button class="btn btn--m btn--danger" data-yes>Delete trip</button></div>`});
    el.setAttribute('role','alertdialog');
    $('[data-yes]',el).onclick=async e=>{loading(e.currentTarget,'Deleting…');await wait(500);closeLayer(true,true);deleted=true;const curTid=h.get('tid')||'wuyuan';if(window.DVStore)DVStore.deleteTrip(curTid);if(curTid==='wuyuan')DV.clear();
      document.body.insertAdjacentHTML('beforeend',`<div class="gone" role="status"><b>Trip deleted</b><p class="sub">“${esc(S.name)}” is no longer in your trips.</p><a class="btn btn--m btn--line" href="trips.html">Back to Trips</a></div>`);$('.gone a').focus()}}
};
function menu(anchor,label,html){const o=anchor,el=openLayer({kind:'pop',cls:'layer--menu',label,anchor,align:'right',html});$$('[data-act]',el).forEach(b=>b.onclick=()=>ACTS[b.dataset.act](o,b))}
const MORE=item('rename','pencil','Rename trip')+'<div class="menu-sep"></div>'+item('del','trash','Delete trip',1);
$('#share').onclick=e=>menu(e.currentTarget,'Share','<p class="menu-note">Anyone with the link can view this trip.</p>'+item('copy','link','Copy link'));
$('#more').onclick=e=>menu(e.currentTarget,'More',MORE);
$('#mmore').onclick=e=>menu(e.currentTarget,'More',item('copy','link','Copy link')+MORE);

// ───────── 异常：断网、报价过期、推荐没加载出来、某一站不能订了 ─────────
// 断网提示放在哪：桌面在行程面板顶部，手机在页头下面（Chat 和 Trip 两栏都看得到）
const placeBanner=()=>{const b=$('#banner');if(isMobile()){if(b.parentElement!==$('.app'))$('.mtop').after(b)}else if(b.parentElement!==$('#trip'))$('#trip').prepend(b)};
addEventListener('resize',placeBanner);
function setOffline(v){S.offline=v;placeBanner();$('#banner').hidden=!v;$('#saved').textContent=v?'Saved on this device':'Saved';
  ask.disabled=v;ask.placeholder=v?'Available when you’re back online':'Try “Make Day 2 lighter” or “Find a cheaper stay”';send.disabled=v;$('#cityadd').disabled=v;cityIn.disabled=v;
  $$('#citychips .chip').forEach(c=>c.disabled=v);renderMoney();renderSups()}
$('#retry').onclick=async e=>{const b=e.currentTarget;b.textContent='Checking…';await wait(900);b.textContent='Try again';if(navigator.onLine){setOffline(false);toast('Back online')}};
addEventListener('offline',()=>setOffline(true));addEventListener('online',()=>{if(S.offline){setOffline(false);toast('Back online')}});
async function refreshPrices(b){loading(b,'Checking prices…');await wait(1100);S.expired=false;S.repriced=true;renderMoney(true);renderDays(['stayIn']);$('#rows [data-k=stay]').classList.add('is-flash');toast('Prices updated')}
const SK={
  hero:'<div class="sk sk-hero" aria-hidden="true"><i class="sk-b t"></i><i class="sk-b s"></i><i class="sk-b l1"></i><i class="sk-b l2"></i><i class="sk-b l3"></i><div class="sk-strip"><i class="sk-b"></i><i class="sk-b"></i><i class="sk-b"></i></div></div>',
  days:'<div class="sk" aria-hidden="true"><div class="sec-head"><h2>Itinerary</h2></div><i class="sk-b sk-days"></i><i class="sk-b sk-sum"></i><div class="sk-stops">'+'<div class="sk-card sk-stop"><i class="sk-b p"></i><div><i class="sk-b a"></i><i class="sk-b b"></i></div><i class="sk-b c"></i></div>'.repeat(3)+'</div></div>',
  products:'<div class="sk" aria-hidden="true"><div class="sec-head"><h2>Worth adding</h2></div><div class="sk-cards">'+'<div class="sk-card sk-cardi"><i class="sk-b p"></i><i class="sk-b a"></i><i class="sk-b b"></i><div class="f"><i class="sk-b c"></i><i class="sk-b d"></i></div></div>'.repeat(3)+'</div></div>',
  sups:'<div class="sk" aria-hidden="true"><div class="sec-head"><h2>Local suppliers</h2></div><div class="sk-sups">'+'<div class="sk-card sk-sup"><i class="sk-b o"></i><div><i class="sk-b a"></i><i class="sk-b b"></i><i class="sk-b c"></i><i class="sk-b e"></i></div><i class="sk-b d"></i></div>'.repeat(3)+'</div></div>',
  budget:'<div class="sk" aria-hidden="true"><div class="sec-head"><h2>Budget</h2></div><div class="sk-card sk-budget"><i class="sk-b a"></i><i class="sk-b b"></i><i class="sk-b c"></i>'+'<div class="r"><i class="sk-b"></i><i class="sk-b"></i></div>'.repeat(4)+'</div></div>'};
const SEC={hero:'#s-top',days:'#s-days',products:'#s-products',sups:'#s-sups',budget:'#s-budget'};
function skeleton(k,on){const s=$(SEC[k]);$('.sk',s)?.remove();if(on){s.insertAdjacentHTML('afterbegin',SK[k]);s.dataset.loading='';s.setAttribute('aria-busy','true')}else{delete s.dataset.loading;s.removeAttribute('aria-busy');[...s.children].forEach(c=>{c.classList.remove('fadein');void c.offsetWidth;c.classList.add('fadein')})}}
$('#retryproducts').onclick=async()=>{const s=$('#s-products');delete s.dataset.state;skeleton('products',true);await wait(1400);skeleton('products',false)};
scroll.addEventListener('click',e=>{if(!e.target.closest('[data-replace]'))return;S.teaGone=false;S.teaSwapped=true;renderDays(['tea2']);renderMoney(true);logChange({icon:'tea',label:'Tea tasting swapped',key:'tea',lead:'Swapped in a similar tea tasting at a hillside tea house.',toastMsg:'Swapped for a similar tea tasting'})});

// ───────── 生成中：对话里分阶段说在做什么，面板骨架一块一块换成真的 ─────────
async function generate(){
  const first=$('#first'),hold=+h.get('hold')||9;
  first.hidden=true;confirmBox.hidden=true;S.building=true;$('#trip').classList.remove('is-empty');
  Object.keys(SK).forEach(k=>skeleton(k,true));renderMoney();$$('.tab').forEach(t=>t.disabled=true);$('#share').disabled=$('#more').disabled=true;
  const j=begin(()=>{Object.keys(SK).forEach(k=>skeleton(k,false));$('#trip').classList.add('is-empty')});
  j.after='<div class="chips"><button class="chip" data-regen>Build the trip again</button></div>';
  await wait(400);
  const steps=[['Reading what you asked for…',1200],['Picking villages and a place to stay…',1300,'hero'],['Putting 3 days in order…',1300,'days'],['Finding add-ons and local suppliers…',1300,'products','sups'],['Estimating the cost…',1100,'budget']];
  for(let i=0;i<steps.length;i++){const [t,ms,...ks]=steps[i];
    if(!await stage(j,t,ms))return;
    if(i+1>=hold)return;
    ks.forEach(k=>skeleton(k,false))}
  S.building=false;renderMoney();confirmBox.hidden=!!S.city;confirmBox.classList.add('fadein');$$('.tab').forEach(t=>t.disabled=false);$('#share').disabled=$('#more').disabled=false;
  j.msg.remove();first.hidden=false;chat.append(first);first.classList.add('fadein');toEnd();end(j);
}
chat.addEventListener('click',e=>{const b=e.target.closest('[data-regen]');if(!b)return;b.closest('.msg-ai').remove();generate()});

// ───────── 状态对照条（仅设计稿用）：每种控件的六个状态并排 ─────────
function stateBar(){
  const ST=[['Default',''],['Hover','is-hover'],['Pressed','is-active'],['Focus','is-focus'],['Disabled','is-disabled'],['Loading','is-loading']];
  const sp='<i class="spin"></i>';
  const white=[['Primary',(c,l)=>`<button class="btn btn--l btn--brand ${c}" tabindex="-1">${l?sp+'Sending…':'Send request'}</button>`],
    ['Secondary',(c,l)=>`<button class="btn btn--m btn--line ${c}" tabindex="-1">${l?sp+'Loading…':'Try again'}</button>`],
    ['Confirm',(c,l)=>`<button class="btn btn--m btn--brand-soft ${c}" tabindex="-1">${l?sp+'Adding…':'Update'}</button>`],
    ['Danger',(c,l)=>`<button class="btn btn--m btn--danger ${c}" tabindex="-1">${l?sp+'Deleting…':'Yes, delete trip'}</button>`],
    ['Chip',(c,l)=>`<button class="chip ${c}" tabindex="-1">${l?sp:''}Shanghai</button>`],
    ['Input',(c,l)=>`<span class="inwrap"><span class="input ${c}">${c==='is-active'||c==='is-focus'||l?'Shang':'<span style="color:var(--'+(c==='is-disabled'?'off':'ink-3')+')">Chinese arrival city</span>'}</span>${l?sp:''}</span>`],
    ['Send',(c,l)=>`<span class="composer-send ${c}">${l?ic('stop','ic ic-16'):ic('up')}</span>`]];
  const grey=[['Segment',(c,l)=>`<div class="seg num"><button class="${c}" tabindex="-1">${l?sp:''}Wuyuan</button><button tabindex="-1">Budget</button></div>`],
    ['Day',(c,l)=>`<div class="days num"><button class="day is-on" tabindex="-1">Wed 9</button><button class="day ${c}" tabindex="-1">${l?sp:''}Thu 10</button></div>`],
    ['Icon',(c,l)=>`<button class="iconbtn ${c}" tabindex="-1">${l?'<i class="spin"></i>':ic('share','ic ic-18')}</button>`]];
  const grid=(cols,lab)=>`<div class="sb-grid" style="grid-template-columns:repeat(${cols.length+(lab?1:0)},auto)">${lab?'<span class="h"></span>':''}${cols.map(c=>`<span class="h">${c[0]}</span>`).join('')}${ST.map(([n,c])=>(lab?`<span class="r">${n}</span>`:'')+cols.map(col=>`<span class="c">${col[1](c,c==='is-loading')}</span>`).join('')).join('')}</div>`;
  document.body.insertAdjacentHTML('afterbegin',`<aside class="statebar" id="statebar" aria-label="Control states, design reference only"><p>Control states · design reference only. On mobile the sizes step up to 48 / 44 / 40.</p><div class="statebar-in"><div class="sb-group sb-group--white">${grid(white,1)}</div><div class="sb-group">${grid(grey)}</div></div></aside>`);
}

// ───────── 启动与直达 ─────────
renderAll();
toEnd();
// 回到这一页（从详情返回，或从列表再点进来）：恢复离开时所在的 Chat / Trip 栏、选的那一天和滚动位置
function restoreUI(ui){if(!ui)return;showDay(ui.day||1);setView(ui.view||'trip');scroll.style.scrollBehavior=chat.style.scrollBehavior='auto';scroll.scrollTop=ui.top||0;chat.scrollTop=ui.chatTop||0;scroll.style.scrollBehavior=chat.style.scrollBehavior=''}
if(stored)restoreUI(stored.ui);
// 从详情页回来：那边改过的房型、日期、张数已经在状态里。这里出一条轻提示，并在对话里每项改动各留一条可撤销的记录（换房和改期是两条，各撤各的）
if(stored&&stored.ret){const ret=stored.ret,now=snapshot(),list=ret.changes||[];
  applyShared(ret.prev);shown=money().text;applyShared(now);
  renderDays(ret.ids||[],false);renderMoney(true);if(+$('.day.is-on').dataset.day!==(ret.day||1))markDay(ret.day||1);
  const top=scroll.scrollTop;list.forEach(c=>retire(c.key));
  ai(`<p class="lead">Updated from the details page.</p>`+list.map(c=>record(c.icon||'route',c.label,c.key).html).join(''));scroll.scrollTop=top;
  setTimeout(()=>{restoreUI({...stored.ui,chatTop:chat.scrollHeight});toast(ret.msg,{undo:()=>[...list].reverse().forEach(c=>undoBtn(c.key)?.click())})},80);
}else if(stored&&stored.ui)setTimeout(()=>restoreUI(stored.ui),80);
addEventListener('pagehide',()=>{if(job)stop();if(!h.get('b03')&&!h.get('b04')&&!h.get('b09')&&!h.get('stage')&&!h.get('intent')&&!h.get('tid'))persist()});
const DEMOS={
  lighter:()=>makeLighter(),
  generating:()=>generate(),
  stopped:async()=>{generate();await wait(2300);stop()},
  city:()=>cityFromChat('Shanghai'),
  'city-panel':()=>{cityIn.focus()},
  'city-error':()=>{cityIn.value='Paris';$('#cityadd').click()},
  undo:async()=>{await cityFromChat('Shanghai');$('[data-undo]').click()},
  dates:()=>$('#segdates').click(),
  place:()=>$('#segplace').click(),
  budget:()=>$('#segbudget').click(),
  cooking:()=>addCooking(),
  cheaper:()=>cheaperStay(),
  added:()=>$('[data-add]').click(),
  'added-menu':()=>{$('#s-products').scrollIntoView({block:'start',behavior:'instant'});$('[data-add]').click();setTimeout(()=>$('[data-in]').click(),200)},
  all:()=>{$('#seeall').click();$('#s-products').scrollIntoView({block:'start',behavior:'instant'})},
  how:()=>$('[data-how]').click(),
  addstop:()=>$('.addstop').click(),
  pax:()=>$('#segpax').click(),
  quote:()=>$('#cta').click(),
  'quote-sending':()=>{$('#cta').click();$('[data-send]').click()},
  'quote-sent':async()=>{$('#cta').click();$('[data-send]').click();await wait(1400);if(h.get('close')){closeLayer();document.activeElement.blur()}},
  login:()=>{S.loggedIn=false;renderMeta();$('#cta').click()},
  'login-error':()=>{S.loggedIn=false;renderMeta();$('#cta').click();$('#email').value='kai@example';$('.layer [type=submit]').click()},
  dislike:()=>$('[data-fb=down]').click(),
  share:()=>$(isMobile()?'#mmore':'#share').click(),
  more:()=>$(isMobile()?'#mmore':'#more').click(),
  rename:()=>ACTS.rename($('#more')),
  delete:()=>ACTS.del($('#more')),
  offline:()=>setOffline(true),
  expired:()=>{S.expired=true;renderMoney()},
  loadfail:()=>{$('#s-products').dataset.state='error';$('#s-products').scrollIntoView({block:'start',behavior:'instant'})},
  unavailable:()=>{S.teaGone=true;showDay(3);renderDays();$('#s-days').scrollIntoView({block:'start',behavior:'instant'})},
  states:()=>stateBar()
};
window.DVTRIP={S,ADD,SUPS,CITY,renderAll,renderMeta,renderCards,renderDays,renderMoney,renderSups,renderStopCard:stopHTML,syncDayCount,showDay,setView,tripChanged,markDay,tidy,snapshot,applyShared,logChange,user,ai,settle,stage,begin,end,stop,toast,loading,loaded,openLogin,openBudget,openPax,openDates,scrollAnchorAndOpen,requestQuotes,ACTS,money,get job(){return job},freeTextFallback:freeText,setCustomMoney:fn=>{customMoney=fn}};

// ───────── 概览 3 图横幅点击大图灯箱预览（复用官方 #lb 组件） ─────────
(function initStripLightbox(){
  const lb=$('#lb');if(!lb)return;
  let imgs=[],idx=0,opener=null;
  const show=i=>{
    if(!imgs.length)return;
    idx=(i+imgs.length)%imgs.length;
    const item=imgs[idx];
    const im=$('#lbImg',lb),cap=$('#lbCap',lb),cnt=$('#lbCount',lb);
    if(im){im.src=item.src;im.alt=item.alt||''}
    if(cap){cap.textContent=item.alt||'';cap.hidden=!item.alt}
    if(cnt)cnt.textContent=`${idx+1} / ${imgs.length}`;
    $$('.lb-thumbs button',lb).forEach((b,k)=>{
      b.classList.toggle('is-on',k===idx);
      b.setAttribute('aria-current',String(k===idx));
      if(k===idx)b.scrollIntoView({block:'nearest',inline:'center'});
    });
  };
  const close=()=>{
    lb.hidden=true;
    const app=$('.app');if(app)app.inert=false;
    if(opener&&opener.isConnected)opener.focus();
  };
  const open=(list,startIdx,from)=>{
    if(!list.length)return;
    imgs=list;opener=from||document.activeElement;
    const title=($('#s-top h1')?.textContent||S.name||'').trim();
    lb.innerHTML=`<div class="lb-head"><button type="button" class="iconbtn iconbtn--fill" id="lbClose" aria-label="Close photos">${ic('x','ic ic-18')}</button><p class="num" id="lbCount" aria-live="polite"></p><p class="lb-title">${esc(title)}</p></div>
<div class="lb-stage"><button type="button" class="iconbtn iconbtn--fill lb-nav" id="lbPrev" aria-label="Previous photo">${ic('prev','ic ic-18')}</button><figure><img id="lbImg" alt=""><figcaption class="sub" id="lbCap"></figcaption></figure><button type="button" class="iconbtn iconbtn--fill lb-nav" id="lbNext" aria-label="Next photo">${ic('chev','ic ic-18')}</button></div>
<div class="lb-thumbs">${imgs.map((x,k)=>`<button type="button" data-k="${k}" aria-label="Photo ${k+1}"><img src="${esc(x.src)}" alt=""></button>`).join('')}</div>`;
    lb.hidden=false;
    const app=$('.app');if(app)app.inert=true;
    show(startIdx);
    $('#lbClose',lb)?.focus();
  };
  $$('#s-top .strip figure').forEach((fig,k)=>{
    fig.setAttribute('tabindex','0');
    fig.setAttribute('role','button');
    fig.setAttribute('aria-label',`Open photo ${k+1}`);
  });
  const openFromStrip=(target)=>{
    const fig=target&&target.closest('#s-top .strip figure');
    if(!fig)return;
    const allImgs=$$('#s-top .strip img');
    const curImg=$('img',fig);
    const list=allImgs.map(x=>({src:x.getAttribute('src')||x.src,alt:x.getAttribute('alt')||''}));
    const start=Math.max(0,allImgs.indexOf(curImg));
    open(list,start,fig);
  };
  document.addEventListener('click',e=>{
    const listedStayCard=e.target.closest('#s-days .stop--hotel[data-listed-stay]');
    if(listedStayCard&&!e.target.closest('button,[data-stop-more]')){
      e.preventDefault();
      const sid=listedStayCard.dataset.listedStay||'lakeside';
      if(window.DVB06&&DVB06.openSingle)DVB06.openSingle(sid);
      return;
    }
    if(e.target.closest('#s-top .strip figure'))openFromStrip(e.target);
  });
  document.addEventListener('keydown',e=>{
    if(!lb.hidden){
      if(e.key==='Escape'){e.preventDefault();close()}
      else if(e.key==='ArrowLeft'){e.preventDefault();show(idx-1)}
      else if(e.key==='ArrowRight'){e.preventDefault();show(idx+1)}
      else if(e.key==='Tab'){
        const f=$$('button',lb),a=document.activeElement;
        if(f.length){
          if(e.shiftKey&&a===f[0]){e.preventDefault();f[f.length-1].focus()}
          else if(!e.shiftKey&&a===f[f.length-1]){e.preventDefault();f[0].focus()}
        }
      }
      return;
    }
    if((e.key==='Enter'||e.key===' ')&&document.activeElement?.matches('#s-top .strip figure')){
      e.preventDefault();openFromStrip(document.activeElement);
    }
  });
  lb.addEventListener('click',e=>{
    const q=s=>e.target.closest(s);
    if(q('#lbClose'))close();
    else if(q('#lbPrev'))show(idx-1);
    else if(q('#lbNext'))show(idx+1);
    else if(q('[data-k]'))show(+q('[data-k]').dataset.k);
    else if(!q('img,figcaption,button'))close();
  });
  let tx=null;
  lb.addEventListener('touchstart',e=>{tx=e.touches[0].clientX},{passive:true});
  lb.addEventListener('touchend',e=>{
    if(tx===null)return;
    const dx=e.changedTouches[0].clientX-tx;tx=null;
    if(Math.abs(dx)>40)show(idx+(dx<0?1:-1));
  },{passive:true});
})();
if(h.get('view'))setView(h.get('view'));
if(h.get('day'))showDay(h.get('day'));
if(DEMOS[h.get('demo')])setTimeout(DEMOS[h.get('demo')],h.get('demo')==='lighter'?300:60);
if(h.get('at'))setTimeout(()=>$('#'+h.get('at')).scrollIntoView({block:'start',behavior:'instant'}),100);
addEventListener('hashchange',()=>location.reload());
