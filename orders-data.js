// 线上仿真订单与询价数据引擎：以真实当前时刻（Date.now()）动态推算全部日期、相对时间与退改窗口，并与 DVStore（localStorage）实时双向持久化同步。
// B08 v2.0 升级：全量询价单统一为 1 对 1 单服务商会话，覆盖完整规划包 / 纯需求包 / 整程微调包、已删原行程解耦、撤回态、跨币种与已关闭重询态。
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
 {id:'B-204517',type:'Hotel',name:'Kiln Lane Guesthouse · 1 night',img:'pool-room-striped.jpg',trip:'Weekend in Jingdezhen',tripId:'jdz',tab:'up',status:'wait',short:fmtShortRange(25,1),
  booked:relBJ(-1,18,40),confirmBy:relMin(185),start:relBJ(25,0,0),
  rows:[['Dates',fmtFullRange(25,1,'night')],['Room','Courtyard room · 2 guests'],['Check-in','From 14:00 · check out by 12:00 (local time in Jingdezhen)'],['Address','12 Kiln Lane, Taoxichuan, Jingdezhen'],['Lead guest',guestLine()]],
  price:[['Courtyard room · 1 night',86],['Taxes and fees',10]],
  policy:[['Free cancellation until',relBJ(23,23,59)],'After that, the night isn’t refunded'],refundNow:96},
 {id:'B-204519',type:'Activity',name:'Ancient kiln museum ticket',img:'pool-brick-roofs.jpg',trip:'Weekend in Jingdezhen',tripId:'jdz',tab:'up',status:'ok',short:fmtShortRange(25,0),
  booked:relBJ(-2,11,15),confirmed:relBJ(-2,13,2),start:relBJ(25,0,0),voucher:'DVG-K3M7-41QX',
  meet:'Show the voucher at the north gate. Open 09:00–17:00, last entry 16:30.',
  rows:[['Date',`${fmtFullRange(25,0)} · any time 09:00–17:00`],['Tickets','2 adults'],['Where','Imperial Kiln Museum, Zhushan Road, Jingdezhen'],['Lead guest',guestLine()]],
  price:[['Adult ticket × 2',24]],policy:[['Free cancellation until',relBJ(24,23,59)],'After that, there’s no refund'],refundNow:24},
 {id:'B-204518',type:'Activity',name:'Porcelain painting workshop',img:'pool-tea-bowls.jpg',trip:'Weekend in Jingdezhen',tripId:'jdz',tab:'up',status:'ok',short:fmtShortRange(26,0),
  booked:relBJ(-1,9,0),confirmed:relMin(-180),start:relBJ(26,0,0),voucher:'DVG-7Q4K-2M9P',
  meet:'Be at Studio 9 by 13:50. Aprons and tools are provided; your pieces are fired overnight and ready to collect at 10:00 the next day.',
  rows:[['Date',`${fmtFullRange(26,0)} · 14:00–16:30`],['People','2 adults'],['Where','Studio 9, Taoxichuan Art District, Jingdezhen'],['Lead guest',guestLine()]],
  price:[['Workshop · 2 adults',58]],policy:[['Free cancellation until',relBJ(24,23,59)],'After that, there’s no refund'],refundNow:58},
 {id:'B-198330',type:'Trip package',name:'Jiangxi villages by private car · 5 days',img:'pool-terrace-green.jpg',trip:'5 days in Jiangxi',tripId:'jiangxi',tab:'past',status:'done',short:fmtShortRange(-28,4),
  booked:relBJ(-45,20,12),confirmed:relBJ(-44,9,40),start:relBJ(-28,0,0),done:relBJ(-23,0,0),
  rows:[['Dates',fmtFullRange(-28,4,'day')],['Travellers','2 adults'],['Route','Wuyuan, Jingdezhen, Sanqingshan'],['Included','4 nights in guesthouses, car and driver, entry tickets'],['Lead traveller',guestLine()]],
  price:[['Package · 2 adults',1180],['Taxes and fees',60]],policy:[['Full refund until',relBJ(-38,23,59)],['50% back until',relBJ(-32,23,59)],'No refund after that']},
 {id:'B-198331',type:'Hotel',name:'Hillside farm stay · 2 nights',img:'pool-room-wood.jpg',trip:'5 days in Jiangxi',tripId:'jiangxi',tab:'past',status:'done',short:fmtShortRange(-27,2),
  booked:relBJ(-45,20,30),confirmed:relBJ(-44,10,5),start:relBJ(-27,0,0),done:relBJ(-24,0,0),
  rows:[['Dates',fmtFullRange(-27,2,'night')],['Room','Garden room · 2 guests'],['Address','Shicheng village, Wuyuan'],['Lead guest',guestLine()]],
  price:[['Garden room · 2 nights',136],['Taxes and fees',12]],policy:[['Free cancellation until',relBJ(-29,23,59)]]},
 {id:'B-198334',type:'Activity',name:'Terrace sunrise walk',img:'terraces.jpg',trip:'5 days in Jiangxi',tripId:'jiangxi',tab:'off',status:'off',why:'you',short:fmtShortRange(-26,0),
  booked:relBJ(-45,20,40),confirmed:relBJ(-44,8,20),start:relBJ(-26,0,0),
  creq:{at:relBJ(-27,14,40),reason:'My plans changed'},closed:relBJ(-27,16,2),refund:{amt:36,state:'done',at:relBJ(-26,10,10)},
  rows:[['Date',`${fmtFullRange(-26,0)} · 06:00`],['People','2 adults'],['Meeting point','Jiangling viewing deck car park']],
  price:[['Guided walk · 2 adults',36]],policy:[['Free cancellation until',relBJ(-27,18,0)]]}
];

