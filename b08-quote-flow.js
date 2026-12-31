/* B08 · 行程工作台（trip.html）→ 原地纯白单商询价抽屉 → 编辑后一键同步更新报价闭环 */
(function(){
  if (!document.querySelector('#trip') || !document.querySelector('#bottom')) return;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  const isZh = () => !!(window.DVLang && (DVLang.lang === 'zh' || DVLang.lang === 'zh-Hant'));
  const t = (zh, en) => isZh() ? zh : en;
  const ic = (name, cls = 'ic') => window.DV && DV.ic ? DV.ic(name, cls) : '';
  const toast = (m, o) => window.DVToast ? DVToast(m, o) : null;

  let drawerRoot = $('#b08-trip-drawer-root');
  if (!drawerRoot) {
    drawerRoot = document.createElement('div');
    drawerRoot.id = 'b08-trip-drawer-root';
    document.body.appendChild(drawerRoot);
  }

  const STATE = {
    open: false,
    expanded: false,
    showNote: false,
    lockedMode: false,
    pickingSup: true,
    pickedSup: '',
    needPax: false,
    adults: 1,
    children: 0,
    rooms: 1,
    isBiz: false,
    nights: 2,
    note: '',
    file: null,
    err: ''
  };

  function readB09Context() {
    const liveRec = window.DVB03_ACTIVE_TRIP || null;
    const b09Active = Boolean(window.DVB09 && DVB09.getState && !(DVB09.isYielding && DVB09.isYielding()));
    const b09St = b09Active ? DVB09.getState() : null;
    const isNoPax = Boolean((b09St && b09St.noPax) || (liveRec && liveRec.pax == null));
    const isFail = Boolean(b09St && b09St.estimateFailed);
    const isUndated = Boolean(b09St && b09St.undated);
    const days = liveRec
      ? Math.max(1, +(liveRec.days || 3))
      : (window.DVTRIP && DVTRIP.S ? Math.max(1, +(DVTRIP.S.days || 3)) : 3);
    const nights = Math.max(0, days - 1);
    const purpose = (b09St && b09St.purpose)
      || (liveRec && ['biz', 'expo', 'bleisure'].includes(liveRec.purpose) ? 'Business' : 'Leisure');
    const isBiz = purpose === 'Business' || purpose === 'Mixed';
    const adults = isNoPax
      ? 0
      : (b09St ? Math.max(1, +b09St.adults || 1) : Math.max(1, +(liveRec?.adults || liveRec?.pax || window.DVTRIP?.S?.pax || 1)));
    const children = isNoPax
      ? 0
      : (b09St ? Math.max(0, +b09St.children || 0) : Math.max(0, +(liveRec?.children || 0)));
    const totPax = adults + children;
    const defRooms = (totPax < 1 || totPax >= 7 || nights <= 0)
      ? 0
      : Math.max(1, Math.min(Math.min(totPax, 6), isBiz ? adults : Math.ceil(adults / 2)));
    const rooms = isNoPax
      ? 0
      : (b09Active && DVB09.getRooms ? DVB09.getRooms() : (liveRec && +liveRec.rooms > 0 ? +liveRec.rooms : defRooms));
    const dispCur = (window.DVB03 && DVB03.getCurrency)
      ? (DVB03.getCurrency() === 'CNY' ? 'CNY' : 'USD')
      : (window.DVStore ? DVStore.getCurrency() : 'USD');
    const sym = dispCur === 'CNY' ? 'CNY ' : 'US$';
    const targetAmt = b09Active && DVB09.getTargetBudget
      ? DVB09.getTargetBudget(dispCur)
      : (liveRec && +liveRec.budgetCap > 0
        ? ((liveRec.budgetCur || 'USD') === dispCur ? Math.round(+liveRec.budgetCap) : Math.round(dispCur === 'CNY' ? +liveRec.budgetCap * 7.2 : +liveRec.budgetCap / 7.2))
        : 0);
    const targetText = targetAmt > 0 ? `${sym}${targetAmt.toLocaleString('en-US')}` : '';
    const est = (b09Active && DVB09.getEstimate) ? DVB09.getEstimate() : null;
    // 读取本行程关联已付/30分钟待付单据（严禁透他商实付额，仅透品类/城市/日期/份数）
    const paidItems = [];
    if (window.DVStore) {
      const tid = currentTripId();
      const orders = Object.values(DVStore.get().orders || {});
      orders.forEach((o) => {
        if (!o || o.tripId !== tid) return;
        if (o.st === 'cancelled' || o.st === 'refunded') return;
        paidItems.push(`${o.cat || o.item || 'Booking'}${o.dates ? ` · ${o.dates}` : ''}`);
      });
    }
    return { liveRec, b09Active, b09St, isNoPax, isFail, isUndated, days, nights, purpose, isBiz, adults, children, rooms, dispCur, sym, targetText, est, paidItems };
  }

  function calcDrawerDefaultRooms(a, c) {
    const tot = a + c;
    if (STATE.nights <= 0 || a < 1 || tot >= 7) return 0;
    const raw = STATE.isBiz ? a : Math.ceil(a / 2);
    return Math.max(1, Math.min(Math.min(tot, 6), raw));
  }

  function currentTripId() {
    const hp = new URLSearchParams((location.hash || '').replace(/^#/, ''));
    return hp.get('tid') || 'wuyuan';
  }

  function currentTripHref() {
    const tid = currentTripId();
    return tid === 'wuyuan' ? 'trip.html' : `trip.html#tid=${encodeURIComponent(tid)}`;
  }

  function readLiveSuppliers() {
    const list = [];
    $$('#s-sups .b07-sup[data-b07-sup]').forEach(li => {
      const k = li.dataset.b07Sup;
      const name = ($('.b07-sup-id h4', li)?.textContent || k).trim();
      const base = ($('.b07-sup-sub', li)?.textContent || '').trim();
      const why = ($('.b07-sup-desc', li)?.textContent || '').trim();
      const img = $('.b07-sup-av img', li)?.getAttribute('src') || '';
      const av = name.replace(/^[^\u4e00-\u9fa5A-Za-z]+/, '').slice(0, 2).toUpperCase() || 'SP';
      list.push({ id: k, av, img, name, base, why });
    });
    if (!list.length) {
      $$('#s-sups .sup[data-sup]').forEach(li => {
        const k = li.dataset.sup;
        const av = ($('.sup-av', li)?.textContent || 'SP').trim();
        const h4 = $('h4', li);
        const name = h4 ? (h4.childNodes[0]?.textContent || h4.textContent).trim() : k;
        const base = ($('.sup-base', li)?.textContent || '')
          .replace(/^(?:Licence verified by DVGO|DVGO 已核验经营资质)\s*·?\s*/, '').trim();
        const why = ($('.sup-why', li)?.textContent || '').trim();
        list.push({ id: k, av, img: '', name, base, why });
      });
    }
    if (!list.length) {
      list.push({ id: 'wh', av: isZh() ? '山居' : 'WH', img: '', name: t('婺源山居旅行', 'Wuyuan Hillside Travel'), base: t('常驻婺源 · 英语、中文', 'Based in Wuyuan · English, Chinese'), why: t('擅长古村慢游与定制接待', 'Local specialist for custom itineraries') });
    }
    return list;
  }

  function renderSupAv(s) {
    if (s.img) return `<span class="b08-sup-av"><img src="${esc(s.img)}" alt=""></span>`;
    return `<span class="b08-sup-av">${esc(s.av)}</span>`;
  }

  function readLiveSnapshot() {
    const ctx = readB09Context();
    const title = ($('#s-top h1')?.textContent || 'Your custom trip').trim();
    const place = ($('#segplace')?.textContent || '').trim();
    const dates = ($('#segdates')?.textContent || '').trim();
    const paxTxt = ctx.isNoPax ? '' : ($('#segpax')?.textContent || '').trim();
    const pax = ctx.isNoPax ? 0 : (ctx.adults + ctx.children);
    const totalTxt = ctx.isFail ? '' : ($('#total2')?.textContent || $('#total')?.textContent || '').trim();
    const dayCards = $$('#s-days .daypanel:not([hidden]), #s-days .day-card, #s-days .daysec');
    const stopEls = $$('#s-days .stop');
    const stopNames = stopEls.map(el => ($('h4, .stop-h, .stop-title', el)?.textContent || '').trim()).filter(Boolean);
    const stayName = stopNames.find(n => /stay|hotel|guesthouse|inn|庭院|酒店|民宿|入住|Check in/i.test(n)) || '';
    const imgEl = $('#s-top img, #s-days img');
    const imgSrc = imgEl ? (imgEl.getAttribute('src') || 'img/hero.jpg').replace(/^img\//, '') : 'hero.jpg';
    const dayCount = Math.max(1, ctx.days || dayCards.length || 3);
    const stopCount = stopNames.length;
    const sig = `${title}|${dates}|${pax}|${ctx.rooms}|${dayCount}|${stopCount}|${stayName}|${stopNames.slice(0, 6).join(',')}`;
    return { title, place, dates, paxTxt, pax, totalTxt, dayCount, stopCount, stopNames, stayName, img: imgSrc, sig };
  }

  function findActiveQuoteForTrip() {
    if (!window.DVStore) return null;
    const tid = currentTripId();
    const st = DVStore.get();
    const entries = Object.entries(st.quotes || {});
    for (const [qid, q] of entries) {
      if (q && q.tripId === tid && !q.closed) return { id: qid, q };
    }
    return null;
  }

  function parseEstimateBase(totalTxt, pax) {
    const nums = (totalTxt || '').replace(/,/g, '').match(/\d+/g);
    if (nums && nums.length >= 2) return Math.round((parseInt(nums[0], 10) + parseInt(nums[1], 10)) / 2);
    if (nums && nums.length === 1) return parseInt(nums[0], 10);
    return Math.max(380, Math.max(1, pax) * 260);
  }

  function openQuoteDrawer(preSupId, opts = {}) {
    const u = window.DVStore ? DVStore.getUser() : { signedIn: true };
    if (u.signedIn === false && window.DVAuth) {
      DVAuth.open({
        mode: 'guest', scene: 'rfq',
        onSuccess: () => {
          if (window.DVNav) DVNav.account(true, DVStore.getUser().name || 'Kai Lin');
          openQuoteDrawer(preSupId, opts);
        }
      });
      return;
    }
    const sups = readLiveSuppliers();
    const ctx = readB09Context();
    const hasPre = !!(preSupId && sups.some(s => s.id === preSupId));
    STATE.open = true;
    STATE.expanded = false;
    STATE.err = '';
    STATE.pickedSup = hasPre ? preSupId : sups[0].id;
    STATE.lockedMode = opts.locked === true || hasPre;
    STATE.pickingSup = !STATE.lockedMode;
    STATE.needPax = ctx.isNoPax;
    STATE.isBiz = ctx.isBiz;
    STATE.nights = ctx.nights;
    STATE.adults = ctx.isNoPax ? 0 : ctx.adults;
    STATE.children = ctx.isNoPax ? 0 : ctx.children;
    STATE.rooms = ctx.isNoPax ? 0 : ctx.rooms;
    renderDrawer();
  }

  function closeDrawer() {
    STATE.open = false;
    drawerRoot.innerHTML = '';
  }

  function renderDrawer() {
    if (!STATE.open) { drawerRoot.innerHTML = ''; return; }
    const sups = readLiveSuppliers();
    const snap = readLiveSnapshot();
    const ctx = readB09Context();
    const totPax = STATE.adults + STATE.children;
    const isGrp = STATE.adults >= 1 && totPax >= 7;
    const showRooms = STATE.nights > 0 && STATE.adults >= 1 && totPax <= 6;
    const maxRooms = Math.max(1, Math.min(totPax, 6));
    if (showRooms && (STATE.rooms < 1 || STATE.rooms > maxRooms)) {
      STATE.rooms = calcDrawerDefaultRooms(STATE.adults, STATE.children);
    }
    const paxSub = STATE.adults >= 1
      ? (isZh() ? `${totPax} 人` : (totPax === 1 ? '1 traveller' : `${totPax} travellers`))
      : (isZh() ? '人数待确认' : 'Travellers to confirm');
    const head = DV.ui.drawerHead({
      title: 'Request a quote',
      sub: [snap.title, snap.dates, paxSub].filter(Boolean).join(' · '),
      closeLabel: 'Close',
      headCls: 'b08-td-head',
      expanded: STATE.expanded,
      expandId: 'b08-td-exp'
    });

    // 4 项参考摘要（同源实时联动预览，绝不回退抓取旧缺人数文案或堆砌逻辑说明书）
    let estDisplay = '';
    let estBoundary = '';
    if (ctx.isFail) {
      estDisplay = 'Estimate unavailable';
    } else if (STATE.adults < 1) {
      estDisplay = 'Add travellers to calculate';
    } else if (isGrp) {
      estDisplay = 'Custom group quote';
    } else if (ctx.b09Active && window.DVB09 && DVB09.previewEstimate) {
      const prev = DVB09.previewEstimate({ adults: STATE.adults, children: STATE.children, rooms: showRooms ? STATE.rooms : 0 });
      if (prev && prev.mode === 'normal') {
        estDisplay = prev.totalText;
        estBoundary = prev.subText || '';
      } else if (prev && prev.mode === 'group') {
        estDisplay = 'Custom group quote';
      } else {
        estDisplay = 'Estimate unavailable';
      }
    } else if (typeof window.DVB03_PREVIEW_ESTIMATE === 'function') {
      const lp = window.DVB03_PREVIEW_ESTIMATE({ adults: STATE.adults, children: STATE.children, rooms: showRooms ? STATE.rooms : 0 });
      estDisplay = (lp && lp.totalText) || 'Estimate unavailable';
      estBoundary = (lp && lp.subText) || '';
    } else if (ctx.est && ctx.est.mode === 'normal') {
      estDisplay = ctx.est.totalText;
      estBoundary = ctx.est.subText || '';
    } else {
      estDisplay = 'Estimate unavailable';
    }

    const roomsSub = STATE.isBiz ? '1 per adult · business' : 'Default · 2 adults/room';
    const sendDisabled = (STATE.needPax && STATE.adults < 1) || Boolean(STATE.file && STATE.file.err);

    drawerRoot.innerHTML = `
      <aside class="b04-drawer b08-trip-drawer${STATE.expanded ? ' is-expanded' : ''}" role="dialog" aria-modal="false" aria-label="Request a quote">
        ${head}
        <div class="b08-td-body">
          ${STATE.needPax ? `
            <section class="b08-sec" id="b08-needpax-sec">
              <div class="b08-sec-h"><h3>Travellers</h3></div>
              <div class="b08-step-card">
                <div class="b08-step-row">
                  <div class="b08-step-lbl"><strong>Adults</strong><span>At least 1</span></div>
                  <div class="stepper" role="group" aria-label="Adults">
                    <button type="button" data-b08-adult="-1"${STATE.adults <= 0 ? ' disabled' : ''} aria-label="Remove one adult">${ic('minus', 'ic ic-16')}</button>
                    <output class="num" id="b08-pax-adults">${STATE.adults}</output>
                    <button type="button" data-b08-adult="1"${totPax >= 200 ? ' disabled' : ''} aria-label="Add one adult">${ic('plus', 'ic ic-16')}</button>
                  </div>
                </div>
                <div class="b08-step-row">
                  <div class="b08-step-lbl"><strong>Children</strong><span>Ages 0–17</span></div>
                  <div class="stepper" role="group" aria-label="Children">
                    <button type="button" data-b08-child="-1"${STATE.children <= 0 ? ' disabled' : ''} aria-label="Remove one child">${ic('minus', 'ic ic-16')}</button>
                    <output class="num" id="b08-pax-children">${STATE.children}</output>
                    <button type="button" data-b08-child="1"${totPax >= 200 ? ' disabled' : ''} aria-label="Add one child">${ic('plus', 'ic ic-16')}</button>
                  </div>
                </div>
              </div>
            </section>
          ` : ''}

          ${showRooms ? `
            <section class="b08-sec" id="b08-rooms-sec">
              <div class="b08-step-card">
                <div class="b08-step-row">
                  <div class="b08-step-lbl"><strong>Rooms</strong><span>${roomsSub}</span></div>
                  <div class="stepper" role="group" aria-label="Rooms">
                    <button type="button" data-b08-room="-1"${STATE.rooms <= 1 ? ' disabled' : ''} aria-label="Remove one room">${ic('minus', 'ic ic-16')}</button>
                    <output class="num" id="b08-rooms-val">${STATE.rooms}</output>
                    <button type="button" data-b08-room="1"${STATE.rooms >= maxRooms ? ' disabled' : ''} aria-label="Add one room">${ic('plus', 'ic ic-16')}</button>
                  </div>
                </div>
              </div>
            </section>
          ` : ''}

          <section class="b08-sum-box" aria-label="Reference summary">
            ${ctx.targetText ? `<div class="b08-sum-row"><span>Target budget</span><strong class="num">${esc(ctx.targetText)}</strong></div>` : ''}
            <div class="b08-sum-row">
              <span>Trip estimate</span>
              <div class="b08-sum-val">
                <strong class="num">${esc(estDisplay)}</strong>
                ${estBoundary ? `<span class="sub">${esc(estBoundary)}</span>` : ''}
              </div>
            </div>
            ${ctx.paidItems.length ? `<div class="b08-sum-row"><span>Paid bookings</span><span class="sub">${esc(ctx.paidItems.join(' · '))}</span></div>` : ''}
          </section>

          <section class="b08-sec">
            <div class="b08-sec-h"><h3>${STATE.pickingSup ? 'Choose a supplier' : 'Supplier'}</h3></div>
            ${STATE.pickingSup ? `
              <div class="b08-sup-list" role="radiogroup" aria-label="Choose a supplier">
                ${sups.map(s => `
                  <button type="button" class="radio-card b08-sup-card${STATE.pickedSup === s.id ? ' is-on' : ''}" role="radio" aria-checked="${STATE.pickedSup === s.id}" data-b08-sup="${esc(s.id)}">
                    ${renderSupAv(s)}
                    <span class="b08-sup-info">
                      <strong>${esc(s.name)}</strong>
                      ${s.base ? `<span class="sub">${esc(s.base)}</span>` : ''}
                    </span>
                  </button>
                `).join('')}
              </div>
            ` : (() => {
              const curS = sups.find(s => s.id === STATE.pickedSup) || sups[0];
              return `
                <div class="b08-picked-sup">
                  ${renderSupAv(curS)}
                  <div class="b08-sup-info">
                    <strong>${esc(curS.name)}</strong>
                    ${curS.base ? `<span class="sub">${esc(curS.base)}</span>` : ''}
                  </div>
                  ${sups.length > 1 ? `<button type="button" class="u b08-chg-sup" id="b08-chg-sup">Change</button>` : ''}
                </div>
              `;
            })()}
          </section>

          <section class="b08-sec">
            ${STATE.showNote || STATE.note || STATE.file ? `
              <div class="b08-sec-h"><h3>Notes or file</h3><span class="sub">Optional</span></div>
              <textarea class="input ta" id="b08-td-note" rows="2" maxlength="500" placeholder="e.g. quiet room, dietary needs or receipt">${esc(STATE.note)}</textarea>
              <div class="b08-upload-row">
                <input type="file" id="b08-td-file" hidden accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png">
                <button type="button" class="btn btn--s btn--line" id="b08-td-file-btn">${ic('clip', 'ic ic-16')}<span>Attach file</span></button>
                ${STATE.file ? `<span class="b08-file-chip${STATE.file.err ? ' is-err' : ''}">${ic(STATE.file.err ? 'alert' : 'file', 'ic ic-16')}<span>${esc(STATE.file.name)}</span><button type="button" class="u" id="b08-td-file-del">Remove</button></span>` : ''}
              </div>
            ` : `
              <button type="button" class="b08-add-note" id="b08-show-note">${ic('plus', 'ic ic-16')}<span>Add notes or file (optional)</span></button>
            `}
          </section>

          ${STATE.err ? `<div class="b08-inline-err">${ic('alert', 'ic ic-18')}<span>${esc(STATE.err)}</span></div>` : ''}
        </div>
        <footer class="b08-td-foot">
          <p class="sub">Free to request · replies in 1–2 business days</p>
          <button type="button" class="btn btn--l btn--brand btn--block" id="b08-td-send"${sendDisabled ? ' disabled' : ''}>Send request</button>
        </footer>
      </aside>
    `;

    $('[data-close]', drawerRoot).onclick = closeDrawer;
    const expBtn = $('#b08-td-exp', drawerRoot);
    if (expBtn) expBtn.onclick = () => { STATE.expanded = !STATE.expanded; renderDrawer(); };

    $$('[data-b08-adult]', drawerRoot).forEach(b => b.onclick = () => {
      STATE.adults = Math.max(0, Math.min(200 - STATE.children, STATE.adults + (+b.dataset.b08Adult)));
      STATE.rooms = calcDrawerDefaultRooms(STATE.adults, STATE.children);
      STATE.err = '';
      renderDrawer();
    });
    $$('[data-b08-child]', drawerRoot).forEach(b => b.onclick = () => {
      STATE.children = Math.max(0, Math.min(200 - STATE.adults, STATE.children + (+b.dataset.b08Child)));
      STATE.rooms = calcDrawerDefaultRooms(STATE.adults, STATE.children);
      STATE.err = '';
      renderDrawer();
    });
    $$('[data-b08-room]', drawerRoot).forEach(b => b.onclick = () => {
      const mR = Math.max(1, Math.min(STATE.adults + STATE.children, 6));
      STATE.rooms = Math.max(1, Math.min(mR, (STATE.rooms || 1) + (+b.dataset.b08Room)));
      renderDrawer();
    });

    $$('[data-b08-sup]', drawerRoot).forEach(b => b.onclick = () => {
      STATE.pickedSup = b.dataset.b08Sup;
      if (STATE.lockedMode) STATE.pickingSup = false;
      renderDrawer();
    });
    const chgSup = $('#b08-chg-sup', drawerRoot);
    if (chgSup) chgSup.onclick = () => { STATE.pickingSup = true; renderDrawer(); };
    const showNoteBtn = $('#b08-show-note', drawerRoot);
    if (showNoteBtn) showNoteBtn.onclick = () => { STATE.showNote = true; renderDrawer(); $('#b08-td-note', drawerRoot)?.focus(); };
    const noteEl = $('#b08-td-note', drawerRoot);
    if (noteEl) noteEl.oninput = e => { STATE.note = e.target.value; };
    const fileBtn = $('#b08-td-file-btn', drawerRoot);
    if (fileBtn) fileBtn.onclick = () => $('#b08-td-file', drawerRoot)?.click();
    const fileIn = $('#b08-td-file', drawerRoot);
    if (fileIn) fileIn.onchange = e => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const bad = !/\.(pdf|docx|xlsx|jpe?g|png)$/i.test(f.name) || f.size > 10 * 1024 * 1024;
      STATE.file = { name: f.name, size: bad ? 'Unsupported or >10 MB' : `${Math.max(1, Math.round(f.size / 1024))} KB`, err: bad };
      renderDrawer();
    };
    const delF = $('#b08-td-file-del', drawerRoot);
    if (delF) delF.onclick = () => { STATE.file = null; renderDrawer(); };

    $('#b08-td-send', drawerRoot).onclick = () => {
      if (STATE.needPax && STATE.adults < 1) {
        STATE.err = 'Add at least 1 adult to send.';
        renderDrawer(); return;
      }
      if (STATE.file && STATE.file.err) {
        STATE.err = 'Remove the unsupported file first.';
        renderDrawer(); return;
      }
      submitSingleQuote(sups);
    };
  }

  function submitSingleQuote(sups) {
    // 缺人数抽屉补齐人数，或非缺人数抽屉微调房间数：一律先 100% 同源回写行程，再读最新估算入库
    const effTotPax = Math.max(1, STATE.adults + STATE.children);
    const effRooms = (STATE.nights > 0 && STATE.adults >= 1 && effTotPax <= 6) ? Math.max(1, Math.min(Math.min(effTotPax, 6), STATE.rooms || calcDrawerDefaultRooms(STATE.adults, STATE.children))) : 0;
    if (STATE.needPax && STATE.adults >= 1) {
      if (typeof window.DVB03_ON_PAX === 'function') {
        window.DVB03_ON_PAX(effTotPax, false, { adults: STATE.adults, children: STATE.children, rooms: effRooms });
      } else {
        if (window.DVTRIP && DVTRIP.S) DVTRIP.S.pax = effTotPax;
        if (window.DVB09 && DVB09.onPaxChanged) DVB09.onPaxChanged(STATE.adults, STATE.children, effRooms > 0 ? effRooms : null);
        if (window.DVTRIP) { DVTRIP.renderAll(); DVTRIP.renderMoney(true); }
      }
    } else if (effRooms > 0) {
      if (window.DVB03_ACTIVE_TRIP && typeof window.DVB03_SYNC_LIVE === 'function') {
        if (+window.DVB03_ACTIVE_TRIP.rooms !== effRooms) window.DVB03_SYNC_LIVE({ rooms: effRooms });
      } else if (window.DVB09 && DVB09.setRooms && DVB09.getRooms && DVB09.getRooms() !== effRooms) {
        DVB09.setRooms(effRooms);
        if (window.DVTRIP) { DVTRIP.renderDays(); DVTRIP.renderMoney(true); }
      }
    }

    const snap = readLiveSnapshot();
    const ctx = readB09Context();
    const sup = sups.find(s => s.id === STATE.pickedSup) || sups[0];
    const nowIso = new Date().toISOString();
    const tid = currentTripId();
    const qRef = 'Q-' + String(Math.floor(820000 + Math.random() * 179999));
    const isGrp = effTotPax >= 7;
    const estText = ctx.isFail
      ? 'Estimate unavailable'
      : (isGrp ? 'Custom group quote' : ((ctx.est && ctx.est.totalText) || snap.totalTxt || 'Estimate unavailable'));
    const estBoundary = (ctx.est && ctx.est.subText) ? ctx.est.subText : '';
    const estBase = ctx.isFail ? Math.max(380, effTotPax * 260) : parseEstimateBase(estText, effTotPax);
    const paxLabel = effTotPax === 1 ? '1 traveller' : `${effTotPax} travellers`;
    const ask = [
      ['Dates', `${snap.dates || 'Flexible'} · ${snap.dayCount} ${snap.dayCount === 1 ? 'day' : 'days'}`],
      ['Travellers', paxLabel],
      ...(ctx.targetText ? [['Target budget', ctx.targetText]] : []),
      ...(effRooms > 0 ? [['Room count', `${effRooms} ${effRooms === 1 ? 'room' : 'rooms'}`]] : []),
      ['Reference estimate', estBoundary ? `${estText} · ${estBoundary}` : estText],
      ...(ctx.paidItems.length ? [['Paid bookings', `${ctx.paidItems.join(' · ')} (deduct from quote)`]] : [])
    ];
    if (snap.stopNames.length) ask.push(['Stops', snap.stopNames.slice(0, 6).join(' → ')]);
    if (STATE.note.trim()) ask.push(['Notes', STATE.note.trim()]);
    if (STATE.file && !STATE.file.err) ask.push(['Attachment', `${STATE.file.name} (${STATE.file.size})`]);

    const qObj = {
      trip: snap.title,
      tripId: tid,
      tripHref: currentTripHref(),
      img: snap.img || 'hero.jpg',
      sent: nowIso,
      sentSig: snap.sig,
      sentSnap: { dates: snap.dates, paxTxt: paxLabel, dayCount: snap.dayCount, stopCount: snap.stopCount, stayName: snap.stayName },
      tripDirty: false,
      dirtyDiff: [],
      sum: [snap.dates, paxLabel, ctx.isFail ? '' : estText].filter(Boolean).join(' · '),
      handoff: {
        targetBudget: ctx.targetText || '',
        referenceEstimate: estText,
        boundary: estBoundary,
        rooms: effRooms,
        paidItems: ctx.paidItems
      },
      ask,
      sups: [sup.id],
      supInfo: Object.fromEntries(sups.map(s => [s.id, { av: s.av, name: s.name, base: s.base }])),
      quote: {},
      autoQuoteSeed: {
        name: `${snap.title}`,
        total: estBase,
        pax: effTotPax,
        dates: `${snap.dates || '2027'} · ${snap.dayCount} ${snap.dayCount === 1 ? 'day' : 'days'}`,
        incl: ['Accommodation & private transfers', 'Local guide & tickets'],
        excl: ['Arrival & departure transport', 'Personal expenses'],
        file: `${qRef}-Proposal-v1.pdf · 880 KB`
      },
      msgs: {
        [sup.id]: [{ who: 'sys', at: nowIso, text: `You sent your request to ${sup.name}` }]
      }
    };

    if (window.DVStore) {
      DVStore.addQuote(qRef, qObj);
      DVStore.updateTrip(tid, { st: 'quote', sentSups: [sup.id], activeQuoteId: qRef });
    }
    closeDrawer();
    if (ctx.b09Active && window.DVB09 && DVB09.setQuotesState) {
      DVB09.setQuotesState({ mode: 'waiting', requests: [{ id: qRef }] });
    }
    syncBottomBar();
    if (window.DVB06 && DVB06.refresh) DVB06.refresh();

    if (window.DV && DV.openLayer) {
      DV.openLayer({
        kind: 'modal',
        label: 'Request sent',
        html: `
          <button type="button" class="layer-x" data-close aria-label="Close">${ic('x', 'ic ic-18')}</button>
          <h3>Sent to ${esc(sup.name)}</h3>
          <p class="sub">Replies usually arrive in 1–2 business days. Nothing is charged until you accept.</p>
          <p class="sub num" style="margin-top:8px">Reference ${esc(qRef)}</p>
          <div class="layer-foot">
            <button type="button" class="btn btn--m btn--line" data-close>Stay on trip</button>
            <a class="btn btn--m btn--brand" href="quote.html#id=${encodeURIComponent(qRef)}">Open quote workspace</a>
          </div>
        `
      });
    } else {
      location.href = `quote.html#id=${encodeURIComponent(qRef)}`;
    }
  }

  function computeDiff(oldSnap, curSnap) {
    if (!oldSnap) return [];
    const diffs = [];
    if (oldSnap.dates && curSnap.dates && oldSnap.dates !== curSnap.dates) diffs.push(t(`日期：${oldSnap.dates} → ${curSnap.dates}`, `Dates: ${oldSnap.dates} → ${curSnap.dates}`));
    if (oldSnap.paxTxt && curSnap.paxTxt && oldSnap.paxTxt !== curSnap.paxTxt) diffs.push(t(`人数：${oldSnap.paxTxt} → ${curSnap.paxTxt}`, `Travellers: ${oldSnap.paxTxt} → ${curSnap.paxTxt}`));
    if (oldSnap.dayCount !== curSnap.dayCount) diffs.push(t(`天数：${oldSnap.dayCount} 天 → ${curSnap.dayCount} 天`, `Days: ${oldSnap.dayCount} → ${curSnap.dayCount}`));
    if (oldSnap.stopCount !== curSnap.stopCount) diffs.push(t(`行程站点：${oldSnap.stopCount} 站 → ${curSnap.stopCount} 站`, `Stops: ${oldSnap.stopCount} → ${curSnap.stopCount}`));
    if (oldSnap.stayName && curSnap.stayName && oldSnap.stayName !== curSnap.stayName) diffs.push(t(`住宿：${oldSnap.stayName} → ${curSnap.stayName}`, `Stay: ${oldSnap.stayName} → ${curSnap.stayName}`));
    if (!diffs.length) diffs.push(t('行程安排有细节微调', 'Itinerary details updated'));
    return diffs;
  }

  function openSyncModal(active) {
    const snap = readLiveSnapshot();
    const diffs = computeDiff(active.q.sentSnap, snap);
    const supId = (active.q.sups && active.q.sups[0]) || 'wh';
    const supName = (active.q.supInfo && active.q.supInfo[supId] && active.q.supInfo[supId].name) || t('服务商', 'Supplier');
    const el = DV.openLayer({
      kind: 'modal',
      label: t('同步行程修改给服务商', 'Sync trip edits with supplier'),
      html: `
        <button type="button" class="layer-x" data-close aria-label="${t('关闭', 'Close')}">${ic('x', 'ic ic-18')}</button>
        <h3>${t('把最新行程修改发给', 'Send updated trip to')} ${esc(supName)}？</h3>
        <p class="sub">${t('系统会自动整理以下变更发进报价会话，请服务商按最新行程更新报价。', 'We’ll share these changes in your quote chat so the supplier can update your quote.')}</p>
        <div class="b08-diff-list">${diffs.map(d => `<span>· ${esc(d)}</span>`).join('')}</div>
        <div class="layer-foot">
          <button type="button" class="btn btn--m btn--line" data-close>${t('暂不同步', 'Not now')}</button>
          <button type="button" class="btn btn--m btn--brand" id="b08-sync-go">${t('发送更新并查看报价', 'Send update & open chat')}</button>
        </div>
      `
    });
    $('#b08-sync-go', el).onclick = () => {
      const nowIso = new Date().toISOString();
      const summary = diffs.join('；');
      if (window.DVStore) {
        DVStore.addQuoteMsg(active.id, supId, {
          who: 'me', at: nowIso,
          text: `I updated my trip plan: ${summary}. Could you update the quote?`,
          orig: `我更新了行程安排：${summary}，请按最新行程更新一下报价。`
        });
        const newAsk = [
          ['Dates', `${snap.dates} · ${isZh() ? `${snap.dayCount} 天` : `${snap.dayCount} days`}`],
          ['Travellers', snap.paxTxt],
          ['Estimated budget', snap.totalTxt],
          ['Updated changes', summary]
        ];
        DVStore.patchQuote(active.id, {
          sentSig: snap.sig,
          sentSnap: { dates: snap.dates, paxTxt: snap.paxTxt, dayCount: snap.dayCount, stopCount: snap.stopCount, stayName: snap.stayName },
          tripDirty: false,
          dirtyDiff: [],
          ask: newAsk
        });
      }
      DV.closeLayer();
      toast(t('已同步最新行程给服务商', 'Trip update sent to supplier'));
      location.href = `quote.html#id=${encodeURIComponent(active.id)}`;
    };
  }

  let syncingBar = false;
  function syncBottomBar() {
    if (syncingBar) return;
    if (window.DVB09 && DVB09.hasScenarioOverride && DVB09.hasScenarioOverride()) return;
    const active = findActiveQuoteForTrip();
    if (!active) return;
    syncingBar = true;
    try {
      const snap = readLiveSnapshot();
      const dirty = !!(active.q.sentSig && snap.sig !== active.q.sentSig);
      const diffs = dirty ? computeDiff(active.q.sentSnap, snap) : [];
      if (window.DVStore && (!!active.q.tripDirty !== dirty || (dirty && JSON.stringify(active.q.dirtyDiff || []) !== JSON.stringify(diffs)))) {
        DVStore.patchQuote(active.id, { tripDirty: dirty, dirtyDiff: diffs });
      }
      const bsub = $('#bsub');
      const acts = $('#acts');
      const bottom = $('#bottom');
      if (!acts || !bsub) return;
      const supId = (active.q.sups && active.q.sups[0]) || 'wh';
      const supName = (active.q.supInfo && active.q.supInfo[supId] && active.q.supInfo[supId].name) || t('服务商', 'Supplier');
      if (dirty) {
        bsub.textContent = t(`行程已修改 · 可同步给 ${supName} 更新报价`, `Trip edited · sync updates with ${supName}`);
        bottom && bottom.classList.add('has-two');
        acts.innerHTML = `<a class="btn btn--l btn--line" href="quote.html#id=${encodeURIComponent(active.id)}">${t('查看当前报价', 'View quote')}</a><button type="button" class="btn btn--l btn--brand" id="b08-sync-btn">${t('同步修改给服务商', 'Sync edits to supplier')}</button>`;
        const sb = $('#b08-sync-btn', acts);
        if (sb) sb.onclick = () => openSyncModal(active);
      } else {
        bsub.textContent = t(`已发给 ${supName} · 单号 ${active.id}`, `Sent to ${supName} · ${active.id}`);
        bottom && bottom.classList.remove('has-two');
        acts.innerHTML = `<a class="btn btn--l btn--brand-soft" href="quote.html#id=${encodeURIComponent(active.id)}">${t('进入报价会话', 'Open quote workspace')}</a>`;
      }
    } finally {
      syncingBar = false;
    }
  }

  /* 捕获阶段拦截 trip.html 发起询价动作，统一走纯白单商抽屉 */
  document.addEventListener('click', e => {
    const cta = e.target.closest('#cta');
    if (cta && !cta.disabled && cta.dataset.sent == null) {
      if (cta.dataset.b09Act && cta.dataset.b09Act !== 'request') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      openQuoteDrawer();
      return;
    }
    const qBtn = e.target.closest('[data-quote]');
    if (qBtn && !qBtn.disabled) {
      e.preventDefault();
      e.stopImmediatePropagation();
      openQuoteDrawer(qBtn.dataset.quote, { locked: true });
      return;
    }
  }, true);

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && STATE.open && !$('.layer')) closeDrawer();
  });

  /* 监听行程编辑（日期、人数、增删站点、换酒店），实时切换底栏为「同步修改给服务商」 */
  let moTimer = 0;
  const scheduleSync = () => { clearTimeout(moTimer); moTimer = setTimeout(syncBottomBar, 180); };
  const obs = new MutationObserver(scheduleSync);
  ['#s-days', '#s-top', '#total'].forEach(sel => {
    const node = $(sel);
    if (node) obs.observe(node, { subtree: true, childList: true, characterData: true });
  });
  window.addEventListener('hashchange', scheduleSync);
  setTimeout(syncBottomBar, 250);
  window.DVB08QuoteFlow = { openQuoteDrawer, syncBottomBar };
})();
