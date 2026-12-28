// 产品详情：在行程旁打开。内容由 PD 里的数据画出来。品类走 #type=ticket 或 #item=sunrise / teapicking / inn，状态走 #demo=名字。
// 这里选的房型、日期、张数会写回行程的状态（shared.js，sessionStorage），返回 trip.html 时行程跟着变；带 #demo= 打开时只看不写。
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const wait=ms=>new Promise(r=>setTimeout(r,matchMedia('(prefers-reduced-motion:reduce)').matches?Math.min(ms,60):ms));
const ic=(n,c='')=>`<svg class="ic ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const H=new URLSearchParams(location.hash.slice(1)), DEMO=H.get('demo')||'';
const ITEM=PDKEY(H.get('item')||(H.get('type')==='ticket'?'ticket':'stay'));
function PDKEY(k){return ['stay','ticket','tea','sunrise','teapicking','inn'].includes(k)?k:'stay'}
addEventListener('hashchange',()=>location.reload());
const {STAYS,TIX,toDate,toISO,pickDate}=DV;

// 日期：一律按北京时间的日历日算，用 UTC 存，避免本机时区带偏
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const D=s=>new Date(s+'T00:00:00Z'), iso=d=>d.toISOString().slice(0,10), addDays=(s,n)=>{const d=D(s);d.setUTCDate(d.getUTCDate()+n);return iso(d)};
const md=s=>{const d=D(s);return MON[d.getUTCMonth()]+' '+d.getUTCDate()}, wmd=s=>WD[D(s).getUTCDay()]+', '+md(s);
const range=(a,b)=>D(a).getUTCMonth()===D(b).getUTCMonth()?md(a)+'–'+D(b).getUTCDate():md(a)+'–'+md(b);
const nightsOf=(a,b)=>Math.round((D(b)-D(a))/864e5);
const usd=DV.usd, usd0=DV.usd, pl=(n,w)=>n+' '+w+(n===1?'':'s');

const SUP={av:'WH',name:'Wuyuan Hillside Travel'};
const PD={
 stay:{kind:'stay',key:'lakeside',stop:'stayIn',dayN:1,noun:'stay',title:'Lakeside Guesthouse',eyebrow:'Stay · Wuyuan old town',day:'Day 1',
  tabs:['Overview','Rooms','Included','Policies'],optT:'Rooms',optSub:'Per room per night · taxes included',
  lead:'A family-run courtyard house on the quiet side of the old town, facing a small lake. Breakfast is served in the tea room from 7:30 AM.',
  why:['In the old town, among the lanes you came for','A quiet courtyard for the slow pace you asked for','Both nights in one place, so no repacking'],
  imgs:[['pool-pond-house','Courtyard garden with a pond and carved eaves'],['pool-room-bath','Courtyard room with a king bed'],['pool-room-wood','Timber-lined family loft'],['pool-doorway-tree','Front door under a climbing vine'],['pool-tea-set','Tea set on the tea room table'],['pool-room-forest','River-view room with full-height windows'],['pool-room-striped','Fresh linen in the courtyard room'],['pool-village-reflect3','The lake in front of the guesthouse'],['pool-tea-bowls','Breakfast tea in the tea room'],['pool-wuyuan-tree','Roof eave seen from the courtyard'],['pool-village-pond','Old houses across the water'],['pool-brick-roofs','Brick walls on the lane outside']],
  opts:[{n:'Courtyard room',s:'King bed · 2 guests · Ground floor',p:86,img:'pool-room-bath'},{n:'River-view room',s:'King bed · 2 guests · River view',p:104,img:'pool-room-forest'},{n:'Family loft',s:'2 double beds · 4 guests · Stairs',p:128,g:4,img:'pool-room-wood',block:['2026-12-08','2026-12-14']}],
  inc:['Breakfast for 2 guests each morning','Taxes and service charges','Bag storage until 6 PM on your last day','DVGO support before and during the trip'],
  exc:['Getting to Wuyuan and back','Meals other than breakfast','Extra bed, US$21 per night','Station pickup, US$28 per trip'],
  fcDays:3,after:'First night is not refundable',
  know:[['Check-in','Check-in is from 2:00 PM and check-out is by 12:00 PM. Bring the passport you booked with. The hosts speak English and Chinese.'],['Getting there','Wuyuan old town, Jiangxi. The old street is a 5-minute walk along the water. The hosts can arrange a car from Wuyuan station.'],['House rules','Quiet after 10:00 PM. No smoking in the rooms. Tell us about allergies or mobility needs when you book.']],
  ai:'Lakeside Guesthouse is on the quiet side of the old town, 5 minutes on foot from the old street. Breakfast is included in every room.',
  ask:[['Is breakfast included?','Yes. Breakfast is included for 2 guests in every room type.'],['How far is it from Huangling?','About 25 minutes by car. The hosts can arrange the ride.'],['Show cheaper stays','Old Street Courtyard Inn is US$14 less per night, on the old street itself.']],
  similar:[['door','Old Street Courtyard Inn','On the old street · Breakfast',72],['pool-village-pond','Pond House Inn','Old town · Breakfast',90],['pool-tea-houses','Tea Hill Lodge','15 min drive · Breakfast',78]]},
 ticket:{kind:'qty',key:'huangling',fixed:1,stop:'huangling',dayN:2,noun:'ticket',per:'Per ticket',spec:'Day ticket · Cable car option · About 3 hours',title:'Huangling Village ticket',eyebrow:'Ticket · Huangling, Wuyuan',day:'Day 2',
  tabs:['Overview','Tickets','Included','Policies'],optT:'Tickets',optSub:'Per ticket · taxes included',
  lead:'Huangling sits on a hillside above the terraces. Villagers dry chillies, corn and chrysanthemums in round trays on the rooftops.',
  why:['An old village, like you asked','Fits the 9:00 AM start on Day 2','About 3 hours, so the afternoon stays slow'],
  imgs:[['huangling','Stepped white gables and tiled roofs'],['pool-tiled-roofs','Roof lines against the sky'],['pool-terrace-gold','Terraces below the village in autumn'],['pool-tea-village','Houses on the hillside among tea bushes'],['pool-terrace-green','Green terraced fields'],['pool-brick-roofs','Old brick walls on the main lane'],['pool-terrace-person','Walking through the fields below']],
  opts:[{n:'Adult',s:'Village entry',p:20,unit:'adult'},{n:'Adult with cable car',s:'Entry and return cable car',p:34,unit:'adult with cable car'},{n:'Child',s:'Under 1.4 m · Village entry',p:10,unit:'child',units:'children'}],
  inc:['Village entry on the date you pick','Taxes and service charges','QR code ticket sent by email','DVGO support before and during the trip'],
  exc:['Cable car, unless you choose that ticket','Food and drinks in the village','Getting to Huangling and back'],
  fcDays:1,after:'Not refundable',
  know:[['Entry','Open 7:30 AM – 5:30 PM. Show the QR code at the gate and bring the passport you booked with.'],['Getting there','25 minutes by car from Wuyuan old town. The cable car saves a 40-minute climb from the car park.'],['On site','There are many steps inside the village. Allow about 3 hours for the main lane, the hanging bridge and a tea stop.']],
  ai:'Huangling is the hill village on Day 2. A day ticket is enough, and the cable car saves a 40-minute climb.',
  ask:[['Is the cable car worth it?','Yes, if you want to save the 40-minute climb. It adds US$14 per adult.'],['How long do I need there?','About 3 hours for the main lane, the hanging bridge and a tea stop.'],['Show other things to do','The terraced fields walk below the village is free and already on Day 2.']],
  similar:[['pool-terrace-green','Terraced fields guided walk','Guided · 1h 30m',18],['pool-tea-path','Tea hill morning walk','Half day · Small group',34],['pool-stone-bridge','Likeng Village ticket','Day ticket · River village',9]]}
,
 tea:{kind:'qty',key:'tea',fixed:1,stop:'tea',dayN:3,noun:'tasting',per:'Per person',spec:'2 hours · Small group · Starts 9:30 AM',title:'Tea tasting at a courtyard teahouse',eyebrow:'Experience · Near Wuyuan old town',day:'Day 3',
  tabs:['Overview','Tickets','Included','Policies'],optT:'Tickets',optSub:'Per person · taxes included',
  lead:'A slow morning in a courtyard teahouse. The owner brews five local teas at a wooden table and tells you where each one comes from.',
  why:['A quiet way to end the trip, like you asked','Done by 11:30 AM, in time for check-out at 12:00 PM','An 8-minute drive from your stay'],
  imgs:[['tea','Tea being poured at a wooden table'],['pool-tea-set','Tea set on the teahouse table'],['pool-tea-bowls','Bowls of brewed tea'],['pool-tea-pour','Pouring tea into small cups'],['pool-pond-house','The courtyard and its pond'],['pool-doorway-tree','The teahouse doorway']],
  opts:[{n:'Adult',s:'Tasting of five teas with snacks',unit:'adult'},{n:'Child',s:'Under 12 · Fruit tea and snacks',unit:'child',units:'children'}],
  inc:['Tasting of five local teas','Seasonal snacks','Taxes and service charges','DVGO support before and during the trip'],
  exc:['Tea to take home','The ride from your stay, about 8 minutes'],
  fcDays:1,after:'Not refundable',
  know:[['Meeting point','The teahouse is 2.1 km from the old town. The hosts at your stay can call a car.'],['Language','The owner speaks Chinese and some English. Tasting notes are printed in English.'],['Group size','8 people at most at one table.']],
  ai:'The tea tasting is the last stop, 9:30 AM to 11:30 AM on Day 3, and leaves time to check out by noon.',
  ask:[['How long does it take?','About 2 hours, from 9:30 AM to 11:30 AM.'],['Can I buy tea there?','Yes. Tea to take home is sold by weight and is not included in the ticket.'],['How do I get there?','It is an 8-minute drive from the old town. The hosts at your stay can call a car.']],
  similar:[['pool-tea-pour','Tea tasting at a hillside tea house','2 hours · Small group',32],['pool-tea-path','Tea picking with a grower','1h 45m · Small group',34],['pool-terrace-green','Terraced fields guided walk','Guided · 1h 30m',18]]},
 sunrise:{kind:'qty',key:'walk',stop:'walk',dayN:2,noun:'walk',per:'Per person',spec:'Guided · 1h 30m · Starts 6:15 AM',title:'Terrace sunrise walk',eyebrow:'Guided walk · Terraces below Huangling',day:'Day 2',
  tabs:['Overview','Tickets','Included','Policies'],optT:'Tickets',optSub:'Per person · taxes included',
  lead:'A local guide walks you up to the upper terraces before the day visitors arrive. You watch the light come over the fields, then walk back down for breakfast.',
  why:['The terraces at their quietest, for the slow pace you asked for','Back by 7:45 AM, before Huangling opens','An easy stone path, about 1.5 km'],
  imgs:[['terraces','Golden terraced fields'],['pool-terrace-sunset','Terraces in low evening light'],['pool-terrace-gold','Terraces below the village in autumn'],['pool-terrace-green','Green terraced fields'],['pool-terrace-person','Walking through the fields'],['pool-tea-village','Houses on the hillside among tea bushes']],
  opts:[{n:'Adult',s:'Guided walk and hot tea',unit:'adult'},{n:'Child',s:'Under 12 · With an adult',unit:'child',units:'children'}],
  inc:['Local guide who speaks English','Hot tea at the viewpoint','Taxes and service charges','DVGO support before and during the trip'],
  exc:['Breakfast','The ride to the trailhead, 25 minutes from the old town'],
  fcDays:1,after:'Not refundable',
  know:[['Meeting point','Meet the guide at the lower car park below Huangling at 6:15 AM. The hosts at your stay can arrange the ride.'],['What to bring','Warm layers and shoes with grip. Winter mornings are close to freezing.'],['Weather','The walk goes ahead in light rain. If the guide cancels for weather, you get a full refund.']],
  ai:'The sunrise walk starts at 6:15 AM on Day 2 and ends at 7:45 AM, so you are back before Huangling opens.',
  ask:[['How early do I need to leave?','Leave the old town by 5:45 AM. The ride to the trailhead takes about 25 minutes.'],['Is the walk hard?','No. It is about 1.5 km on a stone path with a gentle climb.'],['What if it rains?','It goes ahead in light rain. If the guide cancels, you get a full refund.']],
  similar:[['pool-terrace-green','Terraced fields guided walk','Guided · 1h 30m',18],['pool-tea-path','Tea hill morning walk','Half day · Small group',34],['pool-stone-bridge','Likeng Village ticket','Day ticket · River village',9]]},
 teapicking:{kind:'qty',key:'pick',stop:'pick',dayN:2,noun:'experience',per:'Per person',spec:'1h 45m · Small group · Starts 4:15 PM',title:'Tea picking with a grower',eyebrow:'Experience · Tea hills near Wuyuan',day:'Day 2',
  tabs:['Overview','Tickets','Included','Policies'],optT:'Tickets',optSub:'Per person · taxes included',
  lead:'Spend the late afternoon on a family tea hill. The grower shows you how to pick, then you taste what the farm made this year.',
  why:['Slow and hands-on, like you asked','Fits after the terraces walk on Day 2','Groups of 6 at most'],
  imgs:[['pool-tea-path','Path between rows of tea bushes'],['tea','Tea being poured at a wooden table'],['pool-tea-houses','Farmhouses among the tea hills'],['pool-tea-village','Houses on the hillside among tea bushes'],['pool-tea-pour','Pouring tea into small cups'],['pool-tea-set','Tea set on a table'],['pool-tea-bowls','Bowls of brewed tea']],
  opts:[{n:'Adult',s:'Picking, tasting and 50 g of tea to take home',unit:'adult'},{n:'Child',s:'Under 12 · Picking and tasting',unit:'child',units:'children'}],
  inc:['Picking with the grower','Tasting of three teas','50 g of tea to take home per adult','Taxes and service charges'],
  exc:['The ride to the tea hill, 10 minutes from the terraces','Extra tea to take home'],
  fcDays:1,after:'Not refundable',
  know:[['Meeting point','The grower meets you at the farm gate at 4:15 PM. It is a 10-minute drive from the terraces.'],['Season','In winter you pick late-season leaves for practice, and the tasting uses this year’s spring tea.'],['Language','The grower speaks Chinese. A helper translates into English.']],
  ai:'Tea picking is at 4:15 PM on Day 2, after the terraces walk, and ends at 6:00 PM.',
  ask:[['Can I pick tea in winter?','Yes, for practice. The tea you taste and take home is from this spring.'],['How big is the group?','6 people at most.'],['Is there an English speaker?','Yes. A helper translates for the grower.']],
  similar:[['pool-tea-pour','Tea tasting at a hillside tea house','2 hours · Small group',32],['pool-terrace-green','Terraced fields guided walk','Guided · 1h 30m',18],['pool-stone-bridge','Likeng Village ticket','Day ticket · River village',9]]},
 inn:{kind:'stay',key:'inn',stop:'stayIn',dayN:1,noun:'stay',title:'Old Street Courtyard Inn',eyebrow:'Stay · Wuyuan old street',day:'Day 1',
  tabs:['Overview','Rooms','Included','Policies'],optT:'Rooms',optSub:'Per room per night · taxes included',
  lead:'A small inn behind a carved doorway on the old street itself. Rooms are simple, and breakfast is noodles or congee in the courtyard.',
  why:['On the old street, so everything on Day 1 is a short walk','Costs less than Lakeside Guesthouse','Both nights in one place, so no repacking'],
  imgs:[['door','Carved wooden doorway of the inn'],['pool-doorway-tree','Front door under a climbing vine'],['pool-room-striped','Street-side room with fresh linen'],['pool-room-wood','Timber-lined courtyard room'],['pool-street-lantern','The old street at night, outside the inn'],['pool-brick-roofs','Brick walls on the lane outside'],['pool-alley-buckets','The lane behind the inn'],['pool-street-dusk','The old street at dusk']],
  opts:[{n:'Street-side room',s:'Queen bed · 2 guests · Street view',img:'pool-room-striped'},{n:'Courtyard room',s:'King bed · 2 guests · Quiet side',img:'pool-room-wood'}],
  inc:['Breakfast for 2 guests each morning','Taxes and service charges','Bag storage until 6 PM on your last day','DVGO support before and during the trip'],
  exc:['Getting to Wuyuan and back','Meals other than breakfast','Station pickup, US$28 per trip'],
  fcDays:3,after:'First night is not refundable',
  know:[['Check-in','Check-in is from 2:00 PM and check-out is by 12:00 PM. Bring the passport you booked with. The hosts speak Chinese and some English.'],['Getting there','On Wuyuan old street. Cars stop at the east gate, a 3-minute walk away.'],['House rules','The street side can be lively until 9:30 PM. No smoking in the rooms.']],
  ai:'Old Street Courtyard Inn is on the old street itself. Rooms are simpler than Lakeside Guesthouse and cost less. Breakfast is included.',
  ask:[['Is breakfast included?','Yes. Breakfast is included for 2 guests in every room.'],['Is it noisy at night?','The street-side room hears the street until about 9:30 PM. The courtyard room is quiet.'],['How does it compare with Lakeside?','It is closer to the old street and costs less. Lakeside is quieter and has a lake view.']],
  similar:[['stay','Lakeside Guesthouse','Old town · Breakfast',86],['pool-village-pond','Pond House Inn','Old town · Breakfast',90],['pool-tea-houses','Tea Hill Lodge','15 min drive · Breakfast',78]]}
};
const P=PD[ITEM], TYPE=P.kind==='stay'?'stay':'ticket';
// 价格只认 shared.js 里的那一份，行程页用的是同一张表
P.opts.forEach((o,i)=>o.p=P.kind==='stay'?STAYS[P.key].rooms[i].p:TIX[P.key][i]);
// 行程带过来的状态：直达状态（#demo=）只看不写
const LIVE=!DEMO, T=LIVE&&DV.load()||DV.fresh();
const pick=()=>JSON.stringify({start:T.start,stay:T.stay,room:T.room,tix:T.tix,added:T.added});
const T0=pick();
const dayDate=()=>addDays(T.start,P.dayN-1);
const S={inTrip:!['notintrip','added'].includes(DEMO)&&(P.kind==='stay'?T.stay===P.key:!!P.fixed||T.added.includes(P.key)),
 sel:P.kind==='stay'?T.room[P.key]:0,counts:P.opts.map((_,i)=>T.tix[P.key]?T.tix[P.key][i]||0:i?0:T.pax),saved:false,
 in:P.kind==='stay'?T.start:dayDate(),out:P.kind==='stay'?addDays(T.start,2):dayDate(),asking:false,booking:false,view:'ready'};
if(ITEM==='stay')P.opts[0].block=['2026-12-12','2026-12-14'];
// 把这里的选择写回行程的状态；和进来时不一样的话，留一句话给行程页回去时说
function commit(){
 if(!LIVE)return;
 T.start=P.kind==='stay'?S.in:addDays(S.in,-(P.dayN-1));
 if(P.kind==='stay'){T.room[P.key]=S.sel;if(S.inTrip)T.stay=P.key;else if(T.stay===P.key)T.stay=JSON.parse(T0).stay===P.key?'lakeside':JSON.parse(T0).stay}
 else{const on=T.added.includes(P.key);
  if(!P.fixed){if(S.inTrip&&!on)T.added.push(P.key);if(!S.inTrip&&on)T.added=T.added.filter(k=>k!==P.key)}
  if(S.inTrip&&qty())T.tix[P.key]=S.counts.slice();else if(!S.inTrip)delete T.tix[P.key]}
 // 和进来时比，每项改动单独记一条（换房和改期是两条），行程页回去后各留一条可撤销的记录
 const was=JSON.parse(T0),ch=[],bed=P.kind==='stay';
 if(bed&&was.stay!==T.stay)ch.push({icon:'bed',label:`Stay changed to ${STAYS[T.stay].name}`,say:`Your stay is now ${STAYS[T.stay].name}`,key:`stay:${was.stay}`});
 if(bed&&T.stay===P.key&&was.room[P.key]!==T.room[P.key])ch.push({icon:'bed',label:`Room changed to ${P.opts[S.sel].n}`,key:`room:${P.key}:${was.room[P.key]}`});
 if(!bed&&was.added.includes(P.key)!==T.added.includes(P.key))ch.push(T.added.includes(P.key)?{label:`${P.title} added`,say:`${P.title} added to ${P.day}`,key:`add:${P.key}`}:{label:`${P.title} removed`,key:`remove:${P.key}`});
 else if(!bed&&JSON.stringify(was.tix[P.key])!==JSON.stringify(T.tix[P.key]))ch.push({icon:'ticket',label:`${P.title}: ${unitLine().split(' · ').slice(0,-1).join(', ')}`,key:`tix:${P.key}:${encodeURIComponent(JSON.stringify(was.tix[P.key]||null))}`});
 if(was.start!==T.start)ch.push({label:`Trip moved to ${range(T.start,addDays(T.start,2))}`,key:`dates:${was.start}`});
 T.ret=ch.length?{changes:ch,msg:ch.map(c=>c.say||c.label).join(' · '),prev:was,day:P.dayN,ids:[P.stop]}:null;
 DV.save(T);syncCard();
}
// 对话栏里那张行程卡的日期和人数跟着状态走（同步更新左侧首句月份，避免跨月穿帮）
const MON_FULL=['January','February','March','April','May','June','July','August','September','October','November','December'];
function syncCard(){
  const d0=toDate(T.start),mName=MON_FULL[d0.getMonth()]||'January';
  $$('#history .tripcard .num').forEach(e=>e.textContent=`${DV.range(d0)} · ${DV.paxText(T.pax)}`);
  $$('#history .tripcard strong').forEach(e=>e.textContent=T.name);
  const uMsg=$('#history .msg-user');
  if(uMsg)uMsg.textContent=`3 days in Wuyuan in ${mName}, just me. I like old villages and want it slow.`;
}

const scroll=$('#scroll'), wrap=$('#wrap'), bar=$('#bar'), pp=$('#pp'), main=$('#detail'), chat=$('#chat');
const nights=()=>nightsOf(S.in,S.out);
const blocked=o=>o.block&&D(S.in)<D(o.block[1])&&D(TYPE==='stay'?S.out:addDays(S.in,1))>D(o.block[0]);
const dateLabel=()=>TYPE==='stay'?range(S.in,S.out):md(S.in);
const total=()=>TYPE==='stay'?P.opts[S.sel].p*nights():P.opts.reduce((s,o,i)=>s+o.p*S.counts[i],0);
const qty=()=>S.counts.reduce((a,b)=>a+b,0);
const fcDate=()=>addDays(S.in,-P.fcDays);
// 订不了的原因：住宿是选中的房型这几天没房，门票是一张都没选
const blocker=()=>TYPE==='stay'?(blocked(P.opts[S.sel])?{t:`${P.opts[S.sel].n} isn’t available ${dateLabel()}`,s:'Choose another room or change your dates.'}:null):(qty()?null:{t:'No tickets selected',s:'Add at least 1 ticket to book.'});
const unitLine=()=>TYPE==='stay'?`1 room · ${pl(nights(),'night')}`:P.opts.map((o,i)=>S.counts[i]?(S.counts[i]===1?'1 '+o.unit:S.counts[i]+' '+(o.units||o.unit.replace(/^(\w+)/,'$1s'))):'').filter(Boolean).join(' · ')+' · '+md(S.in);
const spec=()=>TYPE==='stay'?`${P.opts[S.sel].n} · Breakfast · ${pl(nights(),'night')}`:P.spec;

/* ---------- 画页面 ---------- */
function tabsHTML(){$('#tabs').innerHTML=P.tabs.map((t,i)=>`<button class="tab${i?'':' is-on'}" data-to="${['s-top','s-opts','s-inc','s-pol'][i]}">${t}</button>`).join('')}
function galleryHTML(){return `<div class="gal"><div class="gal-track" id="galTrack">${P.imgs.map(([f,a],i)=>`<button type="button" class="gal-i" data-photo="${i}" aria-label="Open photo ${i+1} of ${P.imgs.length}: ${a}"><img src="img/${f}.jpg" alt=""></button>`).join('')}</div><button type="button" class="btn btn--s gal-all" data-photo="0">${ic('grid','ic-16')}Show all ${P.imgs.length} photos</button><span class="gal-count num" id="galCount" aria-hidden="true">1 / ${P.imgs.length}</span></div>`}
function condHTML(){return `<div class="d-cond">${S.inTrip?`<span class="intrip"><i class="in">${ic('check')}</i>In your trip</span>`:''}<button class="datebtn num" id="dateBtn" aria-haspopup="dialog" aria-expanded="false">${ic('cal','ic-16')}<span>${TYPE==='stay'?wmd(S.in)+' – '+wmd(S.out):wmd(S.in)}</span></button></div>`}
// 改日期：和行程页同一个日历小面板。住宿保持 2 晚、门票保持在原来那一天，所以整趟行程跟着挪
function openDates(){
 // 日历从日期那一格向下展开：下面不够高时，先把页面滚到日期那一格靠上的位置，实在不行才向上
 if(!DV.isMobile()){const b=$('#dateBtn').getBoundingClientRect(),v=scroll.getBoundingClientRect();if(innerHeight-b.bottom<480){scroll.style.scrollBehavior='auto';scroll.scrollTop+=b.top-v.top-16;scroll.style.scrollBehavior=''}}
 pickDate({anchor:$('#dateBtn'),label:'Change dates',start:toDate(S.in),span:TYPE==='stay'?2:0,
  sum:d=>TYPE==='stay'?`<b>${range(toISO(d),addDays(toISO(d),2))}</b> · 2 nights`:`<b>${wmd(toISO(d))}</b>`,
  note:TYPE==='stay'?'Pick a check-in date. Your stay keeps its 2 nights, and the rest of the trip moves with it.':`Pick a date. This stays on ${P.day}, so the rest of the trip moves with it.`,
  onOk:(d,ch)=>{if(!ch)return;S.in=toISO(d);S.out=TYPE==='stay'?addDays(S.in,2):S.in;refresh(true);commit();$('#dateBtn').focus();
   blocker()&&TYPE==='stay'?toast(`No ${P.opts[S.sel].n.toLowerCase()} for ${dateLabel()}`,null,true):toast(`Dates updated to ${dateLabel()}`)}});
}
function optsHTML(){
 if(TYPE==='ticket')return `<ul class="opts">${P.opts.map((o,i)=>`<li class="opt opt--qty"><div class="opt-main"><h4>${o.n}</h4><p class="sub">${o.s}</p></div><p class="opt-price num">${usd0(o.p)}</p><div class="step stepper" role="group" aria-label="${o.n} tickets"><button data-step="-1" data-i="${i}" aria-label="Fewer ${o.n} tickets" ${S.counts[i]?'':'disabled'}>${ic('minus','ic-16')}</button><output class="num" aria-live="polite">${S.counts[i]}</output><button data-step="1" data-i="${i}" aria-label="More ${o.n} tickets" ${S.counts[i]>=9?'disabled':''}>${ic('plus','ic-16')}</button></div></li>`).join('')}</ul>`;
 const cur=P.opts[S.sel], curOk=!blocked(cur), n=nights();
 return `<ul class="opts" role="radiogroup" aria-label="Room type">${P.opts.map((o,i)=>{
  if(blocked(o))return `<li class="opt is-na" data-opt="${i}"><div class="ph"><img src="img/${o.img}.jpg" alt=""></div><div class="opt-main"><h4>${o.n}</h4><p class="sub num na-why"><span>Not available ${dateLabel()}</span><i> · </i><span>Next free ${md(o.block[1])}</span></p></div></li>`;
  const on=i===S.sel, d=(o.p-cur.p)*n;
  const small=on||!curOk?`${usd0(o.p*n)} for ${pl(n,'night')}`:`${d>0?'+':'−'}${usd0(Math.abs(d))} for your stay`;
  return `<li class="opt${on?' is-sel':''}" data-opt="${i}"><div class="ph"><img src="img/${o.img}.jpg" alt=""></div><div class="opt-main"><h4>${o.n}</h4><p class="sub">${o.s}</p></div><p class="opt-price num">${usd0(o.p)} / night<small>${small}</small></p>${on?`<span class="opt-on" role="radio" aria-checked="true" tabindex="-1"><i>${ic('check')}</i>Selected</span>`:`<button class="btn btn--s btn--line" data-select="${i}" role="radio" aria-checked="false" aria-label="Select ${o.n}">Select</button>`}</li>`}).join('')}</ul>`}
function cxlHTML(){const fc=fcDate(), nx=addDays(fc,1);return `<div class="cxl"><ol class="cxl-line"><li class="is-ok"><b>Full refund</b><span class="sub num">Until ${wmd(fc)}, 11:59 PM (Beijing Time)</span></li><li><b>${P.after}</b><span class="sub num">From ${wmd(nx)}, 12:00 AM (Beijing Time)</span></li></ol><p class="sub cxl-foot">Cancel from your booking page. Refunds reach your card in 3–10 business days.</p></div>`}
function render(){
 
 wrap.innerHTML=`<section class="hero" id="s-top">${galleryHTML()}
