// 五语切换引擎（v0.16，2026-12-19，基于 v0.14 中英引擎扩展）。
// 支持：en（英文主版本）/ zh（简体中文）/ zh-Hant（繁體中文·港澳台）/ ja（日本語）/ fr（Français）。
// 原则：英文主版本完全不改动 DOM；其余语种加载对应词表包，通过 MutationObserver 翻译文本节点、读屏属性、占位与页面标题。
// 语言优先级：URL #lang= > localStorage dvgo-lang > 默认 en。
(function(){
const KEY='dvgo-lang';
const SUPPORTED=['en','zh','zh-Hant','ja','fr'];
const NAMES={en:'English',zh:'简体中文','zh-Hant':'繁體中文',ja:'日本語',fr:'Français'};
const SHORT={en:'EN',zh:'简中','zh-Hant':'繁中',ja:'JA',fr:'FR'};
const HTML_LANG={en:'en',zh:'zh-CN','zh-Hant':'zh-Hant',ja:'ja',fr:'fr'};
const MENU_ARIA={en:'Language',zh:'界面语言','zh-Hant':'介面語言',ja:'表示言語',fr:'Langue'};
const BTN_ARIA={en:'Language: English',zh:'界面语言：简体中文','zh-Hant':'介面語言：繁體中文',ja:'表示言語：日本語',fr:'Langue : Français'};

const H=new URLSearchParams(location.hash.slice(1));
let lang=H.get('lang');
if(lang==='zh-TW'||lang==='zh-HK'||lang==='zh-hant')lang='zh-Hant';
if(SUPPORTED.includes(lang)){try{localStorage.setItem(KEY,lang)}catch(_){}}
else{try{lang=localStorage.getItem(KEY)}catch(_){}if(!SUPPORTED.includes(lang))lang='en'}

const zh=lang==='zh';
const isCjk=lang==='zh'||lang==='zh-Hant';
const translated=lang!=='en';

function set(l){
  if(!SUPPORTED.includes(l)||l===lang)return;
  try{localStorage.setItem(KEY,l)}catch(_){}
  const h=new URLSearchParams(location.hash.slice(1));
  if(h.has('lang')){h.set('lang',l);history.replaceState(null,'',location.pathname+location.search+'#'+h.toString())}
  location.reload();
}

let menuEl=null;
function closeMenu(refocus){if(!menuEl)return;const {el,btn,off}=menuEl;menuEl=null;el.remove();off();btn.setAttribute('aria-expanded','false');if(refocus)btn.focus()}
function menu(btn){
  if(menuEl){const same=menuEl.btn===btn;closeMenu(same);if(same)return}
  const el=document.createElement('div');el.className='langmenu';el.setAttribute('role','menu');el.setAttribute('aria-label',MENU_ARIA[lang]||'Language');
  el.innerHTML=SUPPORTED.map(l=>`<button type="button" role="menuitemradio" aria-checked="${l===lang}" class="langmenu-i" data-l="${l}" lang="${HTML_LANG[l]}"><span>${NAMES[l]}</span>${l===lang?'<svg class="ic ic-18" aria-hidden="true"><use href="#i-check"/></svg>':''}</button>`).join('');
  (btn.closest('.rail')||document.body).append(el);
  const r=btn.getBoundingClientRect(),w=el.offsetWidth,h=el.offsetHeight;
  let top=r.bottom+6;if(top+h>innerHeight-8)top=Math.max(8,r.top-h-6);
  let left=r.left;if(btn.closest('.rail')){left=r.right+8;top=Math.min(Math.max(8,r.top+r.height-h),innerHeight-h-8)}
  el.style.left=Math.min(Math.max(8,left),innerWidth-w-8)+'px';el.style.top=top+'px';
  btn.setAttribute('aria-expanded','true');
  const its=[...el.querySelectorAll('.langmenu-i')];
  its.forEach(b=>b.onclick=()=>{closeMenu(false);set(b.dataset.l)});
  const onKey=e=>{const i=its.indexOf(document.activeElement);
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeMenu(true)}
    else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();its[(i+(e.key==='ArrowDown'?1:-1)+its.length)%its.length].focus()}
    else if(e.key==='Tab')closeMenu(false)};
  const onDown=e=>{if(!el.contains(e.target)&&!btn.contains(e.target))closeMenu(false)};
  document.addEventListener('keydown',onKey,true);document.addEventListener('pointerdown',onDown,true);addEventListener('resize',()=>closeMenu(false),{once:true});
  menuEl={el,btn,off:()=>{document.removeEventListener('keydown',onKey,true);document.removeEventListener('pointerdown',onDown,true)}};
  (its.find(b=>b.dataset.l===lang)||its[0]).focus();
}