const QPOL=[['Full refund if you cancel by',relBJ(38,23,59)],['50% back if you cancel by',relBJ(45,23,59)],'No refund after that'];
const quoteOrder={id:'B-205002',type:'Custom plan',name:'Shandong Spring Festival, family of 4',img:'pool-fish-lantern.jpg',trip:'7 days in Shandong for Spring Festival',tripId:'shandong',tab:'up',status:'pay',short:fmtShortRange(52,6),
  quote:'Q-530914',file:'Shandong-family-plan.pdf · 1.2 MB',start:relBJ(52,0,0),
  rows:[['Dates',fmtFullRange(52,6,'day')],['Travellers','4 · 2 adults, 2 children'],['Plan','Shandong Spring Festival, family of 4'],['Quote request','Q-530914']],
  price:[['Custom plan · 4 travellers',2860]],policy:QPOL};

const SUPS={
  qilu:{av:'QJ',name:'Qilu Journeys',base:'Based in Jinan · English, Chinese',city:'Jinan',license:'L-SD-00412',years:9,specialty:'Family & heritage loops across Shandong'},
  taishan:{av:'TT',name:'Taishan Trails',base:'Based in Tai’an · English, Chinese',city:'Tai’an',license:'L-SD-00819',years:6,specialty:'Mountain sunrise routes & private transfers'},
  coast:{av:'CC',name:'Coastal China Tours',base:'Based in Qingdao · English, Chinese, Korean',city:'Qingdao',license:'L-SD-01028',years:11,specialty:'Coastal private tours & multi-city cars'},
  hz1:{av:'HH',name:'Huizhou Heritage Travel',base:'Based in Huangshan · English, Chinese',city:'Huangshan',license:'L-AH-00351',years:8,specialty:'Huizhou villages & private car itineraries'},
  hz2:{av:'GR',name:'Green Ridge Journeys',base:'Based in Shexian · Chinese',city:'Shexian',license:'L-AH-00614',years:5,specialty:'Back-road countryside drives'},
  wh:{av:'WH',name:'Wuyuan Hillside Travel',base:'Based in Wuyuan · English, Chinese',city:'Wuyuan',license:'L-JX-00218',years:7,specialty:'Slow village stays & tea country walks'},
  jh:{av:'JH',name:'Jiangxi Heritage Tours',base:'Based in Nanchang · English, Chinese, Japanese',city:'Nanchang',license:'L-JX-00509',years:10,specialty:'Northeast Jiangxi cultural loops & cars'},
  hs:{av:'HS',name:'Huizhou Slow Journeys',base:'Based in Wuyuan · Chinese',city:'Wuyuan',license:'L-JX-00741',years:5,specialty:'Farm stays & family-run village dining'},
  gl1:{av:'GK',name:'Guilin Karst Travels',base:'Based in Guilin · English, French, Chinese',city:'Guilin',license:'L-GX-00294',years:12,specialty:'Li River & Yangshuo boutique custom trips'},
  gz1:{av:'CB',name:'Canton Business Travel',base:'Based in Guangzhou · English, Chinese',city:'Guangzhou',license:'L-GD-01420',years:9,specialty:'Trade fairs, MPVs & bilingual interpreters'},
  shanjv:{av:'WH',name:'Wuyuan Hillside Travel',base:'Based in Wuyuan · English, Chinese',city:'Wuyuan',license:'L-JX-00218',years:7,specialty:'Slow village stays & tea country walks'},
  nanyue:{av:'JH',name:'Jiangxi Heritage Tours',base:'Based in Nanchang · English, Chinese, Japanese',city:'Nanchang',license:'L-JX-00509',years:10,specialty:'Northeast Jiangxi cultural loops & cars'}
};