<p class="sub d-eyebrow">${P.eyebrow}</p><h1>${P.title}</h1><p class="d-spec num" id="spec">${spec()}</p>
<div id="cond">${condHTML()}</div>
<p class="hero-lead">${P.lead}</p>
<div class="why"><div class="cat"><svg><use href="#cat"/></svg></div><div><h3>Why it fits you</h3><ul>${P.why.map(w=>`<li>${ic('check','ic-16')}<span>${w}</span></li>`).join('')}</ul></div></div></section>
<section class="sec" id="s-opts"><div class="sec-head"><h2>${P.optT}</h2><span class="sub">${P.optSub}</span></div><div id="opts">${optsHTML()}</div></section>
<section class="sec" id="s-inc"><div class="sec-head"><h2>What’s included</h2></div><div class="inc"><div><h3>Included</h3><ul>${P.inc.map(t=>`<li>${ic('check','ic-18 y')}<span>${t}</span></li>`).join('')}</ul></div><div><h3>Not included</h3><ul>${P.exc.map(t=>`<li>${ic('minus','ic-18 n')}<span>${t}</span></li>`).join('')}</ul></div></div></section>
<section class="sec" id="s-pol"><div class="sec-head"><h2>Cancellation</h2></div><div id="cxl">${cxlHTML()}</div>
<div class="sec-head sec-head--2"><h2>Good to know</h2></div><div class="acc">${P.know.map(([t,b],i)=>`<div class="acc-i"><h3><button aria-expanded="false" aria-controls="acc${i}" id="accb${i}"><span>${t}</span>${ic('down','ic-18')}</button></h3><div class="acc-body" id="acc${i}" role="region" aria-labelledby="accb${i}" inert><div><p>${b}</p></div></div></div>`).join('')}</div>
<div class="sec-head sec-head--2"><h2>Supplier</h2></div><ul class="sups"><li class="sup"><span class="sup-av">${SUP.av}</span><div><h4>${SUP.name}</h4><p class="sup-base">${ic('verified','ic-16')}Licence verified by DVGO</p></div></li></ul></section>`;
 renderBar();bindGallery();
}
function renderBar(flash){
 const b=blocker();
 const left=b?`<div class="bar-why">${ic('alert','bad')}<div><strong>${b.t}</strong><p class="sub">${b.s}</p></div></div>`
  :`<button class="p pricebtn" id="priceBtn" aria-expanded="${!pp.hidden}" aria-controls="pp" aria-label="${usd(total())}, ${unitLine()}. Price details"><span class="pricebtn-top"><b class="num${flash?' is-changed':''}" id="total">${usd(total())}</b>${ic('upc','ic-16')}</span><span class="sub num">${unitLine()}</span></button>`;
 const add=S.inTrip?(S.justAdded?`<span class="btn btn--m btn--added" id="added"><i>${ic('check')}</i>In your trip</span>`:''):`<button class="btn btn--m btn--line" id="addTrip">Add to trip</button>`;
 bar.className='bottom'+(add?' has-add':'')+(flash?' is-flash':'');
 bar.innerHTML=`${left}<div class="bar-acts">${add}<button class="btn btn--l btn--brand${S.booking?' is-loading':''}" id="book" ${b?'disabled':''} ${S.booking?'aria-busy="true"':''}>${S.booking?'<i class="spin"></i>Checking…':'Book now'}</button></div>`;
 if(b&&!pp.hidden)closePrice();
}
function refresh(flash){$('#spec').textContent=spec();$('#cond').innerHTML=condHTML();$('#opts').innerHTML=optsHTML();$('#cxl').innerHTML=cxlHTML();renderBar(flash);if(!pp.hidden)priceHTML()}

/* ---------- 轻提示：样子在 base.css；普通的 2 秒，带 Undo 的 5 秒（直达状态里不自动收，方便看稿） ---------- */
let toastT;const toastEl=$('#toast');
window.DVToast=(m,o)=>toast(m,null,o&&o.info?'info':undefined);   // 通知（inbox.js）也用这一个
function toast(msg,undo,kind){clearTimeout(toastT);toastEl.hidden=true;void toastEl.offsetWidth;toastEl.hidden=false;toastEl.innerHTML=`${kind==='info'?'':kind?ic('alert','ic-18 bad'):ic('okfill','ic-18')}<span>${msg}</span>${undo?'<button class="u" id="undo">Undo</button>':''}`;
 if(undo)$('#undo').onclick=()=>{undo();hideToast()};toastT=setTimeout(hideToast,DEMO?6e5:undo?5000:2000)}
function hideToast(){toastEl.hidden=true}

/* ---------- 交互 ---------- */
// 页签：点了滚到区块，滚动时高亮
$('#tabs').addEventListener('click',e=>{const t=e.target.closest('.tab');if(t&&$('#'+t.dataset.to))$('#'+t.dataset.to).scrollIntoView({block:'start'})});
scroll.addEventListener('scroll',()=>{const y=scroll.scrollTop+140;let cur='s-top';for(const id of ['s-top','s-opts','s-inc','s-pol']){const el=$('#'+id);if(el&&el.offsetTop<=y)cur=id}
 if(scroll.scrollTop+scroll.clientHeight>=scroll.scrollHeight-4&&$('#s-pol'))cur='s-pol';
 $$('.tab').forEach(t=>{const on=t.dataset.to===cur;if(on&&!t.classList.contains('is-on'))t.scrollIntoView({block:'nearest',inline:'center'});t.classList.toggle('is-on',on)})},{passive:true});

wrap.addEventListener('click',async e=>{
 const q=s=>e.target.closest(s);let t;
 if(t=q('[data-photo]'))return openLB(+t.dataset.photo,t);
 if(t=q('[data-select]')){S.sel=+t.dataset.select;refresh(true);commit();$('.opt.is-sel .opt-on')?.focus();return}
 if(t=q('[data-step]')){const i=+t.dataset.i;S.counts[i]=Math.max(0,Math.min(9,S.counts[i]+ +t.dataset.step));refresh(true);commit();const b=$(`[data-step="${t.dataset.step}"][data-i="${i}"]`);(b.disabled?$(`[data-step="${-t.dataset.step}"][data-i="${i}"]`):b).focus();return}
 if(q('#dateBtn'))return openDates();
 if(t=q('.acc button')){const open=t.getAttribute('aria-expanded')!=='true';t.setAttribute('aria-expanded',open);$('#'+t.getAttribute('aria-controls')).inert=!open;return}
 if(q('#retry'))return loadDemo();
 if(t=q('[data-replace]')){const name=t.dataset.replace;$$('[data-replace]').forEach(b=>b.disabled=true);t.outerHTML=`<span class="btn btn--s btn--added"><i>${ic('check')}</i>In your trip</span>`;$('#goneRow').classList.add('is-done');$('#goneNote').textContent=`${name} is now on ${P.day} of your trip.`;if(LIVE)commit();toast(`${P.day} now has ${name}`,()=>renderGone());bar.hidden=true;return}
});
// 底部条：价格算式、加入行程、预订
bar.addEventListener('click',async e=>{
 const q=s=>e.target.closest(s);
 if(q('#priceBtn'))return pp.hidden?openPrice():closePrice();
 if(q('#addTrip')){const swap=P.kind==='stay'&&T.stay!==P.key;S.inTrip=true;S.justAdded=true;refresh();commit();toast(swap?`Your stay is now ${P.title}`:`Added to ${P.day} of your trip`,()=>{S.inTrip=false;S.justAdded=false;refresh();commit();$('#addTrip').focus()});return}
 if(q('#book')&&!S.booking){S.booking=true;renderBar();await wait(800);if(DEMO==='booking')return;S.booking=false;renderBar();commit();location.href=`checkout.html#kind=${encodeURIComponent(TYPE)}`}
});
function priceHTML(){const fc=fcDate(), n=nights();
 const lines=TYPE==='stay'?`<li><span>${usd(P.opts[S.sel].p)} × ${pl(n,'night')}</span><span>${usd(total())}</span></li>`:P.opts.map((o,i)=>S.counts[i]?`<li><span>${o.n} · ${usd(o.p)} × ${S.counts[i]}</span><span>${usd(o.p*S.counts[i])}</span></li>`:'').join('');
 pp.innerHTML=`<div class="pop-head"><h3>Price details</h3><button class="iconbtn iconbtn--plain" id="ppClose" aria-label="Close price details">${ic('x','ic-18')}</button></div>
<ul class="pp-rows num">${lines}<li><span>Taxes and service charges</span><span>Included</span></li><li class="pp-total"><b>Total</b><b id="ppTotal">${usd(total())}</b></li></ul>
<p class="sub">${TYPE==='stay'?`${P.opts[S.sel].n} for up to ${P.opts[S.sel].g||2} guests`:P.per+', for '+wmd(S.in)} · charged in ${{USD:'US dollars',CNY:'Chinese yuan'}[window.DVStore?DVStore.getCurrency():'USD']||'US dollars'}</p>
<ul class="pp-notes"><li>${ic('check','ic-18 y')}<span class="num">Free cancellation until ${md(fc)}, 11:59 PM local time (UTC+8)</span></li><li>${ic('clock','ic-18')}<span>Supplier confirms within 24 hours or refunds in full</span></li></ul>`}
function openPrice(){priceHTML();pp.hidden=false;$('#ppScrim').hidden=false;$('#priceBtn').setAttribute('aria-expanded','true');$('#ppClose').focus()}
function closePrice(back){pp.hidden=true;$('#ppScrim').hidden=true;const b=$('#priceBtn');if(b){b.setAttribute('aria-expanded','false');if(back)b.focus()}}
pp.addEventListener('click',e=>{if(e.target.closest('#ppClose'))closePrice(true)});
document.addEventListener('pointerdown',e=>{if(!pp.hidden&&!e.target.closest('#pp,#priceBtn'))closePrice()});

