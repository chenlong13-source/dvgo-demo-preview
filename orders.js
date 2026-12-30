// 订单详情（order.html）和询价详情（quote.html），v0.13，2026-12-15。排在 pages.js 后面，用它的轻提示、确认弹层。
// 订单详情按 PRD-55 M3「统一订单详情与申请取消」和技能 dvgo.md「订单详情」「付款后等服务商确认」：
//   首屏三件事：状态、一句下一步、关键时刻；四步进度 Paid → Supplier confirms → Confirmed → Completed；
//   已确认把凭证提到最上面；取消政策区里放 Request cancellation 文字按钮，红色实心按钮只在确认弹层里；联系只有 Contact DVGO support。
//   直达：order.html#id=订单号，另可加 &demo=paying（付款确认中）/ declined（服务商拒单）/ creq（取消申请中）/ cancel（打开取消弹层）/
//   cancelfail（提交取消第一次失败）/ started（已经开始，不能自己取消）/ expired（待付款超时关闭）。id 不存在 → 找不到。
// 询价详情按 PRD-53 / 55：每家服务商一个分页，有报价时先给报价卡（总价、日期、含什么、退改、附件、Accept and book），下面是和这家的消息。
//   直达：quote.html#id=Q-530914，另可加 &sup=taishan、&at=quote|chat、&demo=accepted（已接受、待付款）/ accept（打开接受弹层）。
(function(){
const page=document.body.dataset.page;if(page!=='order'&&page!=='quote')return;
const D=DVORD,usd=DV.usd,wrap=$('#main'),T0=Date.now();
// 演示里的「现在」：DVORD.NOW 加上页面打开以来过了多久（取消申请、发消息的时刻都用它，和通知、订单上的时刻是同一条时间线）
const demoNow=()=>new Date().toISOString();

/* ================= 订单详情 ================= */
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
  if(!base){   // 找不到或没有权限：不露任何订单内容，给回订单列表的路
    wrap.innerHTML=`${back('bookings.html','Bookings')}<div class="state od-none" data-state="notfound"><h1 tabindex="-1">We can’t find this booking</h1><p>The link may be wrong, or the booking belongs to another account.</p><div class="state-act"><a class="btn btn--m btn--brand" href="bookings.html">Back to Bookings</a></div></div>`;
    document.title='DVGO · Booking not found';return}
  const o=JSON.parse(JSON.stringify(base));
  if(DEMO==='declined'&&o.status==='wait'){o.status='off';o.why='declined';o.closed=D.BJ('2026-12-14T11:05');o.note='Fully booked on Jan 16. Sorry we couldn’t host you this time.';o.refund={amt:D.total(o),state:'pending'}}
  if(DEMO==='creq'&&(o.status==='wait'||o.status==='ok'))o.creq={at:demoNow(),reason:'My plans changed'};
  if(DEMO==='started'&&o.status==='ok')o.started=true;
  if(DEMO==='expired'&&o.status==='pay'){o.status='off';o.why='expired'}
  let paying=DEMO==='paying'&&o.status==='wait';
  let failOnce=DEMO==='cancelfail';
  document.title=`DVGO · ${o.name}`;

  const W=(iso,wd)=>D.when(iso,{wd});
  const canCancel=()=>(o.status==='wait'||o.status==='ok')&&!o.creq&&!o.started;
  // 四步进度（PRD-55）：每个状态各自画，进度条上只写发生过的事。做完的写时刻；正在等的写截止；停在哪一步就在那一步打叉
  //   （v0.13 评审：没付款的单打了 Paid 的勾、拒单的单打了 Supplier confirmed 的勾，付款状态写错，用户就不信这一页了）
  function steps(){
    const S=o.status,done=(l,t)=>({l,t,s:'done'}),now=(l,t)=>({l,t,s:'now'}),todo=l=>({l,s:'todo'}),off=l=>({l,s:'off'}),x=(l,t)=>({l,t,s:'x'});
    let st;
    if(paying)st=[now('Checking payment','Usually under a minute'),todo('Supplier confirms'),todo('Ready to go'),todo('Completed')];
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
  // 状态区：图标加标题，不铺整块彩色底（dvgo.md）。图标带状态色，字是深灰
  function status(){
    const S=o.status,amt=usd(o.refund?o.refund.amt:D.total(o));
    let icn,cls,h,p='',more='';
    if(paying){icn='<i class="spin" aria-hidden="true"></i>';cls='busy';h='Confirming your payment';p='This usually takes under a minute. Please don’t pay again.'}
    else if(S==='pay'){icn=ic('i-wait');cls='warn';h='Waiting for payment';
      p=`Pay within <b class="num" id="left">${D.left(D.payDue())}</b> to keep this booking. If time runs out, the order closes and nothing is charged.`;
      more=`<div class="od-pay"><button type="button" class="btn btn--l btn--brand" data-pay>Pay ${usd(D.total(o))}</button><p class="sub">You’ll pay on a secure card page. The supplier then has 24 hours to confirm.</p></div>`}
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
    return `<section class="od-status" aria-labelledby="st-h" data-status="${paying?'paying':S}${o.why?'-'+o.why:''}${o.creq&&S!=='off'?'-creq':''}">
<div class="od-st"><span class="od-st-ic is-${cls}">${icn}</span><div><h2 id="st-h" tabindex="-1">${h}</h2><p>${p}</p></div></div>${more}${steps()}</section>`;
  }
  function refund(){const r=o.refund;if(!r)return'';
    return `<div class="od-refund">${ic(r.state==='done'?'i-okfill':'i-wait','ic-18')}<p>${r.state==='done'
      ?`<b>${usd(r.amt)} refunded</b> to your Visa ending 4242 on ${D.day(r.at)}.`
      :`<b>Refund of ${usd(r.amt)} on its way</b> to your Visa ending 4242. DVGO starts it within 1 business day; most banks show it within 5–10 business days.`}</p></div>`}
  function creqCard(){const c=o.creq,until=new Date(new Date(c.at).getTime()+24*3600e3).toISOString();
    return `<div class="od-creq" data-state="creq"><p><b>You asked to cancel</b> on ${W(c.at)} · ${esc(c.reason)}</p><p class="sub">The supplier has until ${W(until)} to reply. If they don’t, DVGO support takes over.${o.status==='wait'?` If they don’t confirm the booking by ${W(o.confirmBy)}, you get a full refund anyway.`:''}</p></div>`}
  const fieldRow=(k,v,act='')=>`<div class="field${act?' has-act':''}"><span class="field-name">${k}</span><span class="field-val">${v}</span>${act}</div>`;
  function voucher(){if(o.status!=='ok')return'';
    return `<section class="sec od-sec" id="voucher" aria-labelledby="v-h"><div class="sec-head"><h2 id="v-h">Your voucher</h2></div>
<div class="vch"><div><p class="sub">Show this code when you arrive</p><p class="vch-code num">${o.voucher}</p><p class="vch-meet">${esc(o.meet)}</p></div><button type="button" class="btn btn--m btn--line" data-pdf>Download PDF</button></div></section>`}
  function details(){
    const rows=o.rows.map(([k,v])=>fieldRow(k,esc(v)));
    if(o.quote)rows.push(fieldRow('Proposal',`<span class="file">${ic('i-clip','ic-16')}${esc(o.file)}</span>`,'<button type="button" class="btn btn--s btn--line field-act" data-pdf>Open</button>'),fieldRow('Messages',`<a class="u" href="quote.html#id=${o.quote}&demo=accepted">View the quote conversation</a>`));
    return `<section class="sec od-sec" aria-labelledby="d-h"><div class="sec-head"><h2 id="d-h">${o.type==='Hotel'?'Your stay':o.type==='Activity'?'Your booking':'Your trip'}</h2></div><div class="fields">${rows.join('')}</div></section>`}
  function price(){
    const tot=usd(D.total(o)),paid=o.status!=='pay'&&!(o.why==='expired');
    return `<section class="sec od-sec" aria-labelledby="p-h"><div class="sec-head"><h2 id="p-h">Price</h2></div><div class="fields">
${fieldRow(paid?'Total paid':'Total',`<b class="num">${tot}</b>${paid?'':`<span class="sub"> · ${o.why==='expired'?'not charged':'not paid yet'}</span>`}`,'<button type="button" class="u field-act" data-pd aria-expanded="false" aria-controls="pd">Price details</button>')}
<div class="pd" id="pd" hidden>${o.price.map(([k,v])=>`<p><span>${esc(k)}</span><span class="num">${usd(v)}</span></p>`).join('')}<p class="pd-t"><span>Total</span><span class="num">${tot}</span></p></div>
${paid?fieldRow('Paid with',`Visa ending 4242 · ${W(o.booked)}`):''}
${o.refund?fieldRow('Refund',`${usd(o.refund.amt)} · ${o.refund.state==='done'?'refunded '+D.day(o.refund.at):'on its way'}`):''}
${fieldRow('Order number',`<span class="num">${o.id}</span>`)}</div></section>`}
  // 取消：待确认、已确认、开始前、没申请过 → 文字按钮；开始了 → 说为什么不能并给客服；关了或完成了不放这一节
  function cancel(){
    if(o.status==='pay'||o.status==='off'||o.status==='done'||paying)return'';
    let act;
    if(o.creq)act='<p class="sub">You’ve asked to cancel. The supplier’s answer will show at the top of this page.</p>';
    else if(o.started)act='<p class="sub">This has started, so it can’t be cancelled here. If something’s wrong, contact DVGO support below.</p>';
    else act=`<p class="od-now">If you cancel now, the policy gives you <b class="num">${usd(o.refundNow)}</b> back. The supplier confirms the amount.</p><button type="button" class="u od-cancel" data-cancel>Request cancellation</button>`;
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
    else if(t.hasAttribute('data-pdf')){
      DV.openDocModal({
        title:o.name,
        subtitle:`${o.type} · ${o.id}`,
        code:o.voucher||o.id,
        rows:o.rows||[],
        meet:o.meet||'',
        priceLines:(o.price||[]).map(([k,v])=>[k,usd(v)]),
        total:usd(D.total(o)),
        policy:(o.policy||[]).map(D.pol),
        opener:t
      });
    }
    else if(t.hasAttribute('data-support')){DV.openSupportModal({ref:o.id,opener:t})}
    else if(t.hasAttribute('data-pd')){const p=$('#pd'),on=p.hidden;p.hidden=!on;t.setAttribute('aria-expanded',on);t.textContent=on?'Hide details':'Price details'}
    else if(t.hasAttribute('data-cancel'))askCancel(t);
  });
  // 申请取消：单选原因（选 Other 要写 1–100 字），给出本单政策，说清不能撤回、每单一次。提交失败弹层不关、已选的不丢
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
          DVInbox.push({g:'book',icon:'i-wait',tone:'warn',ref:o.id,
            title:'Cancellation requested',
            body:`${o.name} · Supplier has 24 hours to confirm your ${usd(o.refundNow)} refund.`,
            href:`order.html#id=${o.id}`,act:'View order'});
        }
        render();toast('Cancellation requested');return $('#st-h');
      }});
    $$('input[name=why]',s).forEach(r=>r.onchange=()=>{const ta=$('#why-other',s);ta.hidden=r.value!=='Other reason'||!r.checked;$('#why-err',s).hidden=true;if(!ta.hidden)ta.focus()});
    $('#why-other',s).oninput=()=>{$('#why-err',s).hidden=true};
  }
  render();
  if(o.status==='pay'){const tick=setInterval(()=>{const t=D.payDue(),el=$('#left');if(el)el.textContent=D.left(t);
    if(D.leftS(t)<=0){clearInterval(tick);o.status='off';o.why='expired';render('#st-h');$('#say').textContent='This order closed. Nothing was charged.'}},1000)}
  if(window.DVInbox)DVInbox.seen(o.id);   // 看到了这一单：关于它的通知算已读
  // 付款确认中：每 5 秒问一次是否到账（演示 3 秒后到账），到账后换成「等服务商确认」
  if(paying)setTimeout(()=>{paying=false;render('#st-h');$('#say').textContent='Payment received. We’re confirming with the supplier.'},3000);
  if(DEMO==='cancel'&&canCancel())$('[data-cancel]').click();
  else if(DEMO==='cancelfail'&&canCancel())$('[data-cancel]').click();
}

