/* B09 v2.0.1 · 轻量预算、默认配房口径与底栏 6 级单池互斥
   严格遵循 PRD-B09 v2.0.1 & DVGO v4.0 基线：
   - 3 层取数优先级（在架含税真价 > 高德 POI 与平台缓存公开联网参考价 > 搜不到标暂无参考价不计入）+ 城市日均餐饮/打车自理估算，100% 后端确定性公式汇总（零 AI 心算/编假价）
   - 预算卡片 100% 纯只读、彻底剥离已付订单（零编辑弹窗、零已付/订单区、零报价卡、零旺季提示）
   - 2 条极简默认配房规则（入住酒店卡无手调步进器，实际间数由直订或询价抽屉发前微调确认）
   - 底栏严格 6 级单池互斥：AI 排程中 > 已接受整程报价 > 未成单过期（可点「先改日期」）> 收到有效报价（一期单池比最低价）> 已发询价待回复（估算随改程刷新）> 常规/加载/失败（失败不锁发询价）
*/
(function () {
  if (!document.querySelector('#s-budget') || !document.querySelector('#bottom')) return;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const H = new URLSearchParams(location.hash.slice(1));
  const B09_HASH = (H.get('b09') || '').trim();
  const B03_HASH = (H.get('b03') || '').trim();
  const B04_HASH = (H.get('b04') || '').trim();
  const DEMO_HASH = (H.get('demo') || '').trim();

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ic = (n, c = 'ic ic-16') => `<svg class="${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const toast = (m, o) => {
    if (window.DVToast) window.DVToast(m, o);
    else if (window.DVTRIP && DVTRIP.toast) DVTRIP.toast(m, o);
  };

  /* ───────── 1. 统一每日汇率与跨币种无尾差单向折算 ───────── */
  const FX = {
    USD: { USD: 1, CNY: 7.2 },
    CNY: { CNY: 1, USD: 1 / 7.2 },
    EUR: { USD: 1.08, CNY: 7.78 }
  };

  function getCur() {
    if (window.DVB03 && typeof DVB03.getCurrency === 'function') {
      return DVB03.getCurrency() === 'CNY' ? 'CNY' : 'USD';
    }
    if (window.DVStore && typeof DVStore.getCurrency === 'function') {
      return DVStore.getCurrency() === 'CNY' ? 'CNY' : 'USD';
    }
    return 'USD';
  }

  function curSym(code = getCur()) {
    return code === 'CNY' ? 'CNY ' : 'US$';
  }

  function convUnit(origAmount, origCur = 'USD', dispCur = getCur()) {
    if (!origAmount || origAmount <= 0) return 0;
    const o = origCur || 'USD';
    const d = dispCur || 'USD';
    if (o === d) return Math.max(1, Math.round(origAmount));
    const rate = (FX[o] && FX[o][d]) || 1;
    return Math.max(1, Math.round(origAmount * rate));
  }

  function fmtAmt(val, dispCur = getCur()) {
    return `${curSym(dispCur)}${Math.round(val).toLocaleString('en-US')}`;
  }

  function fmtRange(lo, hi, dispCur = getCur()) {
    const a = Math.round(lo);
    const b = Math.round(hi);
    if (a === b) return fmtAmt(a, dispCur);
    return `${curSym(dispCur)}${a.toLocaleString('en-US')}–${b.toLocaleString('en-US')}`;
  }

  function fmtForeign(val, code) {
    const map = { EUR: 'EUR ', USD: 'US$', CNY: 'CNY ', GBP: 'GBP ', JPY: 'JPY ' };
    return `${map[code] || `${code} `}${Math.round(val).toLocaleString('en-US')}`;
  }

  function priceHtml(raw, tier = 'hero') {
    const l = (window.DVLang && DVLang.lang) || 'en';
    const str = String(raw == null ? '' : raw).trim();
    let core = str;
    let pre = '';
    let suf = '';
    if (/^From approx\.\s*/.test(str)) {
      core = str.replace(/^From approx\.\s*/, '');
      if (l === 'zh') { pre = '约 '; suf = ' 起'; }
      else if (l === 'zh-Hant') { pre = '約 '; suf = ' 起'; }
      else if (l === 'ja') { pre = '約 '; suf = '〜'; }
      else if (l === 'fr') { pre = 'Dès env. '; }
      else { pre = 'From approx. '; }
    } else if (/^From\s+/.test(str)) {
      core = str.replace(/^From\s+/, '');
      if (l === 'zh' || l === 'zh-Hant') { suf = ' 起'; }
      else if (l === 'ja') { suf = '〜'; }
      else if (l === 'fr') { pre = 'Dès '; }
      else { pre = 'From '; }
    } else if (/^Approx\.\s*/.test(str)) {
      core = str.replace(/^Approx\.\s*/, '');
      if (l === 'zh') pre = '约 ';
      else if (l === 'zh-Hant' || l === 'ja') pre = '約 ';
      else if (l === 'fr') pre = 'Env. ';
      else pre = 'Approx. ';
    } else if (/^Est\.\s*/.test(str)) {
      core = str.replace(/^Est\.\s*/, '');
      if (l === 'zh') pre = '参考估算 ';
      else if (l === 'zh-Hant') pre = '參考估算 ';
      else if (l === 'ja') pre = '目安 ';
      else pre = 'Est. ';
    }
    const base = (window.DV && DV.ui && typeof DV.ui.price === 'function')
      ? DV.ui.price(pre + core, { tier })
      : esc(pre + core);
    if (!suf) return base;
    return base.replace(/<\/span>$/, `<span class="dv-price-suf" translate="no">${esc(suf.trim())}</span></span>`);
  }

  /* ───────── 2. 模块核心状态（单一真相源） ───────── */
  const STATE = {
    scenario: B09_HASH || '',
    purpose: 'Leisure',          // 'Leisure' | 'Business' | 'Mixed'
    roomsOverride: null,         // null = 跟随默认规则；1..min(totPax,6) = 人数浮层/对话微调值
    adults: 1,
    children: 0,
    noPax: false,
    undated: false,
    aiBusy: false,
    loadingEstimate: false,
    estimateFailed: false,
    simulateTimeout: H.get('timeout') === '1',
    staleDate: '',               // 非空时展示「价格记录于 YYYY-MM-DD · 刷新」
    refreshingStale: false,
    expired: false,
    readonly: false,
    failedDays: [],              // 例如 [3]
    emptyDays: [],               // 例如 [2]
    toQuoteItems: [],            // 搜不到价格不计入总价，例如 [{ name: 'Private tea-making workshop', cat: 'tix' }]
    publicRefItems: [],          // 高德 POI / 缓存公开联网参考价，例如 [{ cat: 'tix', name: '...', origPrice: 12, origCur: 'USD', perPax: true }]
    extraServices: [],           // 由 B04 或演示态挂载的当日随行（含天数区间）
    quotesState: null,           // null | { mode:'waiting'|'quoted'|'accepted', quotes:[], accepted:null }
    expandedRows: new Set(),
    b06AddedIds: new Set(),
    lastTotalText: '',
    offline: false
  };

  /* ───────── 3. 配房规则：默认自动算 + 人数浮层第 3 行 / 对话微调（范围 1..min(总人数, 6)） ───────── */
  function getEffectiveNights() {
    const T = window.DVTRIP;
    const dCnt = T ? Math.max(1, Math.min(14, +(T.S.days || 3))) : 3;
    return Math.max(0, dCnt - 1);
  }

  function getTotalPax() {
    if (STATE.noPax) return null;
    if (STATE.scenario && ['business', 'group', 'special', 'overbudget', 'undated', 'daytrip'].includes(STATE.scenario)) {
      return STATE.adults + STATE.children;
    }
    const T = window.DVTRIP;
    const tPax = T && T.S && T.S.pax != null ? +T.S.pax : (STATE.adults + STATE.children);
    return Math.max(1, tPax);
  }

  function getAdultsCount() {
    const tot = getTotalPax();
    if (tot == null) return 0;
    if (STATE.children > 0 && STATE.adults + STATE.children === tot) return STATE.adults;
    return Math.max(1, tot - STATE.children);
  }

  function calcDefaultRooms() {
    const pax = getTotalPax();
    const nights = getEffectiveNights();
    if (pax == null || pax >= 7 || nights <= 0) return 0;
    const adults = getAdultsCount();
    const isBiz = STATE.purpose === 'Business' || STATE.purpose === 'Mixed';
    const raw = isBiz ? adults : Math.ceil(adults / 2);
    return Math.max(1, Math.min(Math.min(pax, 6), raw));
  }

  function getRooms() {
    const pax = getTotalPax();
    const nights = getEffectiveNights();
    if (pax == null || pax >= 7 || nights <= 0) return 0;
    if (STATE.roomsOverride != null) {
      return Math.max(1, Math.min(Math.min(pax, 6), Math.round(STATE.roomsOverride)));
    }
    return calcDefaultRooms();
  }

  /* ───────── 4. 采集当前行程中的当日随行 / 空白天 / B06 加购 ───────── */
  const B06_CATALOG = {
    huangling: { cat: 'tix', name: 'Huangling Village & Return Cable Car', origPrice: 34, origCur: 'USD', perPax: true },
    transfer: { cat: 'svc', type: 'transfer', name: 'Jingdezhen North to Wuyuan Private Transfer', origPrice: 68, origCur: 'USD', days: [1], unit: 'trip', cancelsTaxi: false },
    charter: { cat: 'svc', type: 'car', name: 'Wuyuan Full-Day 7-Seat Private Car', origPrice: 118, origCur: 'USD', days: [2], unit: 'day', cancelsTaxi: true },
    guide: { cat: 'svc', type: 'guide', name: 'Huizhou Licensed English Guide', origPrice: 85, origCur: 'USD', days: [2], unit: 'day', cancelsTaxi: false },
    interpreter: { cat: 'svc', type: 'interpreter', name: 'Jingdezhen Kiln & Showroom Interpreter', origPrice: 160, origCur: 'USD', days: [2], unit: 'day', cancelsTaxi: false }
  };

  function collectDayServicesFromDom() {
    const list = [];
    const byKey = new Map();
    const pushSvc = (item) => {
      const k = `${item.type}:${item.name}:${item.origPrice}:${item.unit}`;
      if (!byKey.has(k)) {
        const rec = { ...item, days: [...(item.days || [])] };
        byKey.set(k, rec);
        list.push(rec);
      } else {
        const rec = byKey.get(k);
        (item.days || []).forEach((d) => {
          if (!rec.days.includes(d)) rec.days.push(d);
        });
      }
    };

    // 1) 场景显式随行服务
    STATE.extraServices.forEach(pushSvc);

    // 2) B04 当日随行横栏实时采集
    [1, 2, 3, 4, 5, 6, 7].forEach((day) => {
      const bar = $(`#b04-comp-${day}`);
      if (!bar) return;
      $$('.b04-comp-chip', bar).forEach((chip) => {
        const spans = $$('span', chip);
        const label = (spans[0]?.textContent || '').replace(/\s*·\s*Paid$/i, '').trim();
        const priceTxt = (spans[1]?.textContent || '').trim();
        if (!label) return;
        const pm = priceTxt.match(/([\d,]+)/);
        const usdRaw = pm ? parseInt(pm[1].replace(/,/g, ''), 10) : 0;
        const origPrice = /CNY/i.test(priceTxt) ? Math.round(usdRaw / 7.2) : usdRaw;
        const isCar = /sedan|mpv|bus|car|包车|专车|中巴|轿车|商务车|用车/i.test(label);
        const isInt = /interpreter|口译|翻译/i.test(label);
        const type = isCar ? 'car' : (isInt ? 'interpreter' : 'guide');
        pushSvc({
          type,
          name: label,
          origPrice: origPrice || (isCar ? 120 : isInt ? 95 : 45),
          origCur: 'USD',
          days: [day],
          unit: 'day',
          cancelsTaxi: isCar
        });
      });
    });

    // 3) trip.js S.added 中的 guide / pickup
    const T = window.DVTRIP;
    if (T && T.S && Array.isArray(T.S.added)) {
      if (T.S.added.includes('guide')) {
        pushSvc({ type: 'guide', name: 'English-speaking guide', origPrice: 45, origCur: 'USD', days: [2], unit: 'day', cancelsTaxi: false });
      }
      if (T.S.added.includes('pickup')) {
        pushSvc({ type: 'transfer', name: 'Station pickup by the hosts', origPrice: 28, origCur: 'USD', days: [1], unit: 'trip', cancelsTaxi: false });
      }
    }

    // 4) B06 加入行程的单品（除默认已存在的 lakeside/huangling）
    STATE.b06AddedIds.forEach((id) => {
      const catItem = B06_CATALOG[id];
      if (catItem && catItem.cat === 'svc') pushSvc(catItem);
    });

    list.forEach((s) => s.days.sort((a, b) => a - b));
    return list;
  }

  function detectEmptyDays(dCnt) {
    const set = new Set(STATE.emptyDays);
    for (let d = 1; d <= dCnt; d++) {
      if (STATE.failedDays.includes(d)) continue;
      const panel = $(`#day-${d}`);
      if (!panel || panel.hidden) continue;
      if ($('#b04-dayfail-card', panel) || $('#day2-fail', panel)) {
        continue;
      }
      const stops = $$('.stops > li.stop', panel);
      const hasEmptyPlaceholder = !!$('.b04-empty-day', panel);
      if (stops.length === 0 && !hasEmptyPlaceholder && d <= 3) {
        set.add(d);
      }
    }
    return set;
  }

  function formatDaySpan(days) {
    if (!days || !days.length) return '';
    if (days.length === 1) return `Day ${days[0]} · 1 day`;
    const contiguous = days.every((v, i) => i === 0 || v === days[i - 1] + 1);
    if (contiguous) return `Days ${days[0]}–${days[days.length - 1]} · ${days.length} days`;
    return `Days ${days.join(', ')} · ${days.length} days`;
  }

  function formatDayRangeOnly(days) {
    if (!days || !days.length) return '';
    if (days.length === 1) return `Day ${days[0]}`;
    const contiguous = days.every((v, i) => i === 0 || v === days[i - 1] + 1);
    if (contiguous) return `Days ${days[0]}–${days[days.length - 1]}`;
    return `Days ${days.join(', ')}`;
  }

  /* ───────── 5. 确定性后端口径算价引擎 ───────── */
  function computeEstimate() {
    const dispCur = getCur();
    const T = window.DVTRIP;
    const dCnt = T ? Math.max(1, Math.min(14, +(T.S.days || 3))) : 3;
    const nights = getEffectiveNights();
    const pax = getTotalPax();
    const adults = getAdultsCount();
    const rooms = getRooms();

    // 大团（≥7 人）态
    if (pax != null && pax >= 7) {
      return {
        mode: 'group',
        dispCur,
        pax,
        nights,
        rooms: 0,
        rows: [],
        listedTotal: 0,
        estLo: 0,
        estHi: 0,
        grandLo: 0,
        grandHi: 0
      };
    }

    // 当前住宿单价与早餐信息
    const staysMap = (window.DV && DV.STAYS) || { lakeside: { name: 'Lakeside Guesthouse', rooms: [{ n: 'Courtyard room', p: 86 }] } };
    const stayKey = (T && T.S && T.S.stay) || 'lakeside';
    const stayObj = staysMap[stayKey] || staysMap.lakeside;
    const roomIdx = (T && T.S && T.S.room && T.S.room[stayKey]) || 0;
    const stayOrigUnit = (stayObj.rooms[roomIdx] ? stayObj.rooms[roomIdx].p : 86)
      + (T && T.S && T.S.repriced && stayKey === 'lakeside' && roomIdx === 0 ? 4 : 0);
    const stayUnit = convUnit(stayOrigUnit, 'USD', dispCur);
    const hasBreakfast = true; // Lakeside & Courtyard Inn both include breakfast

    // 缺人数 / 范围人数单价态
    if (pax == null) {
      const svcs = collectDayServicesFromDom();
      const rows = [];
      if (nights > 0) {
        rows.push({
          k: 'stay',
          listed: true,
          name: 'Stays',
          note: `${pl(nights, 'night')} · unit rate`,
          displayVal: `${fmtAmt(stayUnit, dispCur)} / room·night`,
          details: [
            { left: `<strong>${esc(stayObj.name)}</strong>`, formula: `${pl(nights, 'night')} · standard room`, right: `${fmtAmt(stayUnit, dispCur)} / room·night` }
          ]
        });
      }
      const huUnit = convUnit(20, 'USD', dispCur);
      const teaUnit = convUnit(29, 'USD', dispCur);
      rows.push({
        k: 'tix',
        listed: true,
        name: 'Tickets & activities',
        note: '2 bookable items',
        displayVal: `${fmtAmt(huUnit + teaUnit, dispCur)} / person`,
        details: [
          { left: '<strong>Huangling Village</strong>', formula: 'Listed adult ticket', right: `${fmtAmt(huUnit, dispCur)} / person` },
          { left: '<strong>Tea tasting at a courtyard teahouse</strong>', formula: 'Listed experience', right: `${fmtAmt(teaUnit, dispCur)} / person` },
          { left: '<strong>Terraced fields walk</strong>', formula: 'Open trail · no ticket', right: 'Free', muted: true }
        ]
      });
      if (svcs.length) {
        const units = new Set(svcs.map((s) => s.unit));
        rows.push({
          k: 'svc',
          listed: true,
          name: 'Day services',
          note: `${pl(svcs.length, 'item')}`,
          displayVal: units.size > 1 ? 'Priced per item' : `${fmtAmt(convUnit(svcs[0].origPrice, svcs[0].origCur, dispCur), dispCur)} / ${svcs[0].unit}`,
          isMutedVal: units.size > 1,
          details: svcs.map((s) => {
            const u = convUnit(s.origPrice, s.origCur, dispCur);
            const uLbl = s.type === 'car' ? 'car·day' : s.unit === 'trip' ? 'vehicle·trip' : 'day';
            const spanTxt = s.unit === 'trip' ? `Day ${s.days[0] || 1} · 1 trip` : formatDaySpan(s.days);
            return { left: `<strong>${esc(s.name)}</strong>`, formula: spanTxt, right: `${fmtAmt(u, dispCur)} / ${uLbl}` };
          })
        });
      }
      const mealBase = convUnit(16, 'USD', dispCur);
      const taxiBase = convUnit(20, 'USD', dispCur);
      rows.push({
        k: 'food',
        listed: false,
        name: 'Meals',
        note: 'On-ground · −20% on breakfast mornings',
        displayVal: `${fmtAmt(mealBase, dispCur)} / person·day`,
        details: [{ left: '<strong>Wuyuan daily meal baseline</strong>', formula: 'Adjusted −20% on mornings with hotel breakfast (±15%)', right: `${fmtAmt(mealBase, dispCur)} / person·day`, muted: true }]
      });
      rows.push({
        k: 'local',
        listed: false,
        name: 'Local transport',
        note: 'Estimated on-ground',
        displayVal: `${fmtAmt(taxiBase, dispCur)} / day`,
        details: [{ left: '<strong>Wuyuan local taxi baseline</strong>', formula: 'Zeroed on days with a full-day car (±15%)', right: `${fmtAmt(taxiBase, dispCur)} / day`, muted: true }]
      });
      return {
        mode: 'nopax',
        dispCur,
        pax: null,
        nights,
        rooms: 0,
        rows,
        listedTotal: 0,
        estLo: 0,
        estHi: 0,
        grandLo: 0,
        grandHi: 0
      };
    }

    /* 常规 1–6 人（含无日期探索态、商务配房、公开参考价、暂无参考价、包车扣打车与失败天；100% 剥离已付订单） */
    const rows = [];
    let listedTotal = 0;
    let estLo = 0;
    let estHi = 0;
    let toQuoteCount = STATE.toQuoteItems.length;

    // Row 1: Stays（0 晚不展示；100% 按当前规划子项计算）
    if (nights > 0) {
      const staySub = stayUnit * nights * rooms;
      const stayToQuote = STATE.toQuoteItems.filter((x) => x.cat === 'stay');
      listedTotal += staySub;
      const details = [
        {
          left: `<strong>${esc(stayObj.name)}</strong>`,
          formula: `${fmtAmt(stayUnit, dispCur)} × ${pl(nights, 'night')} × ${pl(rooms, 'room')}${STATE.undated ? ' · Standard base rate' : ''}`,
          right: fmtAmt(staySub, dispCur)
        }
      ];
      stayToQuote.forEach((tq) => {
        details.push({
          left: `<strong>${esc(tq.name)}</strong>`,
          formula: 'Not found in listed or public sources',
          right: 'No reference price',
          muted: true
        });
      });
      const roomNote = stayToQuote.length > 0
        ? `${pl(nights, 'night')} · ${pl(rooms, 'room')} · ${stayToQuote.length} unpriced`
        : `${pl(nights, 'night')} · ${pl(rooms, 'room')}`;
      const footParts = [];
      if (STATE.children > 0) footParts.push('Child bed policies vary by hotel');
      rows.push({
        k: 'stay',
        listed: true,
        name: 'Stays',
        note: roomNote,
        lo: staySub,
        hi: staySub,
        displayVal: fmtAmt(staySub, dispCur),
        details,
        footNote: footParts.join(' · ')
      });
    }

    // Row 2: Tickets & activities
    const tixDetails = [];
    let tixSum = 0;
    let tixBookableCount = 0;

    const addTicket = (name, adultOrig, childOrig, freeOnly = false, dayNum = 0) => {
      if (freeOnly) {
        tixDetails.push({ left: `<strong>${esc(name)}</strong>`, formula: 'No ticket required', right: 'Free', muted: true });
        return;
      }
      tixBookableCount++;
      const aUnit = convUnit(adultOrig, 'USD', dispCur);
      const dayPre = dayNum > 0 ? `Day ${dayNum} · ` : '';
      if (STATE.children > 0 && childOrig != null) {
        const cUnit = convUnit(childOrig, 'USD', dispCur);
        const sub = aUnit * adults + cUnit * STATE.children;
        tixSum += sub;
        tixDetails.push({
          left: `<strong>${esc(name)}</strong>`,
          formula: `${dayPre}${fmtAmt(aUnit, dispCur)} × ${adults} + ${fmtAmt(cUnit, dispCur)} × ${STATE.children} child`,
          right: fmtAmt(sub, dispCur)
        });
      } else {
        const sub = aUnit * pax;
        tixSum += sub;
        tixDetails.push({
          left: `<strong>${esc(name)}</strong>`,
          formula: `${dayPre}${fmtAmt(aUnit, dispCur)} × ${pl(pax, 'traveller')}`,
          right: fmtAmt(sub, dispCur)
        });
      }
    };

    if (!STATE.failedDays.includes(2)) {
      addTicket('Huangling Village', 20, 10);
      addTicket('Terraced fields walk', 0, null, true);
    }
    if (dCnt >= 3 && !STATE.failedDays.includes(3)) {
      if (T && T.S && T.S.teaSwapped) addTicket('Tea tasting at a hillside tea house', 32, null);
      else if (!(T && T.S && T.S.teaGone)) addTicket('Tea tasting at a courtyard teahouse', 29, 15);
    }
    if (T && T.S && T.S.cook && !STATE.failedDays.includes(1)) {
      addTicket('Home cooking class and dinner', 26, null);
    }
    if (T && T.S && Array.isArray(T.S.added)) {
      T.S.added.forEach((k) => {
        if (k === 'guide' || k === 'pickup' || k === 'inn') return;
        const a = T.ADD && T.ADD.find((x) => x.k === k);
        if (!a) return;
        if (STATE.failedDays.includes(a.day)) return;
        addTicket(a.name, a.price, null, false, a.day || 0);
      });
    }
    // B04「添加到第 N 天 → 可订体验」实时同步入门票与体验
    $$('#s-days li[data-b04-bookable="1"]').forEach((li) => {
      const bDay = +(li.dataset.b04Day || 0);
      if (bDay > 0 && STATE.failedDays.includes(bDay)) return;
      const bUsd = +(li.dataset.b04Usd || 0);
      const bName = li.dataset.b04Name || li.querySelector('h4')?.textContent.trim() || '';
      if (bName && bUsd > 0) addTicket(bName, bUsd, null, false, bDay);
    });
    // B06「预订与加购 → 加入行程」门票体验单品同步
    STATE.b06AddedIds.forEach((id) => {
      const catItem = B06_CATALOG[id];
      if (catItem && catItem.cat === 'tix' && id !== 'huangling') {
        addTicket(catItem.name, catItem.origPrice, null);
      }
    });
    // 公开参考价单点（高德 POI / 平台缓存公开联网参考价 · 标注非在架实价）
    STATE.publicRefItems.filter((x) => x.cat === 'tix').forEach((pr) => {
      if (pr.day && STATE.failedDays.includes(pr.day)) return;
      tixBookableCount++;
      const u = convUnit(pr.origPrice, pr.origCur || 'USD', dispCur);
      const qty = pr.perPax === false ? 1 : pax;
      const sub = u * qty;
      tixSum += sub;
      const dayPre = pr.day ? `Day ${pr.day} · ` : '';
      tixDetails.push({
        left: `<strong>${esc(pr.name)}</strong>`,
        formula: `${dayPre}${fmtAmt(u, dispCur)} × ${pl(qty, 'traveller')} · Public reference · not listed`,
        right: fmtAmt(sub, dispCur),
        muted: true
      });
    });
    const tixToQuote = STATE.toQuoteItems.filter((x) => x.cat === 'tix');
    tixToQuote.forEach((tq) => {
      tixDetails.push({ left: `<strong>${esc(tq.name)}</strong>`, formula: 'Not found in listed or public sources', right: 'No reference price', muted: true });
    });

    listedTotal += tixSum;
    const tixBaseNote = tixBookableCount > 0 ? pl(tixBookableCount, 'item') : 'Free stops only';
    rows.push({
      k: 'tix',
      listed: true,
      name: 'Tickets & activities',
      note: tixToQuote.length > 0 ? `${tixBaseNote} · ${tixToQuote.length} unpriced` : tixBaseNote,
      lo: tixSum,
      hi: tixSum,
      displayVal: tixSum > 0 ? fmtAmt(tixSum, dispCur) : 'Free',
      isMutedVal: tixSum === 0,
      details: tixDetails,
      footNote: STATE.children > 0 ? 'Child ticket rates follow listing or venue rules' : ''
    });

    // Row 3: Day services (挂项才显示；包车按天算并扣同日打车，单趟接送不扣打车；导游/口译按实际挂载天数算)
    const svcs = collectDayServicesFromDom();
    const carDays = new Set();
    if (svcs.length) {
      let svcSum = 0;
      const svcDetails = svcs.map((s) => {
        const activeDays = s.days.filter((d) => d <= dCnt && !STATE.failedDays.includes(d));
        const qty = Math.max(1, activeDays.length || s.days.length || 1);
        if (s.cancelsTaxi) activeDays.forEach((d) => carDays.add(d));
        const u = convUnit(s.origPrice, s.origCur || 'USD', dispCur);
        const sub = u * qty;
        svcSum += sub;
        const spanDays = activeDays.length ? activeDays : s.days;
        const unitDesc = s.unit === 'trip'
          ? `Day ${spanDays[0] || 1} · ${fmtAmt(u, dispCur)} × ${pl(qty, 'trip')} (does not replace local rides)`
          : `${formatDayRangeOnly(spanDays)} · ${fmtAmt(u, dispCur)} × ${pl(qty, 'day')}`;
        return {
          left: `<strong>${esc(s.name)}</strong>`,
          formula: unitDesc,
          right: fmtAmt(sub, dispCur)
        };
      });
      listedTotal += svcSum;
      rows.push({
        k: 'svc',
        listed: true,
        name: 'Day services',
        note: pl(svcs.length, 'item'),
        lo: svcSum,
        hi: svcSum,
        displayVal: fmtAmt(svcSum, dispCur),
        details: svcDetails
      });
    }

    // Row 4: Intercity transport (有出发城或跨城才显示)
    const cityKey = T && T.S && T.S.city;
    if (cityKey && T.CITY && T.CITY[cityKey]) {
      const fareUnit = convUnit(T.CITY[cityKey].fare, 'USD', dispCur);
      const trainSub = fareUnit * 2 * pax;
      listedTotal += trainSub;
      rows.push({
        k: 'train',
        listed: true,
        name: 'Intercity transport',
        note: `${cityKey} – Wuyuan · round trip`,
        lo: trainSub,
        hi: trainSub,
        displayVal: fmtAmt(trainSub, dispCur),
        details: [
          {
            left: `<strong>High-speed rail (2nd class)</strong>`,
            formula: `${fmtAmt(fareUnit, dispCur)} × 2 ways × ${pl(pax, 'traveller')}`,
            right: fmtAmt(trainSub, dispCur)
          }
        ]
      });
    }

    // Row 5: Meals (现场自理 · 浅点 · 先在原币种人民币汇总扣减再一次折顶栏币种 ±15% 取整，保底 >=1；含早自 Day 2 起扣 20%；失败天不算；空白天照算)
    const emptyDaySet = detectEmptyDays(dCnt);
    const mealBaseCny = 115; // Wuyuan city daily baseline in CNY (~US$16)
    const mealBfastCny = Math.round(mealBaseCny * 0.8);
    const mealBaseDisp = convUnit(mealBaseCny, 'CNY', dispCur);
    let mealCenterCny = 0;
    let mealDaysCount = 0;
    let bfastDaysCount = 0;
    for (let d = 1; d <= dCnt; d++) {
      if (STATE.failedDays.includes(d)) continue;
      mealDaysCount++;
      const hasMorningBfast = hasBreakfast && nights > 0 && d >= 2 && d <= nights + 1;
      if (hasMorningBfast) bfastDaysCount++;
      mealCenterCny += (hasMorningBfast ? mealBfastCny : mealBaseCny) * pax;
    }
    const mealCenterDisp = mealCenterCny > 0
      ? (dispCur === 'CNY' ? mealCenterCny : Math.max(1, Math.round(mealCenterCny / 7.2)))
      : 0;
    const mealLo = mealCenterDisp > 0 ? Math.max(1, Math.round(mealCenterDisp * 0.85)) : 0;
    const mealHi = mealCenterDisp > 0 ? Math.max(mealLo, Math.round(mealCenterDisp * 1.15)) : 0;
    estLo += mealLo;
    estHi += mealHi;
    rows.push({
      k: 'food',
      listed: false,
      name: 'Meals',
      note: 'Estimated on-ground',
      lo: mealLo,
      hi: mealHi,
      displayVal: mealCenterDisp > 0 ? fmtRange(mealLo, mealHi, dispCur) : 'No reference price',
      details: [
        {
          left: `<strong>Local dining (all ${pl(mealDaysCount, 'trip day')})</strong>`,
          formula: bfastDaysCount > 0
            ? `${fmtAmt(mealBaseDisp, dispCur)} / person·day · −20% on ${pl(bfastDaysCount, 'morning')} with hotel breakfast · ±15%`
            : `${fmtAmt(mealBaseDisp, dispCur)} / person·day × ${pl(pax, 'traveller')} · ±15%`,
          right: fmtRange(mealLo, mealHi, dispCur),
          muted: true
        }
      ]
    });

    // Row 6: Local transport (现场自理 · 浅点 · 先原币种人民币汇总再折顶栏币种 ±15% 取整，保底 >=1；包车天/空白天/失败天归零)
    const taxiBaseCny = 144; // Wuyuan daily local rides in CNY (= US$20)
    const taxiBaseDisp = convUnit(taxiBaseCny, 'CNY', dispCur);
    const taxiDayNums = [];
    const coveredDayNums = [];
    for (let d = 1; d <= dCnt; d++) {
      if (STATE.failedDays.includes(d)) continue;
      if (emptyDaySet.has(d)) continue;
      if (carDays.has(d)) {
        coveredDayNums.push(d);
        continue;
      }
      taxiDayNums.push(d);
    }
    const taxiDays = taxiDayNums.length;
    const coveredByCarDays = coveredDayNums.length;
    const taxiCenterCny = taxiDays * taxiBaseCny;
    const taxiCenterDisp = taxiCenterCny > 0
      ? (dispCur === 'CNY' ? taxiCenterCny : Math.max(1, Math.round(taxiCenterCny / 7.2)))
      : 0;
    const taxiLo = taxiCenterDisp > 0 ? Math.max(1, Math.round(taxiCenterDisp * 0.85)) : 0;
    const taxiHi = taxiCenterDisp > 0 ? Math.max(taxiLo, Math.round(taxiCenterDisp * 1.15)) : 0;
    estLo += taxiLo;
    estHi += taxiHi;
    const allCoveredByCar = taxiDays === 0 && coveredByCarDays > 0;
    const taxiSpanPrefix = coveredByCarDays > 0
      ? `${formatDayRangeOnly(taxiDayNums)} · `
      : `All ${pl(taxiDays, 'trip day')} · `;
    const coveredTail = coveredByCarDays > 0
      ? ` · ${formatDayRangeOnly(coveredDayNums)} covered by day car`
      : '';
    rows.push({
      k: 'local',
      listed: false,
      name: 'Local transport',
      note: allCoveredByCar ? 'Covered by day car' : 'Estimated on-ground',
      lo: taxiLo,
      hi: taxiHi,
      displayVal: allCoveredByCar ? 'Covered by day car' : (taxiDays === 0 ? 'Free' : fmtRange(taxiLo, taxiHi, dispCur)),
      isMutedVal: allCoveredByCar || taxiDays === 0,
      details: [
        {
          left: '<strong>Local taxis & short transfers</strong>',
          formula: allCoveredByCar
            ? 'All active days already include a full-day car'
            : `${taxiSpanPrefix}${fmtAmt(taxiBaseDisp, dispCur)} / day × ${pl(taxiDays, 'day')} (±15%)${coveredTail}${emptyDaySet.size > 0 ? ` · ${pl(emptyDaySet.size, 'open day')} excluded` : ''}`,
          right: allCoveredByCar ? 'Covered by day car' : (taxiDays === 0 ? 'Free' : fmtRange(taxiLo, taxiHi, dispCur)),
          muted: true
        }
      ]
    });

    const grandLo = listedTotal + estLo;
    const grandHi = listedTotal + estHi;

    // 副文（严格 2 段上限 · 优先级：超支 > 待报价 > 失败天 > 无日期 / 大交通）
    const subParts = [];
    const targetAmt = getTargetBudgetInDispCur(dispCur);
    if (targetAmt > 0 && grandHi - targetAmt >= 1) {
      const loDiff = grandLo - targetAmt;
      const hiDiff = grandHi - targetAmt;
      if (loDiff >= 1) {
        subParts.push(loDiff === hiDiff
          ? `About ${fmtAmt(loDiff, dispCur)} over target`
          : `About ${fmtRange(loDiff, hiDiff, dispCur)} over target`);
      } else {
        subParts.push(`Up to ${fmtAmt(hiDiff, dispCur)} over target`);
      }
    }
    if (toQuoteCount > 0) {
      subParts.push(`Plus ${pl(toQuoteCount, 'item')} without reference price`);
    }
    if (STATE.failedDays.length > 0) {
      const fd = STATE.failedDays;
      if (fd.length === 1) subParts.push(`Day ${fd[0]} pending—not included yet`);
      else if (fd.length === 2) subParts.push(`Days ${fd[0]} & ${fd[1]} pending—not included yet`);
      else subParts.push(`${fd.length} days pending—not included yet`);
    }
    if (STATE.undated) {
      subParts.push('No dates set · based on standard rates');
    } else if (cityKey) {
      subParts.push('Includes domestic return transport');
    } else {
      subParts.push('Excludes arrival & departure transport');
    }

    const headSub = nights === 0
      ? `Day trip estimate for ${pax}`
      : (STATE.purpose === 'Business' || STATE.purpose === 'Mixed')
        ? `Business trip estimate for ${pax}`
        : `Trip estimate for ${pax}`;

    return {
      mode: 'normal',
      dispCur,
      pax,
      nights,
      rooms,
      rows,
      listedTotal,
      estLo,
      estHi,
      grandLo,
      grandHi,
      totalText: fmtRange(grandLo, grandHi, dispCur),
      headSub,
      subText: subParts.slice(0, 2).join(' · ')
    };
  }

  function getTargetBudgetInDispCur(dispCur = getCur()) {
    const T = window.DVTRIP;
    const raw = (T && T.S && +T.S.budget) || 0;
    if (!raw || raw <= 0) return 0;
    const srcCur = (T && T.S && T.S.budgetCur) || 'USD';
    return convUnit(raw, srcCur, dispCur);
  }

  /* ───────── 6. 渲染纯只读预算卡片（#s-budget） ───────── */
  function renderBudgetCard(est) {
    const sec = $('#s-budget');
    if (!sec) return;
    // 移除历史遗留的编辑预算按钮（纯只读铁律）
    $('#edit-budget-btn')?.remove();

    const headEl = $('#budgethead');
    const cardEl = $('.budget', sec);
    if (!cardEl) return;
    cardEl.setAttribute('data-b09-managed', '1');

    if (STATE.readonly) {
      document.body.classList.add('is-b09-readonly');
      return;
    }
    document.body.classList.remove('is-b09-readonly');

    // 1) 加载中骨架态
    if (STATE.loadingEstimate) {
      if (headEl) headEl.textContent = est.headSub || 'Calculating trip estimate';
      cardEl.innerHTML = `<div class="b09-sk-wrap" aria-busy="true">
        <i class="sk-b b09-sk-hero"></i>
        <i class="sk-b b09-sk-sub"></i>
        <i class="sk-b b09-sk-bar"></i>
        <div class="b09-sk-row"><i class="sk-b"></i><i class="sk-b"></i></div>
        <div class="b09-sk-row"><i class="sk-b"></i><i class="sk-b"></i></div>
        <div class="b09-sk-row"><i class="sk-b"></i><i class="sk-b"></i></div>
        <div class="b09-sk-row"><i class="sk-b"></i><i class="sk-b"></i></div>
      </div>`;
      return;
    }

    // 2) 算价超时/失败兜底态（绝不锁底栏发起询价；原位锁定「加载中…」不闪骨架）
    if (STATE.estimateFailed) {
      if (headEl) headEl.textContent = 'Trip reference estimate';
      const dis = (STATE.aiBusy || STATE.offline) ? ' disabled' : '';
      cardEl.innerHTML = `<div class="b09-fail-box" role="alert">
        <div class="b09-fail-l">${ic('alert', 'ic ic-20')}<div><strong>Estimate unavailable right now</strong><p>You can still request formal quotes</p></div></div>
        <button type="button" class="btn btn--s btn--line" id="b09-retry-est"${dis}>Reload</button>
      </div>`;
      $('#b09-retry-est', cardEl)?.addEventListener('click', (e) => {
        const b = e.currentTarget;
        if (b.disabled || STATE.aiBusy || STATE.offline) return;
        b.disabled = true;
        b.textContent = 'Loading…';
        setTimeout(() => {
          if (!b.isConnected) return;
          if (STATE.simulateTimeout) {
            b.disabled = false;
            b.textContent = 'Reload';
            toast('Couldn’t load. Try again', { info: true });
            return;
          }
          STATE.estimateFailed = false;
          renderAllB09(true);
          toast('Estimate refreshed');
        }, 650);
      });
      return;
    }

    // 3) 正常 / 无日期 / 缺人数 / 大团 卡片骨架
    let heroHtml = '';
    let isTextHero = false;
    let subText = '';
    let showBar = false;

    if (est.mode === 'group') {
      if (headEl) headEl.textContent = `Group of ${est.pax}`;
      heroHtml = 'Custom group quote';
      isTextHero = true;
      const targetAmt = getTargetBudgetInDispCur(est.dispCur);
      subText = targetAmt > 0
        ? `Groups of 7+ use bus and contract rates rather than retail totals · Target ${fmtAmt(targetAmt, est.dispCur)}`
        : 'Groups of 7+ use bus and contract rates rather than retail totals';
      showBar = false;
    } else if (est.mode === 'nopax') {
      if (headEl) headEl.textContent = 'Travellers not confirmed';
      heroHtml = '<button type="button" class="b09-nopax-link" id="b09-open-pax">Add travellers to see total</button>';
      isTextHero = true;
      subText = 'Different pricing units aren’t summed—see unit rates below';
      showBar = false;
    } else {
      if (headEl) headEl.textContent = est.headSub;
      heroHtml = priceHtml(est.totalText, 'hero');
      subText = est.subText;
      showBar = est.listedTotal > 0 || est.estHi > 0;
    }

    const estMid = Math.round((est.estLo + est.estHi) / 2);
    const barHtml = showBar
      ? `${est.listedTotal > 0 ? `<i style="flex:${est.listedTotal}"></i>` : ''}${estMid > 0 ? `<i class="is-est" style="flex:${estMid}"></i>` : ''}`
      : '';

    const rowsHtml = est.rows.map((r) => {
      const open = STATE.expandedRows.has(r.k);
      const detId = `b09-det-${r.k}`;
      const valCls = `b09-row-val num${!r.listed ? ' is-est' : ''}${r.isMutedVal ? ' is-muted' : ''}`;
      const detLines = (r.details || []).map((d) => `
        <div class="b09-det-line">
          <div class="b09-det-left">${d.left}${d.formula ? `<span class="b09-det-formula num">${esc(d.formula)}</span>` : ''}</div>
          <span class="b09-det-right num${d.muted ? ' is-muted' : ''}">${esc(d.right)}</span>
        </div>`).join('');
      const detNote = r.footNote ? `<p class="b09-det-note">${esc(r.footNote)}</p>` : '';
      return `<li class="b09-row-item" data-k="${r.k}">
        <button type="button" class="b09-row-btn" data-b09-row="${r.k}" aria-expanded="${open}" aria-controls="${detId}">
          <span class="b09-dot${r.listed ? '' : ' is-est'}" aria-hidden="true"></span>
          <span class="b09-row-main">
            <span class="b09-row-name">${esc(r.name)}</span>
            ${r.note ? `<span class="b09-row-note num">${esc(r.note)}</span>` : ''}
          </span>
          <span class="${valCls}">${esc(r.displayVal)}</span>
          ${ic('down', 'ic b09-row-chev')}
        </button>
        <div class="b09-row-detail" id="${detId}"${open ? '' : ' hidden'}>${detLines}${detNote}</div>
      </li>`;
    }).join('');

    const stalePart = STATE.staleDate
      ? `<span class="b09-foot-stale num"><span>Prices recorded ${esc(STATE.staleDate)}</span><button type="button" class="u b09-foot-btn" id="b09-stale-refresh"${(STATE.aiBusy || STATE.offline || STATE.refreshingStale) ? ' disabled' : ''}>${STATE.refreshingStale ? 'Refreshing…' : 'Refresh'}</button></span>`
      : '';
    const footHtml = est.mode === 'group'
      ? ''
      : `<div class="budget-meta b09-foot" id="budget-meta"><span>Listed items use live prices; uncatalogued stops use public reference rates when found; meals and rides are estimated on-ground; custom stops aren’t priced.</span>${stalePart}</div>`;

    const struckCls = (STATE.expired && !isTextHero && est.mode === 'normal' && !(STATE.quotesState && STATE.quotesState.mode === 'accepted')) ? ' is-struck' : '';
    const fadedCls = STATE.aiBusy ? ' is-faded' : '';

    cardEl.innerHTML = `
      <p class="total${isTextHero ? ' is-text-mode' : ''}${struckCls}${fadedCls}" id="total2">${heroHtml}</p>
      <p class="sub" id="budgetsub">${esc(subText)}</p>
      <div class="bar b09-bar" id="bar" aria-hidden="true"${showBar ? '' : ' hidden'}>${barHtml}</div>
      <ul class="rows b09-rows" id="rows"${est.rows.length ? '' : ' hidden'}>${rowsHtml}</ul>
      ${footHtml}
    `;

    // 点击展开由 #s-budget 统一事件委托处理（兼容 B09 / dvgo-live / b03-chat 全部场景，避免重复绑定或失效）

    $('#b09-open-pax', cardEl)?.addEventListener('click', (e) => {
      if (STATE.aiBusy) return;
      const trigger = e.currentTarget;
      if (window.DVTRIP && DVTRIP.scrollAnchorAndOpen && DVTRIP.openPax) {
        DVTRIP.scrollAnchorAndOpen($('#segpax'), trigger, DVTRIP.openPax);
      } else {
        $('#segpax')?.click();
      }
    });

    $('#b09-stale-refresh', cardEl)?.addEventListener('click', (e) => {
      const b = e.currentTarget;
      if (b.disabled || STATE.aiBusy || STATE.offline || STATE.refreshingStale) return;
      STATE.refreshingStale = true;
      b.disabled = true;
      b.textContent = 'Refreshing…';
      setTimeout(() => {
        STATE.refreshingStale = false;
        if (!b.isConnected) return;
        if (STATE.simulateTimeout) {
          b.disabled = false;
          b.textContent = 'Refresh';
          toast('Couldn’t refresh. Try again', { info: true });
          return;
        }
        STATE.staleDate = '';
        renderAllB09(true);
        toast('Prices refreshed');
      }, 650);
    });
  }

  /* ───────── 7. 底栏严格 6 级互斥渲染（#bottom） ───────── */
  function evalQuotesForBar(dispCur) {
    const q = STATE.quotesState;
    if (!q) return null;
    if (q.mode === 'accepted' && q.accepted) {
      const a = q.accepted;
      const foreign = a.cur !== dispCur;
      const dispVal = convUnit(a.amount, a.cur, dispCur);
      return {
        level: 2,
        priceText: foreign ? `Approx. ${fmtAmt(dispVal, dispCur)}` : fmtAmt(dispVal, dispCur),
        subText: foreign
          ? `Selected supplier plan · Charged in ${fmtForeign(a.amount, a.cur)}`
          : 'Selected supplier plan',
        btnText: 'View plan',
        btnCls: 'btn--brand',
        act: 'plan',
        href: a.href || 'quote.html#id=Q-530914'
      };
    }
    if (q.mode === 'quoted') {
      const list = (q.quotes || []).filter((x) => !x.expired);
      if (list.length > 0) {
        const rawConv = (item) => {
          if (item.cur === dispCur) return item.amount;
          const rate = (FX[item.cur] && FX[item.cur][dispCur]) || 1;
          return item.amount * rate;
        };
        let best = null;
        list.forEach((x, idx) => {
          const rawVal = rawConv(x);
          const sameCur = x.cur === dispCur;
          const ts = x.submittedAt || idx;
          if (!best) {
            best = { rawVal, val: Math.max(1, Math.round(rawVal)), orig: x, foreign: !sameCur, ts };
            return;
          }
          const diff = rawVal - best.rawVal;
          const better = diff < -1e-6
            || (Math.abs(diff) <= 1e-6 && (
              (sameCur && best.foreign)
              || (sameCur === !best.foreign && (ts > best.ts || (ts === best.ts && String(x.id || '') < String(best.orig.id || ''))))
            ));
          if (better) best = { rawVal, val: Math.max(1, Math.round(rawVal)), orig: x, foreign: !sameCur, ts };
        });
        const m = list.length;
        const amtStr = fmtAmt(best.val, dispCur);
        let priceText = amtStr;
        if (m === 1) {
          priceText = best.foreign ? `Approx. ${amtStr}` : amtStr;
        } else {
          priceText = best.foreign ? `From approx. ${amtStr}` : `From ${amtStr}`;
        }
        const convPart = best.foreign ? ` (converted from ${fmtForeign(best.orig.amount, best.orig.cur)})` : '';
        return {
          level: 4,
          priceText,
          subText: `${pl(m, 'quote')}${convPart}`,
          btnText: 'View quotes',
          btnCls: 'btn--brand',
          act: 'quotes',
          href: m === 1 ? `quote.html#id=${encodeURIComponent(list[0].id || 'Q-530914')}` : 'bookings.html#quotes'
        };
      }
    }
    if (q.mode === 'waiting') {
      const wList = q.requests || [];
      return {
        level: 5,
        subText: 'Quote requested · awaiting reply',
        btnText: 'View requests',
        btnCls: 'btn--brand-soft',
        act: 'requests',
        href: wList.length >= 2 ? 'bookings.html#quotes' : `quote.html#id=${encodeURIComponent((wList[0] && wList[0].id) || 'Q-616382')}`
      };
    }
    return null;
  }

  function renderBottomBar(est, changed) {
    const bot = $('#bottom');
    const totEl = $('#total');
    const wasEl = $('#was');
    const subEl = $('#bsub');
    const actsEl = $('#acts');
    if (!bot || !totEl || !subEl || !actsEl) return;

    bot.setAttribute('data-b09-managed', '1');
    bot.classList.remove('has-two', 'is-building', 'is-sent', 'is-faded');
    totEl.classList.remove('is-struck', 'is-text-mode');
    if (wasEl) wasEl.hidden = true;

    if (STATE.readonly) {
      totEl.classList.add('is-text-mode');
      totEl.textContent = 'View-only itinerary';
      subEl.textContent = 'Save a clean price-free A4 PDF copy';
      actsEl.innerHTML = '<button type="button" class="btn btn--l btn--brand" id="cta" data-b09-act="pdf">Export itinerary PDF</button>';
      return;
    }

    const qEval = evalQuotesForBar(est.dispCur);
    const estPriceStr = est.mode === 'group'
      ? 'Custom group quote'
      : est.mode === 'nopax'
        ? 'Add travellers to see total'
        : STATE.estimateFailed
          ? 'Estimate unavailable'
          : est.totalText;
    const isEstNumeric = est.mode === 'normal' && !STATE.estimateFailed;

    // 优先级 ①：AI 排程中（最高优）
    if (STATE.aiBusy) {
      bot.classList.add('is-faded');
      if (isEstNumeric) totEl.innerHTML = priceHtml(estPriceStr, 'bar');
      else { totEl.classList.add('is-text-mode'); totEl.textContent = estPriceStr; }
      subEl.innerHTML = '<i class="spin" aria-hidden="true"></i>Updating trip…';
      actsEl.innerHTML = `<button type="button" class="btn btn--l btn--brand" id="cta" data-b09-act="busy" disabled>${est.mode === 'group' ? 'Request group quotes' : 'Request quotes'}</button>`;
      return;
    }

    // 优先级 ②：已接受有效整程报价（不受算价失败/过期覆盖）
    if (qEval && qEval.level === 2) {
      totEl.innerHTML = priceHtml(qEval.priceText, 'bar');
      subEl.textContent = qEval.subText;
      actsEl.innerHTML = `<button type="button" class="btn btn--l ${qEval.btnCls}" id="cta" data-b09-act="${qEval.act}" data-b09-href="${esc(qEval.href)}">${esc(qEval.btnText)}</button>`;
      return;
    }

    // 优先级 ③：未成单过期行程（数字划线、无数字保原字 + 可点击品牌绿描边「先改日期」，严禁禁用）
    if (STATE.expired) {
      if (isEstNumeric) {
        totEl.classList.add('is-struck');
        totEl.textContent = estPriceStr;
      } else {
        totEl.classList.add('is-text-mode');
        totEl.textContent = estPriceStr;
      }
      subEl.textContent = 'Original dates passed · update dates to refresh';
      actsEl.innerHTML = '<button type="button" class="btn btn--l btn--brand-soft" id="cta" data-b09-act="redate">Update dates first</button>';
      return;
    }

    // 优先级 ④：收到有效报价（不受算价失败覆盖；一期统一整程报价取最低）
    if (qEval && qEval.level === 4) {
      totEl.innerHTML = priceHtml(qEval.priceText, 'bar');
      subEl.textContent = qEval.subText;
      actsEl.innerHTML = `<button type="button" class="btn btn--l ${qEval.btnCls}" id="cta" data-b09-act="${qEval.act}"${qEval.href ? ` data-b09-href="${esc(qEval.href)}"` : ''}>${esc(qEval.btnText)}</button>`;
      return;
    }

    // 优先级 ⑤：已发询价待回复
    if (qEval && qEval.level === 5) {
      if (isEstNumeric) totEl.innerHTML = priceHtml(estPriceStr, 'bar');
      else { totEl.classList.add('is-text-mode'); totEl.textContent = estPriceStr; }
      subEl.textContent = qEval.subText;
      actsEl.innerHTML = `<button type="button" class="btn btn--l ${qEval.btnCls}" id="cta" data-b09-act="${qEval.act}" data-b09-href="${esc(qEval.href)}">${esc(qEval.btnText)}</button>`;
      return;
    }

    // 优先级 ⑥：常规 / 无日期 / 缺人数 / 大团 / 加载中 / 超时失败（加载与失败均不锁发起询价！）
    if (STATE.loadingEstimate || STATE.estimateFailed) {
      bot.classList.add('is-faded');
    }
    if (isEstNumeric) {
      totEl.innerHTML = priceHtml(estPriceStr, 'bar');
      if (changed && STATE.lastTotalText && STATE.lastTotalText !== estPriceStr) {
        totEl.classList.remove('is-changed');
        void totEl.offsetWidth;
        totEl.classList.add('is-changed');
      }
      STATE.lastTotalText = estPriceStr;
    } else {
      totEl.classList.add('is-text-mode');
      totEl.textContent = estPriceStr;
    }

    if (STATE.estimateFailed) {
      subEl.textContent = 'You can still request quotes for free';
    } else if (est.mode === 'group') {
      subEl.textContent = `Group of ${est.pax} · custom quote`;
    } else if (est.mode === 'nopax') {
      subEl.textContent = 'See unit rates in Budget · quotes are free';
    } else {
      subEl.textContent = `${est.headSub} · ${est.subText}`;
    }

    const dis = STATE.offline ? ' disabled' : '';
    const ctaText = est.mode === 'group' ? 'Request group quotes' : 'Request quotes';
    actsEl.innerHTML = `<button type="button" class="btn btn--l btn--brand" id="cta" data-b09-act="request"${dis}>${ctaText}</button>`;
  }

  /* ───────── 8. 同步入住酒店大卡的静态晚数·间数角标与总价（不加手调步进器，保持 v3.3 纯净排版） ───────── */
  function syncHotelCards(est) {
    const pax = getTotalPax();
    const nights = getEffectiveNights();
    const rooms = getRooms();

    $$('#s-days .stop--hotel').forEach((card) => {
      const isPaidOrPending = card.hasAttribute('data-paid') || card.hasAttribute('data-pending-pay') || card.classList.contains('is-paid');
      $('.b09-room-stepper', card)?.remove();

      const badge = $('.dc-hotel-badge', card);
      const cardNights = +(card.dataset.nights || nights || 2);
      if (badge && !isPaidOrPending) {
        badge.textContent = (pax != null && pax >= 1 && pax <= 6 && rooms > 0)
          ? `${pl(cardNights, 'night')} · ${pl(rooms, 'room')}`
          : pl(cardNights, 'night');
      }

      const priceCol = $('.dc-hotel-price', card);
      if (priceCol && !isPaidOrPending && est.mode === 'normal') {
        const T = window.DVTRIP;
        const staysMap = (window.DV && DV.STAYS) || { lakeside: { rooms: [{ p: 86 }] } };
        const stayKey = (T && T.S && T.S.stay) || 'lakeside';
        const stayObj = staysMap[stayKey] || staysMap.lakeside;
        const rIdx = (T && T.S && T.S.room && T.S.room[stayKey]) || 0;
        const origP = card.dataset.origNightly ? +card.dataset.origNightly : (stayObj.rooms[rIdx]?.p || 86);
        const unit = convUnit(origP, 'USD', est.dispCur);
        const sub = unit * cardNights * rooms;
        const stEl = $('strong', priceCol);
        const smEl = $('small', priceCol);
        if (stEl) {
          stEl.setAttribute('data-b09-managed', '1');
          stEl.innerHTML = priceHtml(fmtAmt(sub, est.dispCur), 'hotel');
        }
        if (smEl) smEl.textContent = `${pl(cardNights, 'night')} total`;
      }
    });
  }

  /* ───────── 9. 概览 #segbudget 直开极简「目标预算」浮层（无旅行信息大弹窗） ───────── */
  function wireSegBudgetToBrief() {
    const sb = $('#segbudget');
    if (!sb) return;
    sb.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (STATE.aiBusy) {
        toast('Updating trip · Click Stop first', { info: true });
        return;
      }
      if (window.DVTRIP && typeof DVTRIP.openBudget === 'function') {
        DVTRIP.openBudget();
      }
    };
  }

  function syncSegBudgetLabel() {
    const sb = $('#segbudget');
    if (!sb) return;
    const T = window.DVTRIP;
    const raw = (T && T.S && +T.S.budget) || 0;
    if (raw > 0) {
      const cur = (T && T.S && T.S.budgetCur) || getCur();
      const disp = fmtAmt(convUnit(raw, cur, getCur()), getCur());
      sb.textContent = `Target ${disp}`;
      sb.classList.remove('ph0');
    } else {
      sb.textContent = 'Budget';
      sb.classList.add('ph0');
    }
  }

  /* ───────── 10. 底栏按钮统一交互分发（与 B08 询价抽屉协同不打架） ───────── */
  function wireBottomActions() {
    const bot = $('#bottom');
    if (!bot || bot.dataset.b09Wired) return;
    bot.dataset.b09Wired = '1';
    bot.addEventListener('click', (e) => {
      const btn = e.target.closest('#cta[data-b09-act]');
      if (!btn || btn.disabled) return;
      const act = btn.dataset.b09Act;
      if (act === 'redate') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (window.DVTRIP && DVTRIP.scrollAnchorAndOpen && DVTRIP.openDates) {
          DVTRIP.scrollAnchorAndOpen($('#segdates'), btn, DVTRIP.openDates);
        } else {
          $('#segdates')?.click();
        }
        return;
      }
      if (act === 'plan' || act === 'quotes' || act === 'requests') {
        e.preventDefault();
        e.stopImmediatePropagation();
        const href = btn.dataset.b09Href || 'bookings.html';
        location.href = href;
        return;
      }
      if (act === 'pdf') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (window.DVB04 && DVB04.openPdfModal) DVB04.openPdfModal(btn);
        return;
      }
    }, true);
  }

  /* ───────── 11. 汇总渲染入口 ───────── */
  let _rendering = false;
  function renderAllB09(changed = false) {
    if (_rendering) return;
    _rendering = true;
    try {
      const est = computeEstimate();
      renderBudgetCard(est);
      renderBottomBar(est, changed);
      syncHotelCards(est);
      syncSegBudgetLabel();
      // 更新左侧事实行成本摘要（如有）
      const fc = $('#factcost');
      if (fc && est.mode === 'normal' && !STATE.estimateFailed) {
        fc.textContent = `About ${est.totalText} for ${est.pax === 1 ? 'one' : pl(est.pax, 'traveller')}`;
      }
    } finally {
      _rendering = false;
    }
  }

  /* ───────── 12. 全部 12 态 #b09=... 演示场景（保证左聊+右览+行程+预算+底栏 100% 语义自洽） ───────── */
  function scrollBudget() {
    setTimeout(() => {
      const el = $('#s-budget');
      const scroller = $('#scroll');
      if (el && scroller && scroller.scrollHeight > scroller.clientHeight + 8) {
        const tabsH = ($('.tabs')?.offsetHeight || 56) + 16;
        const top = Math.max(0, el.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - tabsH);
        scroller.scrollTo({ top, behavior: 'instant' });
      } else if (el) {
        el.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
      $$('.tab').forEach((t) => t.classList.toggle('is-on', t.dataset.to === 's-budget'));
    }, 90);
  }

  function hideIcebreaker() {
    $$('#askcity, #citychips, #first .chips').forEach((x) => { x.hidden = true; });
  }

  function applyScenario(sc) {
    if (!sc) return;
    const T = window.DVTRIP;

    if (sc === 'default' || sc === 'expand') {
      STATE.expandedRows.add('stay');
      renderAllB09(false);
      scrollBudget();
      return;
    }

    if (sc === 'overbudget') {
      if (T) { T.S.budget = 300; T.S.budgetCur = 'USD'; }
      if (window.DVB03 && DVB03.getBrief) {
        const br = DVB03.getBrief();
        br.budget = '300'; br.budgetCur = 'USD';
      }
      const u0 = $('#chat .msg-user');
      if (u0) u0.textContent = '3 days in Wuyuan in January, just me. Target budget around US$300.';
      const ld = $('#first .lead');
      if (ld) ld.textContent = 'Your 3-day Wuyuan route is ready. Listed-rate estimate sits slightly above your US$300 target — check each row on the right to compare.';
      hideIcebreaker();
      STATE.expandedRows.add('stay');
      renderAllB09(false);
      scrollBudget();
      return;
    }

    if (sc === 'undated') {
      STATE.undated = true;
      const sd = $('#segdates');
      if (sd) sd.textContent = 'Flexible · 3 days';
      const cd = $('#it-city-dates');
      if (cd) cd.textContent = '3 days · 2 nights (dates flexible)';
      renderAllB09(false);
      scrollBudget();
      return;
    }

    if (sc === 'nopax') {
      STATE.noPax = true;
      STATE.extraServices = [
        { type: 'car', name: 'Private 7-seat MPV (8h)', origPrice: 120, origCur: 'USD', days: [2], unit: 'day', cancelsTaxi: true },
        { type: 'transfer', name: 'Station pickup by the hosts', origPrice: 28, origCur: 'USD', days: [1], unit: 'trip', cancelsTaxi: false }
      ];
      STATE.expandedRows.add('svc');
      const sp = $('#segpax');
      if (sp) { sp.textContent = 'Travellers'; sp.classList.add('ph0'); }
      const u0 = $('#chat .msg-user');
      if (u0) u0.textContent = '3 days in Wuyuan, group size not final yet. Need a 1-day private car and station pickup.';
      const ld = $('#first .lead');
      if (ld) ld.textContent = 'Your 3-day Wuyuan route is ready with a Day 2 car and Day 1 pickup. Add travellers in Overview or chat to see the full total.';
      hideIcebreaker();
      renderAllB09(false);
      scrollBudget();
      return;
    }

    if (sc === 'group') {
      STATE.adults = 10;
      STATE.children = 0;
      if (T) { T.S.pax = 10; T.S.budget = 6000; T.S.budgetCur = 'USD'; T.renderMeta(); }
      const u0 = $('#chat .msg-user');
      if (u0) u0.textContent = '3 days in Wuyuan for a 10-person cultural group, target budget US$6,000.';
      const ld = $('#first .lead');
      if (ld) ld.textContent = 'Your 3-day Wuyuan group itinerary for 10 travellers is ready. Request a group quote for coach and contract hotel rates.';
      hideIcebreaker();
      renderAllB09(false);
      scrollBudget();
      return;
    }

    if (sc === 'special') {
      STATE.adults = 2;
      STATE.children = 1;
      if (T) { T.S.pax = 3; T.renderMeta(); }
      const u0 = $('#chat .msg-user');
      if (u0) u0.textContent = '3 days in Wuyuan for 2 adults and 1 child. Add a 7-seat car and interpreter for Days 2–3, Day 1 station pickup, plus a private tea-making workshop.';
      const ld = $('#first .lead');
      if (ld) ld.textContent = 'Added a 7-seat car and bilingual interpreter on Days 2–3 (local taxis for those two days are zeroed automatically) and Day 1 pickup. Likeng uses public reference rates, and the private tea workshop shows no reference price.';
      hideIcebreaker();
      STATE.extraServices = [
        { type: 'car', name: 'Private 7-seat MPV (8h)', origPrice: 120, origCur: 'USD', days: [2, 3], unit: 'day', cancelsTaxi: true },
        { type: 'interpreter', name: 'EN–ZH Interpreter (8h)', origPrice: 95, origCur: 'USD', days: [2, 3], unit: 'day', cancelsTaxi: false },
        { type: 'transfer', name: 'Station pickup by the hosts', origPrice: 28, origCur: 'USD', days: [1], unit: 'trip', cancelsTaxi: false }
      ];
      STATE.publicRefItems = [{ cat: 'tix', name: 'Likeng Historic Village ticket', origPrice: 12, origCur: 'USD', perPax: true, day: 2 }];
      STATE.toQuoteItems = [{ cat: 'tix', name: 'Private tea-making workshop' }];
      STATE.expandedRows.add('tix');
      STATE.expandedRows.add('svc');
      STATE.expandedRows.add('local');
      renderAllB09(false);
      scrollBudget();
      return;
    }

    if (sc === 'daytrip') {
      STATE.adults = 2;
      STATE.children = 0;
      STATE.roomsOverride = null;
      if (T) {
        T.S.days = 1;
        T.S.pax = 2;
        T.S.name = '1 day in Wuyuan';
        T.renderAll();
      }
      const u0 = $('#chat .msg-user');
      if (u0) u0.textContent = '1-day trip in Wuyuan for 2 adults, no overnight stay.';
      const ld = $('#first .lead');
      if (ld) ld.textContent = 'Your 1-day Wuyuan itinerary for 2 travellers is ready — no hotel stay needed.';
      hideIcebreaker();
      renderAllB09(false);
      scrollBudget();
      return;
    }

    if (sc === 'business') {
      STATE.purpose = 'Business';
      STATE.adults = 3;
      STATE.children = 0;
      STATE.roomsOverride = null;
      if (T) { T.S.pax = 3; T.renderMeta(); }
      if (window.DVB03 && DVB03.getBrief) {
        const br = DVB03.getBrief();
        br.purpose = 'Business'; br.adults = 3; br.children = 0;
      }
      const u0 = $('#chat .msg-user');
      if (u0) u0.textContent = '3 days in Wuyuan for a 3-person business visit. Everyone needs their own room.';
      const ld = $('#first .lead');
      if (ld) ld.textContent = 'Built your 3-day business route for 3 travellers with 3 rooms by default. Adjust rooms anytime in the Travellers menu.';
      hideIcebreaker();
      renderAllB09(false);
      setTimeout(() => {
        $('#day-1 .stop--hotel')?.scrollIntoView({ block: 'center', behavior: 'instant' });
        $$('.tab').forEach((t) => t.classList.toggle('is-on', t.dataset.to === 's-days'));
      }, 90);
      return;
    }

    if (sc === 'quotes') {
      STATE.adults = 2;
      if (T) { T.S.pax = 2; T.renderMeta(); }
      const u0 = $('#chat .msg-user');
      if (u0) u0.textContent = '3 days in Wuyuan for 2 adults, slow pace with old villages.';
      const ld = $('#first .lead');
      if (ld) ld.textContent = 'Your 3-day Wuyuan route for 2 travellers is ready. Two suppliers replied with quotes — check the bottom bar to compare them.';
      hideIcebreaker();
      // 仅更新实际已报价的 2 家服务商按钮为真实查看报价链接，严禁误改第 3 家未报价服务商（皖南人文旅行）！
      const quotedMap = { shanjv: 'Q-530914', nanyue: 'Q-530918', wh: 'Q-530914', jh: 'Q-530918' };
      const syncQuotedSups = () => {
        const isZh = (window.DVLang && DVLang.lang) === 'zh';
        $$('#s-sups .b07-sup button[data-quote], #s-sups .sup button[data-quote]').forEach((qBtn) => {
          const sid = qBtn.dataset.quote;
          const qid = quotedMap[sid];
          if (!qid) return;
          const link = document.createElement('a');
          link.className = 'btn btn--s btn--line';
          link.href = `quote.html#id=${encodeURIComponent(qid)}`;
          link.textContent = isZh ? '查看报价' : 'View quote';
          qBtn.replaceWith(link);
        });
      };
      syncQuotedSups();
      setTimeout(syncQuotedSups, 320);
      STATE.quotesState = {
        mode: 'quoted',
        quotes: [
          { id: 'Q-530914', supId: 'shanjv', sup: 'Wuyuan Hillside Travel', amount: 420, cur: 'EUR', submittedAt: 1 },
          { id: 'Q-530918', supId: 'nanyue', sup: 'Jiangxi Heritage Tours', amount: 490, cur: 'USD', submittedAt: 2 }
        ]
      };
      renderAllB09(false);
      scrollBudget();
      return;
    }

    if (sc === 'waiting') {
      hideIcebreaker();
      STATE.quotesState = { mode: 'waiting', quotes: [] };
      renderAllB09(false);
      scrollBudget();
      return;
    }

    if (sc === 'accepted') {
      STATE.adults = 2;
      if (T) { T.S.pax = 2; T.renderMeta(); }
      hideIcebreaker();
      STATE.expired = true; // 刻意叠加过期以验证「已接受整程报价不被过期/失败覆盖」
      STATE.quotesState = {
        mode: 'accepted',
        accepted: { id: 'Q-530914', amount: 420, cur: 'EUR', href: 'quote.html#id=Q-530914' }
      };
      renderAllB09(false);
      scrollBudget();
      return;
    }

    if (sc === 'expired') {
      STATE.expired = true;
      const sd = $('#segdates');
      if (sd) sd.textContent = 'Nov 10–12, 2026';
      const cd = $('#it-city-dates');
      if (cd) cd.textContent = 'Nov 10–12, 2026 · 2 nights';
      renderAllB09(false);
      scrollBudget();
      return;
    }

    if (sc === 'fail') {
      STATE.estimateFailed = true;
      renderAllB09(false);
      scrollBudget();
      return;
    }

    if (sc === 'stale') {
      STATE.staleDate = '2026-12-18';
      renderAllB09(false);
      scrollBudget();
      return;
    }

    if (sc === 'aibusy') {
      STATE.aiBusy = true;
      renderAllB09(false);
      scrollBudget();
      return;
    }

    if (sc === 'readonly') {
      STATE.readonly = true;
      document.body.classList.add('is-readonly-share', 'is-b09-readonly');
      $$('.seg button').forEach((b) => { b.disabled = true; });
      renderAllB09(false);
    }
  }

  function previewEstimate(overrides = {}) {
    const prev = {
      noPax: STATE.noPax,
      adults: STATE.adults,
      children: STATE.children,
      roomsOverride: STATE.roomsOverride
    };
    try {
      if (overrides.adults != null) {
        const a = Math.max(0, Math.round(+overrides.adults || 0));
        const c = Math.max(0, Math.round(+overrides.children || 0));
        if (a < 1) {
          STATE.noPax = true;
          STATE.roomsOverride = null;
        } else {
          STATE.noPax = false;
          STATE.adults = a;
          STATE.children = c;
          const tot = a + c;
          const nights = getEffectiveNights();
          if (overrides.rooms != null && +overrides.rooms > 0 && nights > 0 && tot <= 6) {
            const clamped = Math.max(1, Math.min(Math.min(tot, 6), Math.round(+overrides.rooms)));
            STATE.roomsOverride = clamped === calcDefaultRooms() ? null : clamped;
          } else {
            STATE.roomsOverride = null;
          }
        }
      } else if (overrides.rooms != null) {
        const pax = getTotalPax();
        const nights = getEffectiveNights();
        if (pax != null && pax <= 6 && nights > 0) {
          const clamped = Math.max(1, Math.min(Math.min(pax, 6), Math.round(+overrides.rooms || 1)));
          STATE.roomsOverride = clamped === calcDefaultRooms() ? null : clamped;
        }
      }
      return computeEstimate();
    } finally {
      STATE.noPax = prev.noPax;
      STATE.adults = prev.adults;
      STATE.children = prev.children;
      STATE.roomsOverride = prev.roomsOverride;
    }
  }

  /* ───────── 13. 对外接口（与 trip.js / b03-chat.js / b04-itinerary.js / b06-b07-carriers.js / b08-quote-flow.js / prd59.js 联动） ───────── */
  const API = {
    render: renderAllB09,
    getRooms,
    calcDefaultRooms,
    getEstimate: computeEstimate,
    previewEstimate,
    getTargetBudget: getTargetBudgetInDispCur,
    convUnit,
    getState: () => STATE,
    isYielding: () => shouldYieldToOtherDemo(),
    hasScenarioOverride: () => Boolean(STATE.scenario || STATE.quotesState || STATE.expired || STATE.estimateFailed || STATE.readonly || STATE.aiBusy),
    onCurrencyChange: () => {
      renderAllB09(false);
    },
    setRooms: (nextRooms) => {
      const pax = getTotalPax();
      const nights = getEffectiveNights();
      if (pax == null || pax >= 7 || nights <= 0) return 0;
      if (nextRooms == null) {
        STATE.roomsOverride = null;
      } else {
        const clamped = Math.max(1, Math.min(Math.min(pax, 6), Math.round(+nextRooms || 1)));
        STATE.roomsOverride = clamped === calcDefaultRooms() ? null : clamped;
      }
      renderAllB09(true);
      return getRooms();
    },
    onPaxChanged: (newAdults, newChildren = 0, explicitRooms = null) => {
      if (newAdults == null) {
        STATE.noPax = true;
        STATE.roomsOverride = null;
      } else {
        STATE.noPax = false;
        STATE.adults = Math.max(1, +newAdults);
        STATE.children = Math.max(0, +newChildren || 0);
        const defR = calcDefaultRooms();
        if (explicitRooms != null && explicitRooms > 0 && getEffectiveNights() > 0 && (STATE.adults + STATE.children) <= 6) {
          const clamped = Math.max(1, Math.min(Math.min(STATE.adults + STATE.children, 6), Math.round(explicitRooms)));
          STATE.roomsOverride = clamped === defR ? null : clamped;
        } else {
          STATE.roomsOverride = null;
        }
      }
      renderAllB09(true);
    },
    onBudgetUpdated: (amt, cur) => {
      const T = window.DVTRIP;
      if (T && T.S) {
        T.S.budget = amt > 0 ? +amt : 0;
        T.S.budgetCur = amt > 0 ? (cur || getCur()) : '';
      }
      renderAllB09(true);
    },
    onDatesUpdated: () => {
      STATE.expired = false;
      STATE.undated = false;
      if (getEffectiveNights() <= 0) STATE.roomsOverride = null;
      renderAllB09(true);
    },
    setSimulateTimeout: (flag) => { STATE.simulateTimeout = Boolean(flag); },
    setQuotesState: (qs) => { STATE.quotesState = qs; renderAllB09(true); },
    syncFromDom: () => {
      renderAllB09(true);
    },
    syncB06Added: (addedSet) => {
      STATE.b06AddedIds = new Set(addedSet || []);
      renderAllB09(true);
    },
    getPdfSummary: () => {
      if (STATE.readonly) return { text: '', note: '' };
      const est = computeEstimate();
      if (est.mode === 'group') return { text: 'Custom group quote', note: `Group of ${est.pax}` };
      if (est.mode === 'nopax') return { text: 'Add travellers to see total', note: 'Unit rates only' };
      if (STATE.estimateFailed) return { text: 'Estimate unavailable right now', note: '' };
      if (STATE.undated) return { text: est.totalText, note: 'No dates set · based on standard rates' };
      const parts = [est.headSub];
      if (est.rooms > 0) parts.push(pl(est.rooms, 'room'));
      if (est.subText) parts.push(est.subText);
      return { text: est.totalText, note: parts.join(' · ') };
    }
  };
  window.DVB09 = API;

  /* ───────── 14. 启动挂载（全局 #s-budget 点击委托立即挂载 + 310ms 接管预算卡与底栏） ───────── */
  function wireRowDelegation() {
    const budSec = $('#s-budget');
    if (!budSec || budSec.dataset.b09RowDelegated) return;
    budSec.dataset.b09RowDelegated = '1';
    budSec.addEventListener('click', (e) => {
      const btn = e.target.closest('.b09-row-btn[data-b09-row]');
      if (!btn) return;
      const k = btn.dataset.b09Row;
      const isOpen = btn.getAttribute('aria-expanded') !== 'true';
      if (isOpen) STATE.expandedRows.add(k);
      else STATE.expandedRows.delete(k);
      btn.setAttribute('aria-expanded', String(isOpen));
      const det = btn.nextElementSibling;
      if (det && det.classList.contains('b09-row-detail')) det.hidden = !isOpen;
    });
  }
  wireRowDelegation();

  function shouldYieldToOtherDemo() {
    if (B09_HASH) return false;
    if (H.get('stage') || H.get('intent') || (H.get('tid') && H.get('tid') !== 'wuyuan')) return true;
    if (B03_HASH && ['vague', 'vague-city', 'nights', 'biz', 'biggroup', 'expo', 'editlock', 'payguard', 'rfqsync', 'readonly', 'readonly-client', 'expired'].includes(B03_HASH)) {
      return true;
    }
    if (B04_HASH && ['bizday', 'overload', 'gaps', 'nopax', 'lifecycle'].includes(B04_HASH)) {
      return true;
    }
    return false;
  }

  function boot() {
    wireSegBudgetToBrief();
    wireBottomActions();

    if (B03_HASH === 'readonly' || B03_HASH === 'readonly-client') {
      STATE.readonly = true;
      document.body.classList.add('is-b09-readonly');
      $('#edit-budget-btn')?.remove();
      return;
    }
    if (B03_HASH === 'expired') {
      // 同步修正 B03 过期态底栏「先改日期」为可点击（禁 disabled）
      STATE.expired = true;
      renderAllB09(false);
      return;
    }
    if (DEMO_HASH === 'editbudget') {
      // 兼容旧链接：已移除编辑预算弹窗，直接定位至纯只读预算卡
      renderAllB09(false);
      scrollBudget();
      return;
    }

    if (B09_HASH) {
      applyScenario(B09_HASH);
      return;
    }

    if (shouldYieldToOtherDemo()) {
      $('#edit-budget-btn')?.remove();
      return;
    }

    renderAllB09(false);

    // 监听日卡重绘（如换酒店、增删站点后同步酒店卡静态晚数·间数与价格）
    const stack = $('#daypanels-stack');
    if (stack) {
      let moT = 0;
      new MutationObserver(() => {
        if (_rendering) return;
        clearTimeout(moT);
        moT = setTimeout(() => {
          if (!shouldYieldToOtherDemo()) syncHotelCards(computeEstimate());
        }, 50);
      }).observe(stack, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 310));
  } else {
    setTimeout(boot, 310);
  }
})();