// 收藏、分享
$('#save').onclick=e=>{const b=e.currentTarget;S.saved=!S.saved;b.classList.toggle('is-on',S.saved);b.setAttribute('aria-pressed',S.saved);b.setAttribute('aria-label',S.saved?'Saved. Remove from saved':'Save');toast(S.saved?'Saved to your list':'Removed from your list',()=>b.click())};
$('#share').onclick=()=>{try{navigator.clipboard&&navigator.clipboard.writeText(location.href.split('#')[0]+(ITEM==='ticket'?'#type=ticket':ITEM==='stay'?'':'#item='+ITEM)).catch(()=>{})}catch(_){}toast('Link copied')};

/* ---------- 图集：桌面拼图，手机滑动加页码，点开是全屏弹层 ---------- */
function bindGallery(){const tr=$('#galTrack');if(!tr)return;tr.addEventListener('scroll',()=>{const i=Math.round(tr.scrollLeft/tr.clientWidth);$('#galCount').textContent=`${Math.min(P.imgs.length,i+1)} / ${P.imgs.length}`},{passive:true})}
const lb=$('#lb');let lbI=0,lbFrom=null;
function lbShow(i){const n=P.imgs.length;lbI=(i+n)%n;const [f,a]=P.imgs[lbI];$('#lbImg').src=`img/${f}.jpg`;$('#lbImg').alt=a;$('#lbCap').textContent=a;$('#lbCount').textContent=`${lbI+1} / ${n}`;
 $$('.lb-thumbs button').forEach((b,k)=>{b.classList.toggle('is-on',k===lbI);b.setAttribute('aria-current',k===lbI);if(k===lbI)b.scrollIntoView({block:'nearest',inline:'center'})})}