/* ================= 询价详情 ================= */
function quote(){
  const u=window.DVStore?DVStore.getUser():{signedIn:true};
  if(u.signedIn===false&&!DEMO){
    if(window.DVNav)DVNav.account(false);
    wrap.innerHTML=`${back('bookings.html#quotes','Bookings')}<div class="state od-none" data-state="login"><h1 tabindex="-1">Sign in to view this quote request</h1><p>Supplier quotes and messages are visible only after you sign in.</p><div class="state-act"><a class="btn btn--m btn--brand" href="auth.html?return=${encodeURIComponent('quote.html'+(location.hash||''))}#entry">Sign in</a></div></div>`;
    return;
  }
  const rawId=H.get('id');
  const id=DEMO==='notfound'?'__missing__':(rawId||'Q-530914'),T2=DV.load()||DV.fresh();
  let q=D.quotes[id];
  // 婺源那份：对话加行程页里发出去的询价，服务商来自那一页（还没有人回）
  if(!q&&id===DV.REF&&T2.sent.length){const s=DV.toDate(T2.start);
    q={trip:T2.name,img:'hero.jpg',sent:D.NOW,sum:`${DV.range(s)}, ${s.getFullYear()} · ${DV.paxText(T2.pax)}`,ask:[['Dates',`${DV.range(s)}, ${s.getFullYear()} · 3 days`],['Travellers',DV.paxText(T2.pax)],['Plan','Your day-by-day plan from the chat']],
      sups:T2.sent,quote:{},msgs:Object.fromEntries(T2.sent.map(k=>[k,[{who:'sys',at:D.NOW,text:`You sent your request to ${D.SUPS[k].name}`}]]))}}
  if(!q){wrap.innerHTML=`${back('bookings.html#quotes','Bookings')}<div class="state od-none" data-state="notfound"><h1 tabindex="-1">We can’t find this quote request</h1><p>The link may be wrong, or the request belongs to another account.</p><div class="state-act"><a class="btn btn--m btn--line" href="bookings.html">Back to Bookings</a></div></div>`;return}
  q=JSON.parse(JSON.stringify(q));
  let accepted=DEMO==='accepted'||!!(window.DVStore&&DVStore.get().acceptedQuotes[id]);
  let cur=q.sups.includes(H.get('sup'))?H.get('sup'):q.sups[0];
  const unseen={};
  // 别的页面上来过的消息（实时提醒里的那几条）也在这里（支持任意服务商线程）
  if(window.DVInbox)DVInbox.extras.filter(x=>x.thread&&x.thread.startsWith(`${id}:`)).reverse().forEach(x=>{
    const tk=x.thread.split(':')[1];
    if(!tk)return;
    q.msgs[tk]=q.msgs[tk]||[];
    (x.msgs||[]).forEach(m=>q.msgs[tk].push({who:'sup',at:x.at,text:m,fresh:1}));
  });
  const nQuotes=Object.keys(q.quote).length;
  document.title=`DVGO · Quote request ${id}`;
  const sup=k=>{
    if(q.supInfo&&q.supInfo[k])return q.supInfo[k];
    const firstSys=(q.msgs[k]||[]).find(m=>m.who==='sys'&&m.text);
    const m=firstSys&&firstSys.text.match(/^You sent your request to (.+)$/);
    const fallback=D.SUPS[k];
    if(m&&m[1]&&(!fallback||m[1].trim()!==fallback.name)){
      const nm=m[1].trim();
      return {av:nm.slice(0,1).toUpperCase(),name:nm,base:''};
    }
    return fallback||{av:'SP',name:k,base:''};
  };
  // 仅发给多家服务商时显示顶栏切换标签；单商直连不挂多余胶囊
  let rightTab='quote',mobTab='quote',morePop=null;
  const closeMorePop=()=>{if(morePop){morePop.remove();morePop=null;const mb=$('#q-more');mb&&mb.setAttribute('aria-expanded','false')}};
  function tabs(){
    if(q.sups.length<=1)return '';
    return `<div class="days filter" id="sups" role="tablist" aria-label="Suppliers">${q.sups.map(k=>`<button type="button" class="day${k===cur?' is-on':''}" role="tab" aria-selected="${k===cur}" aria-controls="sup-panel" data-k="${k}">${q.quote[k]?ic('i-check','ic-16 tab-q'):''}${esc(sup(k).name)}${q.quote[k]?'<span class="vh"> · sent a quote</span>':''}${unseen[k]?`<span class="cnt num">${unseen[k]}</span><span class="vh"> new</span>`:''}</button>`).join('')}</div>`;
  }
  function briefCard(){
    return `<section class="qs-brief" aria-labelledby="a-h"><h2 id="a-h">What you asked for</h2><div class="fields">${q.ask.map(([k,v])=>`<div class="field"><span class="field-name">${esc(k)}</span><span class="field-val">${esc(v)}</span></div>`).join('')}</div></section>`;
  }
  function card(k){
    if(q.closed){
      return `<article class="qs-closed-card">${window.DV&&DV.ui&&DV.ui.tag?DV.ui.tag({text:'Closed',cls:'dv-tag qs-tag--muted'}):'<span class="dv-tag qs-tag--muted">Closed</span>'}<h3>This quote request is closed</h3><p class="sub">Your messages on the left stay readable. Reopen anytime or switch to another supplier.</p><div class="qs-closed-acts"><button type="button" class="btn btn--m btn--brand-soft" data-reopen>Reopen quote</button><button type="button" class="btn btn--m btn--line" data-switch-sup>Switch supplier</button></div></article>${briefCard()}`;
    }
    const p=q.quote[k];
    if(!p){const qCat=(window.DV&&DV.ui&&DV.ui.emptyCat)?DV.ui.emptyCat('quote',{size:'sm'}):ic('i-clock','ic-18');
      return `<div class="qwait">${qCat}<div class="qwait-copy"><strong>No quote yet</strong><p>Usually within 1–2 business days. Updates show here and in Inbox.</p></div></div>${briefCard()}`;}
    const each=Math.round(p.total/Math.max(1,p.pax));
    const oldP=q.oldQuote&&q.oldQuote[k];
    const diffAmt=oldP?(oldP.total-p.total):0;
    const isV2=p.ver==='v2'||!!oldP;
    const tagText=accepted?'Accepted':(isV2?'Updated quote v2':'Quote v1');
    const isZh=window.DVLang&&DVLang.lang==='zh';
    const diffLine=isZh?`较 v1 下调 ${usd(diffAmt)} · 已按你的调整要求更新`:`Reduced by ${usd(diffAmt)} vs v1 · Updated per your change request`;
    const quotedCnt=q.sups.filter(sk=>!!q.quote[sk]).length;
    const stepMid=q.sups.length>1?`Compare quotes (${quotedCnt} of ${q.sups.length} ready)`:'Quote received';
    const [fileName,fileSize='']=(p.file||'').split(' · ');
    const durShort=(p.dates||'').split(' · ').slice(-1)[0]||p.dates||'';
    const stepBar=`<div class="qs-steps" aria-label="Quote progress">
  <span class="qs-step-item is-done"><span class="qs-step-dot" aria-hidden="true"></span><span>Request sent</span></span>
  <span class="qs-step-sep" aria-hidden="true">›</span>
  <span class="qs-step-item ${accepted?'is-done':'is-now'}"><span class="qs-step-dot" aria-hidden="true"></span><span>${esc(stepMid)}</span></span>
  <span class="qs-step-sep" aria-hidden="true">›</span>
  <span class="qs-step-item ${accepted?'is-now':''}"><span class="qs-step-dot" aria-hidden="true"></span><span>Confirm &amp; pay</span></span>
</div>`;
    return `${stepBar}<article class="qq${accepted?' is-accepted':''}" id="quote" aria-labelledby="qq-h" tabindex="-1">
<div class="qq-top"><div><p class="eyebrow">${window.DV&&DV.ui&&DV.ui.tag?DV.ui.tag({text:tagText,cls:'dv-tag'}):`<span class="dv-tag">${tagText}</span>`}</p><h3 id="qq-h">${esc(p.name)}</h3><p class="sub">${esc(p.dates)}</p></div>
<div class="qq-price"><b class="num">${usd(p.total)}</b><span class="sub num">for ${p.pax} travellers · about ${usd(each)} each</span></div></div>
${isV2&&diffAmt>0?`<div class="qs-diff-bar">${ic('i-check','ic-16')}<span>${esc(diffLine)}</span></div>`:''}
<div class="qq-facts">
  <div><span>Duration</span><strong class="num">${esc(durShort)}</strong></div>
  <div><span>Travellers</span><strong class="num">${p.pax} travellers</strong></div>
  <div><span>Est. per person</span><strong class="num">~${usd(each)}</strong></div>
  <div><span>Version</span><strong>${esc(tagText)}</strong></div>
</div>
<div class="qq-cols"><div><h4>Included</h4><ul class="ticks">${p.incl.map(x=>`<li>${ic('i-check','ic-16')}<span>${esc(x)}</span></li>`).join('')}</ul></div>
<div><h4>Not included</h4><ul class="dots">${p.excl.map(x=>`<li><span>${esc(x)}</span></li>`).join('')}</ul><h4 class="qq-pol-h">If you cancel</h4><ul class="dots">${p.policy.map(x=>`<li><span>${esc(D.pol(x))}</span></li>`).join('')}</ul></div></div>
${fileName?`<div class="qq-file-bar"><div class="qq-file-info">${ic('i-clip','ic-18')}<strong>${esc(fileName)}</strong><span class="sub">Day-by-day itinerary${fileSize?` · ${esc(fileSize)}`:''}</span></div><div class="qq-file-acts"><button type="button" class="btn btn--s btn--line" data-pdf>Preview</button><button type="button" class="btn btn--s btn--line" data-pdf-dl>Download</button></div></div>`:''}</article>
${oldP?`<div class="qs-old-quote"><div><strong>${esc(oldP.name)} · ${usd(oldP.total)}</strong><p class="sub">Quote v1 · Superseded by v2, locked</p></div>${window.DV&&DV.ui&&DV.ui.tag?DV.ui.tag({text:'Superseded',cls:'dv-tag qs-tag--muted'}):'<span class="dv-tag qs-tag--muted">Superseded</span>'}</div>`:''}`}
  const showOrig={};
  function thread(k){const ms=q.msgs[k]||[];let newShown=false;const isZh=window.DVLang&&DVLang.lang==='zh';
    return `<ol class="thread" id="thread" aria-label="Messages with ${esc(sup(k).name)}">${ms.map((m,idx)=>{
      const div=m.fresh&&!newShown?(newShown=true,'<li class="m-new" aria-hidden="true"><span>New</span></li>'):'';
      if(m.who==='sys')return div+`<li class="m-sys">${m.quote?ic('i-clip','ic-16'):''}<span>${esc(D.clock(m.at))} · ${esc(m.text)}</span></li>`;
      if(m.adj){
        return div+`<li class="m m--me"><div><div class="qs-adj-card"><strong>Change request sent</strong><span>${esc(m.adj.reasons.join(' · '))}</span>${m.adj.target?`<small>${isZh?'期望目标价：':'Target: '}${esc(m.adj.target)}</small>`:''}${m.adj.note?`<small>${esc(m.adj.note)}</small>`:''}</div><span class="m-t num">${esc(D.clock(m.at))}</span></div></li>`;
      }
      const showTrans=!isZh&&m.who==='sup'&&!!m.orig;
      const showingAlt=showTrans&&!!showOrig[`${k}:${idx}`];
      const bodyTxt=isZh&&m.orig?m.orig:(showingAlt?m.orig:m.text);
      const metaLine=showTrans
        ?`<span class="m-meta num">${esc(D.clock(m.at))} · ${showingAlt?'Original':'Translated'} · <button type="button" class="u" data-orig-key="${k}:${idx}">${showingAlt?'Show translation':'Show original'}</button></span>`
        :`<span class="m-t num">${esc(D.clock(m.at))}</span>`;
      return div+`<li class="m m--${m.who}">${m.who==='sup'?`<span class="sup-av sup-av--s" aria-hidden="true">${esc(sup(k).av)}</span>`:''}<div><p class="m-b${showingAlt?' is-orig':''}"${showingAlt?' translate="no" lang="zh-CN"':''}><span class="vh">${m.who==='me'?'You':esc(sup(k).name)}: </span>${esc(bodyTxt)}</p>${metaLine}</div></li>`}).join('')}</ol>`}

  function openAdjustModal(opener){
    const p=q.quote[cur];if(!p)return;
    const isZh=window.DVLang&&DVLang.lang==='zh';
    const reasons=isZh
      ?['超出预算','更换酒店或房型','调整用车或导游','修改日期或天数','增减体验项目','其他需求']
      :['Over budget','Change hotel or room','Adjust car or guide','Change dates or days','Add or remove activities','Other'];
    const sug=Math.max(100,Math.round(p.total*0.86));
    const el=DV.openLayer({
      kind:'modal',label:'Request changes',opener,
      html:`<button type="button" class="layer-x" data-close aria-label="Close">${ic('i-x','ic-18')}</button>
<h3>Request changes</h3>
<p class="sub">Tell the supplier what to adjust. Their updated quote will replace this one automatically.</p>
<div class="qs-modal-body">
  <div class="qs-field"><label>What to adjust</label><div class="qs-reason-grid">${reasons.map((r,i)=>`<label class="qs-reason-item">${DV.ui.checkbox({value:r,checked:i===0})}<span>${esc(r)}</span></label>`).join('')}</div></div>
  <div class="qs-field"><label for="qs-target-p">Target total (optional)</label><div class="input-group"><span class="qs-cur-pre num">US$</span><input class="input num" id="qs-target-p" value="${sug}" inputmode="numeric"></div></div>
  <div class="qs-field"><label for="qs-adj-note">Details (optional)</label><textarea class="input ta" id="qs-adj-note" rows="2" placeholder="${isZh?'如：保留专车与向导，酒店换轻一档即可':'e.g. keep private car and guide, simpler room tier'}"></textarea></div>
</div>
<div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Cancel</button><button type="button" class="btn btn--m btn--brand" id="qs-send-adj">Send request</button></div>`
    });
    $('#qs-send-adj',el).onclick=()=>{
      const picked=$$('.qs-reason-item input:checked',el).map(i=>i.value);
      if(!picked.length){toast('Select at least one reason');return}
      const targetRaw=$('#qs-target-p',el).value.trim();
      const targetNum=parseInt(targetRaw.replace(/\D/g,''),10);
      const noteVal=$('#qs-adj-note',el).value.trim();
      const adjMsg={who:'me',at:demoNow(),adj:{reasons:picked,target:targetRaw?`US$${targetRaw}`:'',note:noteVal}};
      (q.msgs[cur]=q.msgs[cur]||[]).push(adjMsg);
      if(window.DVStore)DVStore.addQuoteMsg(id,cur,adjMsg);
      DV.closeLayer();
      render();
      toast('Change request sent');
      const targetCur=cur,oldOffer=JSON.parse(JSON.stringify(p));
      setTimeout(()=>{
        const newTotal=(targetNum&&targetNum>=100&&targetNum<oldOffer.total)?Math.round((oldOffer.total+targetNum)/2):Math.max(100,Math.round(oldOffer.total*0.88));
        const saveAmt=Math.max(10,oldOffer.total-newTotal);
        q.oldQuote=q.oldQuote||{};
        if(!q.oldQuote[targetCur])q.oldQuote[targetCur]=oldOffer;
        q.quote[targetCur]={
          ...oldOffer,
          ver:'v2',
          total:newTotal,
          at:new Date().toISOString(),
          file:(oldOffer.file||'Proposal-v1.pdf · 880 KB').replace(/v1/i,'v2')
        };
        const sysMsg={who:'sys',at:new Date().toISOString(),text:isZh?`已更新报价 v2 · ${usd(newTotal)}`:`Updated to quote v2 · ${usd(newTotal)}`,quote:1};
        const supMsg={
          who:'sup',at:new Date().toISOString(),fresh:1,
          text:`We adjusted the room tier while keeping the same private car and guide — saves ${usd(saveAmt)} in total. Updated quote v2 is on the right.`,
          orig:`已按你的要求保留专车与向导、调整住宿房型，总价立减 ${usd(saveAmt)}，新版报价 v2 已更新在右侧。`
        };
        (q.msgs[targetCur]=q.msgs[targetCur]||[]).push(sysMsg,supMsg);
        if(window.DVStore){
          DVStore.patchQuote(id,{quote:q.quote,oldQuote:q.oldQuote});
          DVStore.addQuoteMsg(id,targetCur,sysMsg);
          DVStore.addQuoteMsg(id,targetCur,supMsg);
        }
        render();
        toast('New quote v2 received');
      },1200);
    };
  }

  function openSwitchModal(opener){
    const customMap=q.supInfo&&Object.keys(q.supInfo).length>1?q.supInfo:null;
    const pool=Object.entries(customMap||Object.assign({},D.SUPS,q.supInfo||{})).filter(([k])=>k!==cur).slice(0,3);
    if(!pool.length)return;
    let pick=pool[0][0];
    const el=DV.openLayer({
      kind:'modal',label:'Switch supplier',opener,
      html:`<button type="button" class="layer-x" data-close aria-label="Close">${ic('i-x','ic-18')}</button>
<h3>Switch supplier</h3>
<p class="sub">Your dates, edited itinerary and notes carry over automatically.</p>
<div class="qs-sup-list">${pool.map(([k,s])=>`<button type="button" class="radio-card qs-sup-card${k===pick?' is-on':''}" data-sw="${esc(k)}"><span class="qs-sup-av">${esc(s.av||'SP')}</span><span class="qs-sup-info"><strong>${esc(s.name)}</strong>${s.base?`<span class="sub">${esc(s.base)}</span>`:''}</span></button>`).join('')}</div>
<div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>Cancel</button><button type="button" class="btn btn--m btn--brand" id="qs-sw-go">Send to new supplier</button></div>`
    });
    $$('[data-sw]',el).forEach(b=>b.onclick=()=>{pick=b.dataset.sw;$$('[data-sw]',el).forEach(x=>x.classList.toggle('is-on',x.dataset.sw===pick))});
    $('#qs-sw-go',el).onclick=()=>{
      const next=Object.assign({},D.SUPS,q.supInfo||{})[pick];
      if(!q.sups.includes(pick))q.sups=[pick];
      cur=pick;q.closed=false;
      q.msgs[pick]=q.msgs[pick]||[{who:'sys',at:demoNow(),text:`You sent your request to ${next.name}`}];
      if(window.DVStore)DVStore.patchQuote(id,{sups:q.sups,closed:false,msgs:q.msgs});
      DV.closeLayer();render();toast(`Switched to ${next.name}`);
    };
  }

  function openMoreMenu(btn){
    if(morePop){closeMorePop();return}
    const pop=document.createElement('div');
    pop.className='layer layer--pop layer--menu qs-more-pop';
    pop.setAttribute('role','menu');
    pop.innerHTML=`
      <a class="menu-item" role="menuitem" href="${esc(q.tripHref||'trip.html')}">${ic('i-pencil','ic-18')}<span>Edit trip plan</span></a>
      <button type="button" class="menu-item" role="menuitem" data-mact="switch">${ic('i-send','ic-18')}<span>Switch supplier</span></button>
      <button type="button" class="menu-item menu-item--danger" role="menuitem" data-mact="close">${ic('i-x','ic-18')}<span>Close request</span></button>
    `;
    document.body.appendChild(pop);
    const r=btn.getBoundingClientRect();
    pop.style.top=Math.round(r.bottom+6)+'px';
    pop.style.right=Math.max(12,Math.round(innerWidth-r.right))+'px';
    btn.setAttribute('aria-expanded','true');
    morePop=pop;
    $('[data-mact="switch"]',pop).onclick=()=>{closeMorePop();openSwitchModal(btn)};
    $('[data-mact="close"]',pop).onclick=()=>{
      closeMorePop();q.closed=true;
      if(window.DVStore)DVStore.patchQuote(id,{closed:true});
      render();toast('Quote request closed');
    };
  }
  document.addEventListener('pointerdown',e=>{if(morePop&&!morePop.contains(e.target)&&!e.target.closest('#q-more'))closeMorePop()});

  function render(focus){
    closeMorePop();
    const k=cur,s=sup(k),p=q.closed?null:q.quote[k];
    const subHtml=s.base?`<span>${esc(q.trip)}</span> · <span>${esc(s.base)}</span>`:`<span>${esc(q.trip)}</span>`;
    wrap.innerHTML=`<div class="qs-work" id="sup-panel" role="tabpanel" aria-labelledby="qs-h">
<header class="qs-bar">
  <div class="qs-bar-l">
    <a class="iconbtn qs-back" href="bookings.html#quotes" aria-label="Bookings">${ic('i-back','ic-18')}</a>
    <div class="qs-bar-id"><h1 id="qs-h" tabindex="-1">${esc(s.name)}</h1><p class="sub">${subHtml}</p></div>
  </div>
  <div class="qs-bar-r">${tabs()}<button type="button" class="iconbtn" id="q-more" aria-label="More options" aria-haspopup="menu" aria-expanded="false">${ic('i-more','ic-18')}</button></div>
</header>
<div class="qs-mobbar"><div class="seg-pill" role="tablist" aria-label="View"><button type="button" class="${mobTab==='quote'?'is-on':''}" role="tab" aria-selected="${mobTab==='quote'}" data-mobtab="quote">Quote</button><button type="button" class="${mobTab==='chat'?'is-on':''}" role="tab" aria-selected="${mobTab==='chat'}" data-mobtab="chat">Chat</button></div></div>
<div class="qs-split" data-mob="${mobTab}">
  <section class="qs-left" aria-label="Messages">
    <div class="qs-tscroll"><h2 class="vh">Messages</h2>${thread(k)}</div>
    <div class="qs-comp">
      <form class="composer qcomp" id="qcomp"><label class="vh" for="msg">Message ${esc(s.name)}</label><textarea id="msg" rows="1" maxlength="1000" placeholder="Add a note or ask a question"></textarea><button type="submit" class="send" aria-label="Send" disabled>${ic('i-up')}</button></form>
      <p class="qs-safe">Messages and payments inside DVGO are protected</p>
    </div>
  </section>
  <section class="qs-right" aria-label="Quote">
    <div class="qs-rtabs">
      <div class="qs-rtab-list" role="tablist" aria-label="Details">
        <button type="button" class="tab${rightTab==='quote'?' is-on':''}" role="tab" aria-selected="${rightTab==='quote'}" data-rtab="quote">Quote</button>
        ${p?`<button type="button" class="tab${rightTab==='brief'?' is-on':''}" role="tab" aria-selected="${rightTab==='brief'}" data-rtab="brief">Your request</button>`:''}
      </div>
      <span class="sub num">${esc(id)}</span>
    </div>
    <div class="qs-rscroll"><div class="qs-rinner">${(p&&rightTab==='brief')?briefCard():card(k)}</div></div>
    ${p&&rightTab==='quote'?`<footer class="qs-rdock">
      <div class="qs-rdock-p"><b class="num">${usd(p.total)}</b><span class="sub">${accepted?'Next you’ll check the details and pay. Nothing has been charged yet.':'Nothing is charged until you pay. You can keep messaging them.'}</span></div>
      <div class="qs-rdock-acts">${accepted?`<button type="button" class="btn btn--m btn--brand" data-checkout>Continue to checkout</button>`:`<button type="button" class="btn btn--m btn--brand-soft" data-adjust>Request changes</button><button type="button" class="btn btn--m btn--brand" data-accept>Accept & checkout</button>`}</div>
    </footer>`:''}
  </section>
</div></div>`;
    const ta=$('#msg'),send=$('#qcomp .send');
    const grow=()=>{ta.style.height='auto';ta.style.height=Math.min(ta.scrollHeight,130)+'px';send.disabled=!ta.value.trim()};
    ta.addEventListener('input',grow);
    ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('#qcomp').requestSubmit()}});
    $('#qcomp').onsubmit=e=>{e.preventDefault();const v=ta.value.trim();if(!v)return;
      const myMsg={who:'me',at:demoNow(),text:v};
      (q.msgs[cur]=q.msgs[cur]||[]).push(myMsg);
      if(window.DVStore)DVStore.addQuoteMsg(id,cur,myMsg);
      ta.value='';grow();redrawThread(true);$('#msg').focus();$('#say').textContent='Message sent';
      const replyCur=cur,supObj=sup(replyCur);
      setTimeout(()=>{
        const low=v.toLowerCase();
        let enRep='Thanks for your note — we’ve noted that on your itinerary and will keep everything aligned. Tap “Request changes” on the right anytime if you’d like an updated quote.';
        let zhRep='收到你的留言，我们已同步记录在方案里。需要调价或改细节可直接点右侧「要求调整」，我会发新版报价给你确认。';
        if(/price|discount|cheaper|budget|价格|便宜|预算/.test(low)){
          enRep='We can keep the same private car and guide while trimming accommodation by one tier — tap “Request changes” on the right and I’ll send an updated quote v2.';
          zhRep='我们可以保留同样的专车和向导，将住宿换轻一档，点右侧「要求调整」即可让我发一份新版报价 v2 给你。';
        }else if(/kid|child|lantern|family|孩子|亲子|花灯/.test(low)){
          enRep='Great! We’ll include the private lantern-making class for the kids at no extra charge on top of the current quote.';
          zhRep='太好了！我们会把孩子的传统花灯手工体验直接加进当前方案里，不额外加价。';
        }
        const supMsg={who:'sup',at:new Date().toISOString(),text:enRep,orig:zhRep,origLang:'Chinese',fresh:1};
        (q.msgs[replyCur]=q.msgs[replyCur]||[]).push(supMsg);
        if(window.DVStore)DVStore.addQuoteMsg(id,replyCur,supMsg);
        if(cur===replyCur&&$('#thread')){redrawThread(true);$('#say').textContent=`New message from ${supObj.name}`}
      },2000);
    };
    const mBtn=$('#q-more');if(mBtn)mBtn.onclick=()=>openMoreMenu(mBtn);
    $$('#sups .day').forEach(b=>b.onclick=()=>pickSup(b.dataset.k));
    $$('[data-rtab]').forEach(b=>b.onclick=()=>{rightTab=b.dataset.rtab;render()});
    $$('[data-mobtab]').forEach(b=>b.onclick=()=>{mobTab=b.dataset.mobtab;render()});
    if(focus)$(focus).focus({preventScroll:true});
    if(window.DVInbox)DVInbox.seen(`${id}:${cur}`);   // 看到了这一家的对话：关于它的通知（新报价、新消息）算已读
  }
  function pickSup(k){cur=k;rightTab='quote';unseen[cur]=0;render();const b=$(`#sups .day[data-k="${cur}"]`);b&&b.focus()}
  wrap.addEventListener('keydown',e=>{const b=e.target.closest('#sups .day');if(!b)return;const k=q.sups.indexOf(b.dataset.k);
    const j={ArrowRight:(k+1)%q.sups.length,ArrowLeft:(k-1+q.sups.length)%q.sups.length,Home:0,End:q.sups.length-1}[e.key];if(j===undefined)return;e.preventDefault();pickSup(q.sups[j])});
  const sc=()=>$('.qs-tscroll')||$('.panel .scroll');
  const atBottom=()=>{const s=sc();return s.scrollTop+s.clientHeight>=s.scrollHeight-160};
  let pend=0;
  function pill(n){let b=$('#newpill');if(!b){b=document.createElement('button');b.type='button';b.id='newpill';b.className='newpill';$('main.panel').append(b);
      b.onclick=()=>{const l=$('#thread').lastElementChild;l.scrollIntoView({block:'end',behavior:reduced()?'auto':'smooth'});pill(0)};
      sc().addEventListener('scroll',()=>{if(pend&&atBottom())pill(0)})}
    pend=n;b.hidden=!n;b.textContent=n===1?'1 new message':`${n} new messages`}
  function redrawThread(scroll){const near=atBottom();$('#thread').outerHTML=thread(cur);const l=$('#thread').lastElementChild;
    if(scroll||near){if(l)l.scrollIntoView({block:'nearest'});pill(0)}else pill(pend+1)}
  function proceedCheckout(opener){
    const p=q.quote[cur];
    const goCheckout=()=>{
      accepted=true;if(window.DVStore)DVStore.acceptQuote(id);
      const oidQ=id==='Q-530914'?'&oid=B-205002':'';
      location.href=`checkout.html#kind=quote&id=${encodeURIComponent(id)}${oidQ}`;
    };
    if(q.tripDirty){
      const isZh=window.DVLang&&DVLang.lang==='zh';
      const diffTxt=(q.dirtyDiff||[]).join(' · ')||(isZh?'收到报价后修改了行程':'Itinerary edited after quote');
      const dirtyMsg=isZh?`${diffTxt}。建议先请服务商按最新行程更新报价，或确认仍按原报价结账。`:`${diffTxt}. Ask the supplier to reconfirm before paying, or continue under the original quote terms.`;
      const el=DV.openLayer({
        kind:'modal',label:'Your trip changed after this quote',opener,
        html:`<button type="button" class="layer-x" data-close aria-label="Close">${ic('i-x','ic-18')}</button>
<h3>Your trip changed after this quote</h3>
<p class="sub">${esc(dirtyMsg)}</p>
<div class="layer-foot"><button type="button" class="btn btn--m btn--line" id="qs-dirty-old">Pay original terms</button><button type="button" class="btn btn--m btn--brand" id="qs-dirty-sync">Request updated quote</button></div>`
      });
      $('#qs-dirty-old',el).onclick=()=>{DV.closeLayer();goCheckout()};
      $('#qs-dirty-sync',el).onclick=()=>{DV.closeLayer();openAdjustModal(opener)};
      return;
    }
    dialog({title:'Accept this quote?',opener,body:`${p.name} · ${usd(p.total)} · ${p.dates}. Next you’ll check the details and pay. Nothing is charged yet.`,ok:'Accept & checkout',onOk:goCheckout});
  }
  wrap.addEventListener('click',e=>{
    const t=e.target.closest('button');if(!t)return;
    if(t.hasAttribute('data-pdf-dl')){
      const p=q.quote[cur];
      const fname=(p&&p.file?p.file.split(' · ')[0]:'itinerary.pdf');
      toast(`Downloading ${fname}`);
    }else if(t.hasAttribute('data-pdf')){
      const p=q.quote[cur];
      DV.openDocModal({
        title:p?p.name:q.trip,subtitle:`${sup(cur).name} · ${id}`,code:id,rows:q.ask||[],
        sections:p?[{h:'Included',items:p.incl||[]},{h:'Not included',items:p.excl||[]}]:[],
        priceLines:p?[[`${p.name} · ${p.pax} travellers`,usd(p.total)]]:[],
        total:p?usd(p.total):'',policy:p?(p.policy||[]).map(D.pol):[],opener:t
      });
    }
    else if(t.hasAttribute('data-adjust'))openAdjustModal(t);
    else if(t.hasAttribute('data-reopen')){q.closed=false;if(window.DVStore)DVStore.patchQuote(id,{closed:false});render();toast('Quote reopened')}
    else if(t.hasAttribute('data-switch-sup'))openSwitchModal(t);
    else if(t.hasAttribute('data-orig-key')){const ok=t.dataset.origKey;showOrig[ok]=!showOrig[ok];const y=sc().scrollTop;$('#thread').outerHTML=thread(cur);sc().scrollTop=y;const nb=$(`[data-orig-key="${ok}"]`);nb&&nb.focus({preventScroll:true})}
    else if(t.hasAttribute('data-checkout')){const oidQ=id==='Q-530914'?'&oid=B-205002':'';location.href=`checkout.html#kind=quote&id=${encodeURIComponent(id)}${oidQ}`}
    else if(t.hasAttribute('data-accept'))proceedCheckout(t);
  });
  // 从行程页新发出的询价单：先展示真实等待态，2.2 秒后自动收到贴合该行程的首版报价 v1，完整串通议价与结账
  if(!q.quote[cur]&&q.autoQuoteSeed&&!q.closed){
    const targetCur=cur;
    setTimeout(()=>{
      if(q.quote[targetCur]||q.closed)return;
      const seed=q.autoQuoteSeed;
      q.quote[targetCur]={
        ver:'v1',name:seed.name,total:seed.total,pax:seed.pax,dates:seed.dates,
        incl:seed.incl,excl:seed.excl,
        policy:[['Full refund if you cancel by',D.relBJ(7,23,59)],['50% back if you cancel by',D.relBJ(14,23,59)],'No refund after that'],
        file:seed.file,at:new Date().toISOString()
      };
      const sysM={who:'sys',at:new Date().toISOString(),text:`Quote v1 received · ${usd(seed.total)}`,quote:1};
      const supM={
        who:'sup',at:new Date().toISOString(),fresh:1,
        text:'Thanks for sharing your edited itinerary. Here is our initial quote on the right — tap “Request changes” anytime if you’d like to adjust budget or details.',
        orig:'收到你刚编辑好的行程单，首版报价已发在右侧。如需微调预算或房型，随时点右下角「要求调整」。'
      };
      (q.msgs[targetCur]=q.msgs[targetCur]||[]).push(sysM,supM);
      if(window.DVStore){
        DVStore.patchQuote(id,{quote:q.quote,autoQuoteSeed:null});
        DVStore.addQuoteMsg(id,targetCur,sysM);
        DVStore.addQuoteMsg(id,targetCur,supM);
      }
      render();
      toast('Quote v1 received');
    },2200);
  }
  // 人就在这一页：服务商的新消息直接出现在对话里（不弹提醒，inbox.js 已经标了已读）；看的不是这一家就在分页上记个数
  document.addEventListener('dvinbox:arrive',e=>{const {rec,msg}=e.detail;if(!rec.thread||!rec.thread.startsWith(`${id}:`)||!msg)return;
    const tk=rec.thread.split(':')[1];if(!tk)return;
    q.msgs[tk]=q.msgs[tk]||[];
    q.msgs[tk].push({who:'sup',at:rec.at,text:msg,fresh:1});
    if(cur===tk){redrawThread(false);$('#say').textContent=`New message from ${(sup(tk)||{name:'Supplier'}).name}: ${msg}`}
    else{unseen[tk]=(unseen[tk]||0)+1;$('#sups').outerHTML=tabs();$$('#sups .day').forEach(b=>b.onclick=()=>pickSup(b.dataset.k))}});
  render();
  const at=H.get('at');
  if(at==='quote'&&$('#quote')){const el=$('#quote');el.scrollIntoView({block:'start'});el.focus({preventScroll:true});el.classList.add('is-flash')}
  else if(at==='chat'){const l=$('#thread').lastElementChild;l&&l.scrollIntoView({block:'center'})}
  if(DEMO==='accept'&&$('[data-accept]'))$('[data-accept]').click();
}

function back(href,label){return `<a class="back" href="${href}">${ic('i-back','ic-18')}<span>${label}</span></a>`}
({order,quote})[page]();
})();
