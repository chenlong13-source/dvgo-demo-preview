// 首页、行程列表、订单列表、账户：共用反馈（轻提示、确认弹层、下拉菜单）加四个页面各自的逻辑。
// 直达状态：页面.html#demo=名字。换 # 后面的内容会重新载入页面。
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const H=new URLSearchParams(location.hash.slice(1)),DEMO=H.get('demo')||'';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ic=(n,c='')=>`<svg class="ic ${c}" aria-hidden="true"><use href="#${n}"/></svg>`;
const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
addEventListener('hashchange',()=>location.reload());

/* ================= 共用反馈 ================= */
// 一、轻提示：同一时间只有一条；普通的 2 秒消失，带 Undo 的留 5 秒；鼠标或焦点在上面时不消失
let toastEl=null,toastTimer=0;
function hideToast(now){
  clearTimeout(toastTimer);const el=toastEl;toastEl=null;if(!el)return;
  if(now){el.remove();return}
  el.classList.add('is-closing');setTimeout(()=>el.remove(),220);
}
function toast(msg,{undo,ms,info}={}){   // info：只是告知（不是成功），不配绿勾
  hideToast(true);
  let host=$('.toasts');
  if(!host){host=document.createElement('div');host.className='toasts';host.setAttribute('role','status');host.setAttribute('aria-live','polite');document.body.append(host)}
  const el=document.createElement('div');el.className='toast';
  el.innerHTML=(info?'':ic('i-okfill','ic-18'))+`<span>${esc(msg)}</span>`+(undo?'<button type="button" class="u">Undo</button>':'');
  host.append(el);toastEl=el;
  const life=ms||(undo?5000:2000),arm=()=>{clearTimeout(toastTimer);toastTimer=setTimeout(()=>hideToast(),life)};
  el.addEventListener('mouseenter',()=>clearTimeout(toastTimer));el.addEventListener('mouseleave',arm);
  el.addEventListener('focusin',()=>clearTimeout(toastTimer));el.addEventListener('focusout',arm);
  if(undo)$('button',el).onclick=()=>{hideToast(true);undo()};
  arm();return el;
}
window.DVToast=(m,o)=>toast(m,o||{});   // 通知（inbox.js）也用这一个

// 二、确认弹层：右上角有关闭；Esc、点遮罩、Cancel 都能关；关掉后焦点回到打开它的地方
let closeDialog=null;
function dialog({title,body,ok,danger,field,validate,onOk,html,cancel='Cancel',opener}){   // html：弹层里多放的内容（如单选、说明框）；onOk 返回 false 时弹层不关（比如提交失败）
  closeDialog&&closeDialog();closeMenu&&closeMenu();hideToast(true);   // 弹层出现时不留别的浮层
  const back=opener||document.activeElement;   // opener：打开它的按钮（Safari 点按钮不给焦点，靠 activeElement 会回到页面顶上）
  const s=document.createElement('div');s.className='scrim';
  s.innerHTML=`<div class="dialog layer layer--modal" role="dialog" aria-modal="true" aria-labelledby="dlg-t"${body?' aria-describedby="dlg-b"':''}>
<button type="button" class="dialog-x layer-x" aria-label="Close">${ic('i-x','ic-18')}</button>
<h2 id="dlg-t">${esc(title)}</h2>${body?`<p class="dialog-body sub" id="dlg-b">${esc(body)}</p>`:''}
${field?`<label class="dialog-field">${esc(field.label)}<input class="input input--l" type="${field.type||'text'}" value="${esc(field.value||'')}" placeholder="${esc(field.placeholder||'')}" autocomplete="off" spellcheck="false"></label><p class="field-err" hidden>${ic('i-alert')}<span></span></p>`:''}${html||''}
<div class="dialog-acts layer-foot"><button type="button" class="btn btn--m btn--line" data-cancel>${esc(cancel)}</button><button type="button" class="btn btn--m ${danger?'btn--danger':'btn--brand'}" data-ok>${esc(ok)}</button></div></div>`;
  document.body.append(s);
  const input=field?$('.input',s):null,okBtn=$('[data-ok]',s),err=$('.field-err',s);
  const close=(focusTo)=>{
    if(closeDialog!==close)return;closeDialog=null;document.removeEventListener('keydown',onKey,true);
    s.classList.add('is-closing');setTimeout(()=>s.remove(),reduced()?0:180);
    const t=focusTo||back;if(t&&t.isConnected)t.focus({preventScroll:true});
  };
  const matchOk=()=>!field||!field.match||input.value.trim().toLowerCase()===field.match.toLowerCase();
  const sync=()=>{okBtn.disabled=!matchOk();if(err){err.hidden=true;input.classList.remove('is-err')}};
  const submit=()=>{
    if(okBtn.disabled)return;
    const v=input?input.value.trim():undefined,bad=validate?validate(v):'';
    if(bad){err.hidden=false;$('span',err).textContent=bad;input.classList.add('is-err');input.setAttribute('aria-invalid','true');input.focus();return}
    const f=onOk(v,s);if(f===false)return;close(f instanceof Element?f:undefined);
  };
  function onKey(e){
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return}
    if(e.key==='Enter'&&e.target===input){e.preventDefault();submit();return}
    if(e.key==='Tab'){const f=$$('button:not(:disabled),input,textarea',s);const a=f[0],z=f[f.length-1];
      if(!s.contains(document.activeElement)){e.preventDefault();a.focus()}
      else if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}
      else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}
  }
  document.addEventListener('keydown',onKey,true);
  s.addEventListener('mousedown',e=>{if(e.target===s)close()});
  $('.dialog-x',s).onclick=()=>close();$('[data-cancel]',s).onclick=()=>close();okBtn.onclick=submit;
  if(input){input.addEventListener('input',sync);sync();input.focus();if(!field.match)input.select()}
  else (danger?$('[data-cancel]',s):okBtn).focus();   // 危险操作默认停在 Cancel 上
  closeDialog=close;return s;
}

// 三、下拉菜单：方向键上下移动；Esc、点别处、滚动都能关；Esc 和选中后焦点回到按钮
let closeMenu=null;
function menu(btn,items){
  if(closeMenu){const same=btn.getAttribute('aria-expanded')==='true';closeMenu();if(same)return}
  const m=document.createElement('div');m.className='menu layer layer--pop layer--menu';m.setAttribute('role','menu');
  // 手机上菜单是贴底的面板，后面垫一层遮罩（和对话加行程页同一种）
  const sc=matchMedia('(max-width:1023px)').matches?document.createElement('div'):null;if(sc){sc.className='scrim scrim--pop';document.body.append(sc)}
  m.innerHTML=items.map((it,i)=>(it.sep?'<div class="menu-sep" role="separator"></div>':'')+`<button type="button" class="menu-item${it.danger?' menu-item--danger':''}" role="menuitem" data-i="${i}">${ic(it.icon)}${esc(it.label)}</button>`).join('');
  document.body.append(m);
  const r=btn.getBoundingClientRect(),w=m.offsetWidth,h=m.offsetHeight;
  let top=r.bottom+6;if(top+h>innerHeight-8)top=Math.max(8,r.top-h-6);
  m.style.top=top+'px';m.style.left=Math.min(Math.max(8,r.right-w),innerWidth-w-8)+'px';
  btn.setAttribute('aria-expanded','true');
  const its=$$('.menu-item',m);
  const close=(refocus)=>{
    if(closeMenu!==close)return;closeMenu=null;m.remove();sc&&sc.remove();btn.setAttribute('aria-expanded','false');
    document.removeEventListener('keydown',onKey,true);document.removeEventListener('pointerdown',onDown,true);removeEventListener('scroll',onScroll,true);removeEventListener('resize',onScroll);
    if(refocus&&btn.isConnected)btn.focus({preventScroll:true});
  };
  function onKey(e){
    const i=its.indexOf(document.activeElement);
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true)}
    else if(e.key==='ArrowDown'){e.preventDefault();its[(i+1)%its.length].focus()}
    else if(e.key==='ArrowUp'){e.preventDefault();its[(i-1+its.length)%its.length].focus()}
    else if(e.key==='Home'){e.preventDefault();its[0].focus()}
    else if(e.key==='End'){e.preventDefault();its[its.length-1].focus()}
    else if(e.key==='Tab')close(false);
  }
  function onDown(e){if(!m.contains(e.target)&&!btn.contains(e.target))close(false)}
  function onScroll(){close(false)}
  document.addEventListener('keydown',onKey,true);document.addEventListener('pointerdown',onDown,true);addEventListener('scroll',onScroll,true);addEventListener('resize',onScroll);
  its.forEach(b=>b.onclick=()=>{const it=items[+b.dataset.i];close(true);it.run()});
  closeMenu=close;its[0].focus({preventScroll:true});
}
// Esc 也能关掉轻提示（没有弹层和菜单开着的时候）
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&toastEl&&!closeDialog&&!closeMenu)hideToast()});