function openLB(i,from){lbFrom=from||document.activeElement;
 lb.innerHTML=`<div class="lb-head"><button class="iconbtn iconbtn--fill" id="lbClose" aria-label="Close photos">${ic('x','ic-18')}</button><p class="num" id="lbCount" aria-live="polite"></p><p class="lb-title">${P.title}</p></div>
<div class="lb-stage"><button class="iconbtn iconbtn--fill lb-nav" id="lbPrev" aria-label="Previous photo">${ic('prev','ic-18')}</button><figure><img id="lbImg" alt=""><figcaption class="sub" id="lbCap"></figcaption></figure><button class="iconbtn iconbtn--fill lb-nav" id="lbNext" aria-label="Next photo">${ic('chev','ic-18')}</button></div>
<div class="lb-thumbs">${P.imgs.map(([f,a],k)=>`<button data-k="${k}" aria-label="Photo ${k+1}: ${a}"><img src="img/${f}.jpg" alt=""></button>`).join('')}</div>`;
 lb.hidden=false;$('.app').inert=true;lbShow(i);$('#lbClose').focus()}
function closeLB(){lb.hidden=true;$('.app').inert=false;if(lbFrom&&lbFrom.isConnected)lbFrom.focus()}
lb.addEventListener('click',e=>{const q=s=>e.target.closest(s);let t;if(q('#lbClose'))closeLB();else if(q('#lbPrev'))lbShow(lbI-1);else if(q('#lbNext'))lbShow(lbI+1);else if(t=q('[data-k]'))lbShow(+t.dataset.k)});
let tx=null;lb.addEventListener('touchstart',e=>{tx=e.touches[0].clientX},{passive:true});
lb.addEventListener('touchend',e=>{if(tx===null)return;const dx=e.changedTouches[0].clientX-tx;tx=null;if(Math.abs(dx)>40)lbShow(lbI+(dx<0?1:-1))},{passive:true});
document.addEventListener('keydown',e=>{
 if(!lb.hidden){if(e.key==='Escape')closeLB();else if(e.key==='ArrowLeft')lbShow(lbI-1);else if(e.key==='ArrowRight')lbShow(lbI+1);
  else if(e.key==='Tab'){const f=$$('button',lb),a=document.activeElement;if(e.shiftKey&&a===f[0]){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&a===f[f.length-1]){e.preventDefault();f[0].focus()}}return}
 if(e.key==='Escape'&&!pp.hidden&&!DV.layer)return closePrice(true);
});