const SEED_QUOTES={
 'Q-530914':{
  trip:'7 days in Shandong for Spring Festival',tripId:'shandong',tripHref:'trip.html#tid=shandong',
  packageType:'full',dest:'Shandong',img:'pool-fish-lantern.jpg',
  sent:relBJ(-2,10,5),updatedAt:relMin(-12),unread:true,
  sum:`${fmtShortRange(52,6)} · 4 travellers`,
  sentSnap:{dates:fmtShortRange(52,6),paxTxt:'4 travellers',dayCount:7,stopCount:6,stayName:'Jinan Courtyard Family Hotel'},
  ask:[
    ['Dates',fmtFullRange(52,6,'day')],
    ['Travellers','4 · 2 adults, 2 children (8 and 11)'],
    ['Rooms','2 rooms'],
    ['Target budget','US$3,000'],
    ['Route','Jinan, Qufu, Tai’an, Qingdao'],
    ['Notes','Family rooms, car with driver, Mount Tai sunrise if weather allows']
  ],
  sups:['qilu'],
  quote:{
    qilu:{
      ver:'v1',
      name:'Shandong Spring Festival · family of 4',
      total:2860,currency:'USD',pax:4,
      dates:fmtFullRange(52,6,'day'),
      startIso:relBJ(52,0,0),
      incl:['6 nights in family rooms in Jinan, Qufu, Tai’an and Qingdao','Private 7-seat car and driver for all 7 days','Mount Tai cable car and Confucius Temple tickets','English-speaking guide on days 2–4'],
      excl:['Trains or flights to Jinan and from Qingdao','Lunches and dinners not listed'],
      policy:QPOL,
      receipt:'Electronic company receipt available after payment',
      file:'Shandong-family-plan.pdf · 1.2 MB',
      at:relMin(-60)
    }
  },
  msgs:{
    qilu:[
      {who:'sys',at:relBJ(-2,10,5),text:'You sent your request to Qilu Journeys'},
      {who:'sup',at:relBJ(-1,9,20),text:'Hello Kai, thanks for your request. How old are the children, and would you prefer staying in Qufu or Tai’an on night 3?',orig:'Kai 你好，感谢询价！想确认两个细节：两位小朋友几岁？第 3 晚更想住在曲阜还是泰安呢？',origLang:'Chinese'},
      {who:'me',at:relBJ(-1,10,2),text:'They’re 8 and 11. Tai’an is fine — we’d love Mount Tai sunrise if the weather allows.'},
      {who:'sys',at:relMin(-60),text:'Qilu Journeys sent a quote · US$2,860',quote:1},
      {who:'sup',at:relMin(-60),text:'Here’s our plan with a family room in Tai’an and the early cable car up Mount Tai. Full schedule is in the PDF.',orig:'方案已经发给你了，包含泰安家庭房和泰山早班索道，每日安排都在附件 PDF 里。',origLang:'Chinese'},
      {who:'sup',at:relMin(-12),text:'We can add a private lantern-making class in Qufu if the kids would like it.',orig:'如果孩子喜欢，曲阜还可以加一节传统花灯手工体验课。',origLang:'Chinese',fresh:1}
    ]
  }
 },
 'Q-616382':{
  trip:'Huizhou villages by car',tripId:'huizhou',tripHref:'trip.html#tid=huizhou',
  packageType:'full',dest:'Huizhou',img:'pool-stone-bridge.jpg',
  sent:relBJ(-2,21,14),updatedAt:relBJ(-2,21,14),unread:false,
  sum:`${fmtShortRange(85,3)} · 2 travellers`,
  sentSnap:{dates:fmtShortRange(85,3),paxTxt:'2 travellers',dayCount:4,stopCount:4,stayName:'Moon Pond Heritage Inn'},
  ask:[
    ['Dates',fmtFullRange(85,3,'day')],
    ['Travellers','2 adults'],
    ['Rooms','1 room'],
    ['Route','Hongcun, Xidi, Chengkan, Tunxi'],
    ['Notes','Car with a local driver who knows the quiet back roads']
  ],
  sups:['hz1'],
  quote:{},
  msgs:{
    hz1:[{who:'sys',at:relBJ(-2,21,14),text:'You sent your request to Huizhou Heritage Travel'}]
  }
 },
 'Q-704219':{
  trip:'4 days in Guilin',tripId:'deleted_guilin',tripHref:'',
  tripDeleted:true,
  packageType:'full',dest:'Guilin',img:'pool-terrace-green.jpg',
  sent:relBJ(-10,14,10),updatedAt:relBJ(-8,16,30),unread:false,
  sum:`${fmtShortRange(42,3)} · 2 travellers`,
  sentSnap:{dates:fmtShortRange(42,3),paxTxt:'2 travellers',dayCount:4,stopCount:5,stayName:'Li River Courtyard Stay'},
  ask:[
    ['Dates',fmtFullRange(42,3,'day')],
    ['Travellers','2 adults'],
    ['Rooms','1 room'],
    ['Route','Guilin, Li River bamboo raft, Yangshuo countryside'],
    ['Notes','French-speaking guide preferred; slow mornings']
  ],
  sups:['gl1'],
  quote:{
    gl1:{
      ver:'v1',
      name:'Guilin & Yangshuo slow karst escape · 4 days',
      total:1680,currency:'EUR',approxUsd:1820,pax:2,
      dates:fmtFullRange(42,3,'day'),
      startIso:relBJ(42,0,0),
      incl:['3 nights riverside boutique stay with breakfast','Private car and driver throughout','Li River cruise and bamboo raft permits','French-speaking local guide for 3 days'],
      excl:['Domestic flights or rail to Guilin','Personal lunches and dinners'],
      policy:[['Full refund if you cancel by',relBJ(30,23,59)],['50% back if you cancel by',relBJ(36,23,59)],'No refund after that'],
      receipt:'Electronic receipt available after payment',
      file:'Guilin-4d-plan.pdf · 940 KB',
      at:relBJ(-8,16,30)
    }
  },
  msgs:{
    gl1:[
      {who:'sys',at:relBJ(-10,14,10),text:'You sent your request to Guilin Karst Travels'},
      {who:'sys',at:relBJ(-8,16,30),text:'Guilin Karst Travels sent a quote · EUR 1,680',quote:1},
      {who:'sup',at:relBJ(-8,16,32),text:'Here is our 4-day Li River & Yangshuo plan with a French-speaking guide. Let us know if you want to tweak the stay.',orig:'4 天桂林阳朔行程报价已发出，包含法语导游与遇龙河畔精品民宿，如需微调请随时留言。',origLang:'Chinese'}
    ]
  }
 },
 'Q-682105':{
  trip:'Northeast Jiangxi 5-day loop',tripId:'wuhan',tripHref:'trip.html#tid=wuhan',
  packageType:'route',routeName:'Northeast Jiangxi 5-day cultural loop',dest:'Wuyuan & Jingdezhen',img:'huangling.jpg',
  sent:relBJ(-3,11,0),updatedAt:relBJ(-1,15,20),unread:false,
  sum:`${fmtShortRange(35,4)} · 2 travellers`,
  ask:[
    ['Reference route','Northeast Jiangxi 5-day cultural loop'],
    ['Preferred dates',fmtFullRange(35,4,'day')],
    ['Travellers','2 adults'],
    ['Notes','Adjust Day 3 to add an afternoon kiln studio visit']
  ],
  sups:['jh'],
  quote:{
    jh:{
      ver:'v1',withdrawn:true,
      name:'Northeast Jiangxi 5-day loop (withdrawn)',
      total:1180,currency:'USD',pax:2,
      dates:fmtFullRange(35,4,'day'),
      startIso:relBJ(35,0,0),
      incl:['4 nights boutique stays','Private car & local guide'],
      excl:['Arrival rail tickets'],
      policy:QPOL,
      at:relBJ(-2,9,10),
      withdrawnAt:relBJ(-1,15,20)
    }
  },
  msgs:{
    jh:[
      {who:'sys',at:relBJ(-3,11,0),text:'You sent your request to Jiangxi Heritage Tours'},
      {who:'sys',at:relBJ(-2,9,10),text:'Jiangxi Heritage Tours sent a quote · US$1,180',quote:1},
      {who:'sys',at:relBJ(-1,15,20),text:'Jiangxi Heritage Tours withdrew their quote'},
      {who:'sup',at:relBJ(-1,15,22),text:'The kiln studio moved its Tuesday slot. Confirming Wednesday availability and sending an updated quote shortly.',orig:'手工窑房周二档期有调整，我们正在核实周三空位，核好后会重新发出报价。',origLang:'Chinese'}
    ]
  }
 },
 'Q-651908':{
  trip:'Guangzhou Canton Fair · 4 days',tripId:'',tripHref:'',
  packageType:'brief',dest:'Guangzhou',img:'pool-street-dusk.jpg',
  sent:relBJ(-6,9,45),updatedAt:relBJ(-4,18,0),unread:false,
  closed:true,closeReason:'Closed by you',expired:false,
  sum:`${fmtShortRange(60,3)} · 3 travellers`,
  ask:[
    ['Destination','Guangzhou'],
    ['Length or dates',`${fmtShortRange(60,3)} · 4 days`],
    ['Travellers','3 adults'],
    ['Notes','Airport pickup, 7-seat MPV near Pazhou Complex, bilingual trade interpreter']
  ],
  sups:['gz1'],
  quote:{},
  msgs:{
    gz1:[
      {who:'sys',at:relBJ(-6,9,45),text:'You sent your request to Canton Business Travel'},
      {who:'sys',at:relBJ(-4,18,0),text:'You closed this request'}
    ]
  }
 },
 'Q-629440':{
  trip:'5 days in Jiangxi',tripId:'jiangxi',tripHref:'trip.html#tid=jiangxi',
  packageType:'full',dest:'Jiangxi',img:'pool-terrace-green.jpg',
  sent:relBJ(-48,14,0),updatedAt:relBJ(-45,20,12),unread:false,
  confirmed:true,orderId:'B-198330',
  sum:`${fmtShortRange(-28,4)} · 2 travellers`,
  ask:[
    ['Dates',fmtFullRange(-28,4,'day')],
    ['Travellers','2 adults'],
    ['Route','Wuyuan, Jingdezhen, Sanqingshan']
  ],
  sups:['wh'],
  quote:{
    wh:{
      ver:'v1',
      name:'Jiangxi villages by private car · 5 days',
      total:1240,currency:'USD',pax:2,
      dates:fmtFullRange(-28,4,'day'),
      startIso:relBJ(-28,0,0),
      incl:['4 nights in guesthouses','Private car and driver','Entry tickets'],
      excl:['Trains to Jiangxi','Lunches and dinners'],
      policy:[['Full refund until',relBJ(-38,23,59)],['50% back until',relBJ(-32,23,59)],'No refund after that'],
      receipt:'Electronic receipt issued with order B-198330',
      file:'Jiangxi-5d-plan.pdf · 1.1 MB',
      at:relBJ(-47,10,0)
    }
  },
  msgs:{
    wh:[
      {who:'sys',at:relBJ(-48,14,0),text:'You sent your request to Wuyuan Hillside Travel'},
      {who:'sys',at:relBJ(-47,10,0),text:'Wuyuan Hillside Travel sent a quote · US$1,240',quote:1},
      {who:'sys',at:relBJ(-45,20,12),text:'Quote accepted · order B-198330 confirmed'}
    ]
  }
 }
};