// 分段切换：和对话加行程页一样，Tab 逐个走，回车或空格选中
function seg(root,onPick){
  const tabs=$$('.day',root);
  const pick=t=>{tabs.forEach(x=>{const on=x===t;x.classList.toggle('is-on',on);x.setAttribute('aria-selected',on)});onPick(t.dataset.f)};
  tabs.forEach(t=>{t.onclick=()=>pick(t)});
  root.addEventListener('keydown',e=>{const i=tabs.indexOf(document.activeElement);if(i<0)return;const j={ArrowRight:(i+1)%tabs.length,ArrowLeft:(i-1+tabs.length)%tabs.length,Home:0,End:tabs.length-1}[e.key];if(j===undefined)return;e.preventDefault();pick(tabs[j]);tabs[j].focus()});   // 方向键切换，Tab 仍逐个走
  return f=>pick(tabs.find(t=>t.dataset.f===f));
}
// 没登录时导航栏底部的头像换成人形图标
function signedOutRail(){if(window.DVNav)DVNav.account(false)}   // 导航底部账户换成人形加 Sign in，最近行程收起

const STARTERS=[
  {t:'Wuyuan in January',s:'3 slow days in the hill villages',img:'pool-hongcun-grey.jpg',q:'3 days in Wuyuan in January for 2. We like old villages and want it slow.'},
  {t:'A weekend in Jingdezhen',s:'Porcelain studios and old kilns',img:'pool-tea-bowls.jpg',q:'A weekend in Jingdezhen in January for 2. Porcelain studios, old kiln sites and good tea.'},
  {t:'Shandong for New Year',s:'Spring Festival · Feb 14–20',img:'pool-fish-lantern.jpg',q:'7 days in Shandong for Spring Festival, Feb 14–20. 4 of us, two are kids.'}];
const cat=(k,sz='lg')=>(window.DV&&DV.ui&&DV.ui.emptyCat)?DV.ui.emptyCat(k,{size:sz}):'';
// 加载失败：全站品牌猫离线兜底态（保留原有「数据安全 + 重试」文案）
const failState=(what)=>`<div class="state state--cat" data-state="loadfail" role="alert">${cat('offline','md')}<h2>We couldn’t load your ${what}</h2><p>Your ${what} are still saved. This page just needs another try.</p><div class="state-act"><button type="button" class="btn btn--m btn--line" data-retry>Try again</button></div></div>`;
// 婺源这份行程的现状（名字、日期、人数、有没有发过询价）来自 shared.js，和对话加行程页是同一份
const T=DV.load()||DV.fresh(),tStart=DV.toDate(T.start),nw=s=>`<span class="nw">${s}</span>`;