function mount(){document.querySelectorAll('[data-langbtn]').forEach(s=>{const b=document.createElement('button');b.type='button';b.className='langbtn'+(s.dataset.langbtn?' '+s.dataset.langbtn:'');
  b.setAttribute('aria-haspopup','menu');b.setAttribute('aria-expanded','false');b.setAttribute('aria-label',BTN_ARIA[lang]||BTN_ARIA.en);
  b.innerHTML=`<svg class="ic ic-22" aria-hidden="true"><use href="#i-globe"/></svg><span class="langbtn-l">${SHORT[lang]}</span>`;b.onclick=()=>menu(b);s.replaceWith(b)})}

window.DVLang={lang,zh,isCjk,ready:!translated,supported:SUPPORTED,htmlLang:HTML_LANG[lang],btnAria:BTN_ARIA[lang],set,menu,names:NAMES,short:SHORT,mount};
document.addEventListener('DOMContentLoaded',mount);
if(!translated)return;

/* ───────── 翻译引擎（zh / zh-Hant / ja / fr） ───────── */
document.documentElement.lang=HTML_LANG[lang];
document.documentElement.classList.add('is-l10n');
document.documentElement.classList.add(lang==='zh-Hant'?'is-zh-hant':`is-${lang}`);
if(isCjk)document.documentElement.classList.add('is-zh');

