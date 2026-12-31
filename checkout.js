// 统一确认订单与结算页（v0.16，对齐 PRD-54 / PRD-55 M1-M2）。
// 入口：detail.html (stay / ticket) -> checkout.html#kind=stay|ticket；
//       quote.html (Continue to checkout) -> checkout.html#kind=quote&id=Q-530914；
//       线路商品（有班期 / 无班期）-> checkout.html#kind=tour | #kind=tour&mode=nosched。
// 演示状态：#demo=error | reprice | soldout | login | paying。
(function(){
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const H=new URLSearchParams(location.hash.slice(1));
const KIND=H.get('kind')||'stay';
const MODE=H.get('mode')||'';
const DEMO=H.get('demo')||'';
const B08=H.get('b08')||'';
const QID=H.get('id')||'Q-530914';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ic=(n,c='ic ic-16')=>`<svg class="${c}" aria-hidden="true"><use href="#${n}"/></svg>`;
const {usd,STAYS,toDate,toISO,addDays,md,range,paxText}=DV;
const fmtMoney=(n,cur)=>(cur&&cur!=='USD')?`${cur} ${Math.round(n).toLocaleString('en-US')}`:usd(n);
const CC_LIST=[
  ['+1','United States / Canada'],['+44','United Kingdom'],['+33','France'],['+49','Germany'],
  ['+81','Japan'],['+86','China'],['+852','Hong Kong'],['+886','Taiwan']
];
const chkBox=(attrs='')=>DV.ui.checkbox({attrs:attrs.trim()});
const fmtFlexDate=iso=>{const d=toDate(iso);return `${md(d)}, ${d.getFullYear()}`};
const D=window.DVORD,T=DV.load()||DV.fresh();

const DRAFT_KEY='dvgo-v016-checkout-draft';
function loadDraft(){try{return JSON.parse(sessionStorage.getItem(DRAFT_KEY))||{}}catch(_){return{}}}
function saveDraft(o){try{sessionStorage.setItem(DRAFT_KEY,JSON.stringify(o))}catch(_){}}

const DEPS=[
  {id:'d1',start:DV.relISO(32),end:DV.relISO(36),adult:520,child:320,single:180,left:6},
  {id:'d2',start:DV.relISO(39),end:DV.relISO(43),adult:480,child:290,single:160,left:0},
  {id:'d3',start:DV.relISO(53),end:DV.relISO(57),adult:460,child:280,single:150,left:4}
];
const PLANS=[
  {id:'std',name:'Comfort stays · shared guide',price:420},
  {id:'pri',name:'Boutique stays · private guide',price:640}
];
const EXTRAS=[
  {id:'pickup',name:'Private station pickup',desc:'Sedans sized for your group and luggage',price:35,req:true},
  {id:'tea',name:'Courtyard tea tasting',desc:'90-minute hosted tasting on Day 3',price:28,req:false}
];

const stayInfo=STAYS[T.stay]||STAYS.lakeside;
const roomIdx=T.room&&T.room[T.stay]?T.room[T.stay]:0;
const roomInfo=stayInfo.rooms[roomIdx]||stayInfo.rooms[0];
const savedDraft=loadDraft();
const liveUser=window.DVStore?DVStore.getUser():{signedIn:true,name:'Kai Lin',email:'kai.lin@dvgo.travel',phone:'',cc:'+1'};

const S={
  kind:KIND,
  nosched:KIND==='tour'&&MODE==='nosched',
  depId:'d1',
  flexDate:DV.relISO(45),
  planId:'std',
  adults:Math.max(1,T.pax||2),
  children:0,
  singleSupp:false,
  extras:{pickup:true,tea:false},
  guest:savedDraft.guest||liveUser.name||'Kai Lin',
  contact:savedDraft.contact||liveUser.name||'Kai Lin',
  cc:savedDraft.cc||liveUser.cc||'+1',
  phone:savedDraft.phone||(liveUser.phone||'').replace(/^\+\d+\s*/,'')||'',
  email:savedDraft.email||liveUser.email||'kai.lin@dvgo.travel',
  note:savedDraft.note||'',
  noteOpen:!!savedDraft.note,
  payMethod:'card',
  cardNum:'',
  cardExp:'',
  cardCvc:'',
  agree:false,
  loggedIn:(DEMO==='login'||DEMO==='guest')?false:(liveUser.signedIn!==false),
  repriceAck:false,
  repriced:DEMO==='reprice',
  soldout:DEMO==='soldout',
  paying:DEMO==='paying',
  errors:{}
};

function currentMeta(){
  if(S.kind==='quote'){
    const q=D.quotes[QID]||D.quotes['Q-530914'];
    const supId=(q.sups&&q.sups[0])||Object.keys(q.quote||{})[0];
    const p=(supId&&q.quote&&q.quote[supId])||Object.values(q.quote||{})[0];
    const isUrgent=B08==='urgent';
    const origCur=(p&&p.currency)||'USD';
    const approxUsd=(p&&p.approxUsd)||0;
    const datesText=isUrgent?D.fmtFullRange(1,2,'day'):(p?p.dates:q.sum);
    const pol=isUrgent
      ?['Short-notice departure: non-refundable once confirmed by the supplier']
      :(p?p.policy.map(D.pol):[]);
    return {
      backHref:`quote.html#id=${encodeURIComponent(QID)}`,
      backLabel:'Quote request',
      typeLabel:`Custom plan · ${QID}`,
      title:p?p.name:q.trip,
      sub:datesText,
      img:q.img,
      file:p?p.file:'',
      currency:origCur,
      approxUsd,
      urgent:isUrgent,
      lines:[{k:p?`${p.name} · ${p.pax} travellers`:'Custom plan',v:p?p.total:2860}],
      incl:p?p.incl:[],
      excl:p?p.excl:[],
      policy:pol,
      ro:[['Quote request',QID],['Service dates',datesText],['Travellers',p?`${p.pax} travellers`:'4 travellers'],['Payment','Pay in full once · 30 min window']]
    };
  }
  if(S.kind==='tour'){
    const dep=DEPS.find(d=>d.id===S.depId)||DEPS[0];
    const plan=PLANS.find(p=>p.id===S.planId)||PLANS[0];
    const lines=[];
    if(S.nosched){
      lines.push({k:`${plan.name} × ${S.adults + S.children}`,v:plan.price*(S.adults+S.children)});
    }else{
      lines.push({k:`Adults · ${usd(dep.adult)} × ${S.adults}`,v:dep.adult*S.adults});
      if(S.children>0)lines.push({k:`Children · ${usd(dep.child)} × ${S.children}`,v:dep.child*S.children});
      if(S.singleSupp&&S.adults===1)lines.push({k:'Single room supplement',v:dep.single});
    }
    EXTRAS.forEach(ex=>{if(ex.req||S.extras[ex.id])lines.push({k:ex.name,v:ex.price})});
    const datesText=S.nosched?`${md(toDate(S.flexDate))} – ${md(addDays(toDate(S.flexDate),4))}, ${toDate(S.flexDate).getFullYear()} · 5 days`:`${md(toDate(dep.start))} – ${md(toDate(dep.end))}, ${toDate(dep.start).getFullYear()} · 5 days`;
    const pol=S.nosched
      ?['Standard platform terms apply while the supplier confirms this route.','Full refund if the supplier cannot accept within 24 hours.','Free cancellation until 7 days before departure (Beijing Time).']
      :['Full refund until 14 days before departure (Beijing Time)','50% back until 7 days before departure (Beijing Time)','No refund after that'];
    return {
      backHref:'trips.html',
      backLabel:'Trips',
      typeLabel:'Trip package',
      title:'Jiangxi villages by private car · 5 days',
      sub:datesText,
      img:'pool-terrace-green.jpg',
      lines,
      incl:['4 nights in boutique courtyard stays','Car and driver for all 5 days','Village and scenic area entry tickets'],
      excl:['Trains or flights to and from Jiangxi','Lunches and dinners unless listed'],
      policy:pol,
      ro:null
    };
  }
  if(S.kind==='ticket'){
    const cnt=(T.tix&&T.tix.huangling)||[2,0,1];
    const items=[['Adult ticket',20,cnt[0]!=null?cnt[0]:2],['Adult + cable car',34,cnt[1]||0],['Child ticket',10,cnt[2]||0]].filter(x=>x[2]>0);
    const lines=items.map(([n,p,q])=>({k:`${n} · ${usd(p)} × ${q}`,v:p*q}));
    return {
      backHref:'detail.html#type=ticket',
      backLabel:'Huangling Village ticket',
      typeLabel:'Activity',
      title:'Huangling Village ticket',
      sub:`${md(addDays(toDate(T.start),1))}, ${toDate(T.start).getFullYear()} · valid all day`,
      img:'huangling.jpg',
      lines,
      incl:['Entry to Huangling old village and viewing decks','Same-day e-voucher after supplier confirms'],
      excl:['Cable car unless selected above','Transport to the scenic gate'],
      policy:['Free cancellation until 23:59 the day before (Beijing Time)','No refund on the day of visit'],
      ro:[['Date',`${md(addDays(toDate(T.start),1))}, ${toDate(T.start).getFullYear()}`],['Tickets',items.map(x=>`${x[2]} × ${x[0]}`).join(' · ')]]
    };
  }
  const nights=2,rate=roomInfo.p+(S.repriced&&!S.repriceAck?6:S.repriced?6:0);
  const lines=[{k:`${roomInfo.n} · ${usd(rate)} × ${nights} nights`,v:rate*nights}];
  return {
    backHref:stayInfo.href||'detail.html',
    backLabel:stayInfo.name,
    typeLabel:'Hotel',
    title:stayInfo.name,
    sub:`${range(toDate(T.start),2)}, ${toDate(T.start).getFullYear()} · ${nights} nights · ${roomInfo.n}`,
    img:'stay.jpg',
    lines,
    incl:[`${nights} nights in ${roomInfo.n}`,'Breakfast from 07:30 in the tea room','Taxes and service charges included'],
    excl:['Optional airport or station pickup','Meals other than breakfast'],
    policy:['Free cancellation until 48 hours before check-in (Beijing Time)','After that, the first night is not refunded'],
    ro:[['Check-in',`${md(toDate(T.start))} · 14:00`],['Check-out',`${md(addDays(toDate(T.start),nights))} · 12:00`],['Room',roomInfo.n],['Guests','Up to 2 guests']]
  };
}

function calcTotal(m){return m.lines.reduce((a,x)=>a+x.v,0)}
function persistForm(){saveDraft({guest:S.guest,contact:S.contact,cc:S.cc,phone:S.phone,email:S.email,note:S.note})}

function validate(){
  const e={};
  if(S.kind!=='quote'){
    if(!/^[A-Za-z][A-Za-z\s.'-]{1,49}$/.test(S.guest.trim()))e.guest='Enter the lead traveller name in Latin letters, matching the passport.';
  }
  if(!S.contact.trim())e.contact='Enter a contact name.';
  const ph=S.phone.replace(/\s|-/g,'');
  if(!/^\d{6,15}$/.test(ph))e.phone='Enter 6–15 digits so we can reach you on the day.';
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(S.email.trim()))e.email='Enter an email address like name@example.com.';
  if(!S.agree)e.agree='Confirm that you have read the Terms and cancellation policy.';
  S.errors=e;
  return Object.keys(e).length===0;
}

function errRow(k){
  return S.errors[k]?`<p class="field-err" id="err-${k}" role="alert">${ic('i-alert')}<span>${esc(S.errors[k])}</span></p>`:'';
}

function renderBanner(m){
  if(S.soldout){
    return `<div class="co-notice is-bad" role="alert" data-state="soldout">${ic('i-alert','ic ic-20')}<div><strong>This option is no longer available</strong><p>Your trip and saved details are safe. Pick another option or ask local suppliers to quote similar stays.</p></div><div class="co-notice-acts"><a class="btn btn--m btn--line" href="${m.backHref}">Back to options</a><a class="btn btn--m btn--line" href="trip.html#b08=drawer-full">Ask local suppliers</a></div></div>`;
  }
  if(S.repriced&&!S.repriceAck){
    const prev=calcTotal(m)-12;
    return `<div class="co-notice is-warn" role="alert" data-state="reprice">${ic('i-alert','ic ic-20')}<div><strong>Price updated to ${usd(calcTotal(m))}</strong><p>The previous total was ${usd(prev)}. Review the updated total and confirm before continuing to pay.</p></div><div class="co-notice-acts"><button type="button" class="btn btn--m btn--brand-soft" id="ack-reprice">Confirm new total</button></div></div>`;
  }
  if(!S.loggedIn){
    return `<div class="co-notice" role="status" data-state="guest">${ic('i-info','ic ic-20')}<div><strong>Sign in when you’re ready to pay</strong><p>You can fill in your details now. After you sign in, everything on this page stays saved.</p></div><div class="co-notice-acts"><button type="button" class="btn btn--m btn--line" id="open-login">Sign in</button></div></div>`;
  }
  return '';
}

function renderTourSchedule(){
  if(S.kind!=='tour')return '';
  const totalPax=S.adults+S.children;
  if(S.nosched){
    const curPlan=PLANS.find(p=>p.id===S.planId)||PLANS[0];
    return `<section class="co-card" aria-labelledby="h-sched"><h2 id="h-sched">Dates and package</h2><p class="sub">This route takes flexible departure dates. Your final slot is confirmed by the supplier within 24 hours.</p>
<div class="co-fields"><div class="co-row2">
<div class="co-fl"><label for="f-flexdate">Preferred start date</label><button type="button" class="select-btn num" id="f-flexdate" aria-haspopup="dialog" aria-expanded="false"><span>${esc(fmtFlexDate(S.flexDate))}</span>${ic('i-cal')}</button></div>
<div class="co-fl"><label for="f-plan">Price option</label><button type="button" class="select-btn" id="f-plan" aria-haspopup="menu" aria-expanded="false"><span>${esc(curPlan.name)} · ${usd(curPlan.price)} / person</span>${ic('i-down')}</button></div>
</div></div>
<div class="co-step-list">
<div class="co-step"><div><b>Travellers</b><span>${totalPax} total · per-person rate</span></div><div class="stepper"><button type="button" data-pax="adults" data-d="-1" aria-label="Fewer travellers"${S.adults<=1?' disabled':''}>${ic('i-minus')}</button><output class="num">${S.adults}</output><button type="button" data-pax="adults" data-d="1" aria-label="More travellers"${S.adults>=12?' disabled':''}>${ic('i-plus')}</button></div></div>
</div></section>`;
  }
  const dep=DEPS.find(d=>d.id===S.depId)||DEPS[0];
  return `<section class="co-card" aria-labelledby="h-sched"><h2 id="h-sched">Departure and travellers</h2><p class="sub">Pick an available departure. Sold-out dates cannot be selected.</p>
<div class="dep-grid" role="radiogroup" aria-label="Available departures">${DEPS.map(d=>`<button type="button" class="dep${d.id===S.depId?' is-on':''}" role="radio" aria-checked="${d.id===S.depId}" data-dep="${d.id}"${d.left===0?' disabled':''}><b>${md(toDate(d.start))} – ${md(toDate(d.end))}</b><span class="num">${d.left===0?'Sold out':`${usd(d.adult)} / adult · ${d.left} spots left`}</span></button>`).join('')}</div>
<div class="co-step-list">
<div class="co-step"><div><b>Adults</b><span class="num">${usd(dep.adult)} each</span></div><div class="stepper"><button type="button" data-pax="adults" data-d="-1" aria-label="Fewer adults"${S.adults<=1?' disabled':''}>${ic('i-minus')}</button><output class="num">${S.adults}</output><button type="button" data-pax="adults" data-d="1" aria-label="More adults"${totalPax>=dep.left?' disabled':''}>${ic('i-plus')}</button></div></div>
<div class="co-step"><div><b>Children</b><span class="num">${usd(dep.child)} each · ages 3–11</span></div><div class="stepper"><button type="button" data-pax="children" data-d="-1" aria-label="Fewer children"${S.children<=0?' disabled':''}>${ic('i-minus')}</button><output class="num">${S.children}</output><button type="button" data-pax="children" data-d="1" aria-label="More children"${totalPax>=dep.left?' disabled':''}>${ic('i-plus')}</button></div></div>
${S.adults===1?`<label class="co-chk" style="margin-top:8px">${chkBox(` id="f-single"${S.singleSupp?' checked':''}`)}<span class="co-chk-main"><b>Single room supplement</b><span>Private room throughout instead of twin share</span></span><span class="co-chk-price num">${usd(dep.single)}</span></label>`:''}
</div></section>`;
}

function renderExtras(){
  if(S.kind!=='tour')return '';
  return `<section class="co-card" aria-labelledby="h-extras"><h2 id="h-extras">Optional extras</h2><div class="co-checks">${EXTRAS.map(ex=>`<label class="co-chk${ex.req?' is-locked':''}">${chkBox(` data-extra="${ex.id}"${ex.req||S.extras[ex.id]?' checked':''}${ex.req?' disabled':''}`)}<span class="co-chk-main"><b>${esc(ex.name)}${ex.req?' · Required':''}</b><span>${esc(ex.desc)}</span></span><span class="co-chk-price num">${usd(ex.price)}</span></label>`).join('')}</div></section>`;
}

function curName(){
  const code=window.DVStore?DVStore.getCurrency():'USD';
  return {USD:'US dollars',CNY:'Chinese yuan'}[code]||'US dollars';
}
function curCode(){return window.DVStore?DVStore.getCurrency():'USD'}
function render(){
  const m=currentMeta(),tot=calcTotal(m);
  const blocked=S.soldout||(S.repriced&&!S.repriceAck)||S.paying;
  document.title=`DVGO · Review and pay`;
  const wrap=$('#main');
  wrap.innerHTML=`
<a class="back" href="${m.backHref}">${ic('i-back','ic ic-18')}<span>${esc(m.backLabel)}</span></a>
<header class="co-head"><p class="eyebrow num">${esc(m.typeLabel)}</p><h1 tabindex="-1">Review and pay</h1><p class="page-sub">Review your details before paying in ${curName()}.</p></header>
${renderBanner(m)}
<div class="co-grid">
  <div class="co-main">
    ${renderTourSchedule()}
    ${renderExtras()}

    <section class="co-card" aria-labelledby="h-contact">
      <h2 id="h-contact">${S.kind==='quote'?'Order contact':'Lead traveller and contact'}</h2>
      <p class="sub">Voucher goes to this email; phone is for travel-day contact only.</p>
      <div class="co-fields">
        ${S.kind!=='quote'?`<div class="co-fl"><label for="f-guest">Lead traveller name (as on passport)</label><input class="input${S.errors.guest?' is-err':''}" id="f-guest" type="text" autocomplete="name" value="${esc(S.guest)}" placeholder="e.g. Kai Lin"${S.errors.guest?' aria-invalid="true" aria-describedby="err-guest"':''}>${errRow('guest')}</div>`:''}
        <div class="co-row2">
          <div class="co-fl"><label for="f-contact">Contact name</label><input class="input${S.errors.contact?' is-err':''}" id="f-contact" type="text" autocomplete="name" value="${esc(S.contact)}"${S.errors.contact?' aria-invalid="true" aria-describedby="err-contact"':''}>${errRow('contact')}</div>
          <div class="co-fl"><label for="f-email">Email</label><input class="input${S.errors.email?' is-err':''}" id="f-email" type="email" autocomplete="email" value="${esc(S.email)}" placeholder="name@example.com"${S.errors.email?' aria-invalid="true" aria-describedby="err-email"':''}>${errRow('email')}</div>
        </div>
        <div class="co-fl"><label for="f-phone">Phone number</label><div class="co-phone"><button type="button" class="select-btn num" id="f-cc" aria-label="Country code" aria-haspopup="menu" aria-expanded="false"><span>${esc(S.cc)}</span>${ic('i-down')}</button><input class="input${S.errors.phone?' is-err':''}" id="f-phone" type="tel" autocomplete="tel-national" inputmode="numeric" value="${esc(S.phone)}" placeholder="415 555 0148"${S.errors.phone?' aria-invalid="true" aria-describedby="err-phone"':''}></div>${errRow('phone')}</div>
        ${S.noteOpen||S.note
          ?`<div class="co-fl"><label for="f-note">Special requests <span class="opt-tag">(optional)</span></label><textarea class="ta" id="f-note" maxlength="200" placeholder="Arrival time, dietary needs or accessibility notes">${esc(S.note)}</textarea></div>`
          :`<button type="button" class="co-req-toggle" id="co-req-open" aria-expanded="false"><span>Special requests<span class="opt-tag">(optional · arrival time, dietary notes)</span></span><span class="co-req-act">+ Add</span></button>`}
      </div>
    </section>

    <section class="co-card" aria-labelledby="h-pay">
      <h2 id="h-pay">Payment method</h2>
      <p class="sub">Encrypted via Stripe. Nothing is charged until you confirm.</p>
      <div class="co-pay-opts" role="radiogroup" aria-label="Payment method">
        <button type="button" class="co-pay-opt${S.payMethod==='card'?' is-on':''}" role="radio" aria-checked="${S.payMethod==='card'}" data-paym="card"><span class="co-pay-dot" aria-hidden="true"></span><span>Card</span></button>
        <button type="button" class="co-pay-opt${S.payMethod==='apple'?' is-on':''}" role="radio" aria-checked="${S.payMethod==='apple'}" data-paym="apple"><span class="co-pay-dot" aria-hidden="true"></span><span>Apple Pay</span></button>
        <button type="button" class="co-pay-opt${S.payMethod==='alipay'?' is-on':''}" role="radio" aria-checked="${S.payMethod==='alipay'}" data-paym="alipay"><span class="co-pay-dot" aria-hidden="true"></span><span>Alipay</span></button>
      </div>
      ${S.payMethod==='card'?`<div class="co-card-grid">
        <div class="co-fl"><label for="f-card-num">Card number</label><input class="input num" id="f-card-num" inputmode="numeric" maxlength="19" autocomplete="cc-number" value="${esc(S.cardNum)}" placeholder="4242 4242 4242 4242"></div>
        <div class="co-fl"><label for="f-card-exp">Expiry</label><input class="input num" id="f-card-exp" inputmode="numeric" maxlength="5" autocomplete="cc-exp" value="${esc(S.cardExp)}" placeholder="09/29"></div>
        <div class="co-fl"><label for="f-card-cvc">CVC</label><input class="input num" id="f-card-cvc" inputmode="numeric" maxlength="4" autocomplete="cc-csc" value="${esc(S.cardCvc)}" placeholder="424"></div>
      </div>`:`<p class="co-pay-note">${S.payMethod==='apple'?'Confirm with Touch ID or Face ID on this device. No extra fees.':'You’ll confirm in Alipay after clicking Pay. Prices settle in '+curName()+'.'}</p>`}
    </section>

    <section class="co-card" aria-labelledby="h-pol">
      <h2 id="h-pol">Included and cancellation terms</h2>
      <p class="sub">Saved permanently with your order when you continue to pay.</p>
      <div class="co-pol-cols">
        <div><h3>Included</h3><ul class="ticks">${m.incl.map(x=>`<li>${ic('i-check')}<span>${esc(x)}</span></li>`).join('')}</ul></div>
        <div><h3>Not included</h3><ul class="dots">${m.excl.map(x=>`<li><span>${esc(x)}</span></li>`).join('')}</ul></div>
      </div>
      <h3 style="font-size:15px;line-height:20px;margin:16px 0 8px">Cancellation and refund policy</h3>
      <ul class="dots">${m.policy.map(x=>`<li><span>${esc(x)}</span></li>`).join('')}</ul>
      <label class="co-agree${S.errors.agree?' is-err':''}" for="f-agree">
        ${chkBox(` id="f-agree"${S.agree?' checked':''}${S.errors.agree?' aria-invalid="true" aria-describedby="err-agree"':''}`)}
        <span>I have read and agree to the <a class="u" href="#terms" data-terms>Terms of service</a> and this order’s cancellation policy.</span>
      </label>
      ${errRow('agree')}
    </section>
  </div>

  <aside class="co-side" aria-label="Price summary">
    <div class="co-sum">
      <div class="co-item"><div class="ph"><img src="img/${m.img}" alt=""></div><div><h3>${esc(m.title)}</h3><p class="num">${esc(S.kind==='stay'?m.sub.split(' · ').slice(0,2).join(' · '):m.sub)}</p></div></div>
      ${m.ro?`<dl class="co-side-meta">${m.ro.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd class="num">${esc(v)}</dd></div>`).join('')}</dl>`:''}
      ${m.file?`<div class="co-file"><button type="button" class="qq-file" data-pdf>${ic('i-clip','ic ic-18')}<span>${esc(m.file.split(' · ')[0])}</span><span class="sub">${esc(m.file.split(' · ')[1]||'')}</span></button></div>`:''}
      <h2>Price summary</h2>
      <ul class="co-lines num">${m.lines.map(l=>`<li><span>${esc(l.k)}</span><span>${fmtMoney(l.v,m.currency)}</span></li>`).join('')}<li><span>Taxes and service charges</span><span>Included in total</span></li></ul>
      <div class="co-total"><b>Total</b><strong class="num">${fmtMoney(tot,m.currency)}</strong></div>
      ${m.currency&&m.currency!=='USD'?`<p class="tax co-tax num">${m.approxUsd?`Approx. ${usd(m.approxUsd)} · `:''}Charged in ${fmtMoney(tot,m.currency)}; card issuer rate applies</p>`:''}
      <p class="tax co-tax">Taxes included · pay within 30 minutes.</p>
      ${m.policy&&m.policy[0]?`<div class="co-cancel-box"><strong>${esc(m.policy[0])}</strong><span>${m.urgent?'Supplier confirms before 00:00 UTC+8 on departure day or full refund':'Supplier confirms within 24 hours or full refund'}</span></div>`:''}
      ${m.urgent?`<div class="co-urgent-box" role="status" id="co-b08-urgent">${ic('i-clock','ic ic-16')}<span>Short-notice booking: supplier must confirm before 00:00 Beijing Time (UTC+8) on departure day, or you receive a full refund.</span></div>`:''}
      <button type="button" class="btn btn--l btn--brand co-pay-btn${S.paying?' is-loading':''}" id="pay-btn"${blocked&&!S.paying?' disabled':''}${S.paying?' aria-busy="true" disabled':''}>${S.paying?'<i class="spin"></i>Opening payment…':`Pay ${fmtMoney(tot,m.currency)}`}</button>
      <ul class="co-trust">
        <li>${ic('i-shield')}<span>${m.urgent?'Supplier confirms before 00:00 UTC+8 on departure day or full refund':'Supplier confirms within 24 hours or full refund'}</span></li>
        <li>${ic('i-lock')}<span>Card details encrypted via Stripe checkout</span></li>
        <li>${ic('i-ok')}<span>Cancel online before start under cancellation terms</span></li>
      </ul>
      ${S.kind==='quote'?`<a class="u co-alt-link" href="${m.backHref}">Return to quote messages</a>`:''}
    </div>
  </aside>
</div>`;

  const mbar=$('#mbar');
  mbar.hidden=false;
  const effCode=(m.currency&&m.currency!=='USD')?m.currency:curCode();
  mbar.innerHTML=`<div class="co-mbar-p"><b class="num">${fmtMoney(tot,m.currency)}</b><span>Taxes included · ${effCode}</span></div><button type="button" class="btn btn--l btn--brand${S.paying?' is-loading':''}" id="pay-mbtn"${blocked&&!S.paying?' disabled':''}${S.paying?' aria-busy="true" disabled':''}>${S.paying?'<i class="spin"></i>Opening…':`Pay ${fmtMoney(tot,m.currency)}`}</button>`;
  bindEvents();
}

function createLiveOrder(m,tot){
  const nowIso=new Date().toISOString();
  const oid=H.get('oid')||('B-'+String(205100+Math.floor(Math.random()*899)));
  const confirmBy=new Date(Date.now()+24*3600*1000).toISOString();
  const startIso=S.kind==='quote'?DV.relTimeISO(52,0,0):DV.relTimeISO(18,0,0);
  const typeMap={quote:'Custom plan',tour:'Trip package',ticket:'Activity',stay:'Hotel'};
  const ord={
    id:oid,
    type:typeMap[S.kind]||'Booking',
    name:m.title,
    img:m.img,
    trip:S.kind==='quote'?m.title:(T.name||'3 days in Wuyuan'),
    tab:'up',
    status:'wait',
    short:m.sub.split(' · ')[0]||m.sub,
    booked:nowIso,
    confirmBy,
    start:startIso,
    rows:[
      ['Dates',m.sub],
      ...(m.ro?m.ro.slice(0,2):[]),
      ['Lead guest',`${S.guest||S.contact} · ${S.email}`],
      ...(S.note?[['Special requests',S.note]]:[])
    ],
    price:m.lines.map(l=>[l.k,l.v]),
    currency:m.currency||'USD',
    policy:m.policy.length?m.policy:['Free cancellation until 48 hours before arrival'],
    refundNow:tot
  };
  if(window.DVStore){
    DVStore.addOrder(ord);
    // 防线 4：报价付款成功自动礼貌关闭同行程另一活跃询价单
    if(S.kind==='quote'&&D&&D.quotes){
      const paidQ=D.quotes[QID];
      const tid=paidQ&&paidQ.tripId;
      if(tid){
        for(const [otherId,oq] of Object.entries(D.quotes)){
          if(otherId!==QID&&oq&&oq.tripId===tid&&!oq.closed&&!oq.confirmed){
            DVStore.patchQuote(otherId,{closed:true,closeReason:'Traveler chose another plan',updatedAt:nowIso});
            const osup=(oq.sups&&oq.sups[0])||'';
            if(osup)DVStore.addQuoteMsg(otherId,osup,{who:'sys',at:nowIso,text:'Closed · traveler chose another plan'});
          }
        }
      }
    }
  }
  if(window.DVInbox&&DVInbox.push){
    DVInbox.push({g:'book',icon:'i-wait',tone:'warn',ref:oid,
      title:'Payment received · awaiting confirmation',
      body:`${m.title} (${fmtMoney(tot,m.currency)}). We’ll notify you as soon as the supplier confirms.`,
      href:`order.html#id=${oid}`,act:'View order'});
  }
  return oid;
}

function openPaymentSheet(opener){
  const m=currentMeta(),tot=calcTotal(m);
  const isZh=window.DVLang&&DVLang.zh;
  const payDisp=fmtMoney(tot,m.currency);
  const el=DV.openLayer({kind:'modal',label:isZh?'安全付款':'Secure payment',opener,html:`${DV.X}
    <h3>${isZh?'安全支付':'Secure payment'}</h3>
    <p class="sub">${esc(m.title)} · <strong class="num" style="color:var(--ink)">${payDisp}</strong></p>
    <div class="dv-pay-tabs" role="tablist">
      <button type="button" class="chip is-on" role="tab" aria-selected="true" data-pm="card">${isZh?'银行卡（Visa / Mastercard）':'Card (Visa / Mastercard)'}</button>
      <button type="button" class="chip" role="tab" aria-selected="false" data-pm="apple">Apple Pay</button>
    </div>
    <div id="pay-card-box" class="dv-pay-grid">
      <div class="dv-pay-fl"><label for="p-num">${isZh?'卡号':'Card number'}</label><input class="input num" id="p-num" inputmode="numeric" maxlength="19" placeholder="4242 4242 4242 4242" data-focus></div>
      <div class="dv-pay-row2">
        <div class="dv-pay-fl"><label for="p-exp">${isZh?'有效期':'Expiry'}</label><input class="input num" id="p-exp" inputmode="numeric" maxlength="5" placeholder="08/29"></div>
        <div class="dv-pay-fl"><label for="p-cvc">${isZh?'安全码':'CVC'}</label><input class="input num" id="p-cvc" inputmode="numeric" maxlength="4" placeholder="424"></div>
      </div>
      <div class="dv-pay-fl"><label for="p-name">${isZh?'持卡人姓名':'Cardholder name'}</label><input class="input" id="p-name" value="${esc(S.contact||S.guest||'Kai Lin')}"></div>
    </div>
    <div id="pay-apple-box" class="dv-doc-note" hidden>${isZh?'使用本机面容 ID 或触控 ID 确认支付，无额外手续费。':'Confirm with Touch ID or Face ID on this device. No extra fees.'}</div>
    <p class="field-err" id="p-err" role="alert" hidden>${ic('i-alert')}<span></span></p>
    <div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>${isZh?'取消':'Cancel'}</button><button type="button" class="btn btn--m btn--brand" id="p-go">${isZh?`确认支付 ${payDisp}`:`Pay ${payDisp}`}</button></div>`});
  let pm='card';
  $$('[data-pm]',el).forEach(b=>b.onclick=()=>{
    pm=b.dataset.pm;
    $$('[data-pm]',el).forEach(x=>{const on=x===b;x.classList.toggle('is-on',on);x.setAttribute('aria-selected',String(on))});
    $('#pay-card-box',el).hidden=pm!=='card';
    $('#pay-apple-box',el).hidden=pm!=='apple';
    $('#p-err',el).hidden=true;
  });
  const numIn=$('#p-num',el),expIn=$('#p-exp',el);
  numIn.addEventListener('input',()=>{const d=numIn.value.replace(/\D/g,'').slice(0,16);numIn.value=d.replace(/(.{4})/g,'$1 ').trim();$('#p-err',el).hidden=true});
  expIn.addEventListener('input',()=>{const d=expIn.value.replace(/\D/g,'').slice(0,4);expIn.value=d.length>2?d.slice(0,2)+'/'+d.slice(2):d;$('#p-err',el).hidden=true});
  $('#p-go',el).onclick=()=>{
    if(pm==='card'){
      const digits=numIn.value.replace(/\D/g,'');
      const exp=expIn.value.trim();
      const cvc=$('#p-cvc',el).value.replace(/\D/g,'');
      if(digits.length<12||!/^\d{2}\/\d{2}$/.test(exp)||cvc.length<3){
        $('#p-err',el).hidden=false;
        $('#p-err span',el).textContent=isZh?'请填写完整卡号（12–16 位）、有效期（MM/YY）与安全码':'Enter a valid card number, expiry (MM/YY) and CVC.';
        return;
      }
    }
    const btn=$('#p-go',el);
    btn.disabled=true;btn.classList.add('is-loading');btn.innerHTML=`<i class="spin"></i>${isZh?'加密处理中…':'Processing…'}`;
    setTimeout(()=>{
      const oid=createLiveOrder(m,tot);
      DV.closeLayer(true);
      location.href=`order.html#id=${encodeURIComponent(oid)}&demo=paying`;
    },1000);
  };
}

function submitPay(opener){
  if(S.soldout||(S.repriced&&!S.repriceAck)||S.paying)return;
  if(!validate()){
    render();
    const firstKey=['guest','contact','email','phone','agree'].find(k=>S.errors[k]);
    const el=$(`#f-${firstKey}`);if(el){el.scrollIntoView({block:'center',behavior:'smooth'});el.focus()}
    $('#say').textContent='Please check the highlighted fields before continuing.';
    return;
  }
  if(!S.loggedIn){openLogin(opener);return}
  persistForm();
  if(DEMO==='paying'){S.paying=true;render();return}
  openPaymentSheet(opener);
}

function openLogin(opener){
  persistForm();
  if(window.DVAuth){
    DVAuth.open({mode:'guest',scene:'book',opener,onSuccess:()=>{S.loggedIn=true;render();if(window.DVToast)DVToast('Signed in — your booking form is saved')}});
    return;
  }
  const ret=(window.DV&&DV.authReturnUrl)?DV.authReturnUrl('checkout.html'):`auth.html?return=${encodeURIComponent('checkout.html'+(location.hash||''))}#entry`;
  location.href=ret;
}

function bindEvents(){
  const clearErr=k=>{if(S.errors[k]){delete S.errors[k];const er=$(`#err-${k}`);er&&er.remove();const f=$(`#f-${k}`);if(f){f.classList.remove('is-err');f.removeAttribute('aria-invalid')}}};
  $('#f-guest')?.addEventListener('input',e=>{S.guest=e.target.value;persistForm();clearErr('guest')});
  $('#f-contact')?.addEventListener('input',e=>{S.contact=e.target.value;persistForm();clearErr('contact')});
  $('#f-email')?.addEventListener('input',e=>{S.email=e.target.value;persistForm();clearErr('email')});
  $('#f-cc')?.addEventListener('click',e=>{
    const btn=e.currentTarget;
    const el=DV.openLayer({kind:'pop',cls:'layer--menu',label:'Country code',anchor:btn,html:CC_LIST.map(([code,name])=>`<button type="button" class="menu-item menu-item--sel" role="menuitemradio" aria-checked="${code===S.cc}" data-cc="${code}"><span class="menu-cc"><span class="num">${code}</span><span>${esc(name)}</span></span>${ic('i-check','ic ic-16 menu-ck')}</button>`).join('')});
    $$('[data-cc]',el).forEach(b=>b.onclick=()=>{S.cc=b.dataset.cc;persistForm();DV.closeLayer(true,true);render();$('#f-cc')?.focus()});
  });
  $('#f-phone')?.addEventListener('input',e=>{S.phone=e.target.value;persistForm();clearErr('phone')});
  $('#f-note')?.addEventListener('input',e=>{S.note=e.target.value;persistForm()});
  $('#co-req-open')?.addEventListener('click',()=>{S.noteOpen=true;render();$('#f-note')?.focus()});
  $$('[data-paym]').forEach(b=>b.onclick=()=>{S.payMethod=b.dataset.paym;render();$(`[data-paym="${S.payMethod}"]`)?.focus()});
  $('#f-card-num')?.addEventListener('input',e=>{const d=e.target.value.replace(/\D/g,'').slice(0,16);S.cardNum=d.replace(/(.{4})/g,'$1 ').trim();e.target.value=S.cardNum});
  $('#f-card-exp')?.addEventListener('input',e=>{const d=e.target.value.replace(/\D/g,'').slice(0,4);S.cardExp=d.length>2?d.slice(0,2)+'/'+d.slice(2):d;e.target.value=S.cardExp});
  $('#f-card-cvc')?.addEventListener('input',e=>{S.cardCvc=e.target.value.replace(/\D/g,'').slice(0,4);e.target.value=S.cardCvc});
  $('#f-agree')?.addEventListener('change',e=>{S.agree=e.target.checked;clearErr('agree');e.target.closest('.co-agree')?.classList.remove('is-err')});
  $('#f-flexdate')?.addEventListener('click',e=>{
    DV.pickDate({anchor:e.currentTarget,label:'Preferred start date',start:toDate(S.flexDate),span:0,sum:d=>`Start date · ${md(d)}, ${d.getFullYear()}`,note:'Flexible departure · supplier confirms your final slot within 24 hours.',onOk:d=>{S.flexDate=toISO(d);render();$('#f-flexdate')?.focus()}});
  });
  $('#f-plan')?.addEventListener('click',e=>{
    const btn=e.currentTarget;
    const el=DV.openLayer({kind:'pop',cls:'layer--menu',label:'Price option',anchor:btn,html:PLANS.map(p=>`<button type="button" class="menu-item menu-item--sel" role="menuitemradio" aria-checked="${p.id===S.planId}" data-plan="${p.id}"><span>${esc(p.name)} · <b class="num">${usd(p.price)}</b></span>${ic('i-check','ic ic-16 menu-ck')}</button>`).join('')});
    $$('[data-plan]',el).forEach(b=>b.onclick=()=>{S.planId=b.dataset.plan;DV.closeLayer(true,true);render();$('#f-plan')?.focus()});
  });
  $('#f-single')?.addEventListener('change',e=>{S.singleSupp=e.target.checked;render()});
  $$('[data-dep]').forEach(b=>b.onclick=()=>{S.depId=b.dataset.dep;const dep=DEPS.find(d=>d.id===S.depId);if(dep&&S.adults+S.children>dep.left){S.adults=Math.max(1,dep.left);S.children=0}render()});
  $$('[data-pax]').forEach(b=>b.onclick=()=>{
    const k=b.dataset.pax,d=+b.dataset.d;
    S[k]=Math.max(k==='adults'?1:0,S[k]+d);
    if(S.adults>1)S.singleSupp=false;
    render();
  });
  $$('[data-extra]').forEach(cb=>cb.onchange=()=>{S.extras[cb.dataset.extra]=cb.checked;render()});
  $('#ack-reprice')?.addEventListener('click',()=>{S.repriceAck=true;S.agree=false;render();DVToast('Updated total confirmed')});
  $('#open-login')?.addEventListener('click',e=>openLogin(e.currentTarget));
  $('#pay-btn')?.addEventListener('click',e=>submitPay(e.currentTarget));
  $('#pay-mbtn')?.addEventListener('click',e=>submitPay(e.currentTarget));
  $('[data-pdf]')?.addEventListener('click',e=>{
    const m=currentMeta();
    DV.openDocModal({title:m.title,subtitle:m.sub,code:QID,rows:m.ro||[],priceLines:m.lines.map(l=>[l.k,fmtMoney(l.v,m.currency)]),total:fmtMoney(calcTotal(m),m.currency),policy:m.policy,opener:e.currentTarget});
  });
  $('[data-terms]')?.addEventListener('click',e=>{e.preventDefault();DV.openTermsModal(e.currentTarget)});
}

render();
if(DEMO==='error'){
  S.guest='123';S.phone='12';S.email='kai@';S.agree=false;validate();render();
}
if(DEMO==='paying'){
  S.phone='415 555 0148';S.agree=true;S.paying=true;render();
}
})();
