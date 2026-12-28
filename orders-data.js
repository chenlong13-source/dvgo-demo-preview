// 线上仿真订单与询价数据引擎：以真实当前时刻（Date.now()）动态推算全部日期、相对时间与退改窗口，并与 DVStore（localStorage）实时双向持久化同步。
window.DVORD=(function(){
const S=window.DVStore;
const user=()=>S?S.getUser():{name:'Kai Lin',email:'kai.lin@dvgo.travel'};
const addD=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const pad=n=>String(n).padStart(2,'0');
const isoDay=offset=>{const d=addD(new Date(),offset);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
const BJ=s=>new Date(s+'+08:00').toISOString();
const relBJ=(dayOffset,hh=12,mm=0)=>BJ(`${isoDay(dayOffset)}T${pad(hh)}:${pad(mm)}`);
const relMin=mins=>new Date(Date.now()+mins*60000).toISOString();

const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const fmtShortRange=(startOff,nights=0)=>{
  const a=addD(new Date(),startOff),b=addD(a,nights);
  if(nights===0)return `${MON[a.getMonth()]} ${a.getDate()}, ${a.getFullYear()}`;
  if(a.getMonth()===b.getMonth())return `${MON[a.getMonth()]} ${a.getDate()}–${b.getDate()}, ${b.getFullYear()}`;
  return `${MON[a.getMonth()]} ${a.getDate()} – ${MON[b.getMonth()]} ${b.getDate()}, ${b.getFullYear()}`;
};
const fmtFullRange=(startOff,nights=0,unit='night')=>{
  const a=addD(new Date(),startOff),b=addD(a,nights);
  const f=d=>`${WD[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}`;
  if(nights===0)return `${f(a)}, ${a.getFullYear()}`;
  const cnt=unit==='day'?nights+1:nights;
  return `${f(a)} – ${f(b)}, ${b.getFullYear()} · ${cnt} ${cnt===1?unit:unit+'s'}`;
};

const NOW=new Date().toISOString();
const guestLine=()=>{const u=user();return `${u.name} · ${u.email}`};

const SEED_LIST=[
 {id:'B-204517',type:'Hotel',name:'Kiln Lane Guesthouse · 1 night',img:'pool-room-striped.jpg',trip:'Weekend in Jingdezhen',tab:'up',status:'wait',short:fmtShortRange(25,1),
  booked:relBJ(-1,18,40),confirmBy:relMin(185),start:relBJ(25,0,0),
  rows:[['Dates',fmtFullRange(25,1,'night')],['Room','Courtyard room · 2 guests'],['Check-in','From 14:00 · check out by 12:00 (local time in Jingdezhen)'],['Address','12 Kiln Lane, Taoxichuan, Jingdezhen'],['Lead guest',guestLine()]],
  price:[['Courtyard room · 1 night',86],['Taxes and fees',10]],
  policy:[['Free cancellation until',relBJ(23,23,59)],'After that, the night isn’t refunded'],refundNow:96},
 {id:'B-204519',type:'Activity',name:'Ancient kiln museum ticket',img:'pool-brick-roofs.jpg',trip:'Weekend in Jingdezhen',tab:'up',status:'ok',short:fmtShortRange(25,0),
  booked:relBJ(-2,11,15),confirmed:relBJ(-2,13,2),start:relBJ(25,0,0),voucher:'DVG-K3M7-41QX',
  meet:'Show the voucher at the north gate. Open 09:00–17:00, last entry 16:30.',
  rows:[['Date',`${fmtFullRange(25,0)} · any time 09:00–17:00`],['Tickets','2 adults'],['Where','Imperial Kiln Museum, Zhushan Road, Jingdezhen'],['Lead guest',guestLine()]],
  price:[['Adult ticket × 2',24]],policy:[['Free cancellation until',relBJ(24,23,59)],'After that, there’s no refund'],refundNow:24},
 {id:'B-204518',type:'Activity',name:'Porcelain painting workshop',img:'pool-tea-bowls.jpg',trip:'Weekend in Jingdezhen',tab:'up',status:'ok',short:fmtShortRange(26,0),
  booked:relBJ(-1,9,0),confirmed:relMin(-180),start:relBJ(26,0,0),voucher:'DVG-7Q4K-2M9P',
  meet:'Be at Studio 9 by 13:50. Aprons and tools are provided; your pieces are fired overnight and ready to collect at 10:00 the next day.',
  rows:[['Date',`${fmtFullRange(26,0)} · 14:00–16:30`],['People','2 adults'],['Where','Studio 9, Taoxichuan Art District, Jingdezhen'],['Lead guest',guestLine()]],
  price:[['Workshop · 2 adults',58]],policy:[['Free cancellation until',relBJ(24,23,59)],'After that, there’s no refund'],refundNow:58},
 {id:'B-198330',type:'Trip package',name:'Jiangxi villages by private car · 5 days',img:'pool-terrace-green.jpg',trip:'5 days in Jiangxi',tab:'past',status:'done',short:fmtShortRange(-28,4),
  booked:relBJ(-45,20,12),confirmed:relBJ(-44,9,40),start:relBJ(-28,0,0),done:relBJ(-23,0,0),
  rows:[['Dates',fmtFullRange(-28,4,'day')],['Travellers','2 adults'],['Route','Wuyuan, Jingdezhen, Sanqingshan'],['Included','4 nights in guesthouses, car and driver, entry tickets'],['Lead traveller',guestLine()]],
  price:[['Package · 2 adults',1180],['Taxes and fees',60]],policy:[['Full refund until',relBJ(-38,23,59)],['50% back until',relBJ(-32,23,59)],'No refund after that']},
 {id:'B-198331',type:'Hotel',name:'Hillside farm stay · 2 nights',img:'pool-room-wood.jpg',trip:'5 days in Jiangxi',tab:'past',status:'done',short:fmtShortRange(-27,2),
  booked:relBJ(-45,20,30),confirmed:relBJ(-44,10,5),start:relBJ(-27,0,0),done:relBJ(-24,0,0),
  rows:[['Dates',fmtFullRange(-27,2,'night')],['Room','Garden room · 2 guests'],['Address','Shicheng village, Wuyuan'],['Lead guest',guestLine()]],
  price:[['Garden room · 2 nights',136],['Taxes and fees',12]],policy:[['Free cancellation until',relBJ(-29,23,59)]]},
 {id:'B-198334',type:'Activity',name:'Terrace sunrise walk',img:'terraces.jpg',trip:'5 days in Jiangxi',tab:'off',status:'off',why:'you',short:fmtShortRange(-26,0),
  booked:relBJ(-45,20,40),confirmed:relBJ(-44,8,20),start:relBJ(-26,0,0),
  creq:{at:relBJ(-27,14,40),reason:'My plans changed'},closed:relBJ(-27,16,2),refund:{amt:36,state:'done',at:relBJ(-26,10,10)},
  rows:[['Date',`${fmtFullRange(-26,0)} · 06:00`],['People','2 adults'],['Meeting point','Jiangling viewing deck car park']],
  price:[['Guided walk · 2 adults',36]],policy:[['Free cancellation until',relBJ(-27,18,0)]]}
];

const QPOL=[['Full refund if you cancel by',relBJ(38,23,59)],['50% back if you cancel by',relBJ(45,23,59)],'No refund after that'];
const quoteOrder={id:'B-205002',type:'Custom plan',name:'Shandong Spring Festival, family of 4',img:'pool-fish-lantern.jpg',trip:'7 days in Shandong for Spring Festival',tab:'up',status:'pay',short:fmtShortRange(52,6),
  quote:'Q-530914',file:'Shandong-family-plan.pdf · 1.2 MB',start:relBJ(52,0,0),
  rows:[['Dates',fmtFullRange(52,6,'day')],['Travellers','4 · 2 adults, 2 children'],['Plan','Shandong Spring Festival, family of 4'],['Quote request','Q-530914']],
  price:[['Custom plan · 4 travellers',2860]],policy:QPOL};

const SUPS={
  qilu:{av:'QJ',name:'Qilu Journeys',base:'Based in Jinan · English, Chinese'},
  taishan:{av:'TT',name:'Taishan Trails',base:'Based in Tai’an · English, Chinese'},
  coast:{av:'CC',name:'Coastal China Tours',base:'Based in Qingdao · English, Chinese, Korean'},
  hz1:{av:'HH',name:'Huizhou Heritage Travel',base:'Based in Huangshan · English, Chinese'},
  hz2:{av:'GR',name:'Green Ridge Journeys',base:'Based in Shexian · Chinese'},
  wh:{av:'WH',name:'Wuyuan Hillside Travel',base:'Based in Wuyuan · English, Chinese'},
  jh:{av:'JH',name:'Jiangxi Heritage Tours',base:'Based in Nanchang · English, Chinese, Japanese'},
  hs:{av:'HS',name:'Huizhou Slow Journeys',base:'Based in Wuyuan · Chinese'}
};

const SEED_QUOTES={
 'Q-530914':{trip:'7 days in Shandong for Spring Festival',img:'pool-fish-lantern.jpg',sent:relBJ(-2,10,5),sum:`${fmtShortRange(52,6)} · 4 travellers · about US$3,000`,
  ask:[['Dates',fmtFullRange(52,6,'day')],['Travellers','4 · 2 adults, 2 children (8 and 11)'],['Route','Jinan, Qufu, Tai’an, Qingdao'],['Budget','About US$3,000 in total'],['Wanted','Family rooms, a car with a driver, Mount Tai at sunrise if the weather allows']],
  sups:['qilu','taishan','coast'],
  quote:{qilu:{name:'Shandong Spring Festival, family of 4',total:2860,pax:4,dates:fmtFullRange(52,6,'day'),
   incl:['6 nights in family rooms in Jinan, Qufu, Tai’an and Qingdao','A car with a driver for all 7 days','Mount Tai cable car and Confucius Temple tickets','An English-speaking guide on days 2–4'],
   excl:['Getting to Jinan and home from Qingdao','Most lunches and dinners'],
   policy:QPOL,file:'Shandong-family-plan.pdf · 1.2 MB',at:relMin(-60)}},
  msgs:{qilu:[
   {who:'sys',at:relBJ(-2,10,5),text:'You sent your request to Qilu Journeys'},
   {who:'sup',at:relBJ(-1,9,20),text:'Hello Kai, thanks for your request. Two quick questions: how old are the children, and would you rather sleep in Qufu or Tai’an on night 3?',orig:'Kai 你好，感谢询价！想和你确认两个小问题：两位小朋友分别几岁？第 3 晚更想住在曲阜还是泰安呢？',origLang:'Chinese'},
   {who:'me',at:relBJ(-1,10,2),text:'They’re 8 and 11. Tai’an is fine. We’d love to see the sunrise on Mount Tai if the weather allows.'},
   {who:'sys',at:relMin(-60),text:'Qilu Journeys sent a quote · US$2,860',quote:1},
   {who:'sup',at:relMin(-60),text:'Here’s our plan with a family room in Tai’an and the early cable car up Mount Tai. The day-by-day schedule is in the PDF.',orig:'方案已经发给你了，包含泰安家庭房和泰山早班索道，每日详细安排都在附件 PDF 里。',origLang:'Chinese'},
   {who:'sup',at:relMin(-14),text:'One more idea for the kids.',orig:'另外给两位小朋友一个小建议。',origLang:'Chinese',fresh:1},
   {who:'sup',at:relMin(-12),text:'We can add a lantern-making class in Qufu if the kids would like it.',orig:'如果孩子喜欢，在曲阜可以加一节传统花灯手工体验课。',origLang:'Chinese',fresh:1}],
   taishan:[{who:'sys',at:relBJ(-2,10,5),text:'You sent your request to Taishan Trails'}],
   coast:[{who:'sys',at:relBJ(-2,10,5),text:'You sent your request to Coastal China Tours'}]}},
 'Q-616382':{trip:'Huizhou villages by car',img:'pool-stone-bridge.jpg',sent:relBJ(-4,21,14),sum:`${fmtShortRange(85,3)} · 2 travellers · budget not set`,
  ask:[['Dates',fmtFullRange(85,3,'day')],['Travellers','2 adults'],['Route','Hongcun, Xidi, Chengkan, Tunxi'],['Budget','Not set'],['Wanted','A car with a driver who knows the back roads']],
  sups:['hz1','hz2'],quote:{},msgs:{
   hz1:[{who:'sys',at:relBJ(-4,21,14),text:'You sent your request to Huizhou Heritage Travel'}],
   hz2:[{who:'sys',at:relBJ(-4,21,14),text:'You sent your request to Green Ridge Journeys'}]}}
};

/* 合并持久化实时订单与询价 */
function mergedList(){
  const st=S?S.get():{orders:[],orderPatches:{}};
  const patchedSeed=SEED_LIST.map(o=>st.orderPatches[o.id]?{...o,...st.orderPatches[o.id]}:o);
  return [...(st.orders||[]),...patchedSeed];
}
function mergedQuotes(){
  const st=S?S.get():{quotes:{},quoteMsgs:{}};
  const out={...SEED_QUOTES,...(st.quotes||{})};
  for(const qid of Object.keys(out)){
    const q=JSON.parse(JSON.stringify(out[qid]));
    for(const sup of (q.sups||[])){
      const extra=(st.quoteMsgs||{})[`${qid}:${sup}`];
      if(extra&&extra.length)q.msgs[sup]=[...(q.msgs[sup]||[]),...extra];
    }
    out[qid]=q;
  }
  return out;
}

/* ───────── 真实时间线格式化（始终基于当前时钟与浏览器时区） ───────── */
const D=iso=>new Date(iso);
const nowD=()=>new Date();
const yr=iso=>D(iso).getFullYear();
const dayDiff=iso=>{const a=D(iso),n=nowD();return Math.round((new Date(n.getFullYear(),n.getMonth(),n.getDate())-new Date(a.getFullYear(),a.getMonth(),a.getDate()))/864e5)};
const hm=iso=>D(iso).toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const md=(iso,o={})=>D(iso).toLocaleDateString('en-US',{weekday:o.wd?'short':undefined,month:'short',day:'numeric',year:yr(iso)!==nowD().getFullYear()?'numeric':undefined});
const tz=iso=>(D(iso).toLocaleTimeString('en-US',{timeZoneName:'short'}).split(' ').pop());
const when=(iso,o={})=>`${md(iso,o)}, ${hm(iso)} ${tz(iso)}`;
const day=iso=>md(iso,{wd:1});
const rel=iso=>{const s=Math.max(0,(Date.now()-D(iso).getTime())/1000);
  if(s<60)return'Just now';if(s<3600)return`${Math.floor(s/60)}m ago`;if(s<86400)return`${Math.floor(s/3600)}h ago`;
  return dayDiff(iso)===1?`Yesterday ${hm(iso)}`:`${md(iso)}, ${hm(iso)}`};
const clock=iso=>{const d=dayDiff(iso);return d<=0?`Today ${hm(iso)}`:d===1?`Yesterday ${hm(iso)}`:`${md(iso)}, ${hm(iso)}`};
const ago=iso=>Math.max(0,dayDiff(iso));
const pol=x=>typeof x==='string'?x:`${x[0]} ${when(x[1],{wd:1})}`;
const total=o=>o.price.reduce((a,[,v])=>a+v,0);
const payDue=()=>{let t;try{t=+sessionStorage.getItem('dvgo-v013-paydue')}catch(_){}
  if(!t||t<Date.now()-3600e3){t=Date.now()+(24*60+30)*1000;try{sessionStorage.setItem('dvgo-v013-paydue',String(t))}catch(_){}}return t};
const leftS=t=>Math.max(0,Math.round((t-Date.now())/1000));
const left=t=>{const s=leftS(t);return s<=0?'0 min':s<60?'under a minute':`${Math.floor(s/60)} min`};

return {
  get list(){return mergedList()},
  quoteOrder,
  get quotes(){return mergedQuotes()},
  SUPS,when,day,rel,clock,ago,pol,total,BJ,relBJ,relMin,NOW,payDue,left,leftS,hm,fmtShortRange,fmtFullRange
};
})();