/* ================= 首页（线上真实仿真：真实文件上传进度 / 链接解析 / 完整 B03 意图理解与三态启动分流） ================= */
function home(){
  const form=$('#composer'),ta=$('#ask'),send=$('#send'),box=$('.home');
  const fileIn=$('#home-file'),upBtn=$('#home-upload'),attBox=$('#home-attach'),cnt=$('#home-cnt');
  const user=window.DVStore?DVStore.getUser():{signedIn:true,name:'Kai Lin'};
  const signedIn=DEMO==='new'?false:user.signedIn!==false;
  let attachments=[];
  let simLen=0;
  let seqId=0;
  const isClean=H.get('clean')==='1'||new URLSearchParams(location.search).get('clean')==='1';
  if(isClean)document.body.classList.add('is-clean');

  const grow=()=>{ta.style.height='auto';ta.style.height=Math.min(ta.scrollHeight,182)+'px'};
  const hasBlocking=()=>attachments.some(a=>['uploading','oversize','unsupported','empty','expired','failed'].includes(a.status));
  const hasReadyFile=()=>attachments.some(a=>a.kind==='file'&&a.status==='ready');
  const hasActiveFile=()=>attachments.some(a=>a.kind==='file'&&(a.status==='uploading'||a.status==='ready'));
  const sync=()=>{
    const len=simLen||ta.value.length;
    send.disabled=(!ta.value.trim()&&!hasReadyFile())||hasBlocking();
    if(cnt){
      cnt.hidden=len<2500;
      cnt.classList.toggle('is-max',len>=3000);
      cnt.textContent=`${len.toLocaleString('en-US')} / 3,000`;
    }
    grow();
  };
  const fill=q=>{simLen=0;ta.value=q;sync();ta.focus();ta.setSelectionRange(q.length,q.length)};

  const renderAttach=()=>{
    if(!attBox)return;
    if(!attachments.length){attBox.hidden=true;attBox.innerHTML='';return}
    attBox.hidden=false;
    attBox.innerHTML=attachments.map(a=>{
      let cls='attach-chip',ico='i-clip',sub='',retryBtn='';
      if(a.status==='ready'){sub=`${a.size} · Ready`}
      else if(a.status==='uploading'){sub=`Uploading ${a.pct||68}%`}
      else if(a.status==='oversize'){cls+=' is-err';ico='i-alert';sub=`${a.size} · Over 10 MB`}
      else if(a.status==='unsupported'){cls+=' is-err';ico='i-alert';sub='Only PDF, DOCX, XLSX, JPG or PNG supported'}
      else if(a.status==='empty'){cls+=' is-err';ico='i-alert';sub='Empty or encrypted file'}
      else if(a.status==='failed'){cls+=' is-err';ico='i-alert';sub='Upload failed';retryBtn=`<button type="button" class="u attach-retry" data-aretry="${a.id}">Retry</button>`}
      return `<span class="${cls}" data-aid="${a.id}"><span class="attach-ic">${ic(ico,'ic-16')}</span><span class="attach-name" title="${esc(a.name)}">${esc(a.name)}</span><span class="attach-sub num">${esc(sub)}</span>${retryBtn}<button type="button" class="attach-x" data-adel="${a.id}" aria-label="Remove attachment">${ic('i-x','ic-16')}</button></span>`;
    }).join('');
    $$('[data-adel]',attBox).forEach(b=>b.onclick=()=>{if(form.classList.contains('is-busy'))return;attachments=attachments.filter(x=>x.id!==b.dataset.adel);renderAttach();sync()});
    $$('[data-aretry]',attBox).forEach(b=>b.onclick=()=>{
      if(form.classList.contains('is-busy'))return;
      const cur=attachments.find(x=>x.id===b.dataset.aretry);
      if(!cur||cur.status!=='failed')return;
      cur.status='uploading';cur.pct=18;renderAttach();sync();animateUpload(cur);
    });
  };

  function animateUpload(item){
    const steps=[24,58,86,100];
    let i=0;
    const tick=()=>{
      const cur=attachments.find(x=>x.id===item.id);
      if(!cur||cur.status!=='uploading')return;
      cur.pct=steps[i++];
      if(cur.pct>=100){cur.status='ready';renderAttach();sync();return}
      renderAttach();sync();
      setTimeout(tick,260);
    };
    setTimeout(tick,220);
  }

  function addFiles(fileList){
    if(form.classList.contains('is-busy'))return;
    const files=Array.from(fileList||[]);
    if(!files.length)return;
    if(hasActiveFile()){
      toast('Only 1 file per message',{info:true});
      return;
    }
    if(files.length>1){
      toast('Only 1 file per message — added the first one',{info:true});
    }
    const f=files[0];
    const okExt=/\.(pdf|docx|xlsx|jpe?g|png)$/i.test(f.name);
    const isEmpty=f.size===0;
    const over=f.size>10*1024*1024;
    const sz=f.size<1024*1024?`${Math.max(1,Math.round(f.size/1024))} KB`:`${(f.size/(1024*1024)).toFixed(1)} MB`;
    const status=isEmpty?'empty':!okExt?'unsupported':over?'oversize':'uploading';
    const rec={id:'f'+(++seqId),kind:'file',name:f.name,size:sz,status,pct:12};
    // Replace any existing error chip cleanly; keep strictly 1 file
    attachments=[rec];
    if(status==='uploading')animateUpload(rec);
    renderAttach();sync();
  }

  if(upBtn&&fileIn){
    let uTip=null,uTipT=0;
    const hideUTip=now=>{
      clearTimeout(uTipT);
      if(!uTip)return;
      uTip.classList.remove('is-on');
      if(now)uTip.hidden=true;
      else setTimeout(()=>{if(uTip&&!uTip.classList.contains('is-on'))uTip.hidden=true},140);
    };
    const showUTip=()=>{
      if(matchMedia('(max-width:767px)').matches||form.classList.contains('is-busy'))return;
      if(!uTip){
        uTip=document.createElement('div');
        uTip.className='navtip b01-utooltip';
        uTip.id='home-upload-tip';
        uTip.setAttribute('role','tooltip');
        uTip.hidden=true;
        uTip.innerHTML='<strong>Drop a booking, brief or screenshot to draft a trip</strong><span>PDF, DOCX, XLSX, JPG or PNG · 1 file, up to 10 MB</span>';
        document.body.append(uTip);
        upBtn.setAttribute('aria-describedby','home-upload-tip');
      }
      uTip.hidden=false;
      const r=upBtn.getBoundingClientRect(),w=uTip.offsetWidth,h=uTip.offsetHeight;
      let left=Math.max(12,Math.min(r.left,innerWidth-w-12));
      let top=r.bottom+8;
      if(top+h>innerHeight-12)top=Math.max(12,r.top-h-8);
      uTip.style.left=Math.round(left)+'px';
      uTip.style.top=Math.round(top)+'px';
      requestAnimationFrame(()=>uTip.classList.add('is-on'));
    };
    upBtn.addEventListener('pointerenter',e=>{if(e.pointerType==='touch')return;clearTimeout(uTipT);uTipT=setTimeout(showUTip,180)});
    upBtn.addEventListener('pointerleave',()=>hideUTip(false));
    upBtn.addEventListener('focusin',()=>{if(upBtn.matches(':focus-visible'))showUTip()});
    upBtn.addEventListener('focusout',()=>hideUTip(false));
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&uTip&&!uTip.hidden)hideUTip(true)});
    upBtn.onclick=()=>{
      hideUTip(true);
      if(form.classList.contains('is-busy'))return;
      if(hasActiveFile()){toast('Only 1 file per message',{info:true});return}
      fileIn.click();
    };
    fileIn.onchange=()=>{addFiles(fileIn.files);fileIn.value=''};
  }

  // Drag & drop files directly onto home composer
  form.addEventListener('dragover',e=>{if(form.classList.contains('is-busy'))return;e.preventDefault();form.classList.add('is-drag')});
  form.addEventListener('dragleave',()=>form.classList.remove('is-drag'));
  form.addEventListener('drop',e=>{e.preventDefault();form.classList.remove('is-drag');if(e.dataTransfer&&e.dataTransfer.files)addFiles(e.dataTransfer.files)});

  if($('#starters')){
    $('#starters').innerHTML=STARTERS.map((s,i)=>`<button type="button" class="card card--line starter" data-i="${i}"><span class="ph"><img src="img/${s.img}" alt=""></span><strong>${s.t}</strong><span class="sub num">${s.s}</span></button>`).join('');
    $$('.starter').forEach(b=>b.onclick=()=>fill(STARTERS[+b.dataset.i].q));
  }
  ta.addEventListener('paste',e=>{
    const items=e.clipboardData&&e.clipboardData.items?Array.from(e.clipboardData.items):[];
    const imgItem=items.find(it=>it.kind==='file'&&/^image\/(png|jpeg)$/i.test(it.type));
    if(imgItem){
      const blob=imgItem.getAsFile();
      if(blob){
        e.preventDefault();
        const ext=imgItem.type==='image/png'?'png':'jpg';
        addFiles([new File([blob],`Screenshot.${ext}`,{type:imgItem.type})]);
        return;
      }
    }
    const txt=(e.clipboardData&&e.clipboardData.getData('text'))||'';
    const nextLen=ta.value.length-(ta.selectionEnd-ta.selectionStart)+txt.length;
    if(nextLen>3000){
      setTimeout(()=>{
        if(ta.value.length>=3000){toast('Up to 3,000 characters per message. Extra text wasn’t added — attach a longer brief as a file.',{info:true,ms:4500});sync()}
      },0);
    }
  });
  ta.addEventListener('input',()=>{simLen=0;sync()});
  ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();go()}});
  form.addEventListener('submit',e=>{e.preventDefault();go()});

  function unlockComposer(){
    form.classList.remove('is-busy');box.classList.remove('is-busy');form.removeAttribute('aria-busy');
    ta.readOnly=false;if(upBtn)upBtn.disabled=false;
    send.innerHTML=ic('i-up');send.setAttribute('aria-label','Send');
    sync();
  }

  function showGuestDraftExit(){
    if(signedIn)return;
    let bar=$('#b01-guest-drafts');
    if(!bar){
      bar=document.createElement('div');
      bar.id='b01-guest-drafts';
      bar.className='b01-guest-drafts';
      bar.setAttribute('role','status');
      const trips=(window.DVStore&&DVStore.getTrips?DVStore.getTrips():[]).slice(0,1);
      const t1=trips[0]||{id:'wuyuan',name:'Wuyuan, 3 days'};
      bar.innerHTML=`<a class="btn btn--s btn--line" href="trip.html#tid=${encodeURIComponent(t1.id)}">Return to your current trip</a>`;
      form.insertAdjacentElement('afterend',bar);
    }
    bar.hidden=false;
  }

  function openQuotaModal(){
    if(window.DVAuth){
      DVAuth.open({
        mode:'guest',
        scene:'newtrip',
        opener:send,
        onSuccess:()=>{
          signedIn=true;
          const bar=$('#b01-guest-drafts');if(bar)bar.hidden=true;
          if(window.DVNav)DVNav.account(true,window.DVStore?DVStore.getUser().name:'Kai Lin');
          toast('Signed in — your text and file are saved');
        },
        onClose:()=>showGuestDraftExit()
      });
      return;
    }
    dialog({
      title:'Sign in to create more trips',
      body:'Guests can create 1 free detailed trip. Sign in to keep your text and file right here and create more trips.',
      ok:'Sign in',
      cancel:'Stay here',
      opener:send,
      onOk:()=>{location.href='auth.html?return=home.html#guest'},
      onCancel:()=>showGuestDraftExit()
    });
  }

  function go({simFail=false,simQuota=false}={}){
    if(send.disabled||form.classList.contains('is-busy'))return;
    // 60s > 5 successful sends rate limit (exempts timeouts & quota modal)
    const now=Date.now();
    let recentSends=[];
    try{recentSends=JSON.parse(sessionStorage.getItem('dvgo-b01-sends')||'[]').filter(t=>now-t<60000)}catch(_){}
    if(!simFail&&!simQuota&&recentSends.length>=5){
      const waitS=Math.max(1,Math.ceil((60000-(now-recentSends[0]))/1000));
      toast(`Too many requests. Please try again in ${waitS}s.`,{info:true,ms:4000});
      return;
    }
    form.classList.add('is-busy');box.classList.add('is-busy');form.setAttribute('aria-busy','true');
    ta.readOnly=true;if(upBtn)upBtn.disabled=true;send.disabled=true;
    send.innerHTML='<i class="spin"></i>';send.setAttribute('aria-label','Sending');
    $('#live').textContent='Starting your trip…';
    if(simQuota){
      setTimeout(()=>{unlockComposer();openQuotaModal()},220);
      return;
    }
    if(simFail){
      setTimeout(()=>{
        unlockComposer();
        toast('Couldn’t start your trip. Your text and file are saved — please try again.',{info:true,ms:6000});
      },420);
      return;
    }
    const raw=ta.value.trim();
    let dest='trip.html#stage=vague';
    if(window.DVIntent){
      const intent=DVIntent.classify(raw,attachments);
      DVIntent.saveIntake(intent);
      const qParam=encodeURIComponent(raw);
      if(intent.stage==='vague'){
        dest=`trip.html#stage=vague&q=${qParam}`;
      }else if(intent.stage==='overview'||intent.stage==='daysonly'||intent.stage==='over14'||intent.stage==='single_item'||intent.stage==='skeleton'||intent.stage==='grayexpo'||intent.stage==='noncn'||intent.stage==='tibet'||intent.stage==='inject'){
        dest=`trip.html#intent=${intent.stage}&q=${qParam}`;
      }else if(intent.stage==='full'&&window.DVStore){
        const created=DVStore.createTrip(DVIntent.buildTripRecord(intent));
        dest=`trip.html#tid=${encodeURIComponent(created.id)}&gen=1`;
      }
    }
    recentSends.push(now);
    try{sessionStorage.setItem('dvgo-b01-sends',JSON.stringify(recentSends))}catch(_){}
    if(!H.get('hold'))setTimeout(()=>{location.href=dest},520);
  }

  // Equal-weight Cookie Preference Bar (persisted in DVStore + sessionStorage)
  const ckBar=$('#cookie-bar');
  if(ckBar){
    let ck=user.cookiePref||null;
    if(!ck){try{ck=sessionStorage.getItem('dvgo-cookie-pref')}catch(_){}}
    if(ck&&DEMO!=='cookie')ckBar.hidden=true;
    const saveCk=(v)=>{
      if(window.DVStore)DVStore.setUser({cookiePref:v});
      try{sessionStorage.setItem('dvgo-cookie-pref',v)}catch(_){}
      ckBar.hidden=true;
      toast(v==='reject'?'Saved: essential cookies only':'Privacy preferences saved');
    };
    $('#cookie-reject').onclick=()=>saveCk('reject');
    $('#cookie-accept').onclick=()=>saveCk('accept');
  }

  // Continue planning: reflect user's latest active trip from DVStore (if section present)
  if($('#continue')){
    const contTrips=window.DVStore?DVStore.getTrips().filter(t=>t.when!=='past'):[];
    const latestTrip=contTrips[0];
    if(latestTrip){
      const link=$('#continue .tripcard');
      if(link)link.href=latestTrip.id==='wuyuan'?'trip.html':`trip.html#tid=${encodeURIComponent(latestTrip.id)}`;
      const img=$('#continue .tripcard img');
      if(img&&latestTrip.img)img.src=`img/${latestTrip.img}`;
      $('#cont-name').textContent=latestTrip.name;
      $('#cont-meta').textContent=`${DV.range(DV.toDate(latestTrip.start),Math.max(0,(latestTrip.days||3)-1))} · ${DV.paxText(latestTrip.pax)}`;
    }else{
      $('#cont-name').textContent=T.name;$('#cont-meta').textContent=`${DV.range(tStart)} · ${DV.paxText(T.pax)}`;
    }
  }

  if(!signedIn||DEMO==='quota'){
    $('#continue')?.remove();
    signedOutRail();
  }
  const sample=STARTERS[0].q;
  if(DEMO==='multi'){
    const isZh=window.DVLang&&DVLang.zh;
    ta.value=isZh
      ?'我们需要为 8 位欧洲客户安排 4 月 15 日至 21 日的中国商务与文化行程：前 3 天在广州广交会附近住 6 间安静酒店、配两台商务车和 2 名双语口译；后 4 天乘高铁转景德镇与婺源慢游陶瓷古村与茶山，请结合附件需求书起草方案。'
      :'Planning a 7-day China business and cultural trip for 8 European guests from Apr 15 to Apr 21: 3 days near Canton Fair in Guangzhou (6 quiet rooms, 2 MPVs, 2 interpreters), then 4 days by high-speed rail in Jingdezhen and Wuyuan. Please use the attached brief.';
    simLen=0;
    attachments=[
      {id:'m1',kind:'file',name:isZh?'展馆高清平面图集.pdf':'Venue_Blueprints_Raw.pdf',size:'14.6 MB',status:'oversize'}
    ];
    renderAttach();sync();
  }
  else if(DEMO==='sendfail'){
    const isZh=window.DVLang&&DVLang.zh;
    ta.value=isZh
      ?'下周去上海参展 4 天，需要双语口译、机场接送与客户晚宴安排，酒店尽量靠近虹桥国家会展中心。'
      :'4 days in Shanghai next week for a trade show — need an interpreter, airport pickup and client dinner near NECC.';
    attachments=[{id:'sf1',kind:'file',name:isZh?'2027上海参展行程表.pdf':'Shanghai_Expo_Schedule.pdf',size:'2.4 MB',status:'ready'}];
    renderAttach();sync();go({simFail:true});
  }
  else if(DEMO==='quota'){
    const isZh=window.DVLang&&DVLang.zh;
    ta.value=isZh
      ?'下周去上海参展 4 天，需要展位口译、机场接送与客户晚宴安排。'
      :'4 days in Shanghai next week for a trade show — need an interpreter, airport pickup and client dinner.';
    attachments=[{id:'qt1',kind:'file',name:isZh?'上海参展清单.pdf':'Shanghai_Brief.pdf',size:'1.6 MB',status:'ready'}];
    renderAttach();sync();go({simQuota:true});
  }
  else if(H.get('q')){fill(H.get('q'));if(H.get('auto')==='1')setTimeout(()=>go(),120)}
  else if(DEMO==='focus'||location.hash==='#new'){ta.focus();sync()}
  else if(DEMO==='typed')fill(sample);
  else if(DEMO==='sending'){const isZh=window.DVLang&&DVLang.zh;ta.value=isZh?'一月两个人去婺源慢游 3 天，喜欢古村和茶山，行程轻松一些。':sample;sync();go()}
  else sync();
}