/* 合并持久化实时订单与询价 */
function mergedList(){
  const st=S?S.get():{orders:[],orderPatches:{}};
  const patchedSeed=SEED_LIST.map(o=>st.orderPatches[o.id]?{...o,...st.orderPatches[o.id]}:o);
  return [...(st.orders||[]),...patchedSeed];
}
function mergedQuotes(){
  const st=S?S.get():{quotes:{},quoteMsgs:{}};
  const out={};
  const allKeys=new Set([...Object.keys(SEED_QUOTES),...Object.keys(st.quotes||{})]);
  for(const qid of allKeys){
    const base=SEED_QUOTES[qid]?JSON.parse(JSON.stringify(SEED_QUOTES[qid])):{};
    const patch=(st.quotes||{})[qid];
    const q=patch?{...base,...JSON.parse(JSON.stringify(patch))}:base;
    if(!q.sups||!q.sups.length)continue;
    q.msgs=q.msgs||{};
    for(const sup of q.sups){
      const extra=(st.quoteMsgs||{})[`${qid}:${sup}`];
      if(extra&&extra.length){
        const baseMsgs=Array.isArray(q.msgs[sup])?q.msgs[sup]:[];
        q.msgs[sup]=[...baseMsgs,...extra];
      }
    }
    out[qid]=q;
  }
  return out;
}

