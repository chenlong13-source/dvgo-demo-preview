/* B08 v2.0 · 全站唯一通用纯白贴边无遮罩发单抽屉（3 套发送包 full/brief/route + 游客先填后登保现场 + 3 条防刷防线 + 改行程同步） */
(function(){
  if (!window.DV) return;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  const isZh = () => !!(window.DVLang && (DVLang.lang === 'zh' || DVLang.lang === 'zh-Hant'));
  const ic = (name, cls = 'ic') => window.DV && DV.ic ? DV.ic(name, cls) : '';
  const toast = (m, o) => window.DVToast ? DVToast(m, o) : null;
  const ON_TRIP = Boolean(document.querySelector('#trip') && document.querySelector('#bottom'));
  const HASH = new URLSearchParams((location.hash || '').replace(/^#/, ''));
  const B08_DEMO = HASH.get('b08') || '';

  let drawerRoot = $('#b08-trip-drawer-root');
  if (!drawerRoot) {
    drawerRoot = document.createElement('div');
    drawerRoot.id = 'b08-trip-drawer-root';
    document.body.appendChild(drawerRoot);
  }

  /* 境外目的城市拦截字典（严禁落入国内零匹配平台协助） */
  const OVERSEAS_RE = /\b(tokyo|osaka|kyoto|japan|paris|france|london|uk|united kingdom|bangkok|phuket|chiang mai|thailand|singapore|seoul|korea|new york|los angeles|usa|america|sydney|australia|dubai|rome|italy|zurich|switzerland|bali|indonesia|vietnam|hanoi|malaysia|kuala lumpur|europe|germany|berlin|spain|barcelona|canada|vancouver|toronto)\b|(东京|大阪|京都|日本|巴黎|法国|伦敦|英国|曼谷|普吉|清迈|泰国|新加坡|首尔|韩国|纽约|洛杉矶|美国|悉尼|澳大利亚|迪拜|罗马|意大利|瑞士|巴厘岛|印尼|越南|马来西亚|欧洲|德国|西班牙|加拿大|境外|海外)/i;

  /* 覆盖全中国主要城市的认证服务商目录（供纯需求包与换商重询复用） */
  const BRIEF_SUPPLIERS = [
    { id: 'wh', av: 'WH', regions: ['wuyuan', 'jiangxi', 'shangrao', 'jingdezhen', '婺源', '江西', '景德镇', '上饶'], name: 'Wuyuan Hillside Travel', base: 'Based in Wuyuan · English, Chinese', img: '' },
    { id: 'jh', av: 'JH', regions: ['wuyuan', 'jiangxi', 'nanchang', 'jingdezhen', '婺源', '江西', '南昌', '景德镇'], name: 'Jiangxi Heritage Tours', base: 'Based in Nanchang · English, Chinese, Japanese', img: '' },
    { id: 'hs', av: 'HS', regions: ['wuyuan', 'huizhou', 'huangshan', '婺源', '徽州', '黄山'], name: 'Huizhou Slow Journeys', base: 'Based in Wuyuan · Chinese', img: '' },
    { id: 'hz1', av: 'HH', regions: ['huizhou', 'huangshan', 'hongcun', 'xidi', 'anhui', '徽州', '黄山', '宏村', '安徽'], name: 'Huizhou Heritage Travel', base: 'Based in Huangshan · English, Chinese', img: '' },
    { id: 'gz1', av: 'CB', regions: ['guangzhou', 'shenzhen', 'guangdong', 'canton', 'pazhou', '广州', '深圳', '广东', '广交会'], name: 'Canton Business Travel', base: 'Based in Guangzhou · English, Chinese', img: '' },
    { id: 'gz2', av: 'LN', regions: ['guangzhou', 'shenzhen', 'guangdong', 'guilin', '广州', '深圳', '广东', '桂林'], name: 'Lingnan Private Journeys', base: 'Based in Guangzhou · English, Chinese', img: '' },
    { id: 'gl1', av: 'GK', regions: ['guilin', 'yangshuo', 'guangxi', '桂林', '阳朔', '广西'], name: 'Guilin Karst Travels', base: 'Based in Guilin · English, French, Chinese', img: '' },
    { id: 'qilu', av: 'QJ', regions: ['shandong', 'jinan', 'qingdao', 'qufu', 'taian', '山东', '济南', '青岛', '曲阜', '泰安'], name: 'Qilu Journeys', base: 'Based in Jinan · English, Chinese', img: '' },
    { id: 'taishan', av: 'TT', regions: ['shandong', 'taian', 'qufu', '山东', '泰安', '曲阜'], name: 'Taishan Trails', base: 'Based in Tai’an · English, Chinese', img: '' },
    { id: 'cd1', av: 'SW', regions: ['chengdu', 'sichuan', 'chongqing', 'xian', '成都', '四川', '重庆', '西安'], name: 'Shu Road Custom Travel', base: 'Based in Chengdu · English, Chinese', img: '' },
    { id: 'cd2', av: 'PH', regions: ['chengdu', 'sichuan', 'yunnan', 'kunming', 'lijiang', 'dali', '成都', '四川', '云南', '昆明', '丽江', '大理'], name: 'Southwest Slow Trails', base: 'Based in Chengdu · English, French, Chinese', img: '' },
    { id: 'sh1', av: 'JM', regions: ['shanghai', 'hangzhou', 'suzhou', 'nanjing', '上海', '杭州', '苏州', '南京'], name: 'Jiangnan Bespoke Travel', base: 'Based in Shanghai · English, Chinese, Japanese', img: '' },
    { id: 'bj1', av: 'CN', regions: ['beijing', 'xian', 'shanghai', 'chengdu', 'guangzhou', 'hangzhou', 'guilin', 'yunnan', 'wuhan', '北京', '西安', '上海', '成都', '广州', '杭州', '桂林', '云南', '武汉'], name: 'China Horizon Custom Travel', base: 'Beijing & Shanghai · English, French, Chinese', img: '' }
  ];

  const DEFAULT_SHOW = 3;
  const NOTE_MAX = 500;
  const MAX_ACTIVE_PER_TRIP = 2;
  const MAX_24H_REQUESTS = 5;

  const STATE = {
    open: false,
    expanded: false,
    packageType: 'full', // 'full' | 'brief' | 'route'
    showNote: false,
    lockedMode: false,
    hideChange: false,
    pickingSup: true,
    showAllSups: false,
    pickedSup: '',
    excludeSupIds: [],
    needPax: false,
    adults: 1,
    children: 0,
    rooms: 1,
    isBiz: false,
    nights: 2,
    // brief fields
    dest: '',
    whenText: '',
    // route fields
    routeName: '',
    routePlan: '',
    routePrice: '',
    routeDates: '',
    // note & single file
    note: '',
    file: null, // { name, size, err, timeout }
    // guard / submit states
    submitting: false,
    err: '',
    guardBanner: null, // { type, title, msg, ctaLabel, ctaHref, altLabel, onCta, onAlt }
    // re-request snapshot (for deleted trip / bookings request again)
    customSnap: null,
    opener: null
  };

  function currentTripId() {
    if (STATE.packageType === 'brief') return '';
    if (STATE.customSnap && STATE.customSnap.tripId != null) return STATE.customSnap.tripId;
    const hp = new URLSearchParams((location.hash || '').replace(/^#/, ''));
    return ON_TRIP ? (hp.get('tid') || 'wuyuan') : '';
  }

  function currentTripHref() {
    const tid = currentTripId();
    if (!tid) return '';
    return tid === 'wuyuan' ? 'trip.html' : `trip.html#tid=${encodeURIComponent(tid)}`;
  }

  function isOverseasCity(city) {
    const c = String(city || '').trim();
    return Boolean(c && OVERSEAS_RE.test(c));
  }

  function matchSuppliersForCity(city, excludeIds = []) {
    const clean = String(city || '').trim();
    if (!clean || isOverseasCity(clean)) return [];
    const low = clean.toLowerCase();
    const tokens = low.split(/[\s,，、/·]+/).filter(tk => tk.length >= 2);
    return BRIEF_SUPPLIERS.filter(s => {
      if (excludeIds.includes(s.id)) return false;
      const hay = `${s.regions.join(' ')} ${s.base} ${s.name}`.toLowerCase();
      return s.regions.some(r => low.includes(r.toLowerCase()) || r.toLowerCase().includes(low))
        || tokens.some(tk => hay.includes(tk));
    });
  }

  function readB09Context() {
    if (!ON_TRIP) {
      return {
        liveRec: null, b09Active: false, b09St: null, isNoPax: false, isFail: false, isUndated: false,
        days: 3, nights: 2, purpose: 'Leisure', isBiz: false, adults: 2, children: 0, rooms: 1,
        dispCur: window.DVStore ? DVStore.getCurrency() : 'USD',
        sym: (window.DVStore && DVStore.getCurrency() === 'CNY') ? 'CNY ' : 'US$',
        targetText: '', est: null, paidItems: []
      };
    }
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
    if (window.DVStore && window.DVORD) {
      const tid = currentTripId();
      const orders = DVORD.list || [];
      orders.forEach((o) => {
        if (!o || o.tripId !== tid) return;
        if (o.status === 'off' || o.tab === 'off') return;
        paidItems.push(`${o.type || 'Booking'}${o.short ? ` · ${o.short}` : ''}`);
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

  function readLiveSuppliers() {
    if (STATE.packageType === 'brief') {
      return matchSuppliersForCity(STATE.dest, STATE.excludeSupIds);
    }
    const list = [];
    if (ON_TRIP) {
      $$('#s-sups .b07-sup[data-b07-sup]').forEach(li => {
        const k = li.dataset.b07Sup;
        if (STATE.excludeSupIds.includes(k)) return;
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
          if (STATE.excludeSupIds.includes(k)) return;
          const av = ($('.sup-av', li)?.textContent || 'SP').trim();
          const h4 = $('h4', li);
          const name = h4 ? (h4.childNodes[0]?.textContent || h4.textContent).trim() : k;
          const base = ($('.sup-base', li)?.textContent || '')
            .replace(/^(?:Licence verified by DVGO|DVGO 已核验经营资质)\s*·?\s*/, '').trim();
          const why = ($('.sup-why', li)?.textContent || '').trim();
          list.push({ id: k, av, img: '', name, base, why });
        });
      }
    }
    if (!list.length) {
      const destSeed = (STATE.customSnap && STATE.customSnap.dest) || STATE.dest || 'Wuyuan';
      const byCity = matchSuppliersForCity(destSeed, STATE.excludeSupIds);
      if (byCity.length) return byCity;
      return BRIEF_SUPPLIERS.filter(s => !STATE.excludeSupIds.includes(s.id)).slice(0, 4);
    }
    return list;
  }

  function renderSupAv(s) {
    if (s.img) return `<span class="b08-sup-av"><img src="${esc(s.img)}" alt=""></span>`;
    return `<span class="b08-sup-av" translate="no">${esc(s.av || 'SP')}</span>`;
  }

  function readLiveSnapshot() {
    if (STATE.customSnap) return STATE.customSnap;
    const ctx = readB09Context();
    const title = ($('#s-top h1')?.textContent || '3 days in Wuyuan').trim();
    const place = ($('#segplace')?.textContent || 'Wuyuan').trim();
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
    return { title, place, dest: place, dates, paxTxt, pax, totalTxt, dayCount, stopCount, stopNames, stayName, img: imgSrc, sig };
  }

  function getAllQuotesMap() {
    if (window.DVORD && DVORD.quotes) return DVORD.quotes;
    return (window.DVStore ? DVStore.get().quotes : {}) || {};
  }

  function getActiveQuotesForTrip(tid) {
    if (!tid) return [];
    const map = getAllQuotesMap();
    const out = [];
    for (const [qid, q] of Object.entries(map)) {
      if (!q || q.tripId !== tid) continue;
      const active = window.DVORD && DVORD.isQuoteActive ? DVORD.isQuoteActive(qid, q) : !q.closed;
      if (active) out.push({ id: qid, q, supId: (q.sups && q.sups[0]) || '' });
    }
    return out;
  }

  function findActiveQuoteWithSupplier(tid, supId) {
    if (!supId) return null;
    const map = getAllQuotesMap();
    for (const [qid, q] of Object.entries(map)) {
      if (!q) continue;
      const active = window.DVORD && DVORD.isQuoteActive ? DVORD.isQuoteActive(qid, q) : !q.closed;
      if (!active) continue;
      const qSup = (q.sups && q.sups[0]) || '';
      if (qSup !== supId) continue;
      if (tid && q.tripId === tid) return { id: qid, q };
      if (!tid && q.packageType === 'brief' && STATE.dest && q.dest && q.dest.toLowerCase() === STATE.dest.toLowerCase()) return { id: qid, q };
    }
    return null;
  }

  function countRecent24hRequests() {
    const map = getAllQuotesMap();
    const cutoff = Date.now() - 24 * 3600 * 1000;
    let cnt = 0;
    for (const q of Object.values(map)) {
      if (q && q.sent && new Date(q.sent).getTime() >= cutoff && q._liveCreated) cnt++;
    }
    return cnt;
  }

  function parseEstimateBase(totalTxt, pax) {
    const nums = (totalTxt || '').replace(/,/g, '').match(/\d+/g);
    if (nums && nums.length >= 2) return Math.round((parseInt(nums[0], 10) + parseInt(nums[1], 10)) / 2);
    if (nums && nums.length === 1) return parseInt(nums[0], 10);
    return Math.max(380, Math.max(1, pax) * 260);
  }

  /* 打开 B07 高层级纯白档案抽屉（Esc 不穿透关 B08 发单抽屉） */
  function openSupProfile(supObj) {
    if (!supObj) return;
    if (window.DVB06 && typeof DVB06.openSupplier === 'function') {
      DVB06.openSupplier(supObj.id, {
        fromModal: true,
        liveData: {
          id: supObj.id,
          nameEn: supObj.name,
          nameZh: supObj.name,
          baseEn: supObj.base,
          baseZh: supObj.base,
          roleEn: supObj.why || supObj.base,
          roleZh: supObj.why || supObj.base
        },
        onSelect: (pickedId) => {
          STATE.pickedSup = pickedId || supObj.id;
          if (STATE.lockedMode && !STATE.hideChange) STATE.pickingSup = false;
          renderDrawer();
        }
      });
      return;
    }
    DV.openLayer({
      kind: 'modal',
      label: supObj.name,
      html: `${DV.X}
        <h3>${esc(supObj.name)}</h3>
        <p class="sub">${esc(supObj.base || 'Verified local supplier')}</p>
        <div class="b08-sum-box" style="margin-top:16px">
          <div class="b08-sum-row"><span>Verification</span><strong>DVGO verified licence</strong></div>
          <div class="b08-sum-row"><span>Replies</span><strong>Usually in 1–2 business days</strong></div>
        </div>
        <div class="layer-foot">
          <button type="button" class="btn btn--m btn--line" data-close>Close</button>
          <button type="button" class="btn btn--m btn--brand" id="b08-prof-pick">Select &amp; return</button>
        </div>`
    });
    const pickBtn = $('#b08-prof-pick');
    if (pickBtn) pickBtn.onclick = () => {
      STATE.pickedSup = supObj.id;
      if (STATE.lockedMode && !STATE.hideChange) STATE.pickingSup = false;
      DV.closeLayer();
      renderDrawer();
    };
  }

  /* 平台邮件协助弹窗（国内真零匹配无缝切入） */
  function openBriefAssistModal(opener) {
    if (window.DVB06 && typeof DVB06.openPlatformAssist === 'function') {
      DVB06.openPlatformAssist({
        scene: 'b08-brief',
        snapshotKey: `brief:${STATE.dest.toLowerCase()}:${STATE.adults}`,
        summary: {
          dest: STATE.dest || 'China',
          days: STATE.whenText || 'Flexible',
          pax: `${STATE.adults + STATE.children}`,
          lang: 'English'
        },
        nested: true,
        opener,
        onSuccess: () => {
          closeDrawer();
        }
      });
      return;
    }
    DV.openSupportModal({
      title: 'Request platform help',
      subtitle: 'Replies by email within 1 business day.',
      emailField: true,
      showTopics: false,
      charLimit: 500,
      maxDaily: 3,
      opener,
      onSent: ({ checkOnly }) => {
        if (checkOnly) return '';
        closeDrawer();
        toast('Received—we’ll email you within 1 business day');
      }
    });
  }

  /* 统一打开入口：full / brief / route */
  function openQuoteDrawer(preSupId, opts = {}) {
    const pkg = opts.packageType || 'full';
    const ctx = readB09Context();
    STATE.open = true;
    STATE.expanded = false;
    STATE.packageType = pkg;
    STATE.err = '';
    STATE.submitting = false;
    STATE.guardBanner = null;
    STATE.showAllSups = false;
    STATE.excludeSupIds = Array.isArray(opts.excludeSupIds) ? opts.excludeSupIds : [];
    STATE.customSnap = opts.customSnap || null;
    STATE.opener = opts.opener || document.activeElement;
    STATE.note = opts.note || '';
    STATE.file = opts.file || null;
    STATE.showNote = Boolean(STATE.note || STATE.file || opts.showNote);

    if (pkg === 'brief') {
      STATE.dest = String(opts.cityLabel || opts.dest || '').trim();
      STATE.whenText = opts.whenText || (opts.days ? `${opts.days} days` : '');
      STATE.adults = opts.pax != null && +opts.pax >= 1 ? +opts.pax : (opts.adults != null ? +opts.adults : 2);
      STATE.children = opts.children || 0;
      STATE.rooms = 0;
      STATE.needPax = false;
      STATE.lockedMode = Boolean(preSupId);
      STATE.hideChange = false;
      STATE.pickingSup = !STATE.lockedMode;
      const sups = readLiveSuppliers();
      STATE.pickedSup = (preSupId && sups.some(s => s.id === preSupId)) ? preSupId : (sups[0] ? sups[0].id : '');
    } else if (pkg === 'route') {
      STATE.routeName = opts.itemTitle || opts.routeName || 'Northeast Jiangxi 5-day cultural loop';
      STATE.routePlan = opts.itemMeta || opts.routePlan || '';
      STATE.routePrice = opts.refPriceText || opts.routePrice || '';
      STATE.routeDates = opts.routeDates || '';
      const metaPaxM = String(STATE.routePlan || '').match(/(\d+)\s*(?:guests?|travellers?|adults?|人)/i);
      const parsedRoutePax = metaPaxM ? Math.max(1, parseInt(metaPaxM[1], 10)) : 0;
      STATE.adults = opts.adults != null ? Math.max(1, +opts.adults) : (parsedRoutePax || Math.max(1, ctx.adults || 2));
      STATE.children = opts.children || 0;
      STATE.rooms = 0;
      STATE.needPax = false;
      STATE.lockedMode = true;
      STATE.hideChange = true;
      STATE.pickingSup = false;
      const routeSupId = preSupId || opts.supId || 'shanjv';
      // 同商已有同程进行中会话：直跳原会话并自动预填路线名至左栏输入框
      const existing = findActiveQuoteWithSupplier(currentTripId(), routeSupId);
      if (existing && !opts.ignoreActiveRedirect) {
        const prefill = STATE.routePlan ? `${STATE.routeName} (${STATE.routePlan})` : STATE.routeName;
        toast('You already have an active request with this supplier—opening chat', { info: true });
        location.href = `quote.html#id=${encodeURIComponent(existing.id)}&prefill=${encodeURIComponent(prefill)}`;
        return;
      }
      STATE.pickedSup = routeSupId;
    } else {
      STATE.hideChange = false;
      const sups = readLiveSuppliers();
      const hasPre = Boolean(preSupId && sups.some(s => s.id === preSupId));
      STATE.pickedSup = hasPre ? preSupId : (sups[0] ? sups[0].id : '');
      STATE.lockedMode = opts.locked === true || hasPre;
      STATE.pickingSup = !STATE.lockedMode;
      STATE.needPax = !STATE.customSnap && ctx.isNoPax;
      STATE.isBiz = ctx.isBiz;
      STATE.nights = STATE.customSnap ? Math.max(0, (STATE.customSnap.dayCount || 3) - 1) : ctx.nights;
      STATE.adults = STATE.customSnap ? Math.max(1, STATE.customSnap.adults || STATE.customSnap.pax || 2) : (ctx.isNoPax ? 0 : ctx.adults);
      STATE.children = STATE.customSnap ? Math.max(0, STATE.customSnap.children || 0) : (ctx.isNoPax ? 0 : ctx.children);
      STATE.rooms = STATE.needPax ? 0 : calcDrawerDefaultRooms(STATE.adults, STATE.children);
    }

    if (opts.guardBanner) STATE.guardBanner = opts.guardBanner;
    renderDrawer();
  }

  function openBriefDrawer(opts = {}) {
    openQuoteDrawer(opts.supId || '', { ...opts, packageType: 'brief' });
  }

  function openRouteDrawer(opts = {}) {
    openQuoteDrawer(opts.supId || 'shanjv', { ...opts, packageType: 'route' });
  }

  function closeDrawer(force = false) {
    if (!force && !STATE.submitting && (STATE.note.trim().length > 0 || STATE.file)) {
      const el = DV.openLayer({
        kind: 'modal',
        label: 'Discard draft?',
        html: `${DV.X}
          <h3>Discard your note?</h3>
          <p class="sub">Unsent notes and attachments won’t be kept.</p>
          <div class="layer-foot">
            <button type="button" class="btn btn--m btn--line" data-close>Keep editing</button>
            <button type="button" class="btn btn--m btn--brand" id="b08-discard-ok">Discard</button>
          </div>`
      });
      $('#b08-discard-ok', el).onclick = () => { DV.closeLayer(); closeDrawer(true); };
      return;
    }
    STATE.open = false;
    STATE.submitting = false;
    drawerRoot.innerHTML = '';
    if (STATE.opener && STATE.opener.isConnected) STATE.opener.focus({ preventScroll: true });
  }

  function resolveSupObject(sups, id) {
    const found = sups.find(s => s.id === id);
    if (found) return found;
    const fromOrd = window.DVORD && DVORD.SUPS && DVORD.SUPS[id];
    if (fromOrd) return { id, av: fromOrd.av, img: '', name: fromOrd.name, base: fromOrd.base };
    return sups[0] || { id: 'wh', av: 'WH', img: '', name: 'Wuyuan Hillside Travel', base: 'Based in Wuyuan · English, Chinese' };
  }

  function renderDrawer() {
    if (!STATE.open) { drawerRoot.innerHTML = ''; return; }
    const pkg = STATE.packageType;
    const sups = readLiveSuppliers();
    const snap = readLiveSnapshot();
    const ctx = readB09Context();
    const totPax = STATE.adults + STATE.children;
    const isGrp = STATE.adults >= 1 && totPax >= 7;
    const showRooms = pkg === 'full' && STATE.nights > 0 && STATE.adults >= 1 && totPax <= 6;
    const maxRooms = Math.max(1, Math.min(totPax, 6));
    if (showRooms && (STATE.rooms < 1 || STATE.rooms > maxRooms)) {
      STATE.rooms = calcDrawerDefaultRooms(STATE.adults, STATE.children);
    }
    const overseasBlocked = pkg === 'brief' && isOverseasCity(STATE.dest);
    const briefHasCity = pkg === 'brief' && STATE.dest.trim().length > 0 && !overseasBlocked;
    const briefZeroMatch = briefHasCity && sups.length === 0;
    const noteLen = STATE.note.length;
    const noteOver = noteLen > NOTE_MAX;

    const paxSub = STATE.adults >= 1
      ? (totPax === 1 ? '1 traveller' : `${totPax} travellers`)
      : 'Travellers to confirm';

    const titleMap = {
      full: isGrp ? 'Request group quote' : 'Request free quote',
      brief: isGrp ? 'Request group quote' : 'Request free quote',
      route: 'Request quote from supplier'
    };
    const subMap = {
      full: [snap.title, snap.dates, paxSub].filter(Boolean).join(' · '),
      brief: '',
      route: ''
    };

    const head = DV.ui.drawerHead({
      title: titleMap[pkg] || 'Request free quote',
      sub: subMap[pkg] || '',
      closeLabel: 'Close',
      headCls: 'b08-td-head',
      expanded: STATE.expanded,
      expandId: 'b08-td-exp'
    });

    // Reference summary for full package
    let estDisplay = '';
    let estBoundary = '';
    if (pkg === 'full') {
      if (ctx.isFail) {
        estDisplay = 'Reference estimate unavailable';
      } else if (STATE.adults < 1) {
        estDisplay = 'Add travellers to calculate';
      } else if (isGrp) {
        estDisplay = 'Custom group quote — retail rates not summed';
      } else if (STATE.customSnap && STATE.customSnap.totalTxt) {
        estDisplay = STATE.customSnap.totalTxt;
      } else if (ctx.b09Active && window.DVB09 && DVB09.previewEstimate) {
        const prev = DVB09.previewEstimate({ adults: STATE.adults, children: STATE.children, rooms: showRooms ? STATE.rooms : 0 });
        if (prev && prev.mode === 'normal') { estDisplay = prev.totalText; estBoundary = prev.subText || ''; }
        else if (prev && prev.mode === 'group') { estDisplay = 'Custom group quote — retail rates not summed'; }
        else { estDisplay = 'Reference estimate unavailable'; }
      } else if (typeof window.DVB03_PREVIEW_ESTIMATE === 'function') {
        const lp = window.DVB03_PREVIEW_ESTIMATE({ adults: STATE.adults, children: STATE.children, rooms: showRooms ? STATE.rooms : 0 });
        estDisplay = (lp && lp.totalText) || 'Reference estimate unavailable';
        estBoundary = (lp && lp.subText) || '';
      } else if (ctx.est && ctx.est.mode === 'normal') {
        estDisplay = ctx.est.totalText;
        estBoundary = ctx.est.subText || '';
      } else {
        estDisplay = snap.totalTxt || 'Reference estimate unavailable';
      }
    }

    const roomsSub = totPax <= 1 ? '' : (STATE.isBiz ? '1 per adult · business' : 'Default · 2 adults/room');
    const fileBlocking = Boolean(STATE.file && (STATE.file.err || STATE.file.timeout));
    let sendDisabled = STATE.submitting || noteOver || fileBlocking;
    if (pkg === 'full') {
      if ((STATE.needPax && STATE.adults < 1) || !STATE.pickedSup) sendDisabled = true;
    } else if (pkg === 'brief') {
      if (!briefHasCity || briefZeroMatch || !STATE.whenText.trim() || STATE.adults < 1 || !STATE.pickedSup) sendDisabled = true;
    } else if (pkg === 'route') {
      if (!STATE.routeDates.trim() || STATE.adults < 1 || !STATE.pickedSup) sendDisabled = true;
    }

    // Supplier block rendering
    let supSectionHtml = '';
    if (pkg === 'brief' && !STATE.dest.trim()) {
      supSectionHtml = `
        <section class="b08-sec">
          <div class="b08-sec-h"><h3>Supplier</h3></div>
          <div class="b08-sup-empty" id="b08-empty-city">
            <p>Enter a destination city in China to see matched local suppliers</p>
          </div>
        </section>`;
    } else if (overseasBlocked) {
      supSectionHtml = '';
    } else if (briefZeroMatch) {
      supSectionHtml = `
        <section class="b08-sec">
          <div class="b08-sec-h"><h3>Supplier</h3></div>
          <div class="b08-sup-empty" id="b08-zero-match">
            ${DV.ui.emptyCat('quote', { size: 'sm' })}
            <p>No verified suppliers matched in this area yet. Ask DVGO — we reply by email in 1 business day.</p>
            <button type="button" class="btn btn--m btn--brand-soft" id="b08-brief-assist">Request platform help</button>
          </div>
        </section>`;
    } else if (STATE.pickingSup && !STATE.hideChange) {
      const visibleSups = STATE.showAllSups ? sups : sups.slice(0, DEFAULT_SHOW);
      supSectionHtml = `
        <section class="b08-sec">
          <div class="b08-sec-h"><h3>Choose a supplier</h3><span class="sub">${sups.length} matched</span></div>
          <div class="b08-sup-list" role="radiogroup" aria-label="Choose a supplier">
            ${visibleSups.map(s => `
              <div class="radio-card b08-sup-card${STATE.pickedSup === s.id ? ' is-on' : ''}" role="radio" tabindex="0" aria-checked="${STATE.pickedSup === s.id}" data-b08-sup="${esc(s.id)}">
                ${renderSupAv(s)}
                <span class="b08-sup-info">
                  <strong>${esc(s.name)}</strong>
                  ${s.base ? `<span class="sub">${esc(s.base)}</span>` : ''}
                </span>
                <button type="button" class="b08-prof-link" data-b08-prof="${esc(s.id)}">Profile</button>
              </div>
            `).join('')}
          </div>
          ${sups.length > DEFAULT_SHOW ? `<button type="button" class="u b08-sup-more" id="b08-sup-toggle">${STATE.showAllSups ? 'Show fewer' : `Show all ${sups.length} matched suppliers`}</button>` : ''}
        </section>`;
    } else {
      const curS = resolveSupObject(sups, STATE.pickedSup);
      supSectionHtml = `
        <section class="b08-sec">
          <div class="b08-sec-h"><h3>Supplier</h3></div>
          <div class="b08-picked-sup">
            ${renderSupAv(curS)}
            <div class="b08-sup-info">
              <strong>${esc(curS.name)}</strong>
              ${curS.base ? `<span class="sub">${esc(curS.base)}</span>` : ''}
            </div>
            <div class="b08-picked-acts">
              <button type="button" class="b08-prof-link" data-b08-prof="${esc(curS.id)}">Profile</button>
              ${(!STATE.hideChange && sups.length > 1) ? `<button type="button" class="u b08-chg-sup" id="b08-chg-sup">Change</button>` : ''}
            </div>
          </div>
        </section>`;
    }

    const bannerHtml = STATE.guardBanner ? `
      <div class="b08-banner${STATE.guardBanner.err ? ' is-err' : ''}" role="alert" id="b08-guard-banner">
        <div class="b08-banner-top">${ic('alert', 'ic ic-18')}<span>${esc(STATE.guardBanner.msg)}</span></div>
        ${(STATE.guardBanner.ctaLabel || STATE.guardBanner.altLabel) ? `
          <div class="b08-banner-acts">
            ${STATE.guardBanner.ctaHref
              ? `<a class="btn btn--s btn--brand-soft" href="${esc(STATE.guardBanner.ctaHref)}">${esc(STATE.guardBanner.ctaLabel)}</a>`
              : (STATE.guardBanner.ctaLabel ? `<button type="button" class="btn btn--s btn--brand-soft" id="b08-guard-cta">${esc(STATE.guardBanner.ctaLabel)}</button>` : '')}
            ${STATE.guardBanner.altLabel ? `<button type="button" class="btn btn--s btn--line" id="b08-guard-alt">${esc(STATE.guardBanner.altLabel)}</button>` : ''}
          </div>` : ''}
      </div>` : '';

    drawerRoot.innerHTML = `
      <aside class="b04-drawer b08-trip-drawer${STATE.expanded ? ' is-expanded' : ''}" role="dialog" aria-modal="false" aria-label="${esc(titleMap[pkg] || 'Request free quote')}">
        ${head}
        <div class="b08-td-body">
          ${bannerHtml}

          ${pkg === 'brief' ? `
            <section class="b08-sec" aria-label="Trip details">
              <div class="b08-form-grid">
                <div class="b08-form-item is-full">
                  <label class="b08-form-lbl" for="b08-brief-dest">Destination in China</label>
                  <input type="text" class="input${overseasBlocked ? ' is-err' : ''}" id="b08-brief-dest" autocomplete="off" placeholder="e.g. Chengdu, Guangzhou, Guilin" value="${esc(STATE.dest)}"${STATE.submitting ? ' disabled' : ''}>
                  ${overseasBlocked ? `<p class="field-err" role="alert">${ic('alert', 'ic ic-16')}<span>DVGO currently supports custom trips within China—please enter a city in China</span></p>` : ''}
                </div>
                <div class="b08-form-item is-full">
                  <label class="b08-form-lbl" for="b08-brief-when">Dates or length</label>
                  <input type="text" class="input num" id="b08-brief-when" autocomplete="off" placeholder="e.g. Apr 12–29, 2027 · 18 days" value="${esc(STATE.whenText)}"${STATE.submitting ? ' disabled' : ''}>
                </div>
              </div>
              <div class="b08-step-card">
                <div class="b08-step-row">
                  <div class="b08-step-lbl"><strong>Adults</strong><span>At least 1</span></div>
                  <div class="stepper" role="group" aria-label="Adults">
                    <button type="button" data-b08-adult="-1"${STATE.adults <= 1 || STATE.submitting ? ' disabled' : ''} aria-label="Remove one adult">${ic('minus', 'ic ic-16')}</button>
                    <output class="num">${STATE.adults}</output>
                    <button type="button" data-b08-adult="1"${totPax >= 200 || STATE.submitting ? ' disabled' : ''} aria-label="Add one adult">${ic('plus', 'ic ic-16')}</button>
                  </div>
                </div>
                <div class="b08-step-row">
                  <div class="b08-step-lbl"><strong>Children</strong><span>Ages 0–17</span></div>
                  <div class="stepper" role="group" aria-label="Children">
                    <button type="button" data-b08-child="-1"${STATE.children <= 0 || STATE.submitting ? ' disabled' : ''} aria-label="Remove one child">${ic('minus', 'ic ic-16')}</button>
                    <output class="num">${STATE.children}</output>
                    <button type="button" data-b08-child="1"${totPax >= 200 || STATE.submitting ? ' disabled' : ''} aria-label="Add one child">${ic('plus', 'ic ic-16')}</button>
                  </div>
                </div>
              </div>
            </section>
          ` : ''}

          ${pkg === 'route' ? `
            <section class="b08-sec" aria-label="Route details">
              <div class="b08-route-box">
                <div class="b08-route-top">
                  <strong>${esc(STATE.routeName)}</strong>
                  ${DV.ui.tag({ text: 'Route tweak', cls: 'dv-tag b08-tag--muted' })}
                </div>
                <div class="b08-route-meta">
                  <span>${esc(STATE.routePlan || 'Flexible departure')}</span>
                  <strong class="num">${esc(STATE.routePrice || 'Price on request')}</strong>
                </div>
              </div>
              <div class="b08-form-item">
                <label class="b08-form-lbl" for="b08-route-dates">Preferred dates or length</label>
                <input type="text" class="input num" id="b08-route-dates" autocomplete="off" placeholder="e.g. Mar 10–14, 2027 · 5 days" value="${esc(STATE.routeDates)}"${STATE.submitting ? ' disabled' : ''}>
              </div>
              <div class="b08-step-card">
                <div class="b08-step-row">
                  <div class="b08-step-lbl"><strong>Adults</strong><span>At least 1</span></div>
                  <div class="stepper" role="group" aria-label="Adults">
                    <button type="button" data-b08-adult="-1"${STATE.adults <= 1 || STATE.submitting ? ' disabled' : ''} aria-label="Remove one adult">${ic('minus', 'ic ic-16')}</button>
                    <output class="num">${STATE.adults}</output>
                    <button type="button" data-b08-adult="1"${totPax >= 200 || STATE.submitting ? ' disabled' : ''} aria-label="Add one adult">${ic('plus', 'ic ic-16')}</button>
                  </div>
                </div>
                <div class="b08-step-row">
                  <div class="b08-step-lbl"><strong>Children</strong><span>Ages 0–17</span></div>
                  <div class="stepper" role="group" aria-label="Children">
                    <button type="button" data-b08-child="-1"${STATE.children <= 0 || STATE.submitting ? ' disabled' : ''} aria-label="Remove one child">${ic('minus', 'ic ic-16')}</button>
                    <output class="num">${STATE.children}</output>
                    <button type="button" data-b08-child="1"${totPax >= 200 || STATE.submitting ? ' disabled' : ''} aria-label="Add one child">${ic('plus', 'ic ic-16')}</button>
                  </div>
                </div>
              </div>
            </section>
          ` : ''}

          ${pkg === 'full' && STATE.needPax ? `
            <section class="b08-sec" id="b08-needpax-sec">
              <div class="b08-sec-h"><h3>Travellers</h3></div>
              <div class="b08-step-card">
                <div class="b08-step-row">
                  <div class="b08-step-lbl"><strong>Adults</strong><span>At least 1</span></div>
                  <div class="stepper" role="group" aria-label="Adults">
                    <button type="button" data-b08-adult="-1"${STATE.adults <= 0 || STATE.submitting ? ' disabled' : ''} aria-label="Remove one adult">${ic('minus', 'ic ic-16')}</button>
                    <output class="num" id="b08-pax-adults">${STATE.adults}</output>
                    <button type="button" data-b08-adult="1"${totPax >= 200 || STATE.submitting ? ' disabled' : ''} aria-label="Add one adult">${ic('plus', 'ic ic-16')}</button>
                  </div>
                </div>
                <div class="b08-step-row">
                  <div class="b08-step-lbl"><strong>Children</strong><span>Ages 0–17</span></div>
                  <div class="stepper" role="group" aria-label="Children">
                    <button type="button" data-b08-child="-1"${STATE.children <= 0 || STATE.submitting ? ' disabled' : ''} aria-label="Remove one child">${ic('minus', 'ic ic-16')}</button>
                    <output class="num" id="b08-pax-children">${STATE.children}</output>
                    <button type="button" data-b08-child="1"${totPax >= 200 || STATE.submitting ? ' disabled' : ''} aria-label="Add one child">${ic('plus', 'ic ic-16')}</button>
                  </div>
                </div>
              </div>
            </section>
          ` : ''}

          ${showRooms ? `
            <section class="b08-sec" id="b08-rooms-sec">
              <div class="b08-step-card">
                <div class="b08-step-row">
                  <div class="b08-step-lbl"><strong>Rooms</strong>${roomsSub ? `<span>${roomsSub}</span>` : ''}</div>
                  <div class="stepper" role="group" aria-label="Rooms">
                    <button type="button" data-b08-room="-1"${STATE.rooms <= 1 || STATE.submitting ? ' disabled' : ''} aria-label="Remove one room">${ic('minus', 'ic ic-16')}</button>
                    <output class="num" id="b08-rooms-val">${STATE.rooms}</output>
                    <button type="button" data-b08-room="1"${STATE.rooms >= maxRooms || STATE.submitting ? ' disabled' : ''} aria-label="Add one room">${ic('plus', 'ic ic-16')}</button>
                  </div>
                </div>
              </div>
            </section>
          ` : ''}

          ${pkg === 'full' ? `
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
          ` : ''}

          ${supSectionHtml}

          ${!briefZeroMatch ? `
            <section class="b08-sec">
              ${STATE.showNote || STATE.note || STATE.file ? `
                <div class="b08-sec-h"><h3>Notes or file</h3><span class="sub">Optional</span></div>
                <textarea class="input ta${noteOver ? ' is-err' : ''}" id="b08-td-note" rows="3" placeholder="${pkg === 'route' ? 'e.g. shorten to 4 days, adjust dates or upgrade stay' : 'e.g. quiet room, dietary needs or company receipt'}"${STATE.submitting ? ' disabled' : ''}>${esc(STATE.note)}</textarea>
                <div class="b08-note-foot">
                  <div class="b08-upload-row">
                    <input type="file" id="b08-td-file" hidden accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png">
                    <button type="button" class="btn btn--s btn--line" id="b08-td-file-btn"${STATE.submitting ? ' disabled' : ''}>${ic('clip', 'ic ic-16')}<span>Attach file</span></button>
                    ${STATE.file ? `<span class="b08-file-chip${STATE.file.err || STATE.file.timeout ? ' is-err' : ''}">${ic(STATE.file.err || STATE.file.timeout ? 'alert' : 'file', 'ic ic-16')}<span>${esc(STATE.file.name)}${STATE.file.timeout ? ' · Upload timed out' : (STATE.file.err ? ' · ' + STATE.file.size : '')}</span>${STATE.file.timeout ? `<button type="button" class="u" id="b08-td-file-retry">Retry</button>` : ''}<button type="button" class="u" id="b08-td-file-del">Remove</button></span>` : ''}
                  </div>
                  ${(noteLen >= 400 || noteOver) ? `<span class="b08-char-cnt num${noteOver ? ' is-over' : ''}" id="b08-note-cnt">${noteLen} / ${NOTE_MAX}</span>` : ''}
                </div>
              ` : `
                <button type="button" class="b08-add-note" id="b08-show-note"${STATE.submitting ? ' disabled' : ''}>${ic('plus', 'ic ic-16')}<span>Add note or file (optional)</span></button>
              `}
            </section>
          ` : ''}

          ${STATE.err ? `<div class="b08-inline-err" role="alert">${ic('alert', 'ic ic-18')}<span>${esc(STATE.err)}</span></div>` : ''}
        </div>
        ${!briefZeroMatch ? `
          <footer class="b08-td-foot">
            <p class="sub">Free to request · pay only if you accept · usually replies in 1–2 business days</p>
            <button type="button" class="btn btn--l btn--brand btn--block${STATE.submitting ? ' is-loading' : ''}" id="b08-td-send"${sendDisabled ? ' disabled' : ''}>${STATE.submitting ? '<i class="spin"></i>Sending…' : 'Send request'}</button>
          </footer>
        ` : ''}
      </aside>
    `;

    // Bind header controls
    $('[data-close]', drawerRoot).onclick = () => closeDrawer();
    const expBtn = $('#b08-td-exp', drawerRoot);
    if (expBtn) expBtn.onclick = () => { STATE.expanded = !STATE.expanded; renderDrawer(); };

    // Bind brief inputs
    const briefDest = $('#b08-brief-dest', drawerRoot);
    if (briefDest) {
      let dTimer = 0;
      briefDest.oninput = e => {
        const nextCity = e.target.value;
        const prevCity = STATE.dest;
        STATE.dest = nextCity;
        STATE.err = '';
        STATE.guardBanner = null;
        if (nextCity.trim().toLowerCase() !== prevCity.trim().toLowerCase()) {
          // 改城立刻清空旧城已选服务商防串商，重新匹配
          STATE.pickedSup = '';
          STATE.showAllSups = false;
        }
        clearTimeout(dTimer);
        dTimer = setTimeout(() => {
          const activeEl = document.activeElement;
          const activeId = (activeEl && drawerRoot.contains(activeEl) && activeEl.id) ? activeEl.id : '';
          const selStart = activeId && typeof activeEl.selectionStart === 'number' ? activeEl.selectionStart : null;
          const matched = readLiveSuppliers();
          if (matched.length && !matched.some(s => s.id === STATE.pickedSup)) {
            STATE.pickedSup = matched[0].id;
          }
          renderDrawer();
          if (activeId) {
            const el2 = $('#' + activeId, drawerRoot);
            if (el2) {
              el2.focus();
              if (selStart != null) try { el2.setSelectionRange(selStart, selStart); } catch (_) {}
            }
          }
        }, 160);
      };
    }
    const briefWhen = $('#b08-brief-when', drawerRoot);
    if (briefWhen) briefWhen.oninput = e => { STATE.whenText = e.target.value; syncSendState(); };

    const routeDates = $('#b08-route-dates', drawerRoot);
    if (routeDates) routeDates.oninput = e => { STATE.routeDates = e.target.value; syncSendState(); };

    // Steppers
    $$('[data-b08-adult]', drawerRoot).forEach(b => b.onclick = () => {
      const minA = pkg === 'full' && STATE.needPax ? 0 : 1;
      STATE.adults = Math.max(minA, Math.min(200 - STATE.children, STATE.adults + (+b.dataset.b08Adult)));
      if (pkg === 'full') STATE.rooms = calcDrawerDefaultRooms(STATE.adults, STATE.children);
      STATE.err = '';
      renderDrawer();
    });
    $$('[data-b08-child]', drawerRoot).forEach(b => b.onclick = () => {
      STATE.children = Math.max(0, Math.min(200 - STATE.adults, STATE.children + (+b.dataset.b08Child)));
      if (pkg === 'full') STATE.rooms = calcDrawerDefaultRooms(STATE.adults, STATE.children);
      STATE.err = '';
      renderDrawer();
    });
    $$('[data-b08-room]', drawerRoot).forEach(b => b.onclick = () => {
      const mR = Math.max(1, Math.min(STATE.adults + STATE.children, 6));
      STATE.rooms = Math.max(1, Math.min(mR, (STATE.rooms || 1) + (+b.dataset.b08Room)));
      renderDrawer();
    });

    // Supplier selection & profile
    $$('[data-b08-sup]', drawerRoot).forEach(card => {
      const pick = () => {
        STATE.pickedSup = card.dataset.b08Sup;
        STATE.guardBanner = null;
        if (STATE.lockedMode && !STATE.hideChange) STATE.pickingSup = false;
        renderDrawer();
      };
      card.onclick = e => {
        if (e.target.closest('[data-b08-prof]')) return;
        pick();
      };
      card.onkeydown = e => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('[data-b08-prof]')) {
          e.preventDefault(); pick();
        }
      };
    });
    $$('[data-b08-prof]', drawerRoot).forEach(btn => {
      btn.onclick = e => {
        e.preventDefault(); e.stopPropagation();
        const sObj = resolveSupObject(sups, btn.dataset.b08Prof);
        openSupProfile(sObj);
      };
    });
    const supToggle = $('#b08-sup-toggle', drawerRoot);
    if (supToggle) supToggle.onclick = () => { STATE.showAllSups = !STATE.showAllSups; renderDrawer(); };
    const chgSup = $('#b08-chg-sup', drawerRoot);
    if (chgSup) chgSup.onclick = () => { STATE.pickingSup = true; renderDrawer(); };
    const assistBtn = $('#b08-brief-assist', drawerRoot);
    if (assistBtn) assistBtn.onclick = () => openBriefAssistModal(assistBtn);

    // Guard banner actions
    const gCta = $('#b08-guard-cta', drawerRoot);
    if (gCta && STATE.guardBanner && STATE.guardBanner.onCta) gCta.onclick = () => STATE.guardBanner.onCta();
    const gAlt = $('#b08-guard-alt', drawerRoot);
    if (gAlt && STATE.guardBanner && STATE.guardBanner.onAlt) gAlt.onclick = () => STATE.guardBanner.onAlt();

    // Note & file
    const showNoteBtn = $('#b08-show-note', drawerRoot);
    if (showNoteBtn) showNoteBtn.onclick = () => { STATE.showNote = true; renderDrawer(); $('#b08-td-note', drawerRoot)?.focus(); };
    const noteEl = $('#b08-td-note', drawerRoot);
    if (noteEl) {
      noteEl.oninput = e => {
        STATE.note = e.target.value;
        STATE.err = '';
        const len = STATE.note.length;
        const over = len > NOTE_MAX;
        noteEl.classList.toggle('is-err', over);
        let cntEl = $('#b08-note-cnt', drawerRoot);
        if (len >= 400 || over) {
          if (!cntEl) {
            cntEl = document.createElement('span');
            cntEl.id = 'b08-note-cnt';
            cntEl.className = 'b08-char-cnt num';
            $('.b08-note-foot', drawerRoot)?.appendChild(cntEl);
          }
          cntEl.classList.toggle('is-over', over);
          cntEl.textContent = `${len} / ${NOTE_MAX}`;
        } else if (cntEl) {
          cntEl.remove();
        }
        syncSendState();
      };
    }
    const fileBtn = $('#b08-td-file-btn', drawerRoot);
    if (fileBtn) fileBtn.onclick = () => {
      if (STATE.file && !STATE.file.err && !STATE.file.timeout) {
        toast('Up to 1 file per message—remove the current one first', { info: true });
        return;
      }
      $('#b08-td-file', drawerRoot)?.click();
    };
    const fileIn = $('#b08-td-file', drawerRoot);
    if (fileIn) fileIn.onchange = e => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const bad = !/\.(pdf|docx|xlsx|jpe?g|png)$/i.test(f.name) || f.size > 10 * 1024 * 1024;
      STATE.file = { name: f.name, size: bad ? 'Unsupported or >10 MB' : `${Math.max(1, Math.round(f.size / 1024))} KB`, err: bad, timeout: false };
      renderDrawer();
    };
    const delF = $('#b08-td-file-del', drawerRoot);
    if (delF) delF.onclick = () => { STATE.file = null; renderDrawer(); };
    const retryF = $('#b08-td-file-retry', drawerRoot);
    if (retryF) retryF.onclick = () => {
      if (!STATE.file) return;
      STATE.file.timeout = false;
      STATE.file.err = false;
      STATE.file.size = '1.2 MB';
      toast('File uploaded');
      renderDrawer();
    };

    const sendBtn = $('#b08-td-send', drawerRoot);
    if (sendBtn) sendBtn.onclick = () => handleSendClick(sups);
  }

  function syncSendState() {
    const btn = $('#b08-td-send', drawerRoot);
    if (!btn) return;
    const pkg = STATE.packageType;
    const over = STATE.note.length > NOTE_MAX;
    const fileBad = Boolean(STATE.file && (STATE.file.err || STATE.file.timeout));
    let dis = STATE.submitting || over || fileBad;
    if (pkg === 'full' && ((STATE.needPax && STATE.adults < 1) || !STATE.pickedSup)) dis = true;
    if (pkg === 'brief' && (!STATE.dest.trim() || isOverseasCity(STATE.dest) || !STATE.whenText.trim() || STATE.adults < 1 || !STATE.pickedSup)) dis = true;
    if (pkg === 'route' && (!STATE.routeDates.trim() || STATE.adults < 1 || !STATE.pickedSup)) dis = true;
    btn.disabled = dis;
  }

  function handleSendClick(sups) {
    if (STATE.submitting) return;
    if (STATE.note.length > NOTE_MAX) {
      STATE.err = `Keep your note within ${NOTE_MAX} characters.`;
      renderDrawer(); return;
    }
    if (STATE.file && (STATE.file.err || STATE.file.timeout)) {
      STATE.err = 'Remove or retry the file before sending.';
      renderDrawer(); return;
    }
    if (STATE.packageType === 'brief' && isOverseasCity(STATE.dest)) {
      STATE.err = 'DVGO currently supports custom trips within China—please enter a city in China';
      renderDrawer(); return;
    }

    // 游客先填后登保现场：仅点发送时唤起原地登录窗，100% 保留已填内容续发
    const u = window.DVStore ? DVStore.getUser() : { signedIn: true };
    if (u.signedIn === false && window.DVAuth) {
      DVAuth.open({
        mode: 'guest',
        scene: 'rfq',
        onSuccess: () => {
          if (window.DVNav) DVNav.account(true, DVStore.getUser().name || 'Kai Lin');
          // 演示态 #b08=guest-conflict：登录后命中同商进行中会话，保备注附件带入原会话
          if (B08_DEMO === 'guest-conflict') {
            showGuestConflictBanner();
            return;
          }
          handleSendClick(readLiveSuppliers());
        }
      });
      return;
    }

    // 演示态 #b08=guest-conflict 直接点发送也展示登录撞单保备注
    if (B08_DEMO === 'guest-conflict' && !STATE.guardBanner) {
      showGuestConflictBanner();
      return;
    }

    // 防刷防线 1：同程同商进行中防重开（含 withdrawn 撤回态）
    const tid = STATE.packageType === 'brief' ? '' : currentTripId();
    const dupSup = findActiveQuoteWithSupplier(tid, STATE.pickedSup);
    if (dupSup) {
      const prefill = STATE.note.trim();
      const targetUrl = `quote.html#id=${encodeURIComponent(dupSup.id)}${prefill ? `&prefill=${encodeURIComponent(prefill)}` : ''}`;
      STATE.guardBanner = {
        err: false,
        msg: 'This account already has an active request with this supplier',
        ctaLabel: prefill ? 'Carry note & file into existing chat' : 'Open existing chat',
        ctaHref: targetUrl,
        altLabel: !STATE.hideChange ? 'Stay and pick another supplier' : '',
        onAlt: () => { STATE.guardBanner = null; STATE.pickingSup = true; renderDrawer(); }
      };
      renderDrawer();
      return;
    }

    // 防刷防线 2：单行程并发上限 2 个拦截（仅限关联行程包，纯需求包不串背景行程）
    const activeForTrip = tid ? getActiveQuotesForTrip(tid) : [];
    if ((B08_DEMO === 'limit-2' && STATE.packageType !== 'brief') || (tid && activeForTrip.length >= MAX_ACTIVE_PER_TRIP)) {
      STATE.guardBanner = {
        err: false,
        msg: 'You already have 2 active requests for this trip. Close one to contact another supplier',
        ctaLabel: 'View active requests',
        ctaHref: 'bookings.html#tab=quotes'
      };
      renderDrawer();
      return;
    }

    // 防刷防线 3：滚动 24 小时上限 5 次拦截
    if (B08_DEMO === 'limit-5' || countRecent24hRequests() >= MAX_24H_REQUESTS) {
      STATE.guardBanner = {
        err: true,
        msg: 'Daily request limit reached (5 per 24h). Try again after 18:00 tomorrow'
      };
      renderDrawer();
      return;
    }

    // 发送中锁抽屉
    STATE.submitting = true;
    STATE.err = '';
    STATE.guardBanner = null;
    renderDrawer();

    // 演示态 #b08=send-timeout：超时保输入重试
    if (B08_DEMO === 'send-timeout' && !STATE._timeoutRetried) {
      setTimeout(() => {
        STATE._timeoutRetried = true;
        STATE.submitting = false;
        STATE.err = 'Request timed out—your input is saved. Try again';
        renderDrawer();
      }, 650);
      return;
    }

    setTimeout(() => submitSingleQuote(sups), 320);
  }

  function showGuestConflictBanner() {
    const prefill = STATE.note.trim() || 'Prefer a quiet courtyard room and private airport pickup';
    STATE.guardBanner = {
      err: false,
      msg: 'This account already has an active request with this supplier',
      ctaLabel: 'Carry note & file into existing chat',
      ctaHref: `quote.html#id=Q-530914&prefill=${encodeURIComponent(prefill)}`,
      altLabel: 'Stay and pick another supplier',
      onAlt: () => { STATE.guardBanner = null; STATE.pickingSup = true; renderDrawer(); }
    };
    renderDrawer();
  }

  function submitSingleQuote(sups) {
    const pkg = STATE.packageType;
    const effTotPax = Math.max(1, STATE.adults + STATE.children);
    const effRooms = (pkg === 'full' && STATE.nights > 0 && STATE.adults >= 1 && effTotPax <= 6)
      ? Math.max(1, Math.min(Math.min(effTotPax, 6), STATE.rooms || calcDrawerDefaultRooms(STATE.adults, STATE.children)))
      : 0;

    if (pkg === 'full' && ON_TRIP && !STATE.customSnap) {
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
    }

    const snap = readLiveSnapshot();
    const ctx = readB09Context();
    const sup = resolveSupObject(sups, STATE.pickedSup);
    const nowIso = new Date().toISOString();
    const tid = pkg === 'brief' ? '' : currentTripId();
    const qRef = 'Q-' + String(Math.floor(820000 + Math.random() * 179999));
    const isGrp = effTotPax >= 7;
    const paxLabel = effTotPax === 1 ? '1 traveller' : `${effTotPax} travellers`;

    let tripTitle = snap.title;
    let sumLine = '';
    let ask = [];
    let estBase = Math.max(380, effTotPax * 260);

    if (pkg === 'brief') {
      tripTitle = `${STATE.dest.trim()} · ${STATE.whenText.trim()}`;
      sumLine = `${STATE.whenText.trim()} · ${paxLabel}`;
      ask = [
        ['Destination', STATE.dest.trim()],
        ['Dates or length', STATE.whenText.trim()],
        ['Travellers', paxLabel]
      ];
    } else if (pkg === 'route') {
      tripTitle = STATE.routeName;
      sumLine = `${STATE.routeDates.trim()} · ${paxLabel}`;
      ask = [
        ['Reference route', STATE.routeName],
        ['Preferred dates', STATE.routeDates.trim()],
        ['Travellers', paxLabel],
        ['Listed price', STATE.routePrice || 'Price on request']
      ];
    } else {
      const estText = ctx.isFail
        ? 'Reference estimate unavailable'
        : (isGrp ? 'Custom group quote — retail rates not summed' : ((ctx.est && ctx.est.totalText) || snap.totalTxt || 'Reference estimate unavailable'));
      const estBoundary = (ctx.est && ctx.est.subText) ? ctx.est.subText : '';
      estBase = ctx.isFail ? Math.max(380, effTotPax * 260) : parseEstimateBase(estText, effTotPax);
      sumLine = [snap.dates, paxLabel].filter(Boolean).join(' · ');
      ask = [
        ['Dates', `${snap.dates || 'Flexible'} · ${snap.dayCount} ${snap.dayCount === 1 ? 'day' : 'days'}`],
        ['Travellers', paxLabel],
        ...(ctx.targetText ? [['Target budget', ctx.targetText]] : []),
        ...(effRooms > 0 ? [['Rooms', `${effRooms} ${effRooms === 1 ? 'room' : 'rooms'}`]] : []),
        ['Trip estimate', estBoundary ? `${estText} · ${estBoundary}` : estText],
        ...(ctx.paidItems.length ? [['Paid bookings', `${ctx.paidItems.join(' · ')} (deduct from quote)`]] : [])
      ];
      if (snap.stopNames && snap.stopNames.length) ask.push(['Stops', snap.stopNames.slice(0, 6).join(' → ')]);
    }
    if (STATE.note.trim()) ask.push(['Notes', STATE.note.trim()]);
    if (STATE.file && !STATE.file.err && !STATE.file.timeout) ask.push(['Attachment', `${STATE.file.name} (${STATE.file.size})`]);

    const qObj = {
      _liveCreated: true,
      packageType: pkg,
      routeName: pkg === 'route' ? STATE.routeName : '',
      dest: pkg === 'brief' ? STATE.dest.trim() : (snap.dest || snap.place || ''),
      trip: tripTitle,
      tripId: tid,
      tripHref: tid ? currentTripHref() : '',
      img: snap.img || 'hero.jpg',
      sent: nowIso,
      updatedAt: nowIso,
      sentSig: pkg === 'full' ? snap.sig : '',
      sentSnap: pkg === 'full' ? { dates: snap.dates, paxTxt: paxLabel, dayCount: snap.dayCount, stopCount: snap.stopCount, stayName: snap.stayName } : null,
      tripDirty: false,
      dirtyDiff: [],
      sum: sumLine,
      ask,
      sups: [sup.id],
      supInfo: { [sup.id]: { av: sup.av, name: sup.name, base: sup.base } },
      quote: {},
      autoQuoteSeed: {
        name: tripTitle,
        total: estBase,
        currency: 'USD',
        pax: effTotPax,
        dates: pkg === 'full' ? `${snap.dates || '2027'} · ${snap.dayCount} ${snap.dayCount === 1 ? 'day' : 'days'}` : (STATE.routeDates || STATE.whenText || 'Flexible'),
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
      if (tid) DVStore.updateTrip(tid, { st: 'quote', sentSups: [sup.id], activeQuoteId: qRef });
    }
    STATE.note = '';
    STATE.file = null;
    closeDrawer(true);
    if (ON_TRIP) {
      if (ctx.b09Active && window.DVB09 && DVB09.setQuotesState) {
        DVB09.setQuotesState({ mode: 'waiting', requests: [{ id: qRef }] });
      }
      syncBottomBar();
      if (window.DVB06 && DVB06.refresh) DVB06.refresh();
    }

    if (window.DV && DV.openLayer) {
      DV.openLayer({
        kind: 'modal',
        label: 'Request sent',
        html: `${DV.X}
          <h3>Sent to ${esc(sup.name)} · usually replies in 1–2 business days</h3>
          <p class="sub">Pay only if you accept.</p>
          <p class="sub num" style="margin-top:8px">Reference ${esc(qRef)}</p>
          <div class="layer-foot">
            <button type="button" class="btn btn--m btn--line" data-close>Stay on trip</button>
            <a class="btn btn--m btn--brand" href="quote.html#id=${encodeURIComponent(qRef)}">Open quote chat</a>
          </div>`
      });
    } else {
      location.href = `quote.html#id=${encodeURIComponent(qRef)}`;
    }
  }

  function computeDiff(oldSnap, curSnap) {
    if (!oldSnap) return [];
    const diffs = [];
    if (oldSnap.dates && curSnap.dates && oldSnap.dates !== curSnap.dates) diffs.push(`Dates: ${oldSnap.dates} → ${curSnap.dates}`);
    if (oldSnap.paxTxt && curSnap.paxTxt && oldSnap.paxTxt !== curSnap.paxTxt) diffs.push(`Travellers: ${oldSnap.paxTxt} → ${curSnap.paxTxt}`);
    if (oldSnap.dayCount !== curSnap.dayCount) diffs.push(`Days: ${oldSnap.dayCount} → ${curSnap.dayCount}`);
    if (oldSnap.stopCount !== curSnap.stopCount) diffs.push(`Stops: ${oldSnap.stopCount} → ${curSnap.stopCount}`);
    if (oldSnap.stayName && curSnap.stayName && oldSnap.stayName !== curSnap.stayName) diffs.push(`Stay: ${oldSnap.stayName} → ${curSnap.stayName}`);
    if (!diffs.length) diffs.push('Itinerary details updated');
    return diffs;
  }

  function openSyncModal(active) {
    const snap = readLiveSnapshot();
    const diffs = computeDiff(active.q.sentSnap, snap);
    const supId = (active.q.sups && active.q.sups[0]) || 'wh';
    const supName = (active.q.supInfo && active.q.supInfo[supId] && active.q.supInfo[supId].name)
      || (window.DVORD && DVORD.SUPS[supId] && DVORD.SUPS[supId].name) || 'Supplier';
    const el = DV.openLayer({
      kind: 'modal',
      label: 'Send latest itinerary',
      html: `${DV.X}
        <h3>Send your latest itinerary summary to ${esc(supName)}?</h3>
        <p class="sub">Sends one summary card to your quote chat.</p>
        <div class="b08-diff-list">${diffs.map(d => `<span>· ${esc(d)}</span>`).join('')}</div>
        <div class="layer-foot">
          <button type="button" class="btn btn--m btn--line" data-close>Cancel</button>
          <button type="button" class="btn btn--m btn--brand" id="b08-sync-go">Send latest itinerary</button>
        </div>`
    });
    $('#b08-sync-go', el).onclick = () => {
      const nowIso = new Date().toISOString();
      const summary = diffs.join(' · ');
      if (window.DVStore) {
        DVStore.addQuoteMsg(active.id, supId, {
          who: 'me', at: nowIso,
          syncCard: {
            title: 'Updated itinerary',
            dates: snap.dates || 'Flexible',
            pax: snap.paxTxt || '2 travellers',
            summary
          },
          text: `Updated itinerary: ${summary}`
        });
        DVStore.patchQuote(active.id, {
          sentSig: snap.sig,
          sentSnap: { dates: snap.dates, paxTxt: snap.paxTxt, dayCount: snap.dayCount, stopCount: snap.stopCount, stayName: snap.stayName },
          tripDirty: false,
          dirtyDiff: [],
          updatedAt: nowIso
        });
      }
      DV.closeLayer();
      const strip = $('#b08-top-sync-strip');
      if (strip) strip.remove();
      toast('Latest itinerary sent');
      location.href = `quote.html#id=${encodeURIComponent(active.id)}`;
    };
  }

  let syncingBar = false;
  function renderTopSyncStrip(dirtyList) {
    let strip = $('#b08-top-sync-strip');
    if (!dirtyList.length) {
      if (strip) strip.remove();
      return;
    }
    const hero = $('#s-top');
    if (!hero) return;
    if (!strip) {
      strip = document.createElement('div');
      strip.id = 'b08-top-sync-strip';
      strip.className = 'b08-sync-strip';
      strip.setAttribute('role', 'status');
      hero.insertAdjacentElement('beforeend', strip);
    }
    const multi = dirtyList.length >= 2;
    const first = dirtyList[0];
    const supId = first.supId;
    const supName = (first.q.supInfo && first.q.supInfo[supId] && first.q.supInfo[supId].name)
      || (window.DVORD && DVORD.SUPS[supId] && DVORD.SUPS[supId].name) || 'supplier';
    strip.innerHTML = `
      <div class="b08-sync-strip-l">${ic('info', 'ic ic-18')}<span>${multi ? `Trip updated — ${dirtyList.length} active requests need your latest itinerary.` : `Trip updated—send latest summary to ${esc(supName)}`}</span></div>
      <div class="b08-sync-strip-acts">
        ${multi
          ? `<a class="btn btn--s btn--brand-soft" href="bookings.html#tab=quotes">Send latest itinerary</a>`
          : `<button type="button" class="btn btn--s btn--brand-soft" id="b08-strip-sync">Send latest itinerary</button>`}
      </div>`;
    const btn = $('#b08-strip-sync', strip);
    if (btn) btn.onclick = () => openSyncModal(first);
  }

  function syncBottomBar() {
    if (!ON_TRIP || syncingBar) return;
    if (window.DVB09 && DVB09.hasScenarioOverride && DVB09.hasScenarioOverride()) return;
    const tid = currentTripId();
    const actives = getActiveQuotesForTrip(tid);
    if (!actives.length && B08_DEMO !== 'sync-dirty') {
      renderTopSyncStrip([]);
      return;
    }
    syncingBar = true;
    try {
      const snap = readLiveSnapshot();
      const dirtyList = [];
      if (B08_DEMO === 'sync-dirty' && !actives.length) {
        const demoQ = getAllQuotesMap()['Q-530914'];
        if (demoQ) dirtyList.push({ id: 'Q-530914', q: demoQ, supId: 'qilu' });
      } else {
        actives.forEach(item => {
          const isDirty = Boolean(item.q.tripDirty || (item.q.sentSig && snap.sig !== item.q.sentSig));
          if (isDirty) {
            const diffs = computeDiff(item.q.sentSnap, snap);
            if (window.DVStore && (!item.q.tripDirty || JSON.stringify(item.q.dirtyDiff || []) !== JSON.stringify(diffs))) {
              DVStore.patchQuote(item.id, { tripDirty: true, dirtyDiff: diffs });
            }
            dirtyList.push(item);
          }
        });
      }
      renderTopSyncStrip(dirtyList);
      const bsub = $('#bsub');
      const acts = $('#acts');
      const bottom = $('#bottom');
      if (!acts || !bsub || !actives.length) return;
      const first = actives[0];
      const supName = (first.q.supInfo && first.q.supInfo[first.supId] && first.q.supInfo[first.supId].name)
        || (window.DVORD && DVORD.SUPS[first.supId] && DVORD.SUPS[first.supId].name) || 'Supplier';
      if (dirtyList.length) {
        bsub.textContent = dirtyList.length >= 2
          ? `Trip updated · ${dirtyList.length} active requests`
          : `Trip updated · sync with ${supName}`;
        bottom && bottom.classList.add('has-two');
        acts.innerHTML = dirtyList.length >= 2
          ? `<a class="btn btn--l btn--brand" href="bookings.html#tab=quotes">Send latest itinerary</a>`
          : `<a class="btn btn--l btn--line" href="quote.html#id=${encodeURIComponent(first.id)}">View quote</a><button type="button" class="btn btn--l btn--brand" id="b08-sync-btn">Send latest itinerary</button>`;
        const sb = $('#b08-sync-btn', acts);
        if (sb) sb.onclick = () => openSyncModal(dirtyList[0]);
      } else {
        bsub.textContent = `Sent to ${supName} · ${first.id}`;
        bottom && bottom.classList.remove('has-two');
        acts.innerHTML = `<a class="btn btn--l btn--brand-soft" href="quote.html#id=${encodeURIComponent(first.id)}">Open quote chat</a>`;
      }
    } finally {
      syncingBar = false;
    }
  }

  /* 捕获阶段拦截 trip.html 发起询价动作，统一走纯白单商抽屉 */
  if (ON_TRIP) {
    document.addEventListener('click', e => {
      const cta = e.target.closest('#cta');
      if (cta && !cta.disabled && cta.dataset.sent == null) {
        if (cta.dataset.b09Act && cta.dataset.b09Act !== 'request') return;
        e.preventDefault();
        e.stopImmediatePropagation();
        openQuoteDrawer('', { opener: cta });
        return;
      }
      const qBtn = e.target.closest('[data-quote]');
      if (qBtn && !qBtn.disabled) {
        e.preventDefault();
        e.stopImmediatePropagation();
        openQuoteDrawer(qBtn.dataset.quote, { locked: true, opener: qBtn });
        return;
      }
    }, true);

    let moTimer = 0;
    const scheduleSync = () => { clearTimeout(moTimer); moTimer = setTimeout(syncBottomBar, 180); };
    const obs = new MutationObserver(scheduleSync);
    ['#s-days', '#s-top', '#total'].forEach(sel => {
      const node = $(sel);
      if (node) obs.observe(node, { subtree: true, childList: true, characterData: true });
    });
    window.addEventListener('hashchange', scheduleSync);
    setTimeout(syncBottomBar, 250);

    // 响应 trip.html#b08= 全套 9 枚演示态
    if (B08_DEMO) {
      setTimeout(() => {
        if (B08_DEMO === 'drawer-full') {
          openQuoteDrawer();
        } else if (B08_DEMO === 'drawer-brief') {
          openBriefDrawer({ cityLabel: '', whenText: '', adults: 2 });
        } else if (B08_DEMO === 'drawer-overseas') {
          openBriefDrawer({ cityLabel: 'Tokyo', whenText: isZh() ? '5 天' : '5 days', adults: 2 });
        } else if (B08_DEMO === 'drawer-route') {
          openRouteDrawer({
            supId: 'shanjv',
            itemTitle: 'Northeast Jiangxi 5-day cultural loop',
            itemMeta: 'Mar 10–14, 2027 · 2 guests',
            refPriceText: 'US$980',
            adults: 2,
            routeDates: isZh() ? '2027年3月10–14日 · 5 天' : 'Mar 10–14, 2027 · 5 days',
            ignoreActiveRedirect: true
          });
        } else if (B08_DEMO === 'limit-2') {
          openQuoteDrawer('', {
            guardBanner: {
              err: false,
              msg: 'You already have 2 active requests for this trip. Close one to contact another supplier',
              ctaLabel: 'View active requests',
              ctaHref: 'bookings.html#tab=quotes'
            }
          });
        } else if (B08_DEMO === 'limit-5') {
          openQuoteDrawer('', {
            guardBanner: {
              err: true,
              msg: 'Daily request limit reached (5 per 24h). Try again after 18:00 tomorrow'
            }
          });
        } else if (B08_DEMO === 'guest-conflict') {
          openQuoteDrawer('shanjv', {
            locked: true,
            note: 'Quiet courtyard room near the lake and pickup from Wuyuan station.',
            file: { name: 'Team_Brief.pdf', size: '420 KB', err: false, timeout: false },
            showNote: true
          });
          showGuestConflictBanner();
        } else if (B08_DEMO === 'sync-dirty') {
          syncBottomBar();
        } else if (B08_DEMO === 'send-timeout') {
          openQuoteDrawer('', {
            note: 'Prefer quiet rooms on higher floors and morning tea tasting.',
            file: { name: 'Preferences.pdf', size: '340 KB', err: false, timeout: true },
            showNote: true
          });
          STATE.err = 'Request timed out—your input is saved. Try again';
          renderDrawer();
        }
      }, 280);
    }
  }

  // Esc 仅在没有高层级弹窗或 B07 档案抽屉时关闭 B08 发单抽屉
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && STATE.open) {
      if ($('.layer') || $('.b07-drawer--top') || $('#b06-drawer-root .b04-drawer')) return;
      closeDrawer();
    }
  });

  window.DVB08QuoteFlow = {
    openQuoteDrawer,
    openBriefDrawer,
    openRouteDrawer,
    closeDrawer,
    syncBottomBar,
    getActiveQuotesForTrip,
    findActiveQuoteWithSupplier
  };
})();
