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
    scope: 'all',
    showNote: false,
    lockedMode: false,
    pickingSup: true,
    pickedSup: '',
    note: '',
    file: null,
    parts: [],
    err: ''
  };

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
    const title = ($('#s-top h1')?.textContent || t('当前定制行程', 'Your custom trip')).trim();
    const place = ($('#segplace')?.textContent || '').trim();
    const dates = ($('#segdates')?.textContent || '').trim();
    const paxTxt = ($('#segpax')?.textContent || '').trim();
    const paxMatch = paxTxt.match(/\d+/);
    const pax = paxMatch ? parseInt(paxMatch[0], 10) : 2;
    const totalTxt = ($('#total')?.textContent || '').trim();
    const dayCards = $$('#s-days .day-card, #s-days .daysec');
    const stopEls = $$('#s-days .stop');
    const stopNames = stopEls.map(el => ($('h4, .stop-h, .stop-title', el)?.textContent || '').trim()).filter(Boolean);
    const stayName = stopNames.find(n => /stay|hotel|guesthouse|inn|庭院|酒店|民宿|入住|Check in/i.test(n)) || '';
    const imgEl = $('#s-top img, #s-days img');
    const imgSrc = imgEl ? (imgEl.getAttribute('src') || 'img/hero.jpg').replace(/^img\//, '') : 'hero.jpg';
    const dayCount = Math.max(1, dayCards.length || (window.DVB03_ACTIVE_TRIP && DVB03_ACTIVE_TRIP.days) || 3);
    const stopCount = stopNames.length;
    const sig = `${title}|${dates}|${pax}|${dayCount}|${stopCount}|${stayName}|${stopNames.slice(0, 6).join(',')}`;
    return { title, place, dates, paxTxt, pax, totalTxt, dayCount, stopCount, stopNames, stayName, img: imgSrc, sig };
  }

  function buildParts(snap) {
    const items = [];
    if (snap.stayName) {
      items.push({ id: 'stay', label: snap.stayName, sub: t('行程内住宿', 'Stay in plan'), on: true });
    } else {
      items.push({ id: 'stay', label: t(`${Math.max(1, snap.dayCount - 1)} 晚精选住宿`, `${Math.max(1, snap.dayCount - 1)} nights accommodation`), sub: t('需服务商报价', 'Needs quote'), on: true });
    }
    items.push({ id: 'car', label: t(`${snap.dayCount} 天当地专车与司机`, `${snap.dayCount}-day private car & driver`), sub: t('全程点对点', 'Private transfers'), on: true });
    items.push({ id: 'guide', label: t('在地双语向导与景点门票', 'Local guide & tickets'), sub: t(`${snap.stopCount || snap.dayCount * 2} 处行程站点`, `${snap.stopCount || snap.dayCount * 2} stops`), on: true });
    return items;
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
    return Math.max(380, pax * 260);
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
    const snap = readLiveSnapshot();
    const hasPre = !!(preSupId && sups.some(s => s.id === preSupId));
    STATE.open = true;
    STATE.expanded = false;
    STATE.err = '';
    STATE.pickedSup = hasPre ? preSupId : sups[0].id;
    STATE.lockedMode = opts.locked === true || hasPre;
    STATE.pickingSup = !STATE.lockedMode;
    STATE.parts = buildParts(snap);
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
    const head = DV.ui.drawerHead({
      title: t('发送询价', 'Request a quote'),
      sub: [snap.title, snap.dates, snap.paxTxt].filter(Boolean).join(' · '),
      closeLabel: t('关闭', 'Close'),
      headCls: 'b08-td-head',
      expanded: STATE.expanded,
      expandId: 'b08-td-exp'
    });

    drawerRoot.innerHTML = `
      <aside class="b04-drawer b08-trip-drawer${STATE.expanded ? ' is-expanded' : ''}" role="dialog" aria-modal="false" aria-label="${t('发送询价', 'Request a quote')}">
        ${head}
        <div class="b08-td-body">
          <div class="b08-scope-bar">
            <span class="b08-sec-lbl">${t('询价范围', 'Scope')}</span>
            <div class="seg-pill" role="radiogroup" aria-label="${t('询价范围', 'Quote scope')}">
              <button type="button" class="${STATE.scope === 'all' ? 'is-on' : ''}" role="radio" aria-checked="${STATE.scope === 'all'}" data-b08-scope="all">${t('整趟行程', 'Entire trip')}</button>
              <button type="button" class="${STATE.scope === 'part' ? 'is-on' : ''}" role="radio" aria-checked="${STATE.scope === 'part'}" data-b08-scope="part">${t('仅询部分', 'Selected items')}</button>
            </div>
          </div>
          ${STATE.scope === 'part' ? `
            <div class="b08-part-list">
              ${STATE.parts.map((p, idx) => `<label class="b08-part-row">${DV.ui.checkbox({ value: p.id, checked: p.on, attrs: `data-b08-part="${idx}"` })}<span>${esc(p.label)}</span></label>`).join('')}
            </div>
          ` : ''}

          <section class="b08-sec">
            <div class="b08-sec-h"><h3>${STATE.pickingSup ? t('选择服务商', 'Choose a supplier') : t('发送给', 'Supplier')}</h3></div>
            ${STATE.pickingSup ? `
              <div class="b08-sup-list" role="radiogroup" aria-label="${t('选择服务商', 'Choose a supplier')}">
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
                  ${sups.length > 1 ? `<button type="button" class="u b08-chg-sup" id="b08-chg-sup">${t('更换', 'Change')}</button>` : ''}
                </div>
              `;
            })()}
          </section>

          <section class="b08-sec">
            ${STATE.showNote || STATE.note || STATE.file ? `
              <div class="b08-sec-h"><h3>${t('备注或附件', 'Notes or file')}</h3><span class="sub">${t('选填', 'Optional')}</span></div>
              <textarea class="input ta" id="b08-td-note" rows="2" maxlength="500" placeholder="${t('如：安静房型、目标预算或公司收据', 'e.g. quiet room, target budget or receipt')}">${esc(STATE.note)}</textarea>
              <div class="b08-upload-row">
                <input type="file" id="b08-td-file" hidden accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png">
                <button type="button" class="btn btn--s btn--line" id="b08-td-file-btn">${ic('clip', 'ic ic-16')}<span>${t('上传文件', 'Attach file')}</span></button>
                ${STATE.file ? `<span class="b08-file-chip${STATE.file.err ? ' is-err' : ''}">${ic(STATE.file.err ? 'alert' : 'file', 'ic ic-16')}<span>${esc(STATE.file.name)}</span><button type="button" class="u" id="b08-td-file-del">${t('移除', 'Remove')}</button></span>` : ''}
              </div>
            ` : `
              <button type="button" class="b08-add-note" id="b08-show-note">${ic('plus', 'ic ic-16')}<span>${t('添加备注或附件（选填）', 'Add notes or file (optional)')}</span></button>
            `}
          </section>

          ${STATE.err ? `<div class="b08-inline-err">${ic('alert', 'ic ic-18')}<span>${esc(STATE.err)}</span></div>` : ''}
        </div>
        <footer class="b08-td-foot">
          <p class="sub">${t('询价免费，预计 1–2 个工作日回复', 'Free to request · replies in 1–2 business days')}</p>
          <button type="button" class="btn btn--l btn--brand btn--block" id="b08-td-send">${t('发送询价', 'Send request')}</button>
        </footer>
      </aside>
    `;

    $('[data-close]', drawerRoot).onclick = closeDrawer;
    const expBtn = $('#b08-td-exp', drawerRoot);
    if (expBtn) expBtn.onclick = () => { STATE.expanded = !STATE.expanded; renderDrawer(); };
    $$('[data-b08-scope]', drawerRoot).forEach(b => b.onclick = () => { STATE.scope = b.dataset.b08Scope; renderDrawer(); });
    $$('[data-b08-part]', drawerRoot).forEach(cb => cb.onchange = () => { STATE.parts[+cb.dataset.b08Part].on = cb.checked; });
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
      STATE.file = { name: f.name, size: bad ? t('格式或大小超限', 'Unsupported or >10 MB') : `${Math.max(1, Math.round(f.size / 1024))} KB`, err: bad };
      renderDrawer();
    };
    const delF = $('#b08-td-file-del', drawerRoot);
    if (delF) delF.onclick = () => { STATE.file = null; renderDrawer(); };

    $('#b08-td-send', drawerRoot).onclick = () => {
      if (STATE.scope === 'part' && !STATE.parts.some(p => p.on)) {
        STATE.err = t('请至少勾选一项需要报价的服务。', 'Select at least one service to quote.');
        renderDrawer(); return;
      }
      if (STATE.file && STATE.file.err) {
        STATE.err = t('请先移除异常附件。', 'Remove the unsupported file first.');
        renderDrawer(); return;
      }
      submitSingleQuote(snap, sups);
    };
  }

  function submitSingleQuote(snap, sups) {
    const sup = sups.find(s => s.id === STATE.pickedSup) || sups[0];
    const nowIso = new Date().toISOString();
    const tid = currentTripId();
    const qRef = 'Q-' + String(Math.floor(820000 + Math.random() * 179999));
    const chosenParts = STATE.scope === 'part' ? STATE.parts.filter(p => p.on).map(p => p.label) : STATE.parts.map(p => p.label);
    const estBase = parseEstimateBase(snap.totalTxt, snap.pax);
    const roomsCnt = (window.DVB09 && DVB09.getRooms) ? DVB09.getRooms() : 0;
    const ask = [
      ['Dates', `${snap.dates || t('待定', 'TBD')} · ${isZh() ? `${snap.dayCount} 天` : `${snap.dayCount} days`}`],
      ['Travellers', snap.paxTxt || (isZh() ? `${snap.pax} 人` : `${snap.pax} travellers`)],
      ...(roomsCnt > 0 ? [['Estimated rooms', isZh() ? `${roomsCnt} 间` : `${roomsCnt} ${roomsCnt === 1 ? 'room' : 'rooms'}`]] : []),
      ['Estimated budget', snap.totalTxt || t('按需报价', 'Custom quote')],
      ['Plan', `${STATE.scope === 'part' ? t('仅询部分服务：', 'Selected items: ') : ''}${chosenParts.join(' · ')}`]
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
      sentSnap: { dates: snap.dates, paxTxt: snap.paxTxt, dayCount: snap.dayCount, stopCount: snap.stopCount, stayName: snap.stayName },
      tripDirty: false,
      dirtyDiff: [],
      sum: [snap.dates, snap.paxTxt, snap.totalTxt].filter(Boolean).join(' · '),
      ask,
      sups: [sup.id],
      supInfo: Object.fromEntries(sups.map(s => [s.id, { av: s.av, name: s.name, base: s.base }])),
      quote: {},
      autoQuoteSeed: {
        name: `${snap.title}`,
        total: estBase,
        pax: snap.pax,
        dates: `${snap.dates || '2027'} · ${isZh() ? `${snap.dayCount} 天` : `${snap.dayCount} days`}`,
        incl: chosenParts.length ? chosenParts : [t('行程内住宿与专车接送', 'Accommodation & private transfers'), t('当地双语向导与景点门票', 'Local guide & tickets')],
        excl: [t('往返出发地大交通', 'Arrival & departure transport'), t('个人额外消费', 'Personal expenses')],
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
    syncBottomBar();
    if (window.DVB06 && DVB06.refresh) DVB06.refresh();

    if (window.DV && DV.openLayer) {
      DV.openLayer({
        kind: 'modal',
        label: t('询价已发出', 'Request sent'),
        html: `
          <button type="button" class="layer-x" data-close aria-label="${t('关闭', 'Close')}">${ic('x', 'ic ic-18')}</button>
          <h3>${t('已发送给', 'Sent to')} ${esc(sup.name)}</h3>
          <p class="sub">${t('已自动附带你当前编辑好的行程快照。预计 1–2 个工作日回复，到价前不产生任何扣款。', 'Your latest edited itinerary was sent. Replies usually arrive in 1–2 business days — nothing is charged until you accept.')}</p>
          <p class="sub num" style="margin-top:8px">${t('询价单号', 'Reference')} ${esc(qRef)}</p>
          <div class="layer-foot">
            <button type="button" class="btn btn--m btn--line" data-close>${t('留在行程页', 'Stay on trip')}</button>
            <a class="btn btn--m btn--brand" href="quote.html#id=${encodeURIComponent(qRef)}">${t('进入报价会话', 'Open quote workspace')}</a>
          </div>
        `
      });
    } else {
      location.href = `quote.html#id=${encodeURIComponent(qRef)}`;
    }
    toast(t(`已发给 ${sup.name}`, `Sent to ${sup.name}`));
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