/* 辅助判定询价单 5 态归属（all / awaiting / quoted / confirmed / closed） */
function quoteStatusOf(qid,q){
  if(!q)return 'awaiting';
  if(q.closed)return 'closed';
  const st=S?S.get():{acceptedQuotes:{}};
  if(q.confirmed||st.acceptedQuotes[qid])return 'confirmed';
  const supId=(q.sups&&q.sups[0])||'';
  const offer=q.quote&&q.quote[supId];
  if(offer&&!offer.withdrawn)return 'quoted';
  if(offer&&offer.withdrawn)return 'withdrawn';
  return 'awaiting';
}
function quoteFilterBucket(status){
  if(status==='withdrawn'||status==='awaiting')return 'awaiting';
  return status;
}
function isQuoteActive(qid,q){
  const st=quoteStatusOf(qid,q);
  return st==='awaiting'||st==='withdrawn'||st==='quoted';
}

/* ───────── 真实时间线格式化（始终基于当前时钟与浏览器时区） ───────── */
const D=iso=>new Date(iso);
const nowD=()=>new Date();
const yr=iso=>D(iso).getFullYear();
const dayDiff=iso=>{const a=D(iso),n=nowD();return Math.round((new Date(n.getFullYear(),n.getMonth(),n.getDate())-new Date(a.getFullYear(),a.getMonth(),a.getDate()))/864e5)};
const hm=iso=>D(iso).toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const md=(iso,o={})=>D(iso).toLocaleDateString('en-US',{weekday:o.wd?'short':undefined,month:'short',day:'numeric',year:yr(iso)!==nowD().getFullYear()?'numeric':undefined});
const tz=iso=>{const s=D(iso).toLocaleTimeString('en-US',{timeZoneName:'short'}).split(' ').pop();return /^GMT([+-]\d+(?::\d{2})?)$/.test(s)?s.replace(/^GMT/,'UTC'):s};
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
  quoteStatusOf,quoteFilterBucket,isQuoteActive,
  SUPS,when,day,rel,clock,ago,pol,total,BJ,relBJ,relMin,NOW,payDue,left,leftS,hm,fmtShortRange,fmtFullRange
};
})();