/* ================= 行程列表（直连 DVStore 持久化读写） ================= */
function trips(){
  const u=window.DVStore?DVStore.getUser():{signedIn:true};
  const area=$('#area'),segEl=$('#seg'),h1=$('h1');
  if(DEMO==='login'||u.signedIn===false){
    signedOutRail();
    segEl.hidden=true;
    area.innerHTML=`<div class="state" data-state="login"><h2>Sign in to see your trips</h2><p>Your saved plans, drafts and shared links stay together in your account.</p><div class="state-act"><a class="btn btn--m btn--brand" href="auth.html?return=trips.html#entry">Sign in</a></div></div>`;
    return;
  }
  const ST={plan:['i-pencil','','Planning'],quote:['i-send','','Quote requested'],booked:['i-ok','st--ok','Booked']};
  const fmtTrip=t=>{
    const d=DV.toDate(t.start);
    const meta=`${DV.range(d,Math.max(0,(t.days||3)-1))}, ${d.getFullYear()} · ${DV.paxText(t.pax)}`;
    const st=t.id==='wuyuan'&&T.sent.length?'quote':(t.st||'plan');
    const href=t.id==='wuyuan'?'trip.html':`trip.html#tid=${encodeURIComponent(t.id)}`;
    return {...t,meta,st,href};
  };
  let list=window.DVStore?DVStore.getTrips().map(fmtTrip):[];
  let filter='all',mode=DEMO==='loading'?'loading':DEMO==='loadfail'?'loadfail':'ready';
  if(DEMO==='empty')list=[];
  if(DEMO==='filtered'){list=list.filter(t=>t.when==='up');filter='past'}
  const setSeg=seg(segEl,f=>{filter=f;render()});
  const card=t=>{const s=ST[t.st]||ST.plan;return `<article class="card tcard" data-id="${t.id}"><a class="tcard-link" href="${t.href}"><div class="ph"><img src="img/${t.img}" alt=""></div><h4>${esc(t.name)}</h4><p class="num">${t.meta}</p></a><div class="card-foot"><span class="st ${s[1]}">${ic(s[0])}${s[2]}</span><button type="button" class="more" aria-label="More for ${esc(t.name)}" aria-haspopup="menu" aria-expanded="false">${ic('i-more','ic-18')}</button></div></article>`};
  function render(focusId){
    segEl.hidden=mode==='ready'&&!list.length;
    area.setAttribute('aria-busy',mode==='loading');
    if(mode==='loading'){area.innerHTML=`<div class="tgrid" data-state="loading"><span class="vh">Loading your trips</span>${'<div class="card sk-card"><i class="sk-b sk-ph"></i><i class="sk-b sk-l"></i><i class="sk-b sk-l"></i></div>'.repeat(6)}</div>`;return}
    if(mode==='loadfail'){area.innerHTML=failState('trips');$('[data-retry]',area).onclick=()=>{mode='loading';render();setTimeout(()=>{mode='ready';render();h1.focus()},900)};return}
    if(!list.length){
      area.innerHTML=`<div class="state state--cat" data-state="empty">${cat('trips','lg')}<h2>Your trips will live here</h2><p>Tell DVGO where you’d like to go and it drafts a day-by-day plan you can change by chatting. Here are three ways to start.</p></div><div class="starters">${STARTERS.map(s=>`<a class="card starter" href="home.html#q=${encodeURIComponent(s.q)}"><span class="ph"><img src="img/${s.img}" alt=""></span><strong>${s.t}</strong><span class="sub num">${s.s}</span></a>`).join('')}</div>`;return}
    const shown=list.filter(t=>filter==='all'||t.when===filter);
    if(!shown.length){
      area.innerHTML=`<div class="state state--cat" data-state="filtered">${cat('search','md')}<h2>${filter==='past'?'No past trips yet':'No upcoming trips right now'}</h2><p>${filter==='past'?'Trips move here after their end date.':'Try switching back to see all saved trips.'}</p><div class="state-act"><button type="button" class="btn btn--s btn--brand-soft" data-clear>Show all trips</button></div></div>`;
      $('[data-clear]',area).onclick=()=>{setSeg('all');$('.day.is-on',segEl).focus()};return}
    area.innerHTML=`<div class="tgrid" data-state="list">${shown.map(card).join('')}</div>`;
    $$('.more',area).forEach(b=>b.onclick=()=>openMenu(b));
    if(focusId){const b=$(`[data-id="${focusId}"] .more`,area);b&&b.focus({preventScroll:true})}
  }
  function openMenu(btn){
    const id=btn.closest('.tcard').dataset.id,t=list.find(x=>x.id===id);
    menu(btn,[
      {icon:'i-pencil',label:'Rename',run:()=>dialog({title:'Rename trip',ok:'Save',field:{label:'Trip name',value:t.name},validate:v=>v?'':'Give the trip a name',onOk:v=>{t.name=v;if(window.DVStore)DVStore.updateTrip(id,{name:v});render(id);if(id==='wuyuan'){T.name=v;DV.save(T);$$('[data-name]').forEach(e=>e.textContent=v)}return $(`[data-id="${id}"] .more`)}})},
      {icon:'i-copy',label:'Duplicate',run:()=>{const c=window.DVStore?fmtTrip(DVStore.duplicateTrip(id)):{...t,id:'c_'+Date.now(),name:'Copy of '+t.name,st:'plan'};list.splice(list.indexOf(t)+1,0,c);render(id);toast('Trip duplicated',{undo:()=>{if(window.DVStore)DVStore.deleteTrip(c.id);list=list.filter(x=>x.id!==c.id);render(id)}})}},
      {icon:'i-trash',label:'Delete',danger:true,sep:true,run:()=>dialog({title:`Delete “${t.name}”?`,body:'This deletes the trip and its chat for good. Anything you’ve already booked stays booked.',ok:'Delete trip',danger:true,onOk:()=>{if(window.DVStore)DVStore.deleteTrip(id);list=list.filter(x=>x.id!==id);render();toast('Trip deleted');return h1}})}]);
  }
  setSeg(filter);
}