/* ---------- 对话栏：接着行程页当时的对话，能打字能发送；手机上是 Chat / Details 切换 ---------- */
const ask=$('#ask'), toEnd=()=>{chat.scrollTop=chat.scrollHeight};
function chatInit(){
 // 行程页的对话原样接过来，只去掉在这里点不了的东西（待回答的胶囊、赞踩、撤销）
 if(T.chat){const box=document.createElement('div');box.innerHTML=T.chat;
  $$('.chips,.fb,.fb-why,.fb-thanks,[data-undo],#askcity,[hidden]',box).forEach(e=>e.remove());
  $$('.tripcard',box).forEach(b=>{const a=document.createElement('a');a.className='tripcard';a.href='trip.html';a.innerHTML=b.innerHTML;b.replaceWith(a)});
  $$('[id]',box).forEach(e=>e.removeAttribute('id'));
  $('#history').innerHTML=box.innerHTML}
 syncCard();
 $('#aiAboutBody').innerHTML=`<p>${P.ai}</p>`;
 $('#follow').innerHTML=`<button class="chip" id="askThis">Ask about this</button>`+P.ask.map((a,i)=>`<button class="chip" data-ask="${i}">${a[0]}</button>`).join('');
 toEnd()}
function setAsking(on){S.asking=on;const c=$('#composer');$('.ctx',c)?.remove();$('#askThis').hidden=on;
 if(on){c.insertAdjacentHTML('afterbegin',`<p class="ctx"><span>Asking about ${P.title}</span><button id="ctxX" aria-label="Stop asking about ${P.title}">${ic('x','ic-16')}</button></p>`);ask.placeholder=`Ask anything about this ${P.noun}`;$('#ctxX').onclick=()=>{setAsking(false);$('#askThis').focus()};ask.focus()}
 else ask.placeholder='Ask for a change or a new idea';
 toEnd()}
