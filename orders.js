// 订单详情（order.html）与 B08 v2.0 纯白左右双栏议价工作台（quote.html）
// 严守 DVGO B08 v2.0：删除要求调整弹窗/多商顶栏/3步进度条/48h与有效期倒计时；落地 56px 单行顶栏、左双语聊天(1000字不截断+单文件+译文)、右必填5项+超7天轻提醒+极简底栏双键+结账4防线。
(function(){
const page=document.body.dataset.page;if(page!=='order'&&page!=='quote')return;
const D=DVORD,usd=DV.usd,wrap=$('#main');
const B08=H.get('b08')||'';
const demoNow=()=>new Date().toISOString();

/* ================= 订单详情（含 B08 防线 4：payfail / paypending） ================= */
function order(){
  const u=window.DVStore?DVStore.getUser():{signedIn:true};
  if(u.signedIn===false&&!DEMO){
    if(window.DVNav)DVNav.account(false);
    wrap.innerHTML=`${back('bookings.html','Bookings')}<div class="state od-none" data-state="login"><h1 tabindex="-1">Sign in to view this booking</h1><p>Order details, vouchers and refund updates are visible only after you sign in.</p><div class="state-act"><a class="btn btn--m btn--brand" href="auth.html?return=${encodeURIComponent('order.html'+(location.hash||''))}#entry">Sign in</a></div></div>`;
    return;
  }
  const rawId=H.get('id');
  const id=DEMO==='notfound'?'__missing__':(rawId||'B-204518');
  const base=[...D.list,D.quoteOrder].find(o=>o.id===id);
  if(!base){
    wrap.innerHTML=`${back('bookings.html','Bookings')}<div class="state od-none" data-state="notfound"><h1 tabindex="-1">We can’t find this booking</h1><p>The link may be wrong, or the booking belongs to another account.</p><div class="state-act"><a class="btn btn--m btn--brand" href="bookings.html">Back to Bookings</a></div></div>`;
    document.title='DVGO · Booking not found';return}
  const o=JSON.parse(JSON.stringify(base));
  if(DEMO==='declined'&&o.status==='wait'){o.status='off';o.why='declined';o.closed=D.BJ('2026-12-14T11:05');o.note='Fully booked on Jan 16. Sorry we couldn’t host you this time.';o.refund={amt:D.total(o),state:'pending'}}
  if(DEMO==='creq'&&(o.status==='wait'||o.status==='ok'))o.creq={at:demoNow(),reason:'My plans changed'};
  if(DEMO==='started'&&o.status==='ok')o.started=true;
  if(DEMO==='expired'&&o.status==='pay'){o.status='off';o.why='expired'}
  let paying=DEMO==='paying'&&o.status==='wait';
  let payFail=DEMO==='payfail';
  let payPending=DEMO==='paypending';
  let failOnce=DEMO==='cancelfail';
  document.title=`DVGO · ${o.name}`;
  const fmtOrd=n=>(o.currency&&o.currency!=='USD')?`${o.currency} ${Math.round(n).toLocaleString('en-US')}`:usd(n);

  const W=(iso,wd)=>D.when(iso,{wd});
  const canCancel=()=>(o.status==='wait'||o.status==='ok')&&!o.creq&&!o.started&&!payFail&&!payPending;

  function steps(){
    const S=o.status,done=(l,t)=>({l,t,s:'done'}),now=(l,t)=>({l,t,s:'now'}),todo=l=>({l,s:'todo'}),off=l=>({l,s:'off'}),x=(l,t)=>({l,t,s:'x'});
    let st;
    if(payFail)st=[x('Payment incomplete','Not charged'),off('Supplier confirms'),off('Ready to go'),off('Completed')];
    else if(payPending||paying)st=[now('Confirming payment','Checking with bank'),todo('Supplier confirms'),todo('Ready to go'),todo('Completed')];
    else if(S==='pay')st=[now('Pay','Not paid yet'),todo('Supplier confirms'),todo('Ready to go'),todo('Completed')];
    else if(S==='wait')st=[done('Paid',W(o.booked)),now('Supplier confirms',`By ${W(o.confirmBy)}`),todo('Ready to go'),todo('Completed')];
    else if(S==='ok')st=[done('Paid',W(o.booked)),done('Supplier confirmed',W(o.confirmed)),o.started?now('Under way',`Started ${D.day(o.start)}`):now('Ready to go',`Starts ${D.day(o.start)}`),todo('Completed')];
    else if(S==='done')st=[done('Paid',W(o.booked)),done('Supplier confirmed',W(o.confirmed)),done('Took place',D.day(o.start)),done('Completed',W(o.done))];
    else if(o.why==='expired')st=[x('Not paid','Closed · nothing charged'),off('Supplier confirms'),off('Ready to go'),off('Completed')];
    else if(o.why==='declined')st=[done('Paid',W(o.booked)),x('Declined',W(o.closed)),off('Ready to go'),off('Completed')];
    else st=[done('Paid',W(o.booked)),...(o.confirmed?[done('Supplier confirmed',W(o.confirmed))]:[]),x('Cancelled',W(o.closed)),...(o.confirmed?[]:[off('Ready to go')]),off('Completed')];
    const say={now:' (current step)',x:' (stopped here)',todo:' (not yet)',off:' (won’t happen)',done:''};
    return `<ol class="steps" aria-label="Progress">${st.map(z=>`<li class="step is-${z.s}"><span class="step-dot" aria-hidden="true">${z.s==='done'?ic('i-check','ic-16'):z.s==='x'?ic('i-x','ic-16'):''}</span><span class="step-l">${z.l}<span class="vh">${say[z.s]}</span></span>${z.t?`<span class="step-t num">${z.t}</span>`:''}</li>`).join('')}</ol>`;
  }

  function status(){
    const S=o.status,amt=fmtOrd(o.refund?o.refund.amt:D.total(o));
    let icn,cls,h,p='',more='';
    if(payFail){
      icn=ic('i-alert');cls='bad';h='Payment incomplete';
      p='Your card wasn’t charged. You can retry with the same order.';
      more=`<div class="od-pay"><button type="button" class="btn btn--l btn--brand" data-pay>Pay again</button></div>`;
    }else if(payPending){
      icn=ic('i-wait');cls='warn';h='Still confirming payment';
      p='Do not pay again. Refresh shortly to check status.';
      more=`<div class="od-pay"><button type="button" class="btn btn--m btn--line" data-refresh-pay>Refresh status</button></div>`;
    }else if(paying){icn='<i class="spin" aria-hidden="true"></i>';cls='busy';h='Confirming your payment';p='This usually takes under a minute. Please don’t pay again.'}
    else if(S==='pay'){icn=ic('i-wait');cls='warn';h='Waiting for payment';
      p=`Pay within <b class="num" id="left">${D.left(D.payDue())}</b> to keep this booking. If time runs out, the order closes and nothing is charged.`;
      more=`<div class="od-pay"><button type="button" class="btn btn--l btn--brand" data-pay>Pay ${fmtOrd(D.total(o))}</button><p class="sub">You’ll pay on a secure card page. The supplier then has 24 hours to confirm.</p></div>`}
    else if(S==='wait'){icn=ic('i-wait');cls='warn';h='Payment received. We’re confirming with the supplier.';
      p=`The supplier has until <b>${W(o.confirmBy,1)}</b> to confirm. If they don’t, you get a full refund of ${amt}.`;
      more='<p class="od-calm">You don’t need to do anything. We’ll let you know in your Inbox and by email.</p>'}
    else if(S==='ok'){icn=ic('i-ok');cls='ok';h='Confirmed';p=o.started?'This has started. Enjoy it.':`Confirmed by the supplier on ${W(o.confirmed)}. Show your voucher when you arrive.`}
    else if(S==='done'){icn=ic('i-check');cls='done';h='Completed';p='Thanks for travelling with DVGO. Your receipt is in the price section below.'}
    else if(o.why==='declined'){icn=ic('i-alert');cls='bad';h='The supplier couldn’t take this booking';
      p=`They declined on ${W(o.closed)}: “${esc(o.note)}”`;
      more=refund()+`<div class="od-alt"><a class="btn btn--m btn--line" href="trip.html">Find another stay for this trip</a></div>`}
    else if(o.why==='expired'){icn=ic('i-cancelled');cls='done';h='This order closed';p='It wasn’t paid in time, so nothing was charged. The quote is still there if you want to start again.';
      more=`<div class="od-alt"><a class="btn btn--m btn--line" href="quote.html#id=${o.quote}">Go back to the quote</a></div>`}
    else{icn=ic('i-cancelled');cls='done';h='Cancelled';p=`You cancelled this booking on ${D.day(o.closed)}.`;more=refund()}
    if(o.creq&&(S==='wait'||S==='ok'))more+=creqCard();
    return `<section class="od-status" aria-labelledby="st-h" data-status="${payFail?'payfail':payPending?'paypending':paying?'paying':S}${o.why?'-'+o.why:''}${o.creq&&S!=='off'?'-creq':''}">
<div class="od-st"><span class="od-st-ic is-${cls}">${icn}</span><div><h2 id="st-h" tabindex="-1">${h}</h2><p>${p}</p></div></div>${more}${steps()}</section>`;
  }
  function refund(){const r=o.refund;if(!r)return'';
    return `<div class="od-refund">${ic(r.state==='done'?'i-okfill':'i-wait','ic-18')}<p>${r.state==='done'
      ?`<b>${fmtOrd(r.amt)} refunded</b> to your Visa ending 4242 on ${D.day(r.at)}.`
      :`<b>Refund of ${fmtOrd(r.amt)} on its way</b> to your Visa ending 4242. DVGO starts it within 1 business day; most banks show it within 3–10 business days.`}</p></div>`}
  function creqCard(){const c=o.creq,until=new Date(new Date(c.at).getTime()+24*3600e3).toISOString();
    return `<div class="od-creq" data-state="creq"><p><b>You asked to cancel</b> on ${W(c.at)} · ${esc(c.reason)}</p><p class="sub">The supplier has until ${W(until)} to reply. If they don’t, DVGO support takes over.${o.status==='wait'?` If they don’t confirm the booking by ${W(o.confirmBy)}, you get a full refund anyway.`:''}</p></div>`}
  const fieldRow=(k,v,act='')=>`<div class="field${act?' has-act':''}"><span class="field-name">${k}</span><span class="field-val">${v}</span>${act}</div>`;
  function voucher(){if(o.status!=='ok'||payFail||payPending)return'';
    return `<section class="sec od-sec" id="voucher" aria-labelledby="v-h"><div class="sec-head"><h2 id="v-h">Your voucher</h2></div>
<div class="vch"><div><p class="sub">Show this code when you arrive</p><p class="vch-code num">${o.voucher}</p><p class="vch-meet">${esc(o.meet)}</p></div><button type="button" class="btn btn--m btn--line" data-pdf>Download PDF</button></div></section>`}
  function details(){
    const rows=o.rows.map(([k,v])=>fieldRow(k,esc(v)));
    if(o.quote)rows.push(fieldRow('Proposal',`<span class="file">${ic('i-clip','ic-16')}${esc(o.file)}</span>`,'<button type="button" class="btn btn--s btn--line field-act" data-pdf>Open</button>'),fieldRow('Messages',`<a class="u" href="quote.html#id=${o.quote}&demo=accepted">View the quote conversation</a>`));
    return `<section class="sec od-sec" aria-labelledby="d-h"><div class="sec-head"><h2 id="d-h">${o.type==='Hotel'?'Your stay':o.type==='Activity'?'Your booking':'Your trip'}</h2></div><div class="fields">${rows.join('')}</div></section>`}
  function price(){
    const tot=fmtOrd(D.total(o)),paid=!payFail&&!payPending&&o.status!=='pay'&&!(o.why==='expired');
    return `<section class="sec od-sec" aria-labelledby="p-h"><div class="sec-head"><h2 id="p-h">Price</h2></div><div class="fields">
${fieldRow(paid?'Total paid':'Total',`<b class="num">${tot}</b>${paid?'':`<span class="sub"> · ${o.why==='expired'?'not charged':payPending?'confirming':'not paid yet'}</span>`}`,'<button type="button" class="u field-act" data-pd aria-expanded="false" aria-controls="pd">Price details</button>')}
<div class="pd" id="pd" hidden>${o.price.map(([k,v])=>`<p><span>${esc(k)}</span><span class="num">${fmtOrd(v)}</span></p>`).join('')}<p class="pd-t"><span>Total</span><span class="num">${tot}</span></p></div>
${paid?fieldRow('Paid with',`Visa ending 4242 · ${W(o.booked)}`):''}
${o.refund?fieldRow('Refund',`${fmtOrd(o.refund.amt)} · ${o.refund.state==='done'?'refunded '+D.day(o.refund.at):'on its way'}`):''}
${fieldRow('Order number',`<span class="num">${o.id}</span>`)}</div></section>`}
  function cancel(){
    if(payFail||payPending||o.status==='pay'||o.status==='off'||o.status==='done'||paying)return'';
    let act;
    if(o.creq)act='<p class="sub">You’ve asked to cancel. The supplier’s answer will show at the top of this page.</p>';
    else if(o.started)act='<p class="sub">This has started, so it can’t be cancelled here. If something’s wrong, contact DVGO support below.</p>';
    else act=`<p class="od-now">If you cancel now, the policy gives you <b class="num">${fmtOrd(o.refundNow)}</b> back. The supplier confirms the amount.</p><button type="button" class="u od-cancel" data-cancel>Request cancellation</button>`;
    return `<section class="sec od-sec" id="cancel" aria-labelledby="c-h"><div class="sec-head"><h2 id="c-h">Cancellation</h2></div><div class="od-pol"><ul class="pol">${o.policy.map(x=>`<li>${esc(D.pol(x))}</li>`).join('')}</ul>${act}</div></section>`}
  const help=()=>`<section class="sec od-sec od-help" aria-labelledby="h-h"><div class="sec-head"><h2 id="h-h">Need help?</h2></div><p>DVGO support can help with changes, problems on the day or anything else about this booking. Your order number goes with your message.</p><button type="button" class="btn btn--m btn--line" data-support>Contact DVGO support</button></section>`;
  function render(focus){
    wrap.innerHTML=`${back('bookings.html','Bookings')}<header class="od-head"><p class="eyebrow num">${o.type} · ${o.id}</p><h1 tabindex="-1">${esc(o.name)}</h1></header>
${status()}${voucher()}${details()}${price()}${cancel()}${help()}`;
    if(focus)$(focus).focus();
  }
  wrap.addEventListener('click',e=>{
    const t=e.target.closest('button');if(!t)return;
    if(t.hasAttribute('data-pay')){location.href=`checkout.html#kind=quote&id=${encodeURIComponent(o.quote||'Q-530914')}&oid=${encodeURIComponent(o.id)}`}
    else if(t.hasAttribute('data-refresh-pay')){
      t.disabled=true;t.classList.add('is-loading');t.innerHTML='<i class="spin"></i>Checking…';
      setTimeout(()=>{payPending=false;o.status='wait';render('#st-h');toast('Payment confirmed')},800);
    }
    else if(t.hasAttribute('data-pdf')){
      DV.openDocModal({
        title:o.name,subtitle:`${o.type} · ${o.id}`,code:o.voucher||o.id,rows:o.rows||[],meet:o.meet||'',
        priceLines:(o.price||[]).map(([k,v])=>[k,fmtOrd(v)]),total:fmtOrd(D.total(o)),policy:(o.policy||[]).map(D.pol),opener:t
      });
    }
    else if(t.hasAttribute('data-support')){DV.openSupportModal({ref:o.id,opener:t})}
    else if(t.hasAttribute('data-pd')){const p=$('#pd'),on=p.hidden;p.hidden=!on;t.setAttribute('aria-expanded',on);t.textContent=on?'Hide details':'Price details'}
    else if(t.hasAttribute('data-cancel'))askCancel(t);
  });
  const REASONS=['My plans changed','I booked by mistake','I found something else','Other reason'];
  function askCancel(opener){
    const s=dialog({title:'Request cancellation?',cancel:'Keep booking',opener,ok:'Request cancellation',danger:true,
      html:`<div class="pol-box"><p class="pol-h">This booking’s policy</p><ul class="pol">${o.policy.map(x=>`<li>${esc(D.pol(x))}</li>`).join('')}</ul><p class="pol-now">Under it you’d get about <b class="num">${usd(o.refundNow)}</b> back.</p></div>
<fieldset class="reasons"><legend>Why are you cancelling?</legend>${REASONS.map(r=>`<label class="radio"><input type="radio" name="why" value="${r}"><span>${r}</span></label>`).join('')}
<textarea class="input ta" id="why-other" maxlength="100" rows="2" placeholder="A few words for the supplier" aria-label="Your reason" hidden></textarea>
<p class="field-err" id="why-err" role="alert" hidden>${ic('i-alert')}<span></span></p></fieldset>
<p class="sub dialog-note">The supplier sets the refund under this policy and has 24 hours to reply. You can ask once, and you can’t take it back.</p>`,
      onOk:(v,s)=>{
        const pick=$('input[name=why]:checked',s),err=$('#why-err',s),ta=$('#why-other',s);
        const bad=m=>{err.hidden=false;$('span',err).textContent=m;return false};
        if(!pick)return bad('Choose a reason so the supplier knows what happened');
        if(pick.value==='Other reason'&&!ta.value.trim()){ta.focus();return bad('Add a few words about why')}
        if(failOnce){failOnce=false;return bad('We couldn’t send your request. Check your connection and try again.')}
        o.creq={at:demoNow(),reason:pick.value==='Other reason'?ta.value.trim():pick.value};
        if(window.DVStore)DVStore.patchOrder(o.id,{creq:o.creq});
        if(window.DVInbox&&DVInbox.push){
          DVInbox.push({g:'book',icon:'i-wait',tone:'warn',ref:o.id,title:'Cancellation requested',
            body:`${o.name} · Supplier has 24 hours to confirm your ${usd(o.refundNow)} refund.`,href:`order.html#id=${o.id}`,act:'View order'});
        }
        render();toast('Cancellation requested');return $('#st-h');
      }});
    $$('input[name=why]',s).forEach(r=>r.onchange=()=>{const ta=$('#why-other',s);ta.hidden=r.value!=='Other reason'||!r.checked;$('#why-err',s).hidden=true;if(!ta.hidden)ta.focus()});
    $('#why-other',s).oninput=()=>{$('#why-err',s).hidden=true};
  }
  render();
  if(o.status==='pay'&&!payFail&&!payPending){const tick=setInterval(()=>{const t=D.payDue(),el=$('#left');if(el)el.textContent=D.left(t);
    if(D.leftS(t)<=0){clearInterval(tick);o.status='off';o.why='expired';render('#st-h');$('#say').textContent='This order closed. Nothing was charged.'}},1000)}
  if(window.DVInbox)DVInbox.seen(o.id);
  if(paying)setTimeout(()=>{paying=false;render('#st-h');$('#say').textContent='Payment received. We’re confirming with the supplier.'},3000);
  if(DEMO==='cancel'&&canCancel())$('[data-cancel]').click();
  else if(DEMO==='cancelfail'&&canCancel())$('[data-cancel]').click();
}

/* ================= B08 v2.0 纯白左右双栏议价工作台 ================= */
function quote(){
  const u=window.DVStore?DVStore.getUser():{signedIn:true};
  if(u.signedIn===false&&!DEMO&&!B08){
    if(window.DVNav)DVNav.account(false);
    wrap.innerHTML=`${back('bookings.html#tab=quotes','Quotes')}<div class="state od-none" data-state="login"><h1 tabindex="-1">Sign in to view this quote</h1><p>Supplier quotes and messages are visible after you sign in.</p><div class="state-act"><a class="btn btn--m btn--brand" href="auth.html?return=${encodeURIComponent('quote.html'+(location.hash||''))}#entry">Sign in</a></div></div>`;
    return;
  }
  if(B08==='loadfail'){
    wrap.innerHTML=`${back('bookings.html#tab=quotes','Quotes')}<div class="state state--cat od-none" data-state="loadfail" role="alert">${DV.ui.emptyCat('offline',{size:'md'})}<h1>Couldn’t load quote chat—your records are safe</h1><p>Try loading again.</p><div class="state-act"><button type="button" class="btn btn--m btn--brand" id="q-reload-btn">Reload</button> <a class="btn btn--m btn--line" href="bookings.html#tab=quotes">Back to Quotes</a></div></div>`;
    $('#q-reload-btn')?.addEventListener('click',()=>{location.hash='#id=Q-530914'});
    return;
  }
  if(B08==='noaccess'||DEMO==='notfound'){
    wrap.innerHTML=`${back('bookings.html#tab=quotes','Quotes')}<div class="state od-none" data-state="notfound"><h1 tabindex="-1">You don’t have access to this request</h1><p>The link may be wrong, or it belongs to another account.</p><div class="state-act"><a class="btn btn--m btn--line" href="bookings.html#tab=quotes">Back to Quotes</a></div></div>`;
    return;
  }

  const rawId=H.get('id');
  const defaultId=B08==='deleted-trip'?'Q-704219':(B08==='withdrawn'?'Q-682105':(B08==='waiting'?'Q-616382':(B08==='closed'?'Q-651908':'Q-530914')));
  const id=rawId||defaultId;
  let qBase=D.quotes[id];
  if(!qBase){
    wrap.innerHTML=`${back('bookings.html#tab=quotes','Quotes')}<div class="state od-none" data-state="notfound"><h1 tabindex="-1">We can’t find this quote request</h1><p>The link may be wrong, or the request belongs to another account.</p><div class="state-act"><a class="btn btn--m btn--line" href="bookings.html#tab=quotes">Back to Quotes</a></div></div>`;
    return;
  }

  const q=JSON.parse(JSON.stringify(qBase));
  const cur=(q.sups&&q.sups[0])||'qilu';
  q.sups=[cur];
  q.msgs=q.msgs||{};
  q.msgs[cur]=q.msgs[cur]||[];
  q.quote=q.quote||{};

  /* 注入 B08 演示场景覆盖态 */
  const isOffline=B08==='offline';
  const transFail=B08==='trans-fail';
  let guardScenario=B08; // superseded / withdrawn / past-start / incomplete / overlap / changed / over7d / v2 / eur / dirty / msg-fail / expired-file
  if(B08==='dirty')q.tripDirty=true;
  if(B08==='closed'){q.closed=true;q.closeReason='Closed by you'}
  if(B08==='deleted-trip'){q.tripDeleted=true;q.tripHref=''}
  if(B08==='withdrawn'){
    const old=q.quote[cur]||{ver:'v1',name:q.trip,total:1180,currency:'USD',pax:2,dates:q.sum,incl:['Stays & private car'],excl:['Flights'],policy:[]};
    q.quote[cur]={...old,withdrawn:true,withdrawnAt:demoNow()};
  }
  if(B08==='over7d'&&q.quote[cur]){
    q.quote[cur].at=D.relBJ(-9,10,0);
  }
  if(B08==='past-start'&&q.quote[cur]){
    q.quote[cur].startIso=D.relBJ(-1,0,0);
    q.quote[cur].dates='Started yesterday · Beijing Time (UTC+8)';
  }
  if(B08==='incomplete'&&q.quote[cur]){
    q.quote[cur].incomplete=true;
    q.quote[cur].policy=[];
    q.quote[cur].excl=[];
  }
  if(B08==='eur'&&q.quote[cur]){
    q.quote[cur].currency='EUR';
    q.quote[cur].total=2480;
    q.quote[cur].approxUsd=2690;
  }
  if(B08==='v2'&&q.quote[cur]){
    const v1=JSON.parse(JSON.stringify(q.quote[cur]));
    q.prevQuotes=[{...v1,ver:'v1',superseded:true}];
    q.quote[cur]={...v1,ver:'v2',total:Math.max(100,v1.total-240),deltaText:`${usd(240)} less than previous`,at:D.relMin(-15),file:(v1.file||'Proposal-v1.pdf · 1.2 MB').replace(/v1/i,'v2')};
  }
  if(B08==='msg-fail'){
    q.msgs[cur].push({who:'me',at:demoNow(),text:'Could we keep the early Mount Tai cable car and switch Night 3 to a quieter courtyard stay?',failed:true});
  }
  if(B08==='expired-file'){
    q.msgs[cur].push({who:'me',at:D.relBJ(-95,11,30),text:'Attached our draft flight schedule for reference.',file:{name:'Flight_Draft_2026.pdf',size:'420 KB',expired:true}});
  }

  let accepted=DEMO==='accepted'||Boolean(q.confirmed)||Boolean(window.DVStore&&DVStore.get().acceptedQuotes[id]);
  const supObj=(q.supInfo&&q.supInfo[cur])||D.SUPS[cur]||{av:'SP',name:'Local supplier',base:''};
  const activeOffer=q.quote[cur]&&!q.quote[cur].withdrawn?q.quote[cur]:null;
  let rightTab='quote';
  let mobTab=activeOffer?'quote':'chat';
  let quoteSeen=mobTab==='quote';
  let chatSeen=mobTab==='chat';
  let showPrev=false;
  let remindCool=false;
  let helpSent=false;
  let helpDailyCount=0;
  let checkingPay=false;
  let draftText=H.get('prefill')?decodeURIComponent(H.get('prefill')):'';
  let chatFile=null; // { name, size, err, timeout }
  const showOrig={};
  const MSG_MAX=1000;
  const MSG_WARN=850;

  document.title=`DVGO · ${supObj.name} · ${id}`;

  function fmtQuotePrice(p){
    if(!p)return '';
    if(p.currency&&p.currency!=='USD')return `${p.currency} ${p.total.toLocaleString('en-US')}`;
    return usd(p.total);
  }
  function isPastStart(p){
    if(!p||!p.startIso)return false;
    return Date.now()>=new Date(p.startIso).getTime();
  }
  function isMissingTerms(p){
    if(!p)return false;
    return Boolean(p.incomplete||!p.name||!(p.total>0)||!p.dates||!(p.incl&&p.incl.length)||!(p.excl&&p.excl.length)||!(p.policy&&p.policy.length));
  }
  function overDaysCount(p){
    if(!p||!p.at)return 0;
    const diff=Math.floor((Date.now()-new Date(p.at).getTime())/86400e3);
    return diff>=7?diff:0;
  }
  function statusTagInfo(){
    if(q.closed)return {text:'Closed',cls:'dv-tag qs-tag--muted'};
    if(accepted)return {text:'Confirmed',cls:'dv-tag qs-tag--ok'};
    const offer=q.quote[cur];
    if(offer&&offer.withdrawn)return {text:'Withdrawn',cls:'dv-tag qs-tag--warn'};
    if(offer&&isMissingTerms(offer))return {text:'Details needed',cls:'dv-tag qs-tag--bad'};
    if(offer&&isPastStart(offer))return {text:'Start date passed',cls:'dv-tag qs-tag--warn'};
    if(offer)return {text:'Quoted',cls:'dv-tag'};
    return {text:'Awaiting quote',cls:'dv-tag qs-tag--muted'};
  }

  function openSupplierInfoModal(opener){
    const s=D.SUPS[cur]||supObj;
    DV.openLayer({
      kind:'modal',label:s.name,opener,
      html:`${DV.X}
        <h3>${esc(s.name)}</h3>
        <p class="sub">${esc(s.base||'Verified local supplier')}</p>
        <div class="b08-sum-box" style="margin-top:16px">
          <div class="b08-sum-row"><span>Verification</span><strong>DVGO verified licence</strong></div>
          ${s.license?`<div class="b08-sum-row"><span>Licence</span><strong class="num">${esc(s.license)}</strong></div>`:''}
          ${s.years?`<div class="b08-sum-row"><span>Experience</span><strong class="num">${s.years} years</strong></div>`:''}
          ${s.specialty?`<div class="b08-sum-row"><span>Specialty</span><span>${esc(s.specialty)}</span></div>`:''}
        </div>
        <div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Close</button></div>`
    });
  }

  function openPlatformHelpModal(opener){
    if(helpSent||helpDailyCount>=3)return;
    const defEmail=(u&&u.email)||'';
    const el=DV.openLayer({
      kind:'modal',label:'Request platform help',opener,
      html:`${DV.X}
        <h3>Request platform help</h3>
        <p class="sub">Ref. ${esc(id)} · replies by email within 1 business day.</p>
        <div class="field">
          <label for="qs-help-email">Contact email</label>
          <input class="input" id="qs-help-email" type="email" value="${esc(defEmail)}" placeholder="you@example.com" data-focus>
        </div>
        <div class="field">
          <label for="qs-help-note">Details (optional)</label>
          <textarea class="input ta" id="qs-help-note" rows="3" placeholder="Share timing or urgency"></textarea>
          <span class="sub num" id="qs-help-cnt">0 / 500</span>
        </div>
        <p class="field-err" id="qs-help-err" role="alert" hidden>${ic('i-alert')}<span></span></p>
        <div class="layer-foot">
          <button type="button" class="btn btn--m btn--line" data-close>Cancel</button>
          <button type="button" class="btn btn--m btn--brand" id="qs-help-go">Send request</button>
        </div>`
    });
    const emIn=$('#qs-help-email',el),ntIn=$('#qs-help-note',el),cnt=$('#qs-help-cnt',el),err=$('#qs-help-err',el),go=$('#qs-help-go',el);
    ntIn.oninput=()=>{
      const len=ntIn.value.length;
      cnt.textContent=`${len} / 500`;
      cnt.classList.toggle('is-over',len>500);
      ntIn.classList.toggle('is-err',len>500);
      go.disabled=len>500;
      err.hidden=true;
    };
    emIn.oninput=()=>{err.hidden=true};
    go.onclick=()=>{
      const em=emIn.value.trim();
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)){
        err.hidden=false;$('span',err).textContent='Enter a valid email address.';emIn.focus();return;
      }
      if(ntIn.value.length>500){
        err.hidden=false;$('span',err).textContent='Keep notes within 500 characters.';return;
      }
      go.disabled=true;go.classList.add('is-loading');go.innerHTML='<i class="spin"></i>Sending…';
      setTimeout(()=>{
        helpSent=true;helpDailyCount++;
        DV.closeLayer();
        render();
        toast('Received—we’ll email you within 1 business day');
      },420);
    };
  }

  function openCloseConfirmModal(opener){
    const el=DV.openLayer({
      kind:'modal',label:'Close this request',opener,
      html:`${DV.X}
        <h3>Close this request?</h3>
        <p class="sub">Chat stays read-only and frees a request slot.</p>
        <div class="layer-foot">
          <button type="button" class="btn btn--m btn--line" data-close>Keep open</button>
          <button type="button" class="btn btn--m btn--danger" id="qs-close-ok">Close request</button>
        </div>`
    });
    $('#qs-close-ok',el).onclick=()=>{
      q.closed=true;q.closeReason='Closed by you';
      const sysM={who:'sys',at:demoNow(),text:'You closed this request'};
      q.msgs[cur].push(sysM);
      if(window.DVStore){
        DVStore.patchQuote(id,{closed:true,closeReason:'Closed by you',updatedAt:demoNow()});
        DVStore.addQuoteMsg(id,cur,sysM);
      }
      DV.closeLayer();
      render();
      toast('Request closed');
    };
  }

  function openContactAnother(opener){
    if(!window.DVB08QuoteFlow||q.packageType==='route')return;
    const ask=q.ask||[];
    const findAsk=re=>{const row=ask.find(([k])=>re.test(String(k||'')));return row?String(row[1]||''):''};
    const paxRaw=findAsk(/traveller|people|guest|人数|出行人/i)||q.sum||'';
    const adM=paxRaw.match(/(\d+)\s*(?:adult|成人)/i);
    const chM=paxRaw.match(/(\d+)\s*(?:child|儿童)/i);
    const totM=paxRaw.match(/(\d+)/);
    const offerPax=q.quote[cur]&&q.quote[cur].pax;
    const adults=adM?Math.max(1,+adM[1]):(offerPax?Math.max(1,+offerPax):(totM?Math.max(1,+totM[1]):2));
    const children=chM?Math.max(0,+chM[1]):0;
    const origNote=findAsk(/^notes?|补充|备注/i);
    const origWhen=findAsk(/length|date|日期/i)||q.sum.split(' · ')[0]||'';
    if(q.packageType==='brief'){
      DVB08QuoteFlow.openBriefDrawer({
        dest:q.dest||'',whenText:origWhen,
        adults,children,note:origNote,showNote:Boolean(origNote),
        excludeSupIds:[cur],opener
      });
    }else{
      DVB08QuoteFlow.openQuoteDrawer('',{
        packageType:'full',excludeSupIds:[cur],
        note:origNote,showNote:Boolean(origNote),
        customSnap:{
          title:q.trip,dest:q.dest||'',place:q.dest||'',
          dates:(q.sentSnap&&q.sentSnap.dates)||q.sum.split(' · ')[0]||'',
          pax:adults+children,adults,children,
          dayCount:(q.sentSnap&&q.sentSnap.dayCount)||4,
          img:q.img||'hero.jpg',
          tripId:q.tripDeleted?'':(q.tripId||''),
          stopNames:[]
        },
        opener
      });
    }
  }

  function sendSyncItineraryCard(opener){
    const el=DV.openLayer({
      kind:'modal',label:'Send latest itinerary',opener,
      html:`${DV.X}
        <h3>Send your latest itinerary summary to ${esc(supObj.name)}?</h3>
        <p class="sub">Sends one summary card to your quote chat.</p>
        <div class="layer-foot">
          <button type="button" class="btn btn--m btn--line" data-close>Cancel</button>
          <button type="button" class="btn btn--m btn--brand" id="qs-sync-send">Send latest itinerary</button>
        </div>`
    });
    $('#qs-sync-send',el).onclick=()=>{
      const msg={
        who:'me',at:demoNow(),
        syncCard:{
          title:'Updated itinerary',
          dates:'Apr 18–24 · 7 days',
          pax:'4 travellers (2 rooms)',
          summary:'Updated dates and added Qufu lantern workshop'
        },
        text:'Updated itinerary: Apr 18–24 · 7 days · 4 travellers'
      };
      q.msgs[cur].push(msg);
      q.tripDirty=false;
      if(guardScenario==='changed')guardScenario='';
      if(window.DVStore){
        DVStore.addQuoteMsg(id,cur,msg);
        DVStore.patchQuote(id,{tripDirty:false,updatedAt:demoNow()});
      }
      DV.closeLayer();
      render();
      const th=$('#thread');if(th&&th.lastElementChild)th.lastElementChild.scrollIntoView({block:'end'});
      toast('Latest itinerary sent');
    };
  }

  function openMoreMenu(btn){
    const canBackTrip=q.packageType!=='brief';
    const canSwitchSup=q.packageType!=='route';
    const itemsHtml=[
      canBackTrip?(q.tripDeleted
        ?`<button type="button" class="menu-item" role="menuitem" disabled>${ic('i-pencil','ic-18')}<span>Back to itinerary · Original trip deleted</span></button>`
        :`<a class="menu-item" role="menuitem" href="${esc(q.tripHref||'trip.html')}">${ic('i-pencil','ic-18')}<span>Back to itinerary</span></a>`):'',
      canSwitchSup?`<button type="button" class="menu-item" role="menuitem" data-mact="other">${ic('i-send','ic-18')}<span>Contact another supplier</span></button>`:'',
      (!q.closed&&!accepted)?`<button type="button" class="menu-item menu-item--danger" role="menuitem" data-mact="close">${ic('i-x','ic-18')}<span>Close this request</span></button>`:''
    ].filter(Boolean).join('');
    const el=DV.openLayer({kind:'pop',cls:'layer--menu',label:'More options',anchor:btn,align:'right',html:itemsHtml});
    $('[data-mact="other"]',el)?.addEventListener('click',()=>{DV.closeLayer(true);openContactAnother(btn)});
    $('[data-mact="close"]',el)?.addEventListener('click',()=>{DV.closeLayer(true);openCloseConfirmModal(btn)});
  }

  function briefCard(){
    return `<section class="qs-brief" aria-labelledby="a-h"><h2 id="a-h">Original request</h2><div class="fields">${(q.ask||[]).map(([k,v])=>`<div class="field"><span class="field-name">${esc(k)}</span><span class="field-val">${esc(v)}</span></div>`).join('')}</div></section>`;
  }

  function renderQuotePane(){
    if(q.closed){
      const canSwitch=q.packageType!=='route';
      return `<article class="qs-closed-card"><p class="eyebrow qs-card-tag">${DV.ui.tag({text:'Closed',cls:'dv-tag qs-tag--muted'})}</p><h3>This request is closed</h3><p class="sub">${canSwitch?'Messages remain read-only. Contact another supplier to start a new quote.':'Messages remain read-only.'}</p>${canSwitch?'<button type="button" class="btn btn--m btn--brand-soft" data-contact-other>Contact another supplier</button>':''}</article>${briefCard()}`;
    }
    const p=q.quote[cur];
    if(p&&p.withdrawn){
      return `<div class="qs-alert-box" role="status"><div class="qs-alert-box-l">${ic('i-alert','ic-18')}<div><strong>Quote withdrawn</strong><p class="sub">The supplier withdrew this quote. Message them in chat for an updated version.</p></div></div></div>${briefCard()}`;
    }
    if(!p){
      return `<div class="qwait">${DV.ui.emptyCat('quote',{size:'sm'})}<div class="qwait-copy"><strong>Sent to ${esc(supObj.name)} · usually replies in 1–2 business days</strong>${helpSent?'<span class="sub">Platform help requested</span>':'<button type="button" class="u" data-plat-help>Request platform help</button>'}</div></div>${briefCard()}`;
    }

    const past=isPastStart(p);
    const missing=isMissingTerms(p);
    const dispPrice=fmtQuotePrice(p);
    const isCrossCur=Boolean(p.currency&&p.currency!=='USD');
    const [fileName,fileSize='']=(p.file||'').split(' · ');
    const prevs=q.prevQuotes||[];

    const topAlert=past
      ?`<div class="qs-alert-box is-bad" role="alert"><div class="qs-alert-box-l">${ic('i-alert','ic-18')}<span>Service start date (00:00 Beijing Time, UTC+8) has passed. Ask the supplier in chat to update dates.</span></div></div>`
      :(missing
        ?`<div class="qs-alert-box is-bad" role="alert"><div class="qs-alert-box-l">${ic('i-alert','ic-18')}<span>Required quote details are missing. Once updated, you can checkout</span></div><button type="button" class="btn btn--s btn--brand-soft" id="qs-remind-btn"${remindCool?' disabled':''}>${remindCool?'Reminder sent · wait 60m':'Remind supplier'}</button></div>`
        :'');

    return `${topAlert}<article class="qq" id="quote" aria-labelledby="qq-h" tabindex="-1">
      <div class="qq-top">
        <div>
          <p class="eyebrow qs-card-tag">${DV.ui.tag(statusTagInfo())}</p>
          <h3 id="qq-h">${esc(p.name)}</h3>
        </div>
        <div class="qq-price">
          <b>${DV.ui.price(dispPrice,{tier:'hero'})}</b>
          ${isCrossCur&&p.approxUsd?`<span class="sub num">Approx. ${usd(p.approxUsd)}</span>`:''}
          ${isCrossCur?`<span class="qs-fx-note num">Charged in ${esc(dispPrice)}; card issuer rate applies</span>`:''}
        </div>
      </div>
      ${p.deltaText?`<div class="qs-diff-bar">${ic('i-check','ic-16')}<span>${esc(p.deltaText)}</span></div>`:''}
      <div class="qs-meta-pair">
        <div><span>Service dates (UTC+8)</span><strong class="num">${esc(p.dates||'To confirm')}</strong></div>
        <div><span>Travellers</span><strong class="num">${p.pax===1?'1 traveller':`${p.pax} travellers`}</strong></div>
      </div>
      <div class="qq-cols">
        <div>
          <h4>Included</h4>
          ${(p.incl&&p.incl.length)?`<ul class="ticks">${p.incl.map(x=>`<li>${ic('i-check','ic-16')}<span>${esc(x)}</span></li>`).join('')}</ul>`:'<p class="sub">Details needed</p>'}
        </div>
        <div>
          <h4>Not included</h4>
          ${(p.excl&&p.excl.length)?`<ul class="dots">${p.excl.map(x=>`<li><span>${esc(x)}</span></li>`).join('')}</ul>`:'<p class="sub">Details needed</p>'}
          <h4 class="qq-pol-h">Cancellation &amp; refund policy</h4>
          ${(p.policy&&p.policy.length)?`<ul class="dots">${p.policy.map(x=>`<li><span>${esc(D.pol(x))}</span></li>`).join('')}</ul>`:'<p class="sub">Details needed</p>'}
          ${p.receipt?`<p class="qs-receipt-note">${esc(p.receipt)}</p>`:''}
        </div>
      </div>
      ${fileName?`<div class="qq-file-bar"><div class="qq-file-info">${ic('i-file','ic-18')}<strong>${esc(fileName)}</strong>${fileSize?`<span class="sub num">${esc(fileSize)}</span>`:''}</div><div class="qq-file-acts"><button type="button" class="btn btn--s btn--line" data-pdf>Preview</button><button type="button" class="btn btn--s btn--line" data-pdf-dl>Download</button></div></div>`:''}
    </article>
    ${prevs.length?`<div class="qs-prev-wrap"><button type="button" class="qs-prev-toggle" id="qs-prev-btn" aria-expanded="${showPrev}"><span>Previous quotes (${prevs.length})</span>${ic('i-down','ic-16')}</button>${showPrev?`<div class="qs-prev-list">${prevs.map(old=>`<div class="qs-old-quote"><div><strong class="num">${esc(old.name)} · ${esc(fmtQuotePrice(old))}</strong><p class="sub">${esc(old.dates)}</p></div>${DV.ui.tag({text:'Superseded',cls:'dv-tag qs-tag--muted'})}</div>`).join('')}</div>`:''}</div>`:''}`;
  }

  function renderThread(){
    const ms=q.msgs[cur]||[];
    const isZhUI=window.DVLang&&(DVLang.lang==='zh'||DVLang.lang==='zh-Hant');
    let newShown=false;
    return `<ol class="thread" id="thread" aria-label="Messages with ${esc(supObj.name)}">${ms.map((m,idx)=>{
      const div=m.fresh&&!newShown?(newShown=true,'<li class="m-new" aria-hidden="true"><span>New</span></li>'):'';
      if(m.who==='sys')return div+`<li class="m-sys">${m.quote?ic('i-file','ic-16'):''}<span>${esc(D.clock(m.at))} · ${esc(m.text)}</span></li>`;
      if(m.syncCard){
        return div+`<li class="m m--me"><div><div class="qs-sync-card"><div class="qs-sync-card-h">${ic('i-route','ic-16')}<span>${esc(m.syncCard.title)}</span></div><span class="qs-sync-card-sub num">${esc(m.syncCard.dates)} · ${esc(m.syncCard.pax)}</span><span class="qs-sync-card-sub">${esc(m.syncCard.summary)}</span></div><span class="m-t num">${esc(D.clock(m.at))}</span></div></li>`;
      }
      const sameLang=isZhUI&&m.origLang==='Chinese';
      const isCross=m.who==='sup'&&Boolean(m.orig)&&!sameLang;
      const forceOrig=isCross&&transFail;
      const showingOrig=forceOrig||(isCross&&Boolean(showOrig[idx]));
      const bodyTxt=sameLang?m.orig:(showingOrig?m.orig:m.text);
      const fileHtml=m.file
        ?(m.file.expired
          ?`<div class="qs-msg-file is-expired">${ic('i-file','ic-16')}<span>${esc(m.file.name)} · File expired</span></div>`
          :`<div class="qs-msg-file">${ic('i-file','ic-16')}<span>${esc(m.file.name)}</span><span class="sub num">${esc(m.file.size)}</span></div>`)
        :'';
      let metaHtml=`<span class="m-t num">${esc(D.clock(m.at))}</span>`;
      if(m.failed){
        metaHtml=`<span class="m-meta is-err"><span>Not sent</span>·<button type="button" class="u" data-resend="${idx}">Resend</button>·<button type="button" class="u" data-delmsg="${idx}">Delete</button></span>`;
      }else if(forceOrig){
        metaHtml=`<span class="m-meta num">${esc(D.clock(m.at))} · Translation unavailable</span>`;
      }else if(isCross){
        metaHtml=`<span class="m-meta num">${esc(D.clock(m.at))} · ${showingOrig?'Original':'Translated'} · <button type="button" class="u" data-orig-idx="${idx}">${showingOrig?'View translation':'View original'}</button></span>`;
      }
      return div+`<li class="m m--${m.who}">${m.who==='sup'?`<span class="sup-av sup-av--s" translate="no" aria-hidden="true">${esc(supObj.av)}</span>`:''}<div><div class="m-b${showingOrig?' is-orig':''}"${showingOrig?' translate="no" lang="zh-CN"':''}><span class="vh">${m.who==='me'?'You':esc(supObj.name)}: </span>${esc(bodyTxt)}${fileHtml}</div>${metaHtml}</div></li>`;
    }).join('')}</ol>`;
  }

  /* 结账前 4 道防误付防线 */
  function runPreCheckoutGuards(opener){
    const p=q.quote[cur];
    if(!p||p.withdrawn||q.closed||checkingPay)return;
    checkingPay=true;
    render();
    setTimeout(()=>{
      checkingPay=false;
      // 防线 1：报价已更新作废 / 撤回 / 停用 / 过服务日 / 缺条款
      if(guardScenario==='superseded'){
        render();
        const el=DV.openLayer({
          kind:'modal',label:'Newer quote available',opener,
          html:`${DV.X}<h3>Newer quote available</h3><p class="sub">The supplier sent an updated quote. Review the latest version first.</p><div class="layer-foot"><button type="button" class="btn btn--m btn--brand" id="g1-refresh">Refresh quote</button></div>`
        });
        $('#g1-refresh',el).onclick=()=>{
          const v1=JSON.parse(JSON.stringify(p));
          q.prevQuotes=[{...v1,ver:'v1',superseded:true}];
          q.quote[cur]={...v1,ver:'v2',total:Math.max(100,v1.total-180),deltaText:`${usd(180)} less than previous`,at:demoNow()};
          guardScenario='';
          DV.closeLayer();render();toast('Refreshed to latest quote');
        };
        return;
      }
      if(guardScenario==='sup-disabled'){
        render();
        const el=DV.openLayer({
          kind:'modal',label:'Supplier unavailable',opener,
          html:`${DV.X}<h3>Supplier unavailable</h3><p class="sub">This supplier is currently unavailable. Contact another verified supplier.</p><div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Close</button><button type="button" class="btn btn--m btn--brand" id="g1-other">Contact another supplier</button></div>`
        });
        $('#g1-other',el).onclick=()=>{DV.closeLayer();openContactAnother(opener)};
        return;
      }
      if(isPastStart(p)||isMissingTerms(p)){render();return}

      // 防线 2：同晚已付或 30 分钟待付重叠硬拦
      if(guardScenario==='overlap'){
        render();
        const el=DV.openLayer({
          kind:'modal',label:'Overlapping booking found',opener,
          html:`${DV.X}
            <h3>Overlapping booking found</h3>
            <p class="sub">Adjust this quote in chat to avoid double booking.</p>
            <div class="qs-conflict-box">
              <div><strong>Kiln Lane Guesthouse · 1 night</strong><p class="sub num">B-204517 · Awaiting confirmation</p></div>
              <a class="u" href="order.html#id=B-204517" target="_blank" rel="noopener">View booking</a>
            </div>
            <div class="layer-foot">
              <button type="button" class="btn btn--m btn--line" data-close>Close</button>
              <button type="button" class="btn btn--m btn--brand" id="g2-chat">Adjust in chat</button>
            </div>`
        });
        $('#g2-chat',el).onclick=()=>{DV.closeLayer();focusChatComposer()};
        return;
      }

      // 防线 3：日期或人数变动 1 次极简两列对照窗（仅比对日期与人数 2 项）
      if((guardScenario==='changed'||q.tripDirty)&&!q.tripDeleted&&(q.packageType||'full')==='full'){
        render();
        const el=DV.openLayer({
          kind:'modal',label:'Your trip dates or group size changed',opener,
          html:`${DV.X}
            <h3>Your trip dates or group size changed</h3>
            <div class="qs-cmp-grid">
              <div class="qs-cmp-col">
                <h4>Quoted for</h4>
                <p class="num">${esc(p.dates)}</p>
                <p class="num">${p.pax} travellers</p>
              </div>
              <div class="qs-cmp-col">
                <h4>Latest trip</h4>
                <p class="num">Apr 18–24 · 7 days</p>
                <p class="num">${p.pax+1} travellers</p>
              </div>
            </div>
            <p class="qs-cmp-note">Locks original quote; your draft stays unchanged.</p>
            <div class="layer-foot">
              <button type="button" class="btn btn--m btn--line" id="g3-orig">Use original quote</button>
              <button type="button" class="btn btn--m btn--brand" id="g3-update">Send update for new quote</button>
            </div>`
        });
        $('#g3-orig',el).onclick=()=>{
          DV.closeLayer();
          proceedToCheckout();
        };
        $('#g3-update',el).onclick=()=>{
          DV.closeLayer();
          sendSyncItineraryCard(opener);
        };
        return;
      }

      render();
      proceedToCheckout();
    },320);
  }

  function proceedToCheckout(){
    accepted=true;
    if(window.DVStore)DVStore.acceptQuote(id);
    const oidQ=id==='Q-530914'?'&oid=B-205002':'';
    location.href=`checkout.html#kind=quote&id=${encodeURIComponent(id)}${oidQ}`;
  }

  function focusChatComposer(){
    if(innerWidth<1180&&mobTab!=='chat'){
      mobTab='chat';
      render();
    }
    const ta=$('#msg');
    if(ta){ta.focus();ta.scrollIntoView({block:'nearest'})}
  }

  function render(focus){
    const p=q.closed?null:q.quote[cur];
    const validOffer=Boolean(p&&!p.withdrawn);
    const missing=isMissingTerms(p);
    const past=isPastStart(p);
    const overDays=validOffer&&!past&&!missing?overDaysCount(p):0;
    const showSyncStrip=Boolean(q.tripDirty&&!q.closed&&!q.tripDeleted&&!accepted);
    const showDock=validOffer&&rightTab==='quote'&&!missing;
    const draftLen=draftText.length;
    const draftOver=draftLen>MSG_MAX;
    const fileBlocking=Boolean(chatFile&&(chatFile.err||chatFile.timeout));
    const sendDisabled=isOffline||q.closed||draftOver||fileBlocking||(!draftText.trim()&&!chatFile);
    const hasUnreadChat=!chatSeen&&mobTab!=='chat'&&q.msgs[cur].some(m=>m.fresh);
    const hasUnreadQuote=validOffer&&!quoteSeen&&mobTab==='chat';

    wrap.innerHTML=`<div class="qs-work" id="sup-panel">
      <header class="qs-bar">
        <div class="qs-bar-l">
          <a class="iconbtn" href="bookings.html#tab=quotes" aria-label="Quotes">${ic('i-back','ic-18')}</a>
          <button type="button" class="qs-sup-btn" id="qs-sup-open"><span class="qs-sup-name">${esc(supObj.name)}</span>${ic('i-verified','ic-16')}</button>
          <button type="button" class="qs-ref-btn num" id="qs-copy-ref" aria-label="Copy reference ${esc(id)}"><span>${esc(id)}</span>${ic('i-copy','ic-16')}</button>
          ${DV.ui.tag(statusTagInfo())}
        </div>
        <div class="qs-bar-r">
          <button type="button" class="iconbtn" id="q-more" aria-label="More options" aria-haspopup="menu" aria-expanded="false">${ic('i-more','ic-18')}</button>
        </div>
      </header>
      <div class="qs-mobbar" role="tablist" aria-label="View">
        ${validOffer
          ?`<button type="button" class="tab${mobTab==='quote'?' is-on':''}" role="tab" aria-selected="${mobTab==='quote'}" data-mobtab="quote">Quote${hasUnreadQuote?'<i class="qs-mob-dot" aria-hidden="true"></i>':''}</button>
            <button type="button" class="tab${mobTab==='chat'?' is-on':''}" role="tab" aria-selected="${mobTab==='chat'}" data-mobtab="chat">Chat${hasUnreadChat?'<i class="qs-mob-dot" aria-hidden="true"></i>':''}</button>
            <button type="button" class="tab${mobTab==='brief'?' is-on':''}" role="tab" aria-selected="${mobTab==='brief'}" data-mobtab="brief">Original request</button>`
          :`<button type="button" class="tab${mobTab!=='chat'?' is-on':''}" role="tab" aria-selected="${mobTab!=='chat'}" data-mobtab="quote">Original request</button>
            <button type="button" class="tab${mobTab==='chat'?' is-on':''}" role="tab" aria-selected="${mobTab==='chat'}" data-mobtab="chat">Chat${hasUnreadChat?'<i class="qs-mob-dot" aria-hidden="true"></i>':''}</button>`}
      </div>
      <div class="qs-split" data-mob="${mobTab}">
        <section class="qs-left" aria-label="Messages">
          ${isOffline?`<div class="qs-offline" role="status">${ic('i-alert','ic-16')}<span>You’re offline. Messages are read-only.</span></div>`:''}
          <div class="qs-tscroll"><h2 class="vh">Messages</h2>${renderThread()}</div>
          <div class="qs-comp">
            ${q.closed?`<div class="qs-closed-foot">This request is closed · read-only</div>`:`
              ${chatFile?`<div class="qs-comp-att"><span class="b08-file-chip${chatFile.err||chatFile.timeout?' is-err':''}">${ic(chatFile.err||chatFile.timeout?'i-alert':'i-file','ic-16')}<span>${esc(chatFile.name)}${chatFile.timeout?' · Upload timed out':(chatFile.err?' · '+chatFile.size:'')}</span>${chatFile.timeout?'<button type="button" class="u" id="qs-f-retry">Retry</button>':''}<button type="button" class="u" id="qs-f-del">Remove</button></span></div>`:''}
              <form class="composer qcomp" id="qcomp">
                <input type="file" id="qs-file-in" hidden accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png">
                <button type="button" class="tool" id="qs-file-btn" aria-label="Attach file"${isOffline?' disabled':''}>${ic('i-plus','ic-18')}</button>
                <label class="vh" for="msg">Message ${esc(supObj.name)}</label>
                <textarea id="msg" rows="1" placeholder="Message ${esc(supObj.name)}"${isOffline?' disabled':''}>${esc(draftText)}</textarea>
                <button type="submit" class="send" aria-label="Send"${sendDisabled?' disabled':''}>${ic('i-up')}</button>
              </form>
              <div class="qs-comp-meta">
                <span>${draftLen>=MSG_WARN?`<span class="qs-comp-cnt num${draftOver?' is-over':''}" id="qs-msg-cnt">${draftLen.toLocaleString('en-US')} / 1,000</span>`:''}</span>
              </div>
              <p class="qs-safe">Keep messages and payments on DVGO for full protection—never pay off-platform</p>
            `}
          </div>
        </section>
        <section class="qs-right" aria-label="Quote details">
          ${validOffer?`<div class="qs-rtabs">
            <div class="qs-rtab-list" role="tablist" aria-label="Details">
              <button type="button" class="tab${rightTab==='quote'?' is-on':''}" role="tab" aria-selected="${rightTab==='quote'}" data-rtab="quote">Quote</button>
              <button type="button" class="tab${rightTab==='brief'?' is-on':''}" role="tab" aria-selected="${rightTab==='brief'}" data-rtab="brief">Original request</button>
            </div>
          </div>`:''}
          ${showSyncStrip?`<div class="qs-sync-bar" role="status"><div class="qs-sync-bar-l">${ic('i-info','ic-16')}<span>Trip updated—send latest summary to ${esc(supObj.name)}</span></div><button type="button" class="btn btn--s btn--brand-soft" id="qs-sync-strip-btn"${isOffline?' disabled':''}>Send latest itinerary</button></div>`:''}
          <div class="qs-rscroll"><div class="qs-rinner">${(validOffer&&rightTab==='brief')?briefCard():renderQuotePane()}</div></div>
          ${showDock?`<footer class="qs-rdock">
            ${overDays>0?`<div class="qs-over7-note" role="status">${ic('i-info','ic-16')}<span>Sent over ${overDays} days ago — confirm latest price and availability in chat first.</span></div>`:''}
            <div class="qs-rdock-row">
              <div class="qs-rdock-p"><b>${DV.ui.price(fmtQuotePrice(p),{tier:'bar'})}</b><span class="sub">Pay only after you confirm on the next page</span></div>
              <div class="qs-rdock-acts">
                <button type="button" class="btn btn--m btn--line" data-msg-adjust>Message to adjust</button>
                ${accepted
                  ?`<button type="button" class="btn btn--m btn--brand" data-checkout>Continue to checkout</button>`
                  :`<button type="button" class="btn btn--m btn--brand${checkingPay?' is-loading':''}" data-accept${past||checkingPay?' disabled':''}>${checkingPay?'<i class="spin"></i>Checking…':'Accept & checkout'}</button>`}
              </div>
            </div>
          </footer>`:''}
        </section>
      </div>
    </div>`;

    // Bind header & tabs
    $('#qs-sup-open',wrap)?.addEventListener('click',e=>openSupplierInfoModal(e.currentTarget));
    $('#qs-copy-ref',wrap)?.addEventListener('click',()=>{
      try{navigator.clipboard&&navigator.clipboard.writeText(id)}catch(_){}
      toast('Copied');
    });
    $('#q-more',wrap)?.addEventListener('click',e=>openMoreMenu(e.currentTarget));
    $$('[data-rtab]',wrap).forEach(b=>b.onclick=()=>{
      rightTab=b.dataset.rtab;
      if(rightTab==='quote')quoteSeen=true;
      render();
    });
    $$('[data-mobtab]',wrap).forEach(b=>b.onclick=()=>{
      const next=b.dataset.mobtab;
      mobTab=next;
      if(next==='quote'){rightTab='quote';quoteSeen=true}
      else if(next==='brief'){rightTab='brief'}
      else if(next==='chat'){chatSeen=true;(q.msgs[cur]||[]).forEach(m=>{if(m.fresh)m.fresh=0})}
      render();
    });
    $('#qs-sync-strip-btn',wrap)?.addEventListener('click',e=>sendSyncItineraryCard(e.currentTarget));
    $('#qs-prev-btn',wrap)?.addEventListener('click',()=>{showPrev=!showPrev;render()});
    $('#qs-remind-btn',wrap)?.addEventListener('click',()=>{remindCool=true;render();toast('Reminder sent')});

    // Bind composer
    const ta=$('#msg',wrap),sendBtn=$('#qcomp .send',wrap);
    if(ta&&sendBtn){
      const grow=()=>{
        ta.style.height='auto';
        ta.style.height=Math.min(ta.scrollHeight,120)+'px';
        draftText=ta.value;
        const len=draftText.length;
        const over=len>MSG_MAX;
        const meta=$('.qs-comp-meta',wrap);
        if(meta){
          meta.innerHTML=len>=MSG_WARN?`<span class="qs-comp-cnt num${over?' is-over':''}" id="qs-msg-cnt">${len.toLocaleString('en-US')} / 1,000</span>`:'';
        }
        sendBtn.disabled=isOffline||over||Boolean(chatFile&&(chatFile.err||chatFile.timeout))||(!draftText.trim()&&!chatFile);
      };
      ta.addEventListener('input',grow);
      ta.addEventListener('keydown',e=>{
        if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){
          e.preventDefault();
          $('#qcomp',wrap)?.requestSubmit();
        }
      });
      grow();
      $('#qs-file-btn',wrap)?.addEventListener('click',()=>{
        if(chatFile&&!chatFile.err&&!chatFile.timeout){toast('Up to 1 file per message—remove the current one first',{info:true});return}
        $('#qs-file-in',wrap)?.click();
      });
      $('#qs-file-in',wrap)?.addEventListener('change',e=>{
        const f=e.target.files&&e.target.files[0];if(!f)return;
        const bad=!/\.(pdf|docx|xlsx|jpe?g|png)$/i.test(f.name)||f.size>10*1024*1024;
        chatFile={name:f.name,size:bad?'Unsupported or >10 MB':`${Math.max(1,Math.round(f.size/1024))} KB`,err:bad,timeout:false};
        render();
      });
      $('#qs-f-del',wrap)?.addEventListener('click',()=>{chatFile=null;render()});
      $('#qs-f-retry',wrap)?.addEventListener('click',()=>{if(chatFile){chatFile.timeout=false;chatFile.err=false;render();toast('File uploaded')}});
      $('#qcomp',wrap).onsubmit=e=>{
        e.preventDefault();
        const v=ta.value.trim();
        if(isOffline||ta.value.length>MSG_MAX||(!v&&!chatFile)||(chatFile&&(chatFile.err||chatFile.timeout)))return;
        const myMsg={who:'me',at:demoNow(),text:v||(chatFile?`Attached ${chatFile.name}`:''),file:chatFile?{name:chatFile.name,size:chatFile.size}:null};
        q.msgs[cur].push(myMsg);
        if(window.DVStore)DVStore.addQuoteMsg(id,cur,myMsg);
        draftText='';chatFile=null;
        render();
        $('#msg',wrap)?.focus();
        const th=$('#thread');if(th&&th.lastElementChild)th.lastElementChild.scrollIntoView({block:'end'});
        // 发送消息保持有效报价可结账态不断路，2 秒后模拟服务商回复
        setTimeout(()=>{
          const low=v.toLowerCase();
          const enRep=/price|discount|budget|cheaper|价格|便宜|预算/.test(low)
            ?'We can adjust the room tier while keeping the same private car and guide. I’ll send an updated quote shortly.'
            :'Got it — noted on your plan. Let us know if you’d like an updated quote or are ready to book.';
          const zhRep=/price|discount|budget|cheaper|价格|便宜|预算/.test(low)
            ?'我们可以保留专车与导游、把房型调轻一档，核好后给你发新版报价。'
            :'收到，已记录在方案里。如需微调重报或直接预订随时告诉我。';
          const supMsg={who:'sup',at:demoNow(),text:enRep,orig:zhRep,origLang:'Chinese',fresh:1};
          q.msgs[cur].push(supMsg);
          if(window.DVStore)DVStore.addQuoteMsg(id,cur,supMsg);
          if($('#thread')){
            const thBox=$('.qs-tscroll');
            const y=thBox?thBox.scrollTop:0;
            $('#thread').outerHTML=renderThread();
            const l=$('#thread').lastElementChild;
            if(l)l.scrollIntoView({block:'nearest'});
            else if(thBox)thBox.scrollTop=y;
          }
        },1800);
      };
    }

    if(focus)$(focus)?.focus({preventScroll:true});
    if(window.DVInbox)DVInbox.seen(`${id}:${cur}`);
  }

  wrap.addEventListener('click',e=>{
    const t=e.target.closest('button');if(!t)return;
    if(t.hasAttribute('data-pdf-dl')){
      const p=q.quote[cur];const fname=(p&&p.file?p.file.split(' · ')[0]:'proposal.pdf');
      toast(`Downloading ${fname}`);
    }else if(t.hasAttribute('data-pdf')){
      const p=q.quote[cur];
      DV.openDocModal({
        title:p?p.name:q.trip,subtitle:`${supObj.name} · ${id}`,code:id,rows:q.ask||[],
        sections:p?[{h:'Included',items:p.incl||[]},{h:'Not included',items:p.excl||[]}]:[],
        priceLines:p?[[`${p.name} · ${p.pax} travellers`,fmtQuotePrice(p)]]:[],
        total:p?fmtQuotePrice(p):'',policy:p?(p.policy||[]).map(D.pol):[],opener:t
      });
    }else if(t.hasAttribute('data-msg-adjust')){
      focusChatComposer();
    }else if(t.hasAttribute('data-accept')){
      runPreCheckoutGuards(t);
    }else if(t.hasAttribute('data-checkout')){
      proceedToCheckout();
    }else if(t.hasAttribute('data-plat-help')){
      openPlatformHelpModal(t);
    }else if(t.hasAttribute('data-contact-other')){
      openContactAnother(t);
    }else if(t.hasAttribute('data-orig-idx')){
      const idx=+t.dataset.origIdx;
      showOrig[idx]=!showOrig[idx];
      const sc=$('.qs-tscroll'),y=sc?sc.scrollTop:0;
      $('#thread').outerHTML=renderThread();
      if(sc)sc.scrollTop=y;
      $(`[data-orig-idx="${idx}"]`)?.focus({preventScroll:true});
    }else if(t.hasAttribute('data-resend')){
      const idx=+t.dataset.resend;
      if(q.msgs[cur][idx]){q.msgs[cur][idx].failed=false;q.msgs[cur][idx].at=demoNow();render();toast('Message resent')}
    }else if(t.hasAttribute('data-delmsg')){
      const idx=+t.dataset.delmsg;
      q.msgs[cur].splice(idx,1);render();toast('Message deleted');
    }
  });

  render();
  if(H.get('prefill'))focusChatComposer();
  if(DEMO==='accept'&&$('[data-accept]'))$('[data-accept]').click();
  if(['overlap','changed','superseded'].includes(B08)&&$('[data-accept]')){
    setTimeout(()=>$('[data-accept]')?.click(),220);
  }
}

function back(href,label){return `<a class="back" href="${href}">${ic('i-back','ic-18')}<span>${label}</span></a>`}
({order,quote})[page]();
})();