const ATTRS=['aria-label','placeholder','title','alt','data-tip','aria-roledescription'];
const SKIP='script,style,svg,textarea,input,[translate=no],.notranslate';
const SKIPA='script,style,svg,[translate=no],.notranslate';
let Z=null;
function word(s){
  if(!Z)return s;
  const lead=s.match(/^\s*/)[0],tail=s.match(/\s*$/)[0],core=s.trim();if(!core||!/[A-Za-z]/.test(core))return s;
  const norm=core.replace(/\s+/g,' ');
  let out=Z.dict&&Z.dict[norm];
  if(out===undefined&&Z.rules)for(const [re,fn] of Z.rules){const m=norm.match(re);if(!m)continue;const r=typeof fn==='function'?fn(m,word):norm.replace(re,fn);if(r!=null){out=r;break}}
  if(out===undefined)return s;
  const l=(isCjk||lang==='ja')&&/^[，。、；：！？）」』）]/.test(out)?'':lead.replace(/\s+/,' ');
  return l+out+tail.replace(/\s+/,' ');
}
function el(e){
  if(!Z||!Z.els||!Z.els.length||!e.childElementCount||e.querySelector('svg'))return false;
  if(![...e.childNodes].some(n=>n.nodeType===3&&n.nodeValue.trim()))return false;
  const text=e.textContent.replace(/\s+/g,' ').trim();if(!text||!/[A-Za-z]/.test(text))return false;
  for(const [re,fn] of Z.els){const m=text.match(re);if(m){const html=fn(m,word,e);if(html!=null){e.innerHTML=html;return true}}}
  return false;
}
function walk(root){
  if(root.nodeType===3){const p=root.parentElement;if(p&&!p.closest(SKIP)){const v=word(root.nodeValue);if(v!==root.nodeValue)root.nodeValue=v}return}
  if(root.nodeType!==1)return;
  attrs(root);
  if(root.closest&&root.closest(SKIP))return;
  if(el(root))return walkInside(root);
  walkInside(root);
  if(Z&&Z.fix)Z.fix(root);
}
function walkInside(root){
  root.querySelectorAll('*').forEach(e=>{attrs(e);if(e.closest(SKIP))return;if(e.childElementCount&&el(e))return});
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
  while(n=w.nextNode()){const p=n.parentElement;if(!p||p.closest(SKIP))continue;const v=word(n.nodeValue);if(v!==n.nodeValue)n.nodeValue=v}
}
function attrs(e){if(e.closest&&e.closest(SKIPA))return;for(const a of ATTRS){const v=e.getAttribute&&e.getAttribute(a);if(v&&/[A-Za-z]/.test(v)){const t=word(v);if(t!==v)e.setAttribute(a,t)}}}
function title(){const t=word(document.title);if(t!==document.title)document.title=t}
let busy=false;
const mo=new MutationObserver(list=>{if(busy||!Z)return;busy=true;try{
  for(const m of list){
    if(m.type==='characterData')walk(m.target);
    else if(m.type==='attributes'){if(ATTRS.includes(m.attributeName))attrs(m.target)}
    else{const t=m.target;if(!(t.nodeType===1&&t.childElementCount&&el(t)))m.addedNodes.forEach(walk)}
  }
  title();
}finally{busy=false}
  if(window.DV&&DV.ui&&DV.ui.schedulePriceEnhance)DV.ui.schedulePriceEnhance();
});
mo.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTRS});
window.DVLangReady=(z,targetLang)=>{
  if(targetLang&&targetLang!==lang)return;
  if(!targetLang&&lang!=='zh')return;
  Z=z;if(z.bind)z.bind(word);
  window.DVLang.word=word;
  busy=true;try{walk(document.documentElement);title()}finally{busy=false}
  window.DVLang.ready=true;
  if(window.DV&&DV.ui&&DV.ui.schedulePriceEnhance)DV.ui.schedulePriceEnhance();
};
window.DVLangLeft=()=>{const left=new Set();const keep=Z&&Z.keep||(()=>false);
  const translatedVals=lang==='fr'&&Z&&Z.dict?new Set(Object.values(Z.dict)):null;
  const isLeft=t=>{
    if(!/[A-Za-z]{2,}/.test(t)||keep(t))return false;
    if(lang==='fr'){
      if(translatedVals&&translatedVals.has(t))return false;
      if(/[àâæçéèêëîïôœùûüÿ«»’]/i.test(t))return false;
      return /\b(the|your|you|with|from|this|that|before|after|days?|nights?|trip|trips|booking|bookings|quote|quotes|supplier|suppliers|traveller|travellers|guests?|cancel|cancellation|refund|check-?in|check-?out|stay|stays|add|edit|change|remove|delete|confirm|continue|payment|price|prices|included|optional|required|unread|updates?|settings?|account|privacy|support|email|phone|password|sign in|sign out|overview|itinerary|budget|tomorrow|today|yesterday)\b/i.test(t);
    }
    return true;
  };
  const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
  while(n=w.nextNode()){const p=n.parentElement;if(!p||p.closest(SKIP))continue;const cs=getComputedStyle(p);if(cs.display==='none'||cs.visibility==='hidden')continue;const t=n.nodeValue.replace(/\s+/g,' ').trim();if(isLeft(t))left.add(t)}
  document.querySelectorAll('*').forEach(e=>{if(e.closest(SKIPA))return;const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden')return;ATTRS.forEach(a=>{const v=e.getAttribute(a);if(v&&isLeft(v.replace(/\s+/g,' ').trim()))left.add('['+a+'] '+v)})});
  if(isLeft(document.title))left.add('[title] '+document.title);
  return [...left]};
})();