// 一问一答：先出思考中的环，再出回复
async function answer(qn,an){
 const u=document.createElement('p');u.className='msg-user';u.textContent=qn;chat.append(u);toEnd();await wait(350);
 const m=document.createElement('div');m.className='msg-ai';m.innerHTML=`<div class="cat is-thinking"><svg><use href="#cat"/></svg></div><div class="msg-ai-body"><p class="status">Checking the details…</p></div>`;chat.append(m);toEnd();
 await wait(900);$('.cat',m).classList.remove('is-thinking');$('.msg-ai-body',m).innerHTML=`<p>${an}</p>`;toEnd()}
$('#follow').addEventListener('click',e=>{const t=e.target.closest('.chip');if(!t)return;
 if(t.id==='askThis')return setAsking(true);
 if(t.dataset.ask==null){t.remove();return answer(t.textContent,`I’ve highlighted similar options for ${P.title} on the right — pick any replacement card to swap it into your itinerary.`)}
 const [qn,an]=P.ask[+t.dataset.ask];t.remove();answer(qn,an)});
// 线上仿真对话问答：根据当前商品详情动态回答价格、包含项、取消政策、入住/入园、交通与替代方案
function replyAboutItem(t){
 const low=t.toLowerCase(),isZh=/[\u4e00-\u9fff]/.test(t)||(window.DVLang&&DVLang.zh);
 const hit=P.ask.find(a=>{const ws=a[0].toLowerCase().match(/[a-z]{4,}/g)||[];return ws.some(w=>low.includes(w)&&!['what','does','need','there','with','this','that','about','have'].includes(w))});
 if(hit)return hit[1];
 if(/cancel|refund|policy|取消|退款|退改/.test(low)){
  return isZh?`本项支持提前 ${P.fcDays||1} 天免费取消，之后规则为：${P.after}。付款前结账页会显示精确的当地截止时间。`:`Free cancellation applies up to ${P.fcDays||1} day${(P.fcDays||1)>1?'s':''} before the date; after that: ${P.after}. Exact deadline is confirmed before payment.`;
 }
 if(/includ|breakfast|meal|ticket|含什么|包含|早餐/.test(low)){
  return `${P.title} includes: ${P.inc.slice(0,3).join('; ')}. Not included: ${P.exc[0]||'personal expenses'}.`;
 }
 if(/check|time|open|address|where|far|get there|几点|入住|地址|怎么去|多远/.test(low)){
  return P.know.map(k=>`${k[0]}: ${k[1]}`).slice(0,2).join(' ');
 }
 if(/price|cost|cheap|room|option|多少|价格|房型|便宜/.test(low)){
  const minP=Math.min(...P.opts.map(o=>o.p||20));
  return isZh?`${P.title} 起价 ${usd(minP)}（${P.optSub}）。你也可以在右侧查看不同房型/票种实时差价，或对比底部「相似推荐」。`:`${P.title} starts from ${usd(minP)} (${P.optSub}). Select any option on the right to see the updated total, or compare similar alternatives below.`;
 }
 return `${P.ai} ${P.know[0]?P.know[0][1]:''}`;
}
function sendAsk(){const t=ask.value.trim();if(!t)return ask.focus();ask.value='';ask.style.height='';
 answer(t,replyAboutItem(t))}