/* ================= 订单列表（直连 DVStore + DVORD 实时单据 + B08 v2.0「询价单」分页签） ================= */
function bookings(){
  const ST={pay:['i-wait','st--warn','Waiting for payment'],wait:['i-wait','st--warn','Awaiting confirmation'],ok:['i-ok','st--ok','Confirmed'],done:['i-check','','Completed'],off:['i-cancelled','','Cancelled']};
  const D=DVORD,topay=DEMO==='topay';
  const B08=H.get('b08')||'';
  const initTab=(H.get('tab')==='quotes'||location.hash==='#quotes'||/^quotes/.test(B08))?'quotes':'up';
  const u=window.DVStore?DVStore.getUser():{signedIn:true};
  const liveOrders=D.list;
  const hasPaidQuote=liveOrders.some(o=>o.id===D.quoteOrder.id);
  const fmtOrdAmt=(o,v)=>(o.currency&&o.currency!=='USD')?`${o.currency} ${Math.round(v).toLocaleString('en-US')}`:DV.usd(v);
  const orders=[...(topay&&!hasPaidQuote?[D.quoteOrder]:[]),...liveOrders].map(o=>({...o,amt:o.refund?`${fmtOrdAmt(o,o.refund.amt)} refunded`:fmtOrdAmt(o,D.total(o))}));

  const PKG_LABELS={full:'Custom trip',brief:'Custom brief',route:'Route tweak'};
  const QST_META={
    awaiting:{cls:'qtag',label:'Awaiting quote'},
    withdrawn:{cls:'qtag qtag--warn',label:'Withdrawn'},
    quoted:{cls:'qtag qtag--brand',label:'Quoted'},
    confirmed:{cls:'qtag qtag--ok',label:'Confirmed'},
    closed:{cls:'qtag',label:'Closed'}
  };

  function buildQuoteList(){
    if(B08==='quotes-empty')return [];
    const qMap=D.quotes;
    const list=[];
    for(const [ref,q] of Object.entries(qMap)){
      if(!q||!q.sups||!q.sups.length)continue;
      const supId=q.sups[0];
      const supObj=(q.supInfo&&q.supInfo[supId])||D.SUPS[supId]||{name:supId,base:''};
      const status=D.quoteStatusOf(ref,q);
      const bucket=D.quoteFilterBucket(status);
      const offer=q.quote&&q.quote[supId];
      const hasValidOffer=Boolean(offer&&!offer.withdrawn&&offer.total>0);
      const over7d=hasValidOffer&&offer.at&&(Date.now()-new Date(offer.at).getTime()>7*86400e3);
      let priceStr='';
      if(hasValidOffer){
        priceStr=offer.currency&&offer.currency!=='USD'?`${offer.currency} ${offer.total.toLocaleString('en-US')}`:DV.usd(offer.total);
      }
      const updatedIso=q.updatedAt||(offer&&offer.at)||q.sent||D.NOW;
      list.push({
        ref,q,supId,supName:supObj.name,
        title:q.trip||'Custom request',
        dest:q.dest||'',
        sum:q.sum||'',
        img:q.img||'hero.jpg',
        pkg:q.packageType||'full',
        status,bucket,
        unread:Boolean(q.unread),
        tripDirty:Boolean(q.tripDirty&&!q.closed&&!q.tripDeleted),
        tripDeleted:Boolean(q.tripDeleted),
        expired:Boolean(q.expired),
        over7d,
        priceStr,
        updatedIso,
        ts:new Date(updatedIso).getTime()||0
      });
    }
    return list.sort((a,b)=>b.ts-a.ts);
  }

  let filter=initTab;
  let qFilter='all';
  let qQuery='';
  let qFail=B08==='quotes-fail';
  let qDebounce=0;
  let mode={loading:'loading',loadfail:'loadfail',empty:'empty',login:'login'}[DEMO]||(u.signedIn===false?'login':'ready');
  const area=$('#area'),segEl=$('#seg'),h1=$('h1');
  const setSeg=seg(segEl,f=>{filter=f;render()});

  const row=o=>{const s=ST[o.status]||ST.ok;return `<li><a class="stop brow${o.status==='off'?' is-off':''}" href="order.html#id=${o.id}"><div class="ph"><img src="img/${o.img}" alt=""></div><div><h4>${esc(o.name)}</h4><p class="time num"><span class="st ${s[1]}">${ic(s[0])}${s[2]}</span><span class="when">${o.type} · ${o.short}</span></p><p class="of">${esc(o.trip)}</p></div><div class="end"><span class="num">${o.amt}</span></div></a></li>`};
  const due=()=>{const o=D.quoteOrder,t=D.payDue();return `<div class="due" data-state="due"><div class="due-main"><p class="due-h">${ic('i-wait')}<b>Finish paying for your Shandong plan</b></p><p class="sub num">${DV.usd(D.total(o))} · <span id="due-left">${D.left(t)}</span> left to pay. Nothing has been charged yet.</p></div><div class="due-acts"><a class="btn btn--m btn--line" href="order.html#id=${o.id}">View order</a><a class="btn btn--m btn--brand" href="checkout.html#kind=quote&id=Q-530914&oid=${o.id}">Pay ${DV.usd(D.total(o))}</a></div></div>`};

  function quoteRow(item){
    const sm=QST_META[item.status]||QST_META.awaiting;
    const pkgLbl=PKG_LABELS[item.pkg]||'Custom trip';
    const priceHtml=item.priceStr?(window.DV&&DV.ui&&DV.ui.price?DV.ui.price(item.priceStr,{tier:'card'}):`<b class="num">${esc(item.priceStr)}</b>`):'';
    const showAgain=item.status==='closed'&&!item.expired;
    return `<li class="qcard${item.status==='closed'?' is-closed':''}" data-qref="${esc(item.ref)}">
      <div class="ph"><img src="img/${esc(item.img)}" alt=""></div>
      <div class="qcard-main">
        <div class="qcard-tags">
          ${DV.ui.tag({text:pkgLbl,cls:'qtag'})}
          ${item.tripDirty?DV.ui.tag({text:'Trip updated',cls:'qtag qtag--warn'}):''}
          ${item.tripDeleted?DV.ui.tag({text:'Original trip deleted',cls:'qtag'}):''}
        </div>
        <h4 class="qcard-title"><a class="qcard-link" href="quote.html#id=${encodeURIComponent(item.ref)}">${esc(item.title)}</a><span class="qcard-ref num">${esc(item.ref)}</span></h4>
        <p class="qcard-sub">${esc(item.supName)}${item.sum?` · ${esc(item.sum)}`:''}</p>
        <p class="qcard-foot num">${esc(D.rel(item.updatedIso))}</p>
      </div>
      <div class="qcard-end">
        <span class="${sm.cls}">${item.unread?'<i class="qdot" aria-hidden="true"></i>':''}${esc(sm.label)}</span>
        ${priceHtml?`<div class="qcard-price">${priceHtml}${item.over7d?'<span class="qcard-stale">Sent over 7 days ago</span>':''}</div>`:''}
        ${showAgain?`<button type="button" class="btn btn--s btn--brand-soft" data-q-again="${esc(item.ref)}">Request again</button>`:''}
      </div>
    </li>`;
  }

  function renderQuotesTab(){
    const allQ=buildQuoteList();
    const pills=[
      ['all','All'],
      ['awaiting','Awaiting quote'],
      ['quoted','Quoted'],
      ['confirmed','Confirmed'],
      ['closed','Closed']
    ];
    const qLow=qQuery.trim().toLowerCase();
    const shown=allQ.filter(it=>{
      if(qFilter!=='all'&&it.bucket!==qFilter)return false;
      if(qLow){
        const hay=`${it.title} ${it.dest} ${it.ref} ${it.supName} ${it.sum}`.toLowerCase();
        if(!hay.includes(qLow))return false;
      }
      return true;
    });

    const barHtml=`<div class="qbar">
      <div class="chips" role="tablist" aria-label="Filter quotes">
        ${pills.map(([k,lbl])=>`<button type="button" class="chip chip--s${qFilter===k?' is-on':''}" role="tab" aria-selected="${qFilter===k}" data-qf="${k}">${lbl}</button>`).join('')}
      </div>
      <div class="input-group qsearch">
        <input type="text" class="input" id="q-search" value="${esc(qQuery)}" placeholder="Search destination, ref or supplier" aria-label="Search quotes">
        ${qQuery?'<button type="button" class="input-group-act" id="q-search-clr">Clear</button>':''}
      </div>
    </div>`;

    let bodyHtml='';
    if(qFail){
      bodyHtml=`<div class="state state--cat" data-state="loadfail" role="alert">${cat('offline','md')}<h2>Couldn’t load quotes</h2><p>Your quote requests are safe. Try loading again.</p><div class="state-act"><button type="button" class="btn btn--m btn--line" id="q-retry">Try again</button></div></div>`;
    }else if(!allQ.length){
      bodyHtml=`<div class="state state--cat" data-state="empty">${cat('quote','lg')}<h2>No quote requests yet</h2><p>Request free quotes from local suppliers inside any trip.</p><div class="state-act"><a class="btn btn--m btn--brand" href="trips.html">Go to Trips</a></div></div>`;
    }else if(!shown.length){
      bodyHtml=`<div class="state state--cat" data-state="filtered">${cat('search','md')}<h2>No matching requests</h2><p>Try clearing your filter or search terms.</p><div class="state-act"><button type="button" class="btn btn--s btn--brand-soft" id="q-clear-all">Show all quotes</button></div></div>`;
    }else{
      bodyHtml=`<ul class="blist" data-state="quotes-list">${shown.map(quoteRow).join('')}</ul>`;
    }

    area.innerHTML=barHtml+bodyHtml;
    $$('[data-qf]',area).forEach(b=>b.onclick=()=>{qFilter=b.dataset.qf;renderQuotesTab()});
    const sin=$('#q-search',area);
    if(sin){
      sin.oninput=e=>{
        qQuery=e.target.value;
        clearTimeout(qDebounce);
        qDebounce=setTimeout(()=>{
          const pos=sin.selectionStart;
          renderQuotesTab();
          const s2=$('#q-search',area);
          if(s2){s2.focus();try{s2.setSelectionRange(pos,pos)}catch(_){}}
        },300);
      };
    }
    const clr=$('#q-search-clr',area);
    if(clr)clr.onclick=()=>{qQuery='';renderQuotesTab();$('#q-search',area)?.focus()};
    const clrAll=$('#q-clear-all',area);
    if(clrAll)clrAll.onclick=()=>{qFilter='all';qQuery='';renderQuotesTab()};
    const rty=$('#q-retry',area);
    if(rty)rty.onclick=()=>{qFail=false;renderQuotesTab()};

    $$('[data-q-again]',area).forEach(btn=>btn.onclick=e=>{
      e.preventDefault();e.stopPropagation();
      const ref=btn.dataset.qAgain;
      const item=allQ.find(x=>x.ref===ref);
      if(!item||!window.DVB08QuoteFlow)return;
      const ask=item.q.ask||[];
      const findAsk=re=>{const row=ask.find(([k])=>re.test(String(k||'')));return row?String(row[1]||''):''};
      const paxRaw=findAsk(/traveller|people|guest|人数|出行人/i)||item.sum;
      const adM=paxRaw.match(/(\d+)\s*(?:adult|成人)/i);
      const chM=paxRaw.match(/(\d+)\s*(?:child|儿童)/i);
      const totM=paxRaw.match(/(\d+)/);
      const adults=adM?Math.max(1,+adM[1]):(totM?Math.max(1,+totM[1]):2);
      const children=chM?Math.max(0,+chM[1]):0;
      const origNote=findAsk(/^notes?|补充|备注/i);
      const origWhen=findAsk(/length|date|日期/i)||item.sum.split(' · ')[0]||'';
      if(item.pkg==='brief'){
        DVB08QuoteFlow.openBriefDrawer({
          dest:item.dest||item.title.split(' · ')[0],
          whenText:origWhen,
          adults,children,
          note:origNote,showNote:Boolean(origNote),
          excludeSupIds:[item.supId],
          opener:btn
        });
      }else{
        DVB08QuoteFlow.openQuoteDrawer('',{
          packageType:'full',
          excludeSupIds:[item.supId],
          note:origNote,showNote:Boolean(origNote),
          customSnap:{
            title:item.title,dest:item.dest,place:item.dest,
            dates:item.sum.split(' · ')[0]||'',
            pax:adults+children,adults,children,
            dayCount:(item.q.sentSnap&&item.q.sentSnap.dayCount)||4,
            img:item.img,tripId:item.tripDeleted?'':(item.q.tripId||''),stopNames:[]
          },
          opener:btn
        });
      }
    });
  }

  function render(){
    segEl.hidden=mode==='empty'||mode==='login';
    area.setAttribute('aria-busy',mode==='loading');
    if(mode==='loading'){area.innerHTML=`<ul class="blist" data-state="loading"><li class="vh">Loading your bookings</li>${'<li class="stop sk-card sk-row"><i class="sk-b sk-ph"></i><div><i class="sk-b sk-l"></i><i class="sk-b sk-l"></i></div></li>'.repeat(4)}</ul>`;return}
    if(mode==='loadfail'){area.innerHTML=failState('bookings');$('[data-retry]',area).onclick=()=>{mode='loading';render();setTimeout(()=>{mode='ready';render();h1.focus()},900)};return}
    if(mode==='login'){
      area.innerHTML=`<div class="state" data-state="login"><h2>Sign in to see your bookings</h2><p>Your orders, vouchers and receipts are kept with your account, along with any quotes you’ve asked for.</p><div class="state-act"><a class="btn btn--m btn--brand" href="auth.html?return=bookings.html#entry">Sign in</a></div></div>`;
      return}
    if(mode==='empty'){
      area.innerHTML=`<div class="state state--cat" data-state="empty">${cat('bookings','lg')}<h2>Your bookings will show up here</h2><p>Once you book something from a trip, you’ll find the order, its voucher and the receipt on this page.</p><div class="state-act"><a class="btn btn--m btn--brand" href="trips.html">Go to Trips</a></div></div>`;return}
    if(filter==='quotes'){
      renderQuotesTab();
      return;
    }
    const shown=orders.filter(o=>o.tab===filter);
    area.innerHTML=(topay&&!hasPaidQuote&&filter==='up'?due():'')+`<ul class="blist" data-state="list">${shown.map(row).join('')}</ul>`;
  }
  if(mode==='login')signedOutRail();
  setSeg(initTab);
  if(topay&&!hasPaidQuote){const tick=setInterval(()=>{const el=$('#due-left');if(!el)return;const t=DVORD.payDue();el.textContent=DVORD.left(t);
    if(DVORD.leftS(t)<=0){clearInterval(tick);const c=$('.due');c.querySelector('.due-h b').textContent='Your Shandong order closed';c.querySelector('.sub').textContent='It wasn’t paid in time, so nothing was charged. The quote is still there if you want to start again.';c.querySelector('.due-acts').innerHTML=`<a class="btn btn--m btn--line" href="quote.html#id=Q-530914">Go back to the quote</a>`;c.dataset.state='closed'}},1000)}
}