$('#send').onclick=sendAsk;
ask.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();sendAsk()}};
ask.oninput=()=>{ask.style.height='';ask.style.height=Math.min(ask.scrollHeight,104)+'px'};
$('#composer').onclick=e=>{if(!e.target.closest('button'))ask.focus()};
function setPane(v){document.body.dataset.pane=v;$$('.d-vseg button').forEach(b=>{const on=b.dataset.pane===v;b.classList.toggle('is-on',on);b.setAttribute('aria-selected',on)});if(v==='chat')toEnd()}
$$('.d-vseg button').forEach(b=>b.onclick=()=>setPane(b.dataset.pane));

/* ---------- 特殊状态：骨架、加载失败、已下架 ---------- */
function setView(v){S.view=v;main.dataset.view=v;bar.hidden=v==='fail';$$('#tabs .tab,#share,#save').forEach(b=>b.disabled=v!=='ready')}
function renderLoading(){setView('loading');main.setAttribute('aria-busy','true');
 wrap.innerHTML=`<div class="sk-wrap" aria-hidden="true"><div class="gal sk-gal"><i class="sk-b"></i><i class="sk-b"></i><i class="sk-b"></i><i class="sk-b"></i><i class="sk-b"></i></div>
<i class="sk-b sk-t" style="width:180px;margin-top:28px"></i><i class="sk-b sk-h1"></i><i class="sk-b sk-t" style="width:300px"></i><i class="sk-b sk-pill"></i>
<i class="sk-b sk-t" style="width:92%;margin-top:28px"></i><i class="sk-b sk-t" style="width:64%"></i><i class="sk-b sk-why"></i>
<i class="sk-b sk-h2"></i>${'<div class="sk-card sk-row"><i class="sk-b sk-ph"></i><div><i class="sk-b sk-t" style="width:150px"></i><i class="sk-b sk-t" style="width:230px"></i></div><i class="sk-b sk-t" style="width:90px"></i><i class="sk-b sk-btn"></i></div>'.repeat(3)}</div><p class="vh" role="status">Loading ${P.title}</p>`;
 bar.className='bottom';bar.innerHTML=`<div class="p" aria-hidden="true"><i class="sk-b sk-price"></i><i class="sk-b sk-t" style="width:120px;margin:8px 0 0"></i></div><div class="bar-acts"><button class="btn btn--l btn--brand" disabled>Book now</button></div>`}