/* ================= 账户（全量持久化至 DVStore，零死链占位，对齐 B01 v4.0.4 与 B02 v3.0 去假注销） ================= */
function you(){
  const u=window.DVStore?DVStore.getUser():{signedIn:true,name:'Kai Lin',email:'kai.lin@dvgo.travel',currency:'USD',notify:true,isSupplier:false};
  const LANG_ITEMS=[
    {value:'en',label:'English',lang:'en',html:'<span lang="en" translate="no">English</span>'},
    {value:'zh',label:'简体中文',lang:'zh-CN',html:'<span lang="zh-CN" translate="no">简体中文</span>'},
    {value:'zh-Hant',label:'繁體中文',lang:'zh-Hant',html:'<span lang="zh-Hant" translate="no">繁體中文</span>'},
    {value:'ja',label:'日本語',lang:'ja',html:'<span lang="ja" translate="no">日本語</span>'},
    {value:'fr',label:'Français',lang:'fr',html:'<span lang="fr" translate="no">Français</span>'}
  ];
  const CUR_ITEMS=[
    {value:'USD',label:'US dollar (USD)'},
    {value:'CNY',label:'Chinese yuan (CNY)'}
  ];
  const curLang=(window.DVLang&&DVLang.lang)||'en';
  const curCode=(DV.CUR_MAP[u.currency||'USD']||DV.CUR_MAP.USD).code;
  const langItemOf=code=>LANG_ITEMS.find(x=>x.value===code)||LANG_ITEMS[0];
  const curItemOf=code=>CUR_ITEMS.find(x=>x.value===code)||CUR_ITEMS[0];

  function prefSelectRow({k,title,sub,valText,valAttrs='',idPrefix='pref'}){
    const lblId=`${idPrefix}-${k}-l`;
    return `<div class="field has-act field--select" data-k="${k}"><span class="field-name" id="${lblId}">${title}</span><span class="field-val sub">${sub}</span>${DV.ui.selectBtn({cls:'field-act field-select',text:valText,attrs:`data-pref-select="${k}" aria-labelledby="${lblId}"${valAttrs?' '+valAttrs:''}`})}</div>`;
  }

  function bindPrefSelects(root,state,onCurSaved){
    const langBtn=$('[data-pref-select="lang"]',root);
    const curBtn=$('[data-pref-select="cur"]',root);
    if(langBtn){
      const sp=$('span',langBtn);
      const li=langItemOf(state.lang);
      if(sp){sp.setAttribute('lang',li.lang);sp.setAttribute('translate','no')}
      langBtn.onclick=()=>{
        if(langBtn.disabled)return;
        DV.ui.openSelectMenu({
          anchor:langBtn,
          label:'Language',
          items:LANG_ITEMS,
          value:state.lang,
          align:'right',
          onSelect:(code,it)=>{
            if(!code||code===state.lang)return;
            state.lang=code;
            const s=$('span',langBtn);
            if(s&&it){s.setAttribute('lang',it.lang);s.setAttribute('translate','no')}
            langBtn.disabled=true;
            toast('Saved');
            if(window.DVLang)setTimeout(()=>DVLang.set(code),240);
          }
        });
      };
    }
    if(curBtn){
      curBtn.onclick=()=>{
        if(curBtn.disabled)return;
        DV.ui.openSelectMenu({
          anchor:curBtn,
          label:'Currency',
          items:CUR_ITEMS,
          value:state.curCode,
          align:'right',
          onSelect:(code)=>{
            if(!code||code===state.curCode)return;
            curBtn.disabled=true;
            setTimeout(()=>{
              state.curCode=code;
              if(window.DVStore)DVStore.setCurrency(code);
              if(onCurSaved)onCurSaved();
              const nextBtn=$('[data-pref-select="cur"]',root);
              if(nextBtn)nextBtn.focus({preventScroll:true});
              toast('Saved');
            },180);
          }
        });
      };
    }
  }

  const isGuest=DEMO==='signedout'||u.signedIn===false;
  if(isGuest){
    signedOutRail();
    const wrap=$('.wrap--page')||$('main.panel')||document.body;
    const gState={lang:curLang,curCode};
    wrap.innerHTML=`<header class="b01-guest-head"><h1 tabindex="-1">Sign in to manage your account</h1><p>Keep your trips, quotes, bookings and security settings synced across devices.</p><div class="state-act"><a class="btn btn--m btn--brand" href="auth.html?return=you.html#entry">Sign in</a></div></header>
<section class="sec" aria-labelledby="h-gprefs"><div class="sec-head"><h2 id="h-gprefs">Preferences</h2></div><div class="fields" id="g-guest-prefs"></div></section>
<section class="sec" aria-labelledby="h-gmore"><div class="sec-head"><h2 id="h-gmore">Help and more</h2></div><div class="fields links"><a class="field link" href="#" data-gnote="help"><span class="field-name">Help and support</span><span class="field-val sub">Questions about a booking, a quote or your account</span><svg class="ic ic-18 chev" aria-hidden="true"><use href="#i-chev"/></svg></a><a class="field link" href="#" data-gnote="terms"><span class="field-name">Terms and privacy</span><span class="field-val sub">Terms of service, privacy and cookie policies</span><svg class="ic ic-18 chev" aria-hidden="true"><use href="#i-chev"/></svg></a></div></section>`;
    const renderGuestPrefs=()=>{
      const box=$('#g-guest-prefs',wrap);
      box.innerHTML=
        prefSelectRow({k:'lang',title:'Language',sub:'Interface language',valText:langItemOf(gState.lang).label,idPrefix:'gpref'})+
        prefSelectRow({k:'cur',title:'Currency',sub:'Display currency',valText:curItemOf(gState.curCode).label,idPrefix:'gpref'});
      bindPrefSelects(box,gState,renderGuestPrefs);
    };
    renderGuestPrefs();
    $$('[data-gnote]',wrap).forEach(a=>a.onclick=e=>{
      e.preventDefault();
      if(a.dataset.gnote==='help')DV.openHelpModal(a);
      else if(a.dataset.gnote==='terms')DV.openTermsModal(a);
    });
    return;
  }
  const maskEmail=em=>{
    const s=String(em||'').trim(),at=s.indexOf('@');
    if(at<=0)return s||'';
    const local=s.slice(0,at),dom=s.slice(at);
    return local.length<=2?local[0]+'***'+dom:local[0]+'***'+local[local.length-1]+dom;
  };
  const maskPhone=ph=>{const s=String(ph||'').replace(/\s+/g,'').trim();if(s.length<7)return s;return s.slice(0,3)+'****'+s.slice(-4)};
  const isSup=u.isSupplier||DEMO==='supplier';
  const data={name:String(u.name||'').trim(),email:String(u.email||'').trim(),phone:String(u.phone||'').trim(),lang:curLang,curCode,notify:u.notify!==false};
  const nameField={k:'name',label:'Name',type:'text',ac:'name',check:v=>!v?'Enter your name':(v.length>50?'Keep the name within 50 characters':'')};
  let editingName=false;
  const head=()=>{
    const shownName=data.name||maskEmail(data.email)||maskPhone(data.phone)||'DVGO user';
    const subId=data.email?maskEmail(data.email):(data.phone?maskPhone(data.phone):'Signed in with connected account');
    $('#me-name').textContent=shownName;$('#me-mail').textContent=subId;
    if(data.name){
      const parts=data.name.trim().split(/\s+/).filter(Boolean);
      const l=parts.length>=2&&/^[A-Za-z]/.test(parts[0])&&/^[A-Za-z]/.test(parts[parts.length-1])?(parts[0][0]+parts[parts.length-1][0]).toUpperCase():(parts[0]?.[0]||'D').toUpperCase();
      $('#avatar').textContent=l;
    }else{
      $('#avatar').innerHTML=ic('n-you-line','ic-24');
    }
    if(window.DVNav)DVNav.account(true,data.name);
  };
  const noteText=()=>data.notify?'On · quotes, booking changes and trip reminders':'Off · you’ll still get booking confirmations and receipts';
  function renderProfile(){
    const box=$('#g-profile');
    if(!editingName){
      box.innerHTML=`<div class="field has-act" data-k="name"><span class="field-name">Name</span><span class="field-val">${esc(data.name||'DVGO user')}</span><button type="button" class="btn btn--s btn--line field-act" data-change aria-label="Edit name">Edit</button></div>`;
      $('[data-change]',box).onclick=()=>{
        editingName=true;renderProfile();
        const c=$('#f-name',box);if(c){c.focus();c.select()}
      };
      return;
    }
    box.innerHTML=`<div class="field is-edit" data-k="name"><label class="field-name" for="f-name">Name</label><form class="field-form" novalidate><input class="input" id="f-name" type="text" maxlength="55" value="${esc(data.name)}" autocomplete="name" spellcheck="false" aria-describedby="e-name"><p class="field-err" id="e-name" hidden>${ic('i-alert')}<span></span></p><button class="btn btn--m btn--brand" data-save disabled>Save</button><button type="button" class="btn btn--m btn--line" data-cancel>Cancel</button></form></div>`;
    const ed=$('.field.is-edit',box),ctl=$('#f-name',ed),err=$('#e-name',ed),saveBtn=$('[data-save]',ed);
    const syncSave=()=>{
      const v=ctl.value.trim();
      saveBtn.disabled=!v||v===data.name;
    };
    const done=()=>{editingName=false;renderProfile();$('[data-k="name"] [data-change]')?.focus()};
    syncSave();
    $('form',ed).onsubmit=e=>{
      e.preventDefault();
      if(saveBtn.dataset.busy==='1')return;
      const v=ctl.value.trim(),bad=nameField.check(v);
      if(bad){err.hidden=false;$('span',err).textContent=bad;ctl.classList.add('is-err');ctl.setAttribute('aria-invalid','true');ctl.focus();return}
      if(v===data.name){done();return}
      saveBtn.dataset.busy='1';saveBtn.disabled=true;saveBtn.textContent='Saving…';
      setTimeout(()=>{
        data.name=v;
        if(window.DVStore)DVStore.setUser({name:v});
        head();done();toast('Saved');
      },180);
    };
    $('[data-cancel]',ed).onclick=done;
    ed.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();done()}};
    ctl.addEventListener('input',()=>{
      err.hidden=true;ctl.classList.remove('is-err');ctl.removeAttribute('aria-invalid');
      syncSave();
    });
  }
  function renderPrefs(){
    const box=$('#g-prefs');
    box.innerHTML=
      prefSelectRow({k:'lang',title:'Language',sub:'Interface language',valText:langItemOf(data.lang).label})+
      prefSelectRow({k:'cur',title:'Currency',sub:'Display currency',valText:curItemOf(data.curCode).label})+
      `<div class="field has-act" data-k="notify"><span class="field-name" id="n-l">Email updates</span><span class="field-val sub" id="n-v">${noteText()}</span>${DV.ui.switch({cls:'field-act',checked:data.notify,label:'Email updates',attrs:'aria-describedby="n-v"'})}</div>`;
    bindPrefSelects(box,data,renderPrefs);
    const sw=$('.switch',box);
    if(sw)sw.onclick=()=>{
      if(sw.disabled)return;
      sw.disabled=true;
      setTimeout(()=>{
        data.notify=!data.notify;
        if(window.DVStore)DVStore.setUser({notify:data.notify});
        renderPrefs();const nsw=$('.switch',box);if(nsw)nsw.focus();
      },180);
    };
  }
  $('#signout').onclick=()=>{if(window.DVStore)DVStore.signOut();location.href='home.html'};
  const sup=$('[data-note=biz]');if(sup)sup.hidden=!isSup;
  $$('[data-note]').forEach(a=>a.onclick=e=>{e.preventDefault();
    if(a.dataset.note==='sharelink'){
      try{navigator.clipboard?.writeText(location.origin+location.pathname.replace(/[^/]+$/,'home.html'))}catch(_){}
      toast('Invite link copied');return;
    }
    if(a.dataset.note==='feedback'){
      dialog({title:'Send feedback',body:'Tell us what worked or what got in the way. We read every note.',ok:'Send',field:{label:'Your message',placeholder:'What should we improve?'},validate:v=>v?'':'Write a short note before sending.',onOk:v=>{if(window.DVStore)DVStore.addSupportTicket({id:'FB-'+Date.now().toString(36).toUpperCase(),topic:'Feedback',msg:v,at:new Date().toISOString()});toast('Thanks for your feedback')}});return;
    }
    if(a.dataset.note==='help'){DV.openHelpModal(a);return}
    if(a.dataset.note==='terms'){DV.openTermsModal(a);return}
    if(a.dataset.note==='biz'){DV.openSupplierModal(a,{requireVerify:DEMO==='supplier-verify'});return}
  });
  head();renderProfile();renderPrefs();
  if($('#sec-security')&&window.DVAuth){
    DVAuth.mountSecuritySection($('#sec-security'),{
      isSupplier:isSup,
      unverified:DEMO==='unverified',
      pureSso:DEMO==='pure-sso',
      hasPwd:DEMO==='change-pwd'?true:undefined,
      openDlg:H.get('dlg')||(DEMO==='change-pwd'?'pwd':'')
    });
  }
  if(DEMO==='terms')DV.openTermsModal();
  if(DEMO==='lang')setTimeout(()=>$('[data-pref-select="lang"]')?.click(),80);
  if(DEMO==='cur')setTimeout(()=>$('[data-pref-select="cur"]')?.click(),80);
  if(DEMO==='edit'||DEMO==='error'){$('[data-k="name"] [data-change]').click();if(DEMO==='error'){const c=$('#f-name');c.value='';$('.field.is-edit form').requestSubmit()}}
  if(DEMO==='saved'){$('[data-k="name"] [data-change]').click();$('#f-name').value='Kai L. Lin';$('#f-name').dispatchEvent(new Event('input'));$('.field.is-edit form').requestSubmit()}
  window.addEventListener('storage',e=>{if(e.key==='dvgo-auth-event')location.reload()});
}

const PAGE=({home,trips,bookings,you})[document.body.dataset.page];if(PAGE)PAGE();   // 订单详情、询价详情在 orders.js，通知中心在 inbox.js
// 给列表页直达弹层和菜单用：#demo=menu / rename / delete（行程列表）
if(document.body.dataset.page==='trips'&&['menu','rename','delete'].includes(DEMO)){
  const b=$('.more');b.click();
  if(DEMO!=='menu')$$('.menu-item')[DEMO==='rename'?0:2].click();
}