function renderFail(){setView('fail');main.removeAttribute('aria-busy');
 wrap.innerHTML=`<div class="fail d-empty" role="alert">${ic('alert')}<div><strong>We couldn’t load this ${P.noun}</strong><p>Your trip is unchanged. This page just needs another try.</p></div><button class="btn btn--m btn--line" id="retry">Try again</button></div>`}
async function loadDemo(){const r=$('#retry');if(r){r.disabled=true;r.classList.add('is-loading');r.innerHTML='<i class="spin"></i>Loading…';await wait(500)}renderLoading();await wait(900);main.removeAttribute('aria-busy');setView('ready');render();scroll.scrollTop=0;$('#back').focus()}
function renderGone(){setView('gone');hideToast();
 wrap.innerHTML=`<section class="hero gone" id="s-top"><div class="gone-note">${ic('alert','bad')}<div><strong>This ${P.noun} is no longer available</strong><p class="sub" id="goneNote">The supplier took it down. It’s still on ${P.day} of your trip and needs replacing.</p></div></div>
<div class="opt is-na gone-row" id="goneRow"><div class="ph"><img src="img/${P.imgs[TYPE==='stay'?1:0][0]}.jpg" alt=""></div><div class="opt-main"><h4>${P.title}</h4><p class="sub num">${P.day} · ${dateLabel()} · ${TYPE==='stay'?P.opts[0].n:'1 adult'}</p></div><p class="gone-tag sub">Needs replacing</p></div></section>
<section class="sec" id="s-similar"><div class="sec-head"><h2>Similar ${P.noun==='stay'?'stays':'things to do'}</h2><span class="sub num">${TYPE==='stay'?'Available '+dateLabel():'Open on '+md(S.in)}</span></div>
<div class="cards">${P.similar.map(([f,n,s,p])=>`<article class="card"><div class="ph"><img src="img/${f}.jpg" alt=""></div><h4>${n}</h4><p>${s}</p><div class="card-foot"><span class="num">${usd0(p)}<small>${TYPE==='stay'?'per night':'per person'}</small></span><button class="btn btn--s btn--line" data-replace="${n}" aria-label="Replace with ${n}">Replace</button></div></article>`).join('')}</div></section>`;
 bar.hidden=false;bar.className='bottom';bar.innerHTML=`<div class="bar-why"><div><strong>${P.title} can’t be booked</strong><p class="sub">Pick a replacement, or ask for more options.</p></div></div><div class="bar-acts"><button class="btn btn--l btn--brand" id="seeSimilar">See similar ${P.noun==='stay'?'stays':'options'}</button></div>`;
 $('#seeSimilar').onclick=()=>{$('#s-similar').scrollIntoView({block:'start'});$('[data-replace]')?.focus()};
 $('#aiAboutBody').innerHTML=`<p>${P.title} was taken down by its supplier, so it can’t be booked. I found 3 similar ${P.noun==='stay'?'stays for the same nights':'options for the same day'}.</p>`;
 $('#follow').innerHTML=`<button class="chip">Show more like it</button><button class="chip">Remove it from my trip</button>`;toEnd()}

/* ---------- 启动和直达状态 ---------- */
document.title='DVGO · '+P.title;$('#mtitle').textContent=P.title;
if(H.get('view')==='chat')setPane('chat');
tabsHTML();chatInit();
if(DEMO==='loading')renderLoading();
else if(DEMO==='loadfail')renderFail();
else if(DEMO==='gone')renderGone();
else{setView('ready');
 if(DEMO==='soldout'&&TYPE==='stay'){S.in='2026-12-12';S.out='2026-12-14'}
 if(DEMO==='soldout'&&TYPE==='ticket')S.counts=[0,0,0];
 if(DEMO==='room'&&TYPE==='stay')S.sel=1;
 if(DEMO==='room'&&TYPE==='ticket')S.counts=[2,0,1];
 render();
 const later={dates:()=>openDates(),price:()=>openPrice(),gallery:()=>openLB(2,$('.gal-all')),saved:()=>$('#save').click(),share:()=>$('#share').click(),added:()=>$('#addTrip').click(),booking:()=>$('#book').click(),
  asking:()=>setAsking(true),
  room:()=>renderBar(true),open:()=>$$('.acc button').forEach(b=>b.click())}[DEMO];
 if(later)setTimeout(()=>{later();if(DEMO!=='dates')document.activeElement.blur()},200);
 if(H.get('at'))setTimeout(()=>$('#'+H.get('at'))?.scrollIntoView({block:'start',behavior:'instant'}),120);
}
