/* B06（v2.0.2 六类纯独立直订货架、冷启动分层、纯白无卡片六类预选抽屉、7 态核价与老链接纯展示）
   + B07（v2.0 服务商三层净简卡、企业档案抽屉与全局 1 层返回栈）
   严格单仓增量：复用 base.css & DV.ui.* 官方原子，零加入行程、零分享/收藏、零 7 人一刀切隐藏。 */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const H = new URLSearchParams(location.hash.slice(1));
  const B06 = H.get('b06') || '';
  const B07 = H.get('b07') || '';
  const DEMO = H.get('demo') || '';
  const STAGE = H.get('stage') || '';
  const B03 = H.get('b03') || '';
  const ic = (n, c = 'ic') => DV.ui.ic(String(n).replace(/^i-/, ''), c);
  const esc = DV.ui.esc;
  const toast = (m, o) => { if (window.DVToast) window.DVToast(m, o); };
  const langCode = () => (window.DVLang && DVLang.lang) || document.documentElement.lang || 'en';
  const isZh = () => /^zh(?:-cn)?$/i.test(langCode());
  const isEn = () => !isZh();
  const isFallbackEn = () => ['zh-Hant', 'ja', 'fr'].includes(langCode());
  const txt = (zh, en) => (isZh() ? zh : en);
  const FX = 7.2;

  const curCode = () => {
    if (window.DVB03 && typeof DVB03.getCurrency === 'function') return DVB03.getCurrency() === 'CNY' ? 'CNY' : 'USD';
    if (window.DVStore && typeof DVStore.getCurrency === 'function') return DVStore.getCurrency() === 'CNY' ? 'CNY' : 'USD';
    const c = localStorage.getItem('dvgo_currency') || localStorage.getItem('dvgo-cur') || 'USD';
    return c === 'CNY' ? 'CNY' : 'USD';
  };

  // B09 统一跨币种换算：先单价四舍五入取整展示、跨币种加「约」字；实付核平按原币种最小货币单位
  function unitInDisplay(origUnit, origCur) {
    const disp = curCode();
    if (disp === origCur) return { val: origUnit, cross: false, disp };
    const converted = disp === 'CNY' ? Math.round(origUnit * FX) : Math.round(origUnit / FX);
    return { val: Math.max(1, converted), cross: true, disp };
  }
  function fmtRaw(val, code) {
    const str = Number.isInteger(val) ? val.toLocaleString('en-US') : val.toFixed(2);
    return code === 'CNY' ? `CNY ${str}` : `US$${str}`;
  }
  function fmtExactOrig(val, code) {
    const str = Number(val).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return code === 'CNY' ? `CNY ${str}` : `US$${str}`;
  }
  function fmtCardPrice(origUnit, origCur, tier = 'card', suf = '') {
    const { val, cross, disp } = unitInDisplay(origUnit, origCur);
    const pre = cross ? txt('约 ', 'Approx. ') : '';
    const raw = pre + fmtRaw(val, disp) + suf;
    return `<span class="b06-pnum b06-pnum--${tier}">${DV.ui.price(raw, { tier })}</span>`;
  }
  function fmtCardPriceStacked(origUnit, origCur, tier = 'card', suf = '') {
    const { val, cross, disp } = unitInDisplay(origUnit, origCur);
    const pre = cross ? txt('约 ', 'Approx. ') : '';
    const numHtml = `<span class="b06-pnum b06-pnum--${tier}">${DV.ui.price(pre + fmtRaw(val, disp), { tier })}</span>`;
    const unit = String(suf || '').trim();
    return unit ? `${numHtml}<span class="b06-punit">${esc(unit)}</span>` : numHtml;
  }
  function fmtTotalDisplay(origTotal, origCur, tier = 'bar') {
    const disp = curCode();
    if (disp === origCur) {
      return {
        html: `<span class="b06-pnum b06-pnum--${tier}">${DV.ui.price(fmtRaw(origTotal, disp), { tier })}</span>`,
        plain: fmtRaw(origTotal, disp),
        cross: false,
        origExact: fmtExactOrig(origTotal, origCur),
      };
    }
    const conv = disp === 'CNY' ? Math.round(origTotal * FX) : Math.round(origTotal / FX);
    const pre = txt('约 ', 'Approx. ');
    const raw = pre + fmtRaw(Math.max(1, conv), disp);
    return {
      html: `<span class="b06-pnum b06-pnum--${tier}">${DV.ui.price(raw, { tier })}</span>`,
      plain: raw,
      cross: true,
      origExact: fmtExactOrig(origTotal, origCur),
    };
  }

  /* ───────── 1. DVGO 在架商品数据（纯 DVGO 后台字段，售价均 > 0，无 24 节气与假评分） ───────── */
  const ROUTES = [
    {
      id: 'wuyuan-3d', tier: 1, days: 3, nights: 2, origCur: 'USD', hasValidDep: true,
      img: 'img/huangling.jpg', supId: 'shanjv',
      eyebrowZh: '3 天 2 晚 · 婺源', eyebrowEn: '3 days · 2 nights · Wuyuan',
      badgeZh: '精准匹配', badgeEn: 'Best match', badgeCls: 'tag--upd',
      titleZh: '婺源徽州古村与梯田 3 日慢游', titleEn: 'Wuyuan Villages & Terraces 3-Day Route',
      specsZh: '私家团 · 英语导游 · 含缆车与茶艺 · 多班期可订', specsEn: 'Private tour · English guide · Cable car & tea',
      price: 298, childPrice: 198, singleSupPrice: 95,
      plans: [
        { id: 'std', zh: '精品民宿版', en: 'Courtyard stay', delta: 0 },
        { id: 'up', zh: '四星观景版', en: '4-star valley view', delta: 80 },
      ],
      deps: [
        { dateZh: '12月9日 (周三)', dateEn: 'Wed, Dec 9', iso: '2026-12-09', full: false, seats: 8 },
        { dateZh: '12月16日 (周三)', dateEn: 'Wed, Dec 16', iso: '2026-12-16', full: false, seats: 6 },
        { dateZh: '12月23日 (周三)', dateEn: 'Wed, Dec 23', iso: '2026-12-23', full: true, seats: 0 },
      ],
      addons: [
        { id: 'ins', zh: '景区交通与保险', en: 'Scenic shuttle & insurance', price: 18, mandatory: true },
        { id: 'pick', zh: '婺源高铁站接送', en: 'Wuyuan HSR station transfers', price: 36, mandatory: false },
      ],
      subZh: '婺源山居旅行', subEn: 'Wuyuan Hillside Travel',
    },
    {
      id: 'huizhou-jdz', tier: 1, days: 6, nights: 5, origCur: 'USD', hasValidDep: true,
      img: 'img/hero.jpg', supId: 'shanjv',
      eyebrowZh: '6 天 5 晚 · 黄山 / 宏村 / 婺源 / 景德镇', eyebrowEn: '6 days · 5 nights · Huizhou & Jingdezhen',
      badgeZh: '6 天 · 可按 3 天询价', badgeEn: '6 days · tailor to 3 days', badgeCls: 'tag--upd b06-tag-muted',
      titleZh: '徽州古村与景德镇 6 日私家线', titleEn: 'Huizhou Villages & Jingdezhen 6-Day Route',
      specsZh: '私家团 · 英语导游 · 商务专车 + 高铁 · 班期可订', specsEn: 'Private tour · English guide · Car + HSR',
      price: 960, childPrice: 680, singleSupPrice: 210,
      plans: [
        { id: 'std', zh: '精选四星版', en: '4-star boutique', delta: 0 },
        { id: 'up', zh: '奢享古宅版', en: 'Heritage luxury', delta: 240 },
      ],
      deps: [
        { dateZh: '12月9日 (周三)', dateEn: 'Wed, Dec 9', iso: '2026-12-09', full: false, seats: 12 },
        { dateZh: '12月16日 (周三)', dateEn: 'Wed, Dec 16', iso: '2026-12-16', full: false, seats: 10 },
        { dateZh: '12月23日 (周三)', dateEn: 'Wed, Dec 23', iso: '2026-12-23', full: true, seats: 0 },
      ],
      addons: [
        { id: 'ins', zh: '高铁二等座代订与保险', en: 'HSR booking & travel insurance', price: 24, mandatory: true },
        { id: 'tea', zh: '徽州非遗制茶私享课', en: 'Private Huizhou tea workshop', price: 55, mandatory: false },
      ],
      subZh: '婺源山居旅行', subEn: 'Wuyuan Hillside Travel',
    },
    {
      id: 'gandongbei-5d', tier: 1, days: 5, nights: 4, origCur: 'USD', hasValidDep: false,
      img: 'img/pool-hongcun-buildings.jpg', supId: 'nanyue',
      eyebrowZh: '5 天 4 晚 · 婺源 / 景德镇 / 瑶里', eyebrowEn: '5 days · 4 nights · Wuyuan / Jingdezhen / Yaoli',
      badgeZh: '5 天 · 可按 3 天询价', badgeEn: '5 days · tailor to 3 days', badgeCls: 'tag--upd b06-tag-muted',
      titleZh: '赣东北古村与景德镇窑口 5 日线', titleEn: 'Northeast Jiangxi Villages & Kilns 5-Day Loop',
      specsZh: '私家定制 · 英语 / 法语 · 按出发日核价', specsEn: 'Custom private · EN / FR · Quoted by date',
      price: 520, childPrice: 0, singleSupPrice: 0,
      plans: [], deps: [], addons: [],
      subZh: '瓷都商旅定制社', subEn: 'Jingdezhen Craft & Custom Travel',
    },
    {
      id: 'shangrao-5d', tier: 2, days: 5, nights: 4, origCur: 'USD', hasValidDep: true,
      img: 'img/pool-terrace-gold.jpg', supId: 'shanjv',
      eyebrowZh: '5 天 4 晚 · 上饶 / 三清山 / 婺源', eyebrowEn: '5 days · 4 nights · Shangrao / Sanqingshan / Wuyuan',
      badgeZh: '上饶周边参考 · 5 天', badgeEn: 'Near Shangrao · 5 days', badgeCls: 'tag--upd b06-tag-muted',
      titleZh: '上饶三清山云海与婺源古村 5 日线', titleEn: 'Shangrao Sanqingshan & Wuyuan 5-Day Route',
      specsZh: '私家团 · 含索道与英语导游 · 多班期', specsEn: 'Private tour · Cableway & English guide',
      price: 680, childPrice: 460, singleSupPrice: 150,
      plans: [{ id: 'std', zh: '标准四星版', en: '4-star standard', delta: 0 }],
      deps: [
        { dateZh: '12月12日 (周六)', dateEn: 'Sat, Dec 12', iso: '2026-12-12', full: false, seats: 8 },
        { dateZh: '12月19日 (周六)', dateEn: 'Sat, Dec 19', iso: '2026-12-19', full: false, seats: 8 },
      ],
      addons: [],
      subZh: '婺源山居旅行', subEn: 'Wuyuan Hillside Travel',
    },
    {
      id: 'jiangxi-6d', tier: 3, days: 6, nights: 5, origCur: 'USD', hasValidDep: false,
      img: 'img/pool-brick-roofs.jpg', supId: 'nanyue',
      eyebrowZh: '6 天 5 晚 · 庐山 / 景德镇 / 婺源', eyebrowEn: '6 days · 5 nights · Lushan / Jingdezhen / Wuyuan',
      badgeZh: '江西周边参考 · 6 天', badgeEn: 'Near Jiangxi · 6 days', badgeCls: 'tag--upd b06-tag-muted',
      titleZh: '江西庐山与景德镇人文 6 日深度线', titleEn: 'Jiangxi Lushan & Porcelain 6-Day Heritage',
      specsZh: '定制包团 · 1–20 人 · 一团一议', specsEn: 'Private group · 1–20 guests · Quoted on request',
      price: null, childPrice: 0, singleSupPrice: 0,
      plans: [], deps: [], addons: [],
      subZh: '瓷都商旅定制社', subEn: 'Jingdezhen Craft & Custom Travel',
    },
  ];

  // 五类单品（含真实容量 maxPax、原结算币种、撞期、上级市上浮、语言不匹配、必选+可选附加服务）
  const SINGLES = [
    {
      id: 'lakeside', cat: 'hotel', catZh: '酒店', catEn: 'Hotel',
      cityKey: 'wuyuan', cityZh: '婺源', cityEn: 'Wuyuan', overnight: true,
      img: 'img/pool-pond-house.jpg', supId: 'shanjv', origCur: 'CNY', unitPrice: 620,
      sufZh: ' / 间·晚', sufEn: ' / room·night',
      titleZh: '湖畔庭院酒店', titleEn: 'Lakeside Courtyard Hotel',
      metaZh: '四星 · 含双早 · 可住 2 人 · 英语 / 中文', metaEn: '4-star · Breakfast · Sleeps 2 · EN / ZH',
      leadDays: 1, unavail: false,
      checkIn: '14:00', checkOut: '12:00',
      addressZh: '婺源古城东街 18 号', addressEn: '18 East Old Street, Wuyuan',
      facilitiesZh: '免费 Wi-Fi · 餐厅 · 行李寄存', facilitiesEn: 'Free Wi-Fi · Restaurant · Bag storage',
      specs: [
        { id: 'courtyard', zh: '庭院大床房', en: 'Courtyard King', subZh: '大床 · 可住 2 人 · 含早', subEn: 'King · Sleeps 2 · Breakfast', maxGuests: 2, price: 620, img: 'img/pool-room-bath.jpg' },
        { id: 'lake', zh: '临湖景观大床房', en: 'Lake-View King', subZh: '大床 · 可住 2 人 · 含早', subEn: 'King · Sleeps 2 · Breakfast', maxGuests: 2, price: 750, img: 'img/pool-room-forest.jpg' },
        { id: 'family', zh: '木质家庭双床房', en: 'Timber Family Twin', subZh: '双床 · 可住 4 人 · 不含早', subEn: '2 doubles · Sleeps 4 · Room only', maxGuests: 4, price: 860, img: 'img/pool-room-wood.jpg' },
      ],
      addons: [
        { id: 'clean', zh: '古城环保维护费（必选）', en: 'Old-town conservation fee (required)', price: 30, mandatory: true },
        { id: 'pickup', zh: '婺源高铁站接站', en: 'Wuyuan HSR station pickup', price: 180, mandatory: false },
      ],
    },
    {
      id: 'huangling', cat: 'activity', catZh: '活动', catEn: 'Activity',
      cityKey: 'wuyuan', cityZh: '婺源', cityEn: 'Wuyuan',
      img: 'img/huangling.jpg', supId: 'shanjv', origCur: 'CNY', unitPrice: 145,
      sufZh: ' 起 / 人', sufEn: ' from / person',
      titleZh: '篁岭古村含往返缆车', titleEn: 'Huangling Village & Cable Car',
      metaZh: '景点 · 实名入场 · 含往返缆车', metaEn: 'Attraction · ID entry · Return cable car',
      leadDays: 1, unavail: false, entryType: 'realname',
      venueZh: '婺源篁岭景区游客中心', venueEn: 'Huangling Scenic Visitor Center',
      tickets: [
        { id: 'adult-base', role: 'adult', zh: '成人基础门票', en: 'Adult entry', subZh: '含景区大门票', subEn: 'Village admission', price: 145 },
        { id: 'adult-cable', role: 'adult', zh: '成人门票 + 往返缆车', en: 'Adult + return cable car', subZh: '免 40 分钟爬山', subEn: 'Skips 40-min climb', price: 245 },
        { id: 'child', role: 'child', zh: '儿童票（1.2–1.4 米）', en: 'Child (1.2–1.4 m)', subZh: '含大门票', subEn: 'Village admission', price: 75 },
      ],
      addons: [
        { id: 'audio', zh: '英文语音导览器', en: 'English audio guide', price: 35, mandatory: false },
      ],
    },
    {
      id: 'tea-class', cat: 'activity', catZh: '活动', catEn: 'Activity',
      cityKey: 'wuyuan', cityZh: '婺源', cityEn: 'Wuyuan',
      img: 'img/tea.jpg', supId: 'shanjv', origCur: 'CNY', unitPrice: 210,
      sufZh: ' / 人', sufEn: ' / person',
      titleZh: '婺源古院手工炒茶体验', titleEn: 'Wuyuan Courtyard Tea Roasting',
      metaZh: '体验 · 2 小时 · 英语主理人 · 含徽茶品鉴', metaEn: 'Workshop · 2h · English host · Tea tasting',
      leadDays: 1, unavail: false, entryType: 'eticket',
      venueZh: '婺源古城东街老茶院', venueEn: 'Old Tea Courtyard, Wuyuan Old Street',
      tickets: [
        { id: 'gen', role: 'general', zh: '成人 / 通用体验票', en: 'General workshop ticket', subZh: '含现炒绿茶 50g 带走', subEn: 'Includes 50g hand-roasted tea', price: 210 },
      ],
      addons: [],
    },
    {
      id: 'transfer', cat: 'transfer', catZh: '接送', catEn: 'Transfer',
      cityKey: 'wuyuan', cityZh: '婺源', cityEn: 'Wuyuan',
      img: 'img/pool-village-reflect2.jpg', supId: 'shanjv', origCur: 'USD', unitPrice: 48,
      sufZh: ' / 车·趟', sufEn: ' / vehicle',
      titleZh: '婺源高铁站至古城专车接送', titleEn: 'Wuyuan HSR Station Private Transfer',
      metaZh: '接送机站 · 免费等候 60 分钟 · 中文 / 英语', metaEn: 'Station transfer · 60-min wait · ZH / EN',
      leadDays: 1, unavail: false, svcTypeZh: '接送机站（婺源站）', svcTypeEn: 'Station transfer (Wuyuan HSR)',
      vehicles: [
        { id: 'sedan', zh: '5 座舒适轿车', en: '5-seat Sedan', maxPax: 3, bags: 2, price: 48 },
        { id: 'mpv', zh: '7 座商务车', en: '7-seat MPV', maxPax: 5, bags: 4, price: 68 },
        { id: 'bus15', zh: '15 座商务中巴', en: '15-seat Minibus', maxPax: 12, bags: 10, price: 135 },
      ],
      addons: [{ id: 'sign', zh: '出口举英文名牌迎接', en: 'English name-sign pickup', price: 12, mandatory: false }],
    },
    {
      id: 'charter', cat: 'charter', catZh: '包车', catEn: 'Charter',
      cityKey: 'wuyuan', cityZh: '婺源', cityEn: 'Wuyuan',
      img: 'img/pool-stone-bridge.jpg', supId: 'shanjv', origCur: 'CNY', unitPrice: 850,
      sufZh: ' / 车·天', sufEn: ' / car·day',
      titleZh: '婺源全天专车包车', titleEn: 'Wuyuan Full-Day Car Charter',
      metaZh: '可载 3–5 人 · 4 件行李 · 含 8 小时 / 100 公里', metaEn: 'Up to 5 guests · 4 bags · 8h / 100 km',
      leadDays: 1, unavail: false, svcTypeZh: '全天包车', svcTypeEn: 'Full-day charter',
      overtimeZh: '超时 CNY 80/小时 · 超公里 CNY 5/公里', overtimeEn: 'Overtime CNY 80/h · Extra km CNY 5/km',
      vehicles: [
        { id: 'sedan', zh: '5 座舒适轿车', en: '5-seat Sedan', maxPax: 3, bags: 2, price: 680 },
        { id: 'mpv7', zh: '7 座商务车', en: '7-seat MPV', maxPax: 5, bags: 4, price: 850 },
      ],
      addons: [],
    },
    {
      id: 'charter-sr', cat: 'charter', catZh: '包车', catEn: 'Charter',
      cityKey: 'wuyuan', cityZh: '婺源', cityEn: 'Wuyuan',
      upliftFromZh: '上饶', upliftFromEn: 'Shangrao',
      img: 'img/street.jpg', supId: 'shanjv', origCur: 'CNY', unitPrice: 1580,
      sufZh: ' / 车·天', sufEn: ' / car·day',
      titleZh: '上饶发车 15 座中巴全天包车', titleEn: '15-Seat Minibus Full-Day Charter',
      metaZh: '可载 12 人 · 10 件行李 · 含 8 小时 / 120 公里', metaEn: 'Up to 12 guests · 10 bags · 8h / 120 km',
      leadDays: 3, unavail: false, svcTypeZh: '全天包车（跨城发车）', svcTypeEn: 'Full-day charter (intercity)',
      overtimeZh: '超时 CNY 120/小时 · 超公里 CNY 7/公里', overtimeEn: 'Overtime CNY 120/h · Extra km CNY 7/km',
      vehicles: [
        { id: 'bus15', zh: '15 座商务中巴', en: '15-seat Minibus', maxPax: 12, bags: 10, price: 1580 },
        { id: 'bus22', zh: '22 座考斯特', en: '22-seat Coaster', maxPax: 18, bags: 16, price: 2150 },
      ],
      addons: [],
    },
    {
      id: 'guide', cat: 'guide', catZh: '导游', catEn: 'Guide',
      cityKey: 'wuyuan', cityZh: '婺源', cityEn: 'Wuyuan',
      img: 'img/pool-terrace-person.jpg', supId: 'shanjv', origCur: 'CNY', unitPrice: 600,
      sufZh: ' 起 / 半天', sufEn: ' from / half day',
      titleZh: '徽州古村专职英语导游', titleEn: 'Huizhou Licensed English Guide',
      metaZh: '英语 / 中文 · 最多带团 10 人 · 可跨城', metaEn: 'EN / ZH · Up to 10 guests · Intercity',
      leadDays: 1, unavail: false, maxPax: 10,
      domainZh: '文化历史 · 美食购物', domainEn: 'History & culture · Food',
      scopeZh: '可跨城服务', scopeEn: 'Intercity available',
      durations: [
        { id: 'half', zh: '半天（4 小时）', en: 'Half day (4h)', isHalf: true, price: 600 },
        { id: 'full', zh: '全天（8 小时）', en: 'Full day (8h)', isHalf: false, price: 1050 },
      ],
      addons: [],
    },
    {
      id: 'guide-zh', cat: 'guide', catZh: '导游', catEn: 'Guide',
      cityKey: 'wuyuan', cityZh: '婺源', cityEn: 'Wuyuan',
      img: 'img/pool-doorway-tree.jpg', supId: 'shanjv', origCur: 'CNY', unitPrice: 420,
      sufZh: ' 起 / 半天', sufEn: ' from / half day',
      titleZh: '婺源本地中文文化导游', titleEn: 'Wuyuan Local Cultural Guide',
      metaZh: '中文 · 最多带团 6 人 · 市内服务', metaEn: 'Chinese · Up to 6 guests · Local',
      langTagZh: '仅提供中文', langTagEn: 'Chinese only',
      leadDays: 1, unavail: false, maxPax: 6,
      domainZh: '文化历史 · 自然户外', domainEn: 'History · Nature walks',
      scopeZh: '仅限市内', scopeEn: 'City area only',
      durations: [
        { id: 'half', zh: '半天（4 小时）', en: 'Half day (4h)', isHalf: true, price: 420 },
        { id: 'full', zh: '全天（8 小时）', en: 'Full day (8h)', isHalf: false, price: 760 },
      ],
      addons: [],
    },
    {
      id: 'oldstreet', cat: 'hotel', catZh: '酒店', catEn: 'Hotel',
      cityKey: 'wuyuan', cityZh: '婺源', cityEn: 'Wuyuan', overnight: true,
      img: 'img/door.jpg', supId: 'shanjv', origCur: 'CNY', unitPrice: 520,
      sufZh: ' / 间·晚', sufEn: ' / room·night',
      titleZh: '老街木韵庭院民宿', titleEn: 'Old Street Courtyard Inn',
      metaZh: '精品民宿 · 含早 · 可住 2 人 · 英语 / 中文', metaEn: 'Boutique inn · Breakfast · Sleeps 2 · EN / ZH',
      leadDays: 1, unavail: true, // 默认演示撞期外露态
      checkIn: '14:00', checkOut: '12:00',
      addressZh: '婺源老街东门 9 号', addressEn: '9 East Gate, Wuyuan Old Street',
      facilitiesZh: '免费 Wi-Fi · 茶室', facilitiesEn: 'Free Wi-Fi · Tea room',
      specs: [
        { id: 'street', zh: '老街雅致大床房', en: 'Old-Street Queen', subZh: '大床 · 可住 2 人 · 含早', subEn: 'Queen · Sleeps 2 · Breakfast', maxGuests: 2, price: 520, img: 'img/pool-room-striped.jpg' },
        { id: 'quiet', zh: '静谧庭院大床房', en: 'Quiet Courtyard King', subZh: '大床 · 可住 2 人 · 含早', subEn: 'King · Sleeps 2 · Breakfast', maxGuests: 2, price: 610, img: 'img/pool-room-wood.jpg' },
      ],
      addons: [],
    },
    // 多城模式（#b06=multicity）下的景德镇供给（单城婺源时不出现，演示翻译 0 货缺口卡）
    {
      id: 'kiln-museum', cat: 'activity', catZh: '活动', catEn: 'Activity',
      cityKey: 'jingdezhen', cityZh: '景德镇', cityEn: 'Jingdezhen', multiCityOnly: true,
      img: 'img/pool-brick-roofs.jpg', supId: 'nanyue', origCur: 'CNY', unitPrice: 180,
      sufZh: ' 起 / 人', sufEn: ' from / person',
      titleZh: '御窑博物馆门票 + 拉坯体验', titleEn: 'Imperial Kiln Museum & Pottery',
      metaZh: '景点 · 电子票入场 · 含专业讲解', metaEn: 'Attraction · E-ticket · Guided visit',
      leadDays: 1, unavail: false, entryType: 'eticket',
      venueZh: '景德镇珠山区御窑景区', venueEn: 'Imperial Kiln Park, Jingdezhen',
      tickets: [
        { id: 'gen', role: 'general', zh: '通用门票 + 拉坯体验', en: 'General entry + wheel class', subZh: '成人与儿童通用', subEn: 'All ages', price: 180 },
      ],
      addons: [],
    },
    {
      id: 'interpreter', cat: 'interpreter', catZh: '翻译', catEn: 'Interpreter',
      cityKey: 'jingdezhen', cityZh: '景德镇', cityEn: 'Jingdezhen', multiCityOnly: true,
      img: 'img/pool-tea-bowls.jpg', supId: 'nanyue', origCur: 'CNY', unitPrice: 1150,
      sufZh: ' / 天', sufEn: ' / day',
      titleZh: '景德镇窑口与展厅商务口译', titleEn: 'Jingdezhen Studio & Trade Interpreter',
      metaZh: '中—英 · 商务口译 · 可签保密协议', metaEn: 'ZH–EN · Business · NDA available',
      leadDays: 2, unavail: false,
      formZh: '商务口译', formEn: 'Business interpreting',
      industriesZh: '陶瓷文创 · 消费品采购', industriesEn: 'Ceramics · Trade sourcing',
      nda: true, qualZh: 'CATTI 二级笔译/口译，5 年外贸陪同经验', qualEn: 'CATTI Level 2 · 5 years trade interpreting',
      durations: [
        { id: 'half', zh: '半天（4 小时 · 中英）', en: 'Half day (4h · ZH–EN)', isHalf: true, price: 680 },
        { id: 'full', zh: '全天（8 小时 · 中英）', en: 'Full day (8h · ZH–EN)', isHalf: false, price: 1150 },
      ],
      addons: [],
    },
  ];

  const SUPPLIERS = [
    {
      id: 'shanjv', avatar: 'img/pool-pond-house.jpg',
      nameZh: '婺源山居旅行', nameEn: 'Wuyuan Hillside Travel',
      roleZh: '驻地 婺源 · 地接社 · 可按行程定制', roleEn: 'Based in Wuyuan · Local DMC · Tailorable',
      tzZh: '北京时间 (UTC+8) · 站内中英互译', tzEn: 'Beijing Time (UTC+8) · In-app EN/ZH translation',
      descZh: '专注徽州古村慢游与外宾小团接待，自有车队与签约导游。', descEn: 'Focused on slow Huizhou village tours and international groups with local drivers and guides.',
      selfZh: ['婺源', '景德镇', '黄山', '宏村'], selfEn: ['Wuyuan', 'Jingdezhen', 'Huangshan', 'Hongcun'],
      partnerZh: ['杭州', '上海'], partnerEn: ['Hangzhou', 'Shanghai'],
      fitsZh: [{ ok: true, t: '自营 婺源 · 景德镇 · 黄山' }, { ok: true, t: '英语 / 中文导游' }, { ok: true, t: '1–12 人私家团' }],
      fitsEn: [{ ok: true, t: 'Direct in Wuyuan · Jingdezhen · Huangshan' }, { ok: true, t: 'English / Chinese guides' }, { ok: true, t: '1–12 guests private' }],
      bizZh: '定制私家团 · 跟团游（散客 / 家庭 / 企业）', bizEn: 'Private custom & guided tours (FIT / family / corporate)',
      paxZh: '1–12 人 · 最短提前 3 天预订', paxEn: '1–12 guests · Min 3 days ahead',
      langsZh: '英语 · 中文 · 日语', langsEn: 'English · Chinese · Japanese',
      typesZh: '线路 · 酒店 · 活动 · 用车 · 导游', typesEn: 'Routes · Hotels · Activities · Cars · Guides',
      customZh: '支持按行程全定制或在标准线路上微调', customEn: 'Full custom itinerary or tailor standard routes',
      promiseZh: '站内中英互译 · 特殊饮食与需求可在询价中沟通', promiseEn: 'In-app EN/ZH translation · Special notes via quote chat',
      services: [
        { type: 'route', id: 'wuyuan-3d', nameZh: '婺源徽州古村与梯田 3 日慢游', nameEn: 'Wuyuan Villages & Terraces 3-Day Route', subZh: '整程线路 · 3 天 2 晚 · 含班期', subEn: 'Whole-trip route · 3d 2n · Fixed dates', origCur: 'USD', price: 298, sufZh: ' 起 / 人', sufEn: ' / person', img: 'img/huangling.jpg' },
        { type: 'single', id: 'lakeside', nameZh: '湖畔庭院酒店', nameEn: 'Lakeside Courtyard Hotel', subZh: '四星 · 含早 · 英语 / 中文', subEn: '4-star · Breakfast · EN / ZH', origCur: 'CNY', price: 620, sufZh: ' / 间·晚', sufEn: ' / room·night', img: 'img/pool-pond-house.jpg' },
        { type: 'single', id: 'huangling', nameZh: '篁岭古村含往返缆车', nameEn: 'Huangling Village & Cable Car', subZh: '景点 · 实名入场 · 含缆车', subEn: 'Attraction · ID entry · Cable car', origCur: 'CNY', price: 145, sufZh: ' 起 / 人', sufEn: ' / person', img: 'img/huangling.jpg' },
      ],
    },
    {
      id: 'nanyue', avatar: 'img/pool-tea-bowls.jpg',
      nameZh: '瓷都商旅定制社', nameEn: 'Jingdezhen Craft & Custom Travel',
      roleZh: '驻地 景德镇 · 旅行社 · 商务与全定制', roleEn: 'Based in Jingdezhen · Travel agency · Business & custom',
      tzZh: '北京时间 (UTC+8) · 站内中英互译', tzEn: 'Beijing Time (UTC+8) · In-app EN/ZH translation',
      descZh: '承接景德镇窑口考察、陶瓷采购团与外宾多语定制方案。', descEn: 'Specializes in kiln visits, ceramic sourcing trips and multilingual custom plans.',
      selfZh: ['景德镇', '瑶里', '婺源', '九江'], selfEn: ['Jingdezhen', 'Yaoli', 'Wuyuan', 'Jiujiang'],
      partnerZh: ['南昌', '黄山'], partnerEn: ['Nanchang', 'Huangshan'],
      fitsZh: [{ ok: true, t: '自营 景德镇 · 瑶里 · 婺源' }, { ok: true, t: '英语 / 法语 / 日语' }, { ok: true, t: '1–30 人 · 接企业与同业团' }],
      fitsEn: [{ ok: true, t: 'Direct in Jingdezhen · Yaoli · Wuyuan' }, { ok: true, t: 'EN / FR / JA' }, { ok: true, t: '1–30 guests · Corporate & trade' }],
      bizZh: '定制私家团 · 商务考察（散客 / 企业 / 同业）', bizEn: 'Custom private & business delegations',
      paxZh: '1–30 人 · 最短提前 5 天预订', paxEn: '1–30 guests · Min 5 days ahead',
      langsZh: '英语 · 法语 · 日语 · 中文', langsEn: 'English · French · Japanese · Chinese',
      typesZh: '线路 · 酒店 · 用车 · 翻译 · 导游 · 活动', typesEn: 'Routes · Hotels · Cars · Interpreters · Guides · Activities',
      customZh: '支持按采购与考察日程全定制报价', customEn: 'Full custom quote by schedule',
      promiseZh: '站内中英互译 · 出具正式明细报价单', promiseEn: 'In-app EN/ZH translation · Itemized formal quotes',
      services: [
        { type: 'route', id: 'gandongbei-5d', nameZh: '赣东北古村与景德镇窑口 5 日线', nameEn: 'Northeast Jiangxi Villages & Kilns 5-Day Loop', subZh: '整程线路 · 5 天 4 晚 · 定向询价', subEn: 'Whole-trip route · 5d 4n · Quote on request', origCur: 'USD', price: 520, sufZh: ' 起 / 人', sufEn: ' / person', img: 'img/pool-hongcun-buildings.jpg' },
      ],
    },
    {
      id: 'wannan', avatar: 'img/pool-stone-bridge.jpg',
      nameZh: '皖南人文旅行', nameEn: 'South Anhui Heritage Travel',
      roleZh: '驻地 黄山 · 地接社 · 合作覆盖婺源', roleEn: 'Based in Huangshan · Local DMC · Partner coverage in Wuyuan',
      tzZh: '北京时间 (UTC+8) · 站内中英互译', tzEn: 'Beijing Time (UTC+8) · In-app EN/ZH translation',
      descZh: '主打黄山与宏村徽派人文路线，婺源段由本地伙伴协同承接。', descEn: 'Huizhou heritage routes around Huangshan & Hongcun, partnering locally in Wuyuan.',
      selfZh: ['黄山', '宏村'], selfEn: ['Huangshan', 'Hongcun'],
      partnerZh: ['婺源'], partnerEn: ['Wuyuan'],
      fitsZh: [{ ok: true, t: '自营 黄山 · 宏村' }, { ok: true, t: '2–16 人' }, { ok: false, t: '英语导游需确认' }],
      fitsEn: [{ ok: true, t: 'Direct in Huangshan · Hongcun' }, { ok: true, t: '2–16 guests' }, { ok: false, t: 'English guide to confirm' }],
      bizZh: '跟团游 · 定制私家团（散客 / 家庭）', bizEn: 'Guided & private tours (FIT / family)',
      paxZh: '2–16 人 · 最短提前 7 天预订', paxEn: '2–16 guests · Min 7 days ahead',
      langsZh: '中文（英语导游需确认）', langsEn: 'Chinese (English guide to confirm)',
      typesZh: '酒店 · 用车 · 导游 · 活动', typesEn: 'Hotels · Cars · Guides · Activities',
      customZh: '可在标准线路上调整', customEn: 'Adjustable on standard routes',
      promiseZh: '站内中英互译沟通', promiseEn: 'In-app EN/ZH translation',
      services: [],
    },
  ];

  const ROUTE_CHAPTERS = [
    {
      num: 1, cityZh: '宏村 · 徽州古村', cityEn: 'Hongcun · Huizhou Villages', shortZh: '宏村', shortEn: 'Hongcun',
      nightsZh: 'Day 1–2 · 2 晚', nightsEn: 'Day 1–2 · 2 nights',
      introZh: '水墨马头墙与月沼古村，两晚连住不换房。', introEn: 'Whitewashed gables and Moon Pond. Two nights in one stay.',
      legBefore: { icon: 'car', routeZh: '黄山北站 → 宏村', routeEn: 'Huangshan North → Hongcun', metaZh: '专车接站直达古村', metaEn: 'Private station transfer', durZh: '约 1 小时', durEn: '~1h' },
      bento: ['img/pool-hongcun-buildings.jpg', 'img/pool-stone-bridge.jpg', 'img/pool-tea-houses.jpg'],
      stay: { img: 'img/pool-room-wood.jpg', eyeZh: '住宿 · 2 晚 · 四星精选', eyeEn: 'Stay · 2 nights · 4-star', nameZh: '宏村月沼四星精品酒店或同级', nameEn: 'Hongcun Moon Pond Boutique or similar', metaZh: '含每日双早', metaEn: 'Daily breakfast included' },
      days: [
        { day: 1, tagZh: '宏村', tagEn: 'Hongcun', labelZh: 'Day 1 · 抵达与宏村慢步', labelEn: 'Day 1 · Arrival & Hongcun', mealZh: '含晚餐', mealEn: 'Dinner incl.', stops: [{ icon: 'gate', img: 'img/pool-hongcun-buildings.jpg', nameZh: '南湖与月沼古村导览', nameEn: 'South Lake & Moon Pond Walk', tagZh: '英语导游 · 约 2 小时', tagEn: 'English guide · ~2h', descZh: '探访古水系与明清木雕老宅，全程无购物停留。', descEn: 'Walk historic canals and timber halls with zero shopping stops.' }] },
        { day: 2, tagZh: '呈坎', tagEn: 'Chengkan', labelZh: 'Day 2 · 呈坎与西递', labelEn: 'Day 2 · Chengkan & Xidi', mealZh: '含早午餐', mealEn: 'Breakfast & lunch', stops: [{ icon: 'tea', img: 'img/pool-tea-houses.jpg', nameZh: '呈坎古村与老宅茶歇', nameEn: 'Chengkan Lanes & Tea Break', tagZh: '含首道门票 · 约 3 小时', tagEn: 'Entry incl. · ~3h', descZh: '专车错峰游览古牌坊群，午后老宅品徽茶。', descEn: 'Private car to historic archways followed by local tea.' }] },
      ],
    },
    {
      num: 2, cityZh: '婺源 · 篁岭古村', cityEn: 'Wuyuan · Huangling Village', shortZh: '婺源', shortEn: 'Wuyuan',
      nightsZh: 'Day 3–4 · 2 晚', nightsEn: 'Day 3–4 · 2 nights',
      introZh: '缆车上悬崖晒秋古村，清晨走廊桥体验制茶。', introEn: 'Cable car to cliffside terraces, morning bridge walk and tea craft.',
      legBefore: { icon: 'car', routeZh: '宏村 → 婺源篁岭', routeEn: 'Hongcun → Huangling', metaZh: '私家商务车直达 · 含往返缆车', metaEn: 'Private MPV · Return cable car incl.', durZh: '约 1.5 小时', durEn: '~1.5h' },
      bento: ['img/huangling.jpg', 'img/pool-terrace-gold.jpg', 'img/pool-village-reflect2.jpg'],
      stay: { img: 'img/pool-pond-house.jpg', eyeZh: '住宿 · 2 晚 · 四星庭院', eyeEn: 'Stay · 2 nights · 4-star courtyard', nameZh: '婺源湖畔庭院酒店或同级', nameEn: 'Lakeside Courtyard Hotel or similar', metaZh: '含每日双早 · 近老街', metaEn: 'Daily breakfast · Near old street' },
      days: [
        { day: 3, tagZh: '篁岭', tagEn: 'Huangling', labelZh: 'Day 3 · 篁岭悬崖晒秋古村', labelEn: 'Day 3 · Huangling Cliff Village', mealZh: '含早午餐', mealEn: 'Breakfast & lunch', stops: [{ icon: 'terrace', img: 'img/huangling.jpg', nameZh: '篁岭晒秋与高空梯田栈道', nameEn: 'Huangling Village & Terraces', tagZh: '含往返缆车 · 约 3 小时', tagEn: 'Cable car incl. · ~3h', descZh: '凭护照原件实名入园，英语导游随行。', descEn: 'Passport entry with licensed English guide.' }] },
        { day: 4, tagZh: '石城', tagEn: 'Shicheng', labelZh: 'Day 4 · 石城晨步与制茶', labelEn: 'Day 4 · Shicheng & Tea Craft', mealZh: '含早午餐', mealEn: 'Breakfast & lunch', stops: [{ icon: 'tea', img: 'img/pool-tea-set.jpg', nameZh: '古枫林漫步与手作制茶', nameEn: 'Village Walk & Tea Rolling', tagZh: '含体验课 · 约 2.5 小时', tagEn: 'Workshop incl. · ~2.5h', descZh: '清晨漫步廊桥，午后体验手工炒茶。', descEn: 'Quiet bridge walk and hands-on tea workshop.' }] },
      ],
    },
    {
      num: 3, cityZh: '景德镇 · 千年瓷都', cityEn: 'Jingdezhen · Porcelain Capital', shortZh: '景德镇', shortEn: 'Jingdezhen',
      nightsZh: 'Day 5–6 · 1 晚', nightsEn: 'Day 5–6 · 1 night',
      introZh: '35 分钟高铁直达瓷都，逛御窑遗址与陶瓷市集。', introEn: '35-minute train into the porcelain capital for kiln museums and studios.',
      legBefore: { icon: 'train', routeZh: '婺源站 → 景德镇北站', routeEn: 'Wuyuan → Jingdezhen North', metaZh: '含高铁二等座与两端接送', metaEn: '2nd-class HSR & station transfers', durZh: '35 分钟', durEn: '35 min' },
      bento: ['img/pool-tea-bowls.jpg', 'img/pool-brick-roofs.jpg'],
      stay: { img: 'img/pool-room-bath.jpg', eyeZh: '住宿 · 1 晚 · 四星精品', eyeEn: 'Stay · 1 night · 4-star boutique', nameZh: '景德镇陶溪川精品酒店或同级', nameEn: 'Taoxichuan Boutique Hotel or similar', metaZh: '含次日双早 · 近文创街区', metaEn: 'Breakfast incl. · Near studios' },
      days: [
        { day: 5, tagZh: '御窑', tagEn: 'Kiln', labelZh: 'Day 5 · 御窑博物馆与拉坯', labelEn: 'Day 5 · Kiln Museum & Pottery', mealZh: '含早晚餐', mealEn: 'Breakfast & dinner', stops: [{ icon: 'ticket', img: 'img/pool-tea-bowls.jpg', nameZh: '御窑遗址与拉坯体验', nameEn: 'Imperial Kiln & Wheel Session', tagZh: '实名入场 · 约 3 小时', tagEn: 'ID entry · ~3h', descZh: '含首道门票、讲解与一件拉坯手作体验。', descEn: 'Museum entry, guided tour and wheel-throwing session.' }] },
        { day: 6, tagZh: '返程', tagEn: 'Depart', labelZh: 'Day 6 · 陶溪川与送站', labelEn: 'Day 6 · Taoxichuan & Drop-Off', mealZh: '含早餐', mealEn: 'Breakfast incl.', stops: [{ icon: 'walk', img: 'img/pool-brick-roofs.jpg', nameZh: '陶溪川窑口漫步与专车送站', nameEn: 'Art Studios & Station Drop-Off', tagZh: '自由活动 · 上午', tagEn: 'Free morning', descZh: '自由逛独立窑口，按返程车次专车送站。', descEn: 'Browse independent studios before private station drop-off.' }] },
      ],
    },
  ];

  // 赣东北古村与景德镇窑口 5 日线（5 天 4 晚 · 婺源 2 晚 + 景德镇 1 晚 + 瑶里 1 晚）
  const GANDONGBEI_CHAPTERS = [
    {
      num: 1, cityZh: '婺源 · 古村与梯田', cityEn: 'Wuyuan · Villages & Terraces', shortZh: '婺源', shortEn: 'Wuyuan',
      nightsZh: 'Day 1–2 · 2 晚', nightsEn: 'Day 1–2 · 2 nights',
      introZh: '两晚连住婺源古城，乘缆车上篁岭，清晨错峰走李坑古巷。', introEn: 'Two nights in Wuyuan old town with Huangling cable car and Likeng lanes.',
      legBefore: { icon: 'car', routeZh: '婺源高铁站 → 婺源古城', routeEn: 'Wuyuan HSR → Old Town', metaZh: '专车接站直达客栈', metaEn: 'Private station pickup', durZh: '约 25 分钟', durEn: '~25m' },
      bento: ['img/huangling.jpg', 'img/pool-terrace-gold.jpg', 'img/pool-village-reflect2.jpg'],
      stay: { img: 'img/pool-pond-house.jpg', eyeZh: '住宿 · 2 晚 · 四星庭院', eyeEn: 'Stay · 2 nights · 4-star courtyard', nameZh: '婺源湖畔庭院酒店或同级', nameEn: 'Lakeside Courtyard Hotel or similar', metaZh: '含每日双早 · 近老街', metaEn: 'Daily breakfast · Near old street' },
      days: [
        { day: 1, tagZh: '篁岭', tagEn: 'Huangling', labelZh: 'Day 1 · 抵达与篁岭悬崖古村', labelEn: 'Day 1 · Arrival & Huangling', mealZh: '含晚餐', mealEn: 'Dinner incl.', stops: [{ icon: 'terrace', img: 'img/huangling.jpg', nameZh: '篁岭晒秋与高空栈道', nameEn: 'Huangling Cliff Village', tagZh: '含往返缆车 · 约 3 小时', tagEn: 'Cable car incl. · ~3h', descZh: '凭护照原件实名入园，英语/法语导游随行。', descEn: 'Passport entry with EN/FR guide.' }] },
        { day: 2, tagZh: '李坑', tagEn: 'Likeng', labelZh: 'Day 2 · 李坑水乡与制茶体验', labelEn: 'Day 2 · Likeng & Tea Craft', mealZh: '含早午餐', mealEn: 'Breakfast & lunch', stops: [{ icon: 'tea', img: 'img/pool-tea-set.jpg', nameZh: '古巷漫步与手作炒茶', nameEn: 'Village Walk & Tea Rolling', tagZh: '含体验课 · 约 2.5 小时', tagEn: 'Workshop incl. · ~2.5h', descZh: '错峰漫步溪畔古桥，午后茶农小院制茶。', descEn: 'Quiet riverside walk and local tea workshop.' }] },
      ],
    },
    {
      num: 2, cityZh: '景德镇 · 千年瓷都', cityEn: 'Jingdezhen · Porcelain Capital', shortZh: '景德镇', shortEn: 'Jingdezhen',
      nightsZh: 'Day 3 · 1 晚', nightsEn: 'Day 3 · 1 night',
      introZh: '高铁 35 分钟直达瓷都，深度逛御窑博物馆与陶溪川独立窑口。', introEn: '35-minute train into Jingdezhen for kiln museums and craft studios.',
      legBefore: { icon: 'train', routeZh: '婺源站 → 景德镇北站', routeEn: 'Wuyuan → Jingdezhen North', metaZh: '含高铁二等座与两端接送', metaEn: '2nd-class HSR & transfers', durZh: '35 分钟', durEn: '35 min' },
      bento: ['img/pool-tea-bowls.jpg', 'img/pool-brick-roofs.jpg'],
      stay: { img: 'img/pool-room-bath.jpg', eyeZh: '住宿 · 1 晚 · 四星精品', eyeEn: 'Stay · 1 night · 4-star boutique', nameZh: '景德镇陶溪川精品酒店或同级', nameEn: 'Taoxichuan Boutique Hotel or similar', metaZh: '含次日双早 · 近文创街区', metaEn: 'Breakfast incl. · Near studios' },
      days: [
        { day: 3, tagZh: '御窑', tagEn: 'Kiln', labelZh: 'Day 3 · 御窑遗址与拉坯手作', labelEn: 'Day 3 · Imperial Kiln & Pottery', mealZh: '含早晚餐', mealEn: 'Breakfast & dinner', stops: [{ icon: 'ticket', img: 'img/pool-tea-bowls.jpg', nameZh: '御窑博物馆与独立窑口', nameEn: 'Imperial Kiln & Studios', tagZh: '含门票讲解 · 约 3.5 小时', tagEn: 'Entry & guide · ~3.5h', descZh: '看明清官窑遗存，下午体验拉坯与釉下彩绘。', descEn: 'Explore imperial kiln ruins and try wheel throwing.' }] },
      ],
    },
    {
      num: 3, cityZh: '瑶里 · 古窑山水镇', cityEn: 'Yaoli · Historic Kiln Town', shortZh: '瑶里', shortEn: 'Yaoli',
      nightsZh: 'Day 4–5 · 1 晚', nightsEn: 'Day 4–5 · 1 night',
      introZh: '探访高岭古矿与瑶里溪畔老宅，次日午后专车送回景德镇北站。', introEn: 'Visit historic porcelain clay quarries and quiet Yaoli river town.',
      legBefore: { icon: 'car', routeZh: '景德镇 → 瑶里古镇', routeEn: 'Jingdezhen → Yaoli', metaZh: '私家商务车直达', metaEn: 'Private MPV transfer', durZh: '约 1 小时', durEn: '~1h' },
      bento: ['img/pool-stone-bridge.jpg', 'img/pool-tea-houses.jpg'],
      stay: { img: 'img/pool-room-wood.jpg', eyeZh: '住宿 · 1 晚 · 古镇民宿', eyeEn: 'Stay · 1 night · River inn', nameZh: '瑶里溪畔徽派民宿或同级', nameEn: 'Yaoli Riverside Inn or similar', metaZh: '含每日双早', metaEn: 'Daily breakfast included' },
      days: [
        { day: 4, tagZh: '瑶里', tagEn: 'Yaoli', labelZh: 'Day 4 · 瑶里古镇与绕南古窑', labelEn: 'Day 4 · Yaoli Town & Ancient Kilns', mealZh: '含早午餐', mealEn: 'Breakfast & lunch', stops: [{ icon: 'gate', img: 'img/pool-stone-bridge.jpg', nameZh: '绕南古窑群与徽饶古道', nameEn: 'Raonan Ancient Kilns', tagZh: '私家导览 · 约 3 小时', tagEn: 'Private tour · ~3h', descZh: '走访宋元古窑遗址与水碓作坊，夜宿溪畔古镇。', descEn: 'Walk Song-Yuan kiln sites and stay by the river.' }] },
        { day: 5, tagZh: '返程', tagEn: 'Depart', labelZh: 'Day 5 · 晨游老街与送站', labelEn: 'Day 5 · Morning Walk & Drop-Off', mealZh: '含早餐', mealEn: 'Breakfast incl.', stops: [{ icon: 'walk', img: 'img/pool-tea-houses.jpg', nameZh: '古镇晨茶与景德镇北站送站', nameEn: 'Morning Tea & Station Drop-Off', tagZh: '自由活动 · 专车送站', tagEn: 'Free morning · Drop-off', descZh: '清早逛老街茶馆，按返程高铁车次专车送站。', descEn: 'Relaxed tea morning before private station drop-off.' }] },
      ],
    },
  ];

  function gandongbeiMapConfig(opts = {}) {
    const en = isEn();
    return {
      lang: opts.lang,
      title: en ? 'Northeast Jiangxi & Kilns 5-day map' : '赣东北古村与景德镇窑口 5 日地图',
      subtitle: en ? 'Wuyuan (2N) → Jingdezhen (1N) → Yaoli (1N)' : '婺源 2 晚 → 景德镇 1 晚 → 瑶里 1 晚 · 5 天 4 晚',
      detailZoom: 10.6,
      filters: [
        { id: 'all', label: en ? 'All 5 days' : '全程 5 天' },
        { id: 'c1', label: en ? 'Wuyuan' : '婺源' },
        { id: 'c2', label: en ? 'Jingdezhen' : '景德镇' },
        { id: 'c3', label: en ? 'Yaoli' : '瑶里' },
      ],
      routes: [
        { style: 'soft', group: 'c1', coords: [[29.2484, 117.8614], [29.3321, 118.1264]] },
        { style: 'rail', label: en ? 'HSR 35m' : '高铁 35m', coords: [[29.2392, 117.8781], [29.28, 117.56], [29.2932, 117.2063]] },
        { style: 'car', label: en ? 'Car 1h' : '专车 1h', coords: [[29.2932, 117.2063], [29.42, 117.39], [29.5322, 117.5681]] },
      ],
      points: [
        { id: 'g-c1', kind: 'city', group: 'c1', num: 1, lat: 29.2484, lng: 117.8614, title: en ? 'Wuyuan · 2 nights' : '婺源 · 连住 2 晚', shortLabel: en ? 'Wuyuan · 2N' : '婺源 · 2晚', eyebrow: 'Day 1–2', sub: en ? 'Huangling & Likeng' : '篁岭古村与李坑水乡', img: 'img/huangling.jpg', actionLabel: en ? 'Jump to Day 1' : '定位到 Day 1', chapter: 1, day: 1 },
        { id: 'g-p1', kind: 'poi', group: 'c1', icon: 'terrace', lat: 29.3321, lng: 118.1264, title: en ? 'Huangling Cliff Village' : '篁岭悬崖古村', shortLabel: en ? 'Huangling' : '篁岭', eyebrow: 'Day 1', sub: en ? 'Return cable car incl.' : '含往返缆车', img: 'img/huangling.jpg', actionLabel: en ? 'Jump to Day 1' : '定位到 Day 1', chapter: 1, day: 1 },
        { id: 'g-c2', kind: 'city', group: 'c2', num: 2, lat: 29.2932, lng: 117.2063, title: en ? 'Jingdezhen · 1 night' : '景德镇 · 1 晚', shortLabel: en ? 'Jingdezhen · 1N' : '景德镇 · 1晚', eyebrow: 'Day 3', sub: en ? 'Imperial Kiln & studios' : '御窑博物馆与独立窑口', img: 'img/pool-tea-bowls.jpg', actionLabel: en ? 'Jump to Day 3' : '定位到 Day 3', chapter: 2, day: 3 },
        { id: 'g-c3', kind: 'city', group: 'c3', num: 3, lat: 29.5322, lng: 117.5681, title: en ? 'Yaoli · 1 night' : '瑶里 · 1 晚', shortLabel: en ? 'Yaoli · 1N' : '瑶里 · 1晚', eyebrow: 'Day 4–5', sub: en ? 'Ancient kilns & river town' : '绕南古窑群与溪畔古镇', img: 'img/pool-stone-bridge.jpg', actionLabel: en ? 'Jump to Day 4' : '定位到 Day 4', chapter: 3, day: 4 },
      ],
      onSelect: opts.onSelect,
      onAction: opts.onAction,
    };
  }

  // 江西庐山与景德镇人文 6 日深度线（6 天 5 晚 · 庐山 2 晚 + 景德镇 2 晚 + 婺源 1 晚 · 未填具体价格询价制）
  const JIANGXI6D_CHAPTERS = [
    {
      num: 1, cityZh: '庐山 · 山谷避暑与人文', cityEn: 'Lushan · Mountain & Heritage', shortZh: '庐山', shortEn: 'Lushan',
      nightsZh: 'Day 1–2 · 2 晚', nightsEn: 'Day 1–2 · 2 nights',
      introZh: '九江站专车上山，连住牯岭镇两晚，慢走美庐与含鄱口。', introEn: 'Private transfer from Jiujiang up to Guling Town for two relaxed mountain nights.',
      legBefore: { icon: 'car', routeZh: '九江站 → 庐山牯岭镇', routeEn: 'Jiujiang → Lushan Guling', metaZh: '专车接站直达山顶酒店', metaEn: 'Private mountain transfer', durZh: '约 1 小时', durEn: '~1h' },
      bento: ['img/pool-terrace-gold.jpg', 'img/pool-stone-bridge.jpg'],
      stay: { img: 'img/pool-room-wood.jpg', eyeZh: '住宿 · 2 晚 · 山顶精品酒店', eyeEn: 'Stay · 2 nights · Mountain boutique', nameZh: '庐山牯岭精品酒店或同级', nameEn: 'Lushan Guling Boutique or similar', metaZh: '含每日双早', metaEn: 'Daily breakfast included' },
      days: [
        { day: 1, tagZh: '牯岭', tagEn: 'Guling', labelZh: 'Day 1 · 抵达与牯岭老别墅群', labelEn: 'Day 1 · Arrival & Historic Villas', mealZh: '含晚餐', mealEn: 'Dinner incl.', stops: [{ icon: 'gate', img: 'img/pool-stone-bridge.jpg', nameZh: '美庐与庐山老街导览', nameEn: 'Meilu Villa & Guling Walk', tagZh: '私家导游 · 约 2.5 小时', tagEn: 'Private guide · ~2.5h', descZh: '探访近代山居建筑与民国旧址。', descEn: 'Explore historic mountain villas and quiet lanes.' }] },
        { day: 2, tagZh: '含鄱口', tagEn: 'Hanpokou', labelZh: 'Day 2 · 含鄱口、花径与锦绣谷', labelEn: 'Day 2 · Hanpokou & Flower Path', mealZh: '含早午餐', mealEn: 'Breakfast & lunch', stops: [{ icon: 'walk', img: 'img/pool-terrace-gold.jpg', nameZh: '锦绣谷轻徒步与三叠泉远眺', nameEn: 'Brocade Valley Easy Walk', tagZh: '专车接驳 · 约 3.5 小时', tagEn: 'Private car · ~3.5h', descZh: '错峰观云海峡谷，节奏舒缓。', descEn: 'Scenic ridge walk at an easy pace.' }] },
      ],
    },
    {
      num: 2, cityZh: '景德镇 · 千年瓷都', cityEn: 'Jingdezhen · Porcelain Capital', shortZh: '景德镇', shortEn: 'Jingdezhen',
      nightsZh: 'Day 3–4 · 2 晚', nightsEn: 'Day 3–4 · 2 nights',
      introZh: '两晚住陶溪川旁，深入御窑博物馆、独立手作窑口与三宝瓷谷。', introEn: 'Two nights by Taoxichuan to explore imperial kilns and independent studios.',
      legBefore: { icon: 'car', routeZh: '庐山 → 景德镇', routeEn: 'Lushan → Jingdezhen', metaZh: '私家专车直达酒店', metaEn: 'Private transfer', durZh: '约 2 小时', durEn: '~2h' },
      bento: ['img/pool-tea-bowls.jpg', 'img/pool-brick-roofs.jpg'],
      stay: { img: 'img/pool-room-bath.jpg', eyeZh: '住宿 · 2 晚 · 四星精品', eyeEn: 'Stay · 2 nights · 4-star boutique', nameZh: '景德镇陶溪川精品酒店或同级', nameEn: 'Taoxichuan Boutique Hotel or similar', metaZh: '含每日双早', metaEn: 'Daily breakfast included' },
      days: [
        { day: 3, tagZh: '御窑', tagEn: 'Kiln', labelZh: 'Day 3 · 御窑遗址与拉坯体验', labelEn: 'Day 3 · Imperial Kiln & Pottery', mealZh: '含早晚餐', mealEn: 'Breakfast & dinner', stops: [{ icon: 'ticket', img: 'img/pool-tea-bowls.jpg', nameZh: '御窑博物馆深度导览', nameEn: 'Imperial Kiln Museum Tour', tagZh: '专家讲解 · 约 3 小时', tagEn: 'Specialist guide · ~3h', descZh: '细看明清官窑器物与古窑遗址。', descEn: 'Guided visit through Ming & Qing kiln sites.' }] },
        { day: 4, tagZh: '三宝', tagEn: 'Sanbao', labelZh: 'Day 4 · 三宝瓷谷与主理人工作室', labelEn: 'Day 4 · Sanbao Ceramic Valley', mealZh: '含早午餐', mealEn: 'Breakfast & lunch', stops: [{ icon: 'tea', img: 'img/pool-brick-roofs.jpg', nameZh: '柴窑探访与釉下彩绘', nameEn: 'Wood-Kiln Visit & Painting', tagZh: '预约制 · 约 3 小时', tagEn: 'By appointment · ~3h', descZh: '预约探访独立陶艺家工作室，体验手绘青花。', descEn: 'Private studio visit and blue-and-white painting.' }] },
      ],
    },
    {
      num: 3, cityZh: '婺源 · 徽州古村', cityEn: 'Wuyuan · Ancient Villages', shortZh: '婺源', shortEn: 'Wuyuan',
      nightsZh: 'Day 5–6 · 1 晚', nightsEn: 'Day 5–6 · 1 night',
      introZh: '高铁 35 分钟入婺源，乘缆车上篁岭，次日晨茶后送站返程。', introEn: '35-min HSR to Wuyuan for Huangling terraces, then station drop-off.',
      legBefore: { icon: 'train', routeZh: '景德镇北站 → 婺源站', routeEn: 'Jingdezhen → Wuyuan', metaZh: '高铁二等座与两端接送', metaEn: '2nd-class HSR & transfers', durZh: '35 分钟', durEn: '35 min' },
      bento: ['img/huangling.jpg', 'img/pool-village-reflect2.jpg'],
      stay: { img: 'img/pool-pond-house.jpg', eyeZh: '住宿 · 1 晚 · 庭院酒店', eyeEn: 'Stay · 1 night · Courtyard stay', nameZh: '婺源湖畔庭院酒店或同级', nameEn: 'Lakeside Courtyard Hotel or similar', metaZh: '含次日双早', metaEn: 'Breakfast included' },
      days: [
        { day: 5, tagZh: '篁岭', tagEn: 'Huangling', labelZh: 'Day 5 · 篁岭悬崖古村', labelEn: 'Day 5 · Huangling Cliff Village', mealZh: '含早午餐', mealEn: 'Breakfast & lunch', stops: [{ icon: 'terrace', img: 'img/huangling.jpg', nameZh: '篁岭晒秋古村与梯田', nameEn: 'Huangling Village & Terraces', tagZh: '含往返缆车 · 约 3 小时', tagEn: 'Cable car incl. · ~3h', descZh: '乘缆车俯瞰徽派阶梯古村。', descEn: 'Cable car ride over hillside village terraces.' }] },
        { day: 6, tagZh: '返程', tagEn: 'Depart', labelZh: 'Day 6 · 古城晨茶与送站', labelEn: 'Day 6 · Morning Tea & Drop-Off', mealZh: '含早餐', mealEn: 'Breakfast incl.', stops: [{ icon: 'walk', img: 'img/pool-tea-set.jpg', nameZh: '婺源早茶与高铁站送站', nameEn: 'Morning Tea & Station Drop-Off', tagZh: '专车送站', tagEn: 'Private drop-off', descZh: '按返程车次从酒店专车送往婺源高铁站。', descEn: 'Private transfer to Wuyuan HSR station.' }] },
      ],
    },
  ];

  function jiangxiMapConfig(opts = {}) {
    const en = isEn();
    return {
      lang: opts.lang,
      title: en ? 'Lushan, Jingdezhen & Wuyuan 6-day map' : '庐山、景德镇与婺源 6 日地图',
      subtitle: en ? 'Lushan (2N) → Jingdezhen (2N) → Wuyuan (1N)' : '庐山 2 晚 → 景德镇 2 晚 → 婺源 1 晚 · 6 天 5 晚',
      detailZoom: 9.2,
      filters: [
        { id: 'all', label: en ? 'All 6 days' : '全程 6 天' },
        { id: 'c1', label: en ? 'Lushan' : '庐山' },
        { id: 'c2', label: en ? 'Jingdezhen' : '景德镇' },
        { id: 'c3', label: en ? 'Wuyuan' : '婺源' },
      ],
      routes: [
        { style: 'car', label: en ? 'Car 2h' : '专车 2h', coords: [[29.5630, 115.9928], [29.42, 116.60], [29.2932, 117.2063]] },
        { style: 'rail', label: en ? 'HSR 35m' : '高铁 35m', coords: [[29.2932, 117.2063], [29.26, 117.56], [29.2484, 117.8614]] },
      ],
      points: [
        { id: 'j-c1', kind: 'city', group: 'c1', num: 1, lat: 29.5630, lng: 115.9928, title: en ? 'Lushan · 2 nights' : '庐山 · 2 晚', shortLabel: en ? 'Lushan · 2N' : '庐山 · 2晚', eyebrow: 'Day 1–2', sub: en ? 'Guling & Hanpokou' : '牯岭老别墅与含鄱口', img: 'img/pool-terrace-gold.jpg', actionLabel: en ? 'Jump to Day 1' : '定位到 Day 1', chapter: 1, day: 1 },
        { id: 'j-c2', kind: 'city', group: 'c2', num: 2, lat: 29.2932, lng: 117.2063, title: en ? 'Jingdezhen · 2 nights' : '景德镇 · 2 晚', shortLabel: en ? 'Jingdezhen · 2N' : '景德镇 · 2晚', eyebrow: 'Day 3–4', sub: en ? 'Imperial Kiln & Sanbao' : '御窑博物馆与三宝瓷谷', img: 'img/pool-tea-bowls.jpg', actionLabel: en ? 'Jump to Day 3' : '定位到 Day 3', chapter: 2, day: 3 },
        { id: 'j-c3', kind: 'city', group: 'c3', num: 3, lat: 29.2484, lng: 117.8614, title: en ? 'Wuyuan · 1 night' : '婺源 · 1 晚', shortLabel: en ? 'Wuyuan · 1N' : '婺源 · 1晚', eyebrow: 'Day 5–6', sub: en ? 'Huangling Cliff Village' : '篁岭古村与高铁送站', img: 'img/huangling.jpg', actionLabel: en ? 'Jump to Day 5' : '定位到 Day 5', chapter: 3, day: 5 },
      ],
      onSelect: opts.onSelect,
      onAction: opts.onAction,
    };
  }

  /* ───────── 2. 模块运行态 ───────── */
  const tripStartISO = () => {
    const raw = window.DVTRIP && DVTRIP.S && DVTRIP.S.start;
    if (raw instanceof Date && !Number.isNaN(raw.getTime())) return DV.toISO(raw);
    if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
    return DV.relISO(18);
  };
  const fmtDateShort = (iso) => {
    const d = DV.toDate(iso);
    if (Number.isNaN(d.getTime())) return '';
    return isEn() ? DV.md(d) : `${d.getMonth() + 1}月${d.getDate()}日`;
  };
  const tripPax = () => {
    if (B06 === 'group') return 10;
    if (B06 === 'nopax') return 0;
    return (window.DVTRIP && DVTRIP.S && DVTRIP.S.pax) || 2;
  };
  const isAiBusy = () => B06 === 'ai-busy' || !!document.querySelector('#b03-stop-btn:not([hidden])');
  const isExpiredMode = () => (B06 === 'expired' && !st.expiredFixed) || B03 === 'expired';
  const isMultiCity = () => B06 === 'multicity';

  const st = {
    cat: 'all',
    city: 'all',
    routesExpanded: false,
    singleLimit: 6,
    expiredFixed: false,
    excludedCats: new Set(),
    removedIds: new Set(),
    bookedIds: new Set(['huangling']),
    pendingIds: new Set(['transfer']),
    bookedRoutes: new Set(),
    expandedSups: new Set(),
    feedbackCounts: {}, // itemId -> count (max 3/day)
    // 抽屉与跨抽屉 1 层返回栈（严格遵守 B07 v2.0 与 B06 v2.0.2）
    drawer: null, // { type: 'route'|'single'|'supplier', id, data, returnTo: null|{type,id,data} }
    expanded: false,
    activeDay: 1,
    activeCity: 1,
    routeMapInst: null,
    // 抽屉内预选状态（每个商品独立暂存，仅作用于本单）
    routePlanId: 'std',
    depIdx: 0, // -1 表示未选班期
    rAdults: B06 === 'nopax' ? 0 : 2,
    rChildren: 0,
    rSingleSup: 0,
    rAddons: new Set(),
    // 单品预选状态
    sSpecId: '',
    sCheckIn: '',
    sCheckOut: '',
    sNights: 2,
    sDays: 1,
    sQty: 1,
    sHalfQty: 1,
    sTicketCounts: {},
    sAddons: new Set(),
    sDateConflict: false,
    sDateUnpicked: false,
    // 二次校验与拦截态
    checking: false,
    intercept: null, // null | { kind: 'reprice'|'offshelf'|'capfail'|'error', oldOrig, newOrig, origCur }
  };

  function resetDraftForItem(type, id) {
    st.checking = false;
    st.intercept = null;
    const baseStart = tripStartISO();
    const pax = tripPax();
    if (type === 'route') {
      const r = ROUTES.find((x) => x.id === id) || ROUTES[0];
      st.routePlanId = (r.plans && r.plans[0] && r.plans[0].id) || 'std';
      st.depIdx = (isExpiredMode() || !r.hasValidDep) ? -1 : 0;
      st.rAdults = pax > 0 ? Math.min(pax, 20) : 0;
      st.rChildren = 0;
      st.rSingleSup = st.rAdults === 1 ? 1 : (st.rAdults >= 3 && st.rAdults % 2 === 1 ? 1 : 0);
      st.rAddons = new Set((r.addons || []).filter((a) => a.mandatory).map((a) => a.id));
    } else if (type === 'single') {
      const s = SINGLES.find((x) => x.id === id) || SINGLES[0];
      st.sDateUnpicked = isExpiredMode();
      st.sDateConflict = !st.sDateUnpicked && (!!s.unavail || B06 === 'conflict');
      st.sCheckIn = st.sDateUnpicked ? '' : baseStart;
      const tDays = (window.DVTRIP && DVTRIP.S && +DVTRIP.S.days) || 3;
      st.sNights = Math.max(1, tDays - 1);
      st.sCheckOut = st.sDateUnpicked ? '' : DV.toISO(DV.addDays(DV.toDate(baseStart), st.sNights));
      st.sDays = 1;
      st.sHalfQty = 1;
      st.sAddons = new Set((s.addons || []).filter((a) => a.mandatory).map((a) => a.id));
      if (s.cat === 'hotel') {
        st.sSpecId = s.specs[0].id;
        const b09Rooms = (window.DVB09 && typeof DVB09.getRooms === 'function' && !(DVB09.isYielding && DVB09.isYielding())) ? DVB09.getRooms() : 0;
        const liveRooms = (window.DVB03_ACTIVE_TRIP && +window.DVB03_ACTIVE_TRIP.rooms) || 0;
        const defRooms = b09Rooms > 0 ? b09Rooms : (liveRooms > 0 ? liveRooms : (pax > 0 ? Math.ceil(pax / 2) : 1));
        st.sQty = Math.min(10, Math.max(1, defRooms));
      } else if (s.cat === 'activity') {
        st.sTicketCounts = {};
        const defT = s.tickets.find((t) => t.role === 'adult') || s.tickets.find((t) => t.role === 'general') || s.tickets[0];
        s.tickets.forEach((t) => { st.sTicketCounts[t.id] = (t.id === defT.id && pax > 0) ? Math.min(pax, 20) : 0; });
      } else if (s.cat === 'transfer' || s.cat === 'charter') {
        const fitV = (s.vehicles || []).find((v) => pax <= 0 || v.maxPax >= pax) || s.vehicles[0];
        st.sSpecId = fitV.id;
        st.sQty = 1;
      } else if (s.cat === 'guide' || s.cat === 'interpreter') {
        st.sSpecId = s.durations[0].id;
        st.sQty = 1; // 严守默认 1 名导游/译员，绝不带入行程人数
      }
      if (B06 === 'offshelf') st.intercept = { kind: 'offshelf' };
    }
  }

  /* ───────── 3. 过滤与排序逻辑（对齐 4.1 / 4.2 真实容量 + 分池排序） ───────── */
  function visibleRoutes() {
    return ROUTES.filter((r) => !st.removedIds.has(r.id));
  }

  function visibleSingles(catOverride = null, cityOverride = null) {
    const pax = tripPax();
    const multi = isMultiCity();
    const cat = catOverride != null ? catOverride : st.cat;
    const city = cityOverride != null ? cityOverride : st.city;
    return SINGLES.filter((s) => {
      if (st.removedIds.has(s.id)) return false;
      if (!multi && s.multiCityOnly) return false;
      if (cat !== 'all' && s.cat !== cat) return false;
      if (cat === 'all' && st.excludedCats.has(s.cat)) return false;
      if (multi && city !== 'all' && s.cityKey !== city) return false;
      // 真实容量过滤（无 7 人一刀切）
      if (pax > 0) {
        if ((s.cat === 'transfer' || s.cat === 'charter') && !(s.vehicles || []).some((v) => v.maxPax >= pax)) return false;
        if (s.cat === 'guide' && s.maxPax && s.maxPax < pax) return false;
      }
      return true;
    }).sort((a, b) => {
      // 可订 > 撞期；本城 > 上级市上浮；语种命中 > 仅中文；原币折算单价升序
      const au = a.unavail ? 1 : 0, bu = b.unavail ? 1 : 0;
      if (au !== bu) return au - bu;
      const aup = a.upliftFromZh ? 1 : 0, bup = b.upliftFromZh ? 1 : 0;
      if (aup !== bup) return aup - bup;
      const al = a.langTagZh ? 1 : 0, bl = b.langTagZh ? 1 : 0;
      if (al !== bl) return al - bl;
      const ap = a.origCur === 'CNY' ? a.unitPrice : a.unitPrice * FX;
      const bp = b.origCur === 'CNY' ? b.unitPrice : b.unitPrice * FX;
      return ap - bp;
    });
  }

  /* ───────── 4. 跨模块辅助弹层（定向询价、常规询价、结账交接、信息有误反馈） ───────── */
  function openCustomQuote(prefillNote = '') {
    if (isAiBusy()) return;
    if (window.DVB08QuoteFlow && DVB08QuoteFlow.openQuoteDrawer) {
      DVB08QuoteFlow.openQuoteDrawer(null, { locked: false });
      if (prefillNote) {
        setTimeout(() => {
          const addBtn = $('#b08-show-note');
          if (addBtn) addBtn.click();
          const ta = $('#b08-td-note');
          if (ta) { ta.value = prefillNote; ta.dispatchEvent(new Event('input', { bubbles: true })); }
        }, 40);
      }
    } else {
      toast(txt('已打开定制询价', 'Custom quote opened'));
    }
  }

  function openSingleSupplierQuote({ supId = 'shanjv', itemTitle, itemMeta, refPriceText }) {
    if (isAiBusy()) return;
    const u = window.DVStore ? DVStore.getUser() : { signedIn: true };
    if (u.signedIn === false && window.DVAuth) {
      DVAuth.open({
        mode: 'guest', scene: 'rfq',
        onSuccess: () => {
          if (window.DVNav) DVNav.account(true, DVStore.getUser().name || 'Kai Lin');
          openSingleSupplierQuote({ supId, itemTitle, itemMeta, refPriceText });
        },
      });
      return;
    }
    const sup = SUPPLIERS.find((x) => x.id === supId) || SUPPLIERS[0];
    const supName = isEn() ? sup.nameEn : sup.nameZh;
    const el = DV.openLayer({
      kind: 'modal',
      label: txt('向该服务商询价', 'Ask this supplier'),
      html: `
        ${DV.X || ''}
        <h3>${txt('向该服务商询价', 'Ask this supplier')}</h3>
        <p class="sub">${txt('仅发送给该路线服务商，免费询价，确认报价后再付款', 'Sent to this supplier only. Free to ask—pay only if you accept.')}</p>
        <div class="b06-q-sup">
          <div class="b06-q-sup-av"><img src="${sup.avatar}" alt="${esc(supName)}"></div>
          <div class="b06-q-sup-info">
            <div class="b06-q-sup-h"><strong>${esc(supName)}</strong>${ic('verified', 'ic ic-16')}</div>
            <span>${esc(isEn() ? sup.roleEn : sup.roleZh)}</span>
          </div>
        </div>
        <div class="b06-co-summary">
          <div class="b06-co-row"><span>${txt('参考路线', 'Route')}</span><strong>${esc(itemTitle)}</strong></div>
          <div class="b06-co-row"><span>${txt('行程与人数', 'Details')}</span><span>${esc(itemMeta)}</span></div>
          ${refPriceText ? `<div class="b06-co-row num"><span>${txt('参考价格', 'Reference')}</span><strong>${esc(refPriceText)}</strong></div>` : ''}
        </div>
        <div class="field">
          <label for="b06-q-note">${txt('调整说明（选填）', 'Notes (optional)')}</label>
          <textarea class="ta" id="b06-q-note" rows="3" maxlength="300" placeholder="${txt('如：改成 3 天、换出发日期或升级房型', 'e.g. shorten to 3 days, adjust dates or upgrade hotel')}"></textarea>
        </div>
        <div class="layer-foot">
          <button type="button" class="btn btn--m btn--line" data-close>${txt('取消', 'Cancel')}</button>
          <button type="button" class="btn btn--m btn--brand" id="b06-q-send">${txt('发送询价', 'Send request')}</button>
        </div>`,
    });
    $('#b06-q-send', el).onclick = () => {
      DV.closeLayer();
      toast(txt(`已发给 ${supName}`, `Sent to ${supName}`));
    };
  }

  function openFeedbackModal(itemId, itemTitle) {
    const used = st.feedbackCounts[itemId] || 0;
    if (used >= 3) {
      toast(txt('今日已提交过反馈，感谢协助核实', 'Feedback limit reached for today'), { info: true });
      return;
    }
    const reasons = [
      { id: 'price', zh: '价格不符', en: 'Wrong price' },
      { id: 'outdated', zh: '信息过期', en: 'Outdated info' },
      { id: 'loc', zh: '地点有误', en: 'Wrong location' },
      { id: 'other', zh: '其他', en: 'Other' },
    ];
    let picked = 'price';
    const el = DV.openLayer({
      kind: 'modal',
      label: txt('反馈信息有误', 'Report an issue'),
      html: `
        ${DV.X || ''}
        <h3>${txt('信息有误？反馈', 'Report an issue')}</h3>
        <p class="sub">${esc(itemTitle)}</p>
        <div class="b06-fb-reasons" role="radiogroup" aria-label="${txt('问题类型', 'Issue type')}">
          ${reasons.map((r, i) => `<button type="button" class="chip chip--s${i === 0 ? ' is-on' : ''}" role="radio" aria-checked="${i === 0}" data-fb-r="${r.id}">${esc(isEn() ? r.en : r.zh)}</button>`).join('')}
        </div>
        <div class="field">
          <label for="b06-fb-ta" id="b06-fb-lbl">${txt('补充说明（选填）', 'Details (optional)')}</label>
          <textarea class="ta" id="b06-fb-ta" rows="3" maxlength="200" placeholder="${txt('告诉我们哪项信息不准确', 'Tell us what looks inaccurate')}"></textarea>
          <div class="b06-fb-meta">
            <span id="b06-fb-hint">${txt('最多 200 字', 'Up to 200 characters')}</span>
            <span class="num" id="b06-fb-cnt">0 / 200</span>
          </div>
        </div>
        <div class="layer-foot">
          <button type="button" class="btn btn--m btn--line" data-close>${txt('取消', 'Cancel')}</button>
          <button type="button" class="btn btn--m btn--brand" id="b06-fb-go">${txt('提交反馈', 'Submit')}</button>
        </div>`,
    });
    const ta = $('#b06-fb-ta', el);
    const go = $('#b06-fb-go', el);
    const lbl = $('#b06-fb-lbl', el);
    const hint = $('#b06-fb-hint', el);
    const cnt = $('#b06-fb-cnt', el);
    const syncFb = () => {
      const v = ta.value;
      const trimmed = v.trim();
      cnt.textContent = `${v.length} / 200`;
      const needMore = picked === 'other' && trimmed.length < 5;
      lbl.textContent = picked === 'other' ? txt('补充说明（必填，5–200 字）', 'Details (required, 5–200 chars)') : txt('补充说明（选填）', 'Details (optional)');
      hint.textContent = needMore ? txt('请至少填写 5 个字', 'Enter at least 5 characters') : txt('最多 200 字', 'Up to 200 characters');
      go.disabled = needMore;
    };
    $$('[data-fb-r]', el).forEach((b) => {
      b.onclick = () => {
        picked = b.dataset.fbR;
        $$('[data-fb-r]', el).forEach((x) => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-checked', String(on)); });
        syncFb();
      };
    });
    ta.oninput = syncFb;
    syncFb();
    go.onclick = () => {
      go.classList.add('is-loading');
      go.disabled = true;
      go.innerHTML = `<i class="spin"></i>${txt('提交中…', 'Submitting…')}`;
      setTimeout(() => {
        st.feedbackCounts[itemId] = (st.feedbackCounts[itemId] || 0) + 1;
        DV.closeLayer();
        if (st.drawer) renderDrawer();
        toast(txt('已收到反馈，我们将尽快核实', 'Thanks—we’ll review this shortly'));
      }, 360);
    };
  }

  function openCheckoutHandoff({ kind, id, title, meta, origTotal, origCur }) {
    const u = window.DVStore ? DVStore.getUser() : { signedIn: true };
    if (u.signedIn === false && window.DVAuth) {
      DVAuth.open({
        mode: 'guest', scene: 'book',
        onSuccess: () => {
          if (window.DVNav) DVNav.account(true, DVStore.getUser().name || 'Kai Lin');
          openCheckoutHandoff({ kind, id, title, meta, origTotal, origCur });
        },
      });
      return;
    }
    const disp = fmtTotalDisplay(origTotal, origCur, 'card');
    try {
      sessionStorage.setItem('dvgo-b06-checkout', JSON.stringify({ kind, id, title, meta, origTotal, origCur, at: Date.now() }));
    } catch (_) {}
    const el = DV.openLayer({
      kind: 'modal',
      label: txt('核价通过 · 前往结账', 'Verified · Go to checkout'),
      html: `
        ${DV.X || ''}
        <h3>${txt('已核验价格，前往结账', 'Price verified · Continue to checkout')}</h3>
        <p class="sub">${txt('规格与价格已锁定，不改动原行程', 'Selection locked. Won’t edit your trip.')}</p>
        <div class="b06-co-summary">
          <div class="b06-co-row"><span>${txt('商品', 'Item')}</span><strong>${esc(title)}</strong></div>
          <div class="b06-co-row"><span>${txt('已选规格', 'Selection')}</span><span>${esc(meta)}</span></div>
          <div class="b06-co-row b06-co-total num"><strong>${txt('实付原币种', 'Charged total')}</strong><strong>${esc(disp.origExact)}</strong></div>
          ${disp.cross ? `<div class="b06-co-row num"><span>${txt('当前币种参考', 'Reference')}</span><span>${esc(disp.plain)}</span></div>` : ''}
        </div>
        <div class="layer-foot">
          <button type="button" class="btn btn--m btn--line" id="b06-co-simpay">${txt('模拟支付完成', 'Simulate paid')}</button>
          <a class="btn btn--m btn--brand" href="checkout.html">${txt('前往结账页', 'Go to checkout')}</a>
        </div>`,
    });
    $('#b06-co-simpay', el).onclick = () => {
      if (kind === 'route') st.bookedRoutes.add(id);
      else { st.bookedIds.add(id); st.pendingIds.delete(id); }
      DV.closeLayer();
      renderProducts();
      if (st.drawer) renderDrawer();
      toast(txt('已支付，可在「我的订单」查看', 'Paid · view anytime in Bookings'));
    };
  }

  /* ───────── 5. 实时二次校验（支持正常放行 / 变价 / 下架 / 容量或核验异常 7 态演示） ───────── */
  function runBookValidation({ kind, id, title, meta, origTotal, origCur, confirmedNewPrice = false }) {
    if (st.checking || isAiBusy()) return;
    st.checking = true;
    renderDrawer();
    setTimeout(() => {
      st.checking = false;
      if (B06 === 'reprice' && !confirmedNewPrice) {
        const delta = origCur === 'CNY' ? 80 : 35;
        st.intercept = { kind: 'reprice', oldOrig: origTotal, newOrig: origTotal + delta, origCur };
        renderDrawer();
        return;
      }
      if (B06 === 'offshelf') {
        st.intercept = { kind: 'offshelf' };
        renderDrawer();
        return;
      }
      if (B06 === 'capfail') {
        st.intercept = { kind: 'capfail' };
        renderDrawer();
        return;
      }
      const finalOrig = (confirmedNewPrice && st.intercept && st.intercept.newOrig) ? st.intercept.newOrig : origTotal;
      st.intercept = null;
      renderDrawer();
      openCheckoutHandoff({ kind, id, title, meta, origTotal: finalOrig, origCur });
    }, 420);
  }

  /* ───────── 6. 渲染货架 #s-products（上整程 + 下 7 胶囊 + 多城筛选 + 零供给缺口卡） ───────── */
  function renderProducts() {
    const prodSec = $('#s-products');
    const pkgGrid = $('#pkg-grid');
    const cardsBox = $('#cards');
    const catBox = $('#cat-pills');
    const seeAll = $('#seeall');
    const zeroSlot = $('#zero-slot');
    if (!prodSec || !pkgGrid || !cardsBox) return;

    // 清理旧版残留顶部按钮（如定制询价清单）与统一区段标题（对齐 PRD-B06 v2.0.2）
    const oldListBtn = $('#open-custom-list');
    if (oldListBtn) oldListBtn.hidden = true;
    const pkgH3 = $('#pkg-group .prod-group-h h3');
    if (pkgH3) pkgH3.textContent = txt('整程线路', 'Whole-trip routes');
    const pkgSub = $('#pkg-group .prod-group-h .sub');
    if (pkgSub) pkgSub.textContent = txt('可直订，也可按你的行程微调', 'Book as-is or tailor to your trip');
    const itemGroup = $('#item-group');
    const itemH3 = $('#item-group .prod-group-h h3');
    if (itemH3) itemH3.textContent = txt('单品服务', 'Single items');

    // 1) 过期顶条 / AI 排程中轻提示
    let topBanner = $('#b06-top-banner', prodSec);
    if (!topBanner) {
      topBanner = document.createElement('div');
      topBanner.id = 'b06-top-banner';
      $('#pkg-group', prodSec).before(topBanner);
    }
    if (isExpiredMode()) {
      topBanner.innerHTML = `
        <div class="b06-banner b06-banner--warn">
          <div class="b06-banner-l">${ic('cal', 'ic ic-18')}<span>${txt('出行日期已过，当前为参考价', 'Trip dates passed · reference rates')}</span></div>
          <div class="b06-banner-acts"><button type="button" class="btn btn--s btn--brand-soft" id="b06-upd-dates">${txt('更新日期', 'Update dates')}</button></div>
        </div>`;
      $('#b06-upd-dates', topBanner).onclick = (e) => {
        DV.pickDate({
          anchor: e.currentTarget,
          label: txt('更新出行日期', 'Update trip dates'),
          start: DV.addDays(new Date(), 14),
          range: true, minDays: 1, maxDays: 14, minDate: new Date(),
          onOk: (d) => {
            if (window.DVTRIP && DVTRIP.S) DVTRIP.S.start = d;
            st.expiredFixed = true;
            renderProducts();
            toast(txt('出行日期已更新', 'Dates updated'));
          },
        });
      };
    } else if (isAiBusy()) {
      topBanner.innerHTML = `
        <div class="b06-banner">
          <div class="b06-banner-l"><i class="spin"></i><span>${txt('行程更新中，完成后可操作', 'Trip updating—available once finished')}</span></div>
        </div>`;
    } else {
      topBanner.innerHTML = '';
    }

    // 2) 上段：整程线路（首屏 3 条 + 查看全部 N 条）
    const routesAll = visibleRoutes();
    const routesShown = st.routesExpanded ? routesAll.slice(0, 10) : routesAll.slice(0, 3);
    const aiLocked = isAiBusy();

    let pkgFoot = $('#b06-pkg-foot');
    if (!pkgFoot) {
      pkgFoot = document.createElement('div');
      pkgFoot.id = 'b06-pkg-foot';
      pkgFoot.className = 'b06-sec-foot';
      pkgGrid.after(pkgFoot);
    }

    if (DEMO === 'pkgempty' || !routesAll.length) {
      pkgGrid.className = '';
      pkgGrid.innerHTML = renderGapCard(
        txt('当前目的地暂无可直订整程', 'No instant-book routes here yet'),
        txt('可由当地服务商人工核实并报价', 'Local suppliers can check and quote for you'),
        txt('婺源整程线路定制询价', 'Custom whole-trip route quote'),
        aiLocked
      );
      pkgFoot.innerHTML = '';
      bindGapBtn(pkgGrid);
    } else {
      pkgGrid.className = 'b06-routes';
      pkgGrid.innerHTML = routesShown.map((r) => {
        const booked = st.bookedRoutes.has(r.id);
        const hasPrice = typeof r.price === 'number' && r.price > 0;
        const badge = booked ? txt('已预订', 'Booked') : (isEn() ? r.badgeEn : r.badgeZh);
        const badgeCls = booked ? 'tag--upd' : r.badgeCls;
        const canDirect = r.hasValidDep && hasPrice && !isExpiredMode();
        const btnCls = booked ? 'btn--line' : (canDirect ? 'btn--brand-soft' : 'btn--line');
        const btnTxt = booked ? txt('查看订单', 'View order') : (canDirect ? txt('立即预订', 'Book now') : txt('查看详情', 'View details'));
        const priceHtml = hasPrice
          ? fmtCardPrice(r.price, r.origCur, 'card', txt(' 起 / 人', ' / person'))
          : `<strong class="b06-ponreq">${txt('询价核实', 'Price on request')}</strong>`;
        return `
          <article class="b06-route" data-b06-route="${r.id}">
            <div class="b06-route-ph"><img src="${r.img}" alt="${esc(isEn() ? r.titleEn : r.titleZh)}"></div>
            <div class="b06-route-body">
              <div class="b06-route-top">
                <span class="b06-route-eyebrow num">${esc(isEn() ? r.eyebrowEn : r.eyebrowZh)}</span>
                ${badge ? DV.ui.tag({ text: badge, cls: badgeCls }) : ''}
              </div>
              <h4 class="b06-route-title">${esc(isEn() ? r.titleEn : r.titleZh)}</h4>
              <p class="b06-route-meta">${esc(isEn() ? r.specsEn : r.specsZh)}</p>
              <div class="b06-route-foot">
                <div class="b06-card-price">
                  ${priceHtml}
                  <span class="b06-route-sub">${esc(isEn() ? r.subEn : r.subZh)}</span>
                </div>
                <button type="button" class="btn btn--s ${btnCls}" data-b06-rcta="${r.id}" ${aiLocked && !booked ? 'disabled' : ''}>${esc(btnTxt)}</button>
              </div>
            </div>
          </article>`;
      }).join('');

      $$('[data-b06-route]', pkgGrid).forEach((card) => {
        card.onclick = (e) => { if (!e.target.closest('button')) openDrawer('route', card.dataset.b06Route); };
      });
      $$('[data-b06-rcta]', pkgGrid).forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const rid = btn.dataset.b06Rcta;
          if (st.bookedRoutes.has(rid)) { location.href = 'bookings.html'; return; }
          openDrawer('route', rid);
        };
      });

      if (routesAll.length > 3) {
        pkgFoot.innerHTML = `<button type="button" class="u" id="b06-routes-more">${st.routesExpanded ? txt('收起', 'Show less') : txt(`查看全部 ${Math.min(routesAll.length, 10)} 条`, `View all ${Math.min(routesAll.length, 10)}`)}</button>`;
        $('#b06-routes-more', pkgFoot).onclick = () => { st.routesExpanded = !st.routesExpanded; renderProducts(); };
      } else {
        pkgFoot.innerHTML = '';
      }
    }

    // 3) 下段：7 枚品类胶囊 + 多城筛选行（>=2 城露出，单城隐藏）
    if (seeAll) seeAll.hidden = true;
    const cats = [
      { id: 'all', zh: '全部', en: 'All' },
      { id: 'hotel', zh: '酒店', en: 'Hotels' },
      { id: 'activity', zh: '活动', en: 'Activities' },
      { id: 'transfer', zh: '接送', en: 'Transfers' },
      { id: 'charter', zh: '包车', en: 'Car charter' },
      { id: 'guide', zh: '导游', en: 'Guides' },
      { id: 'interpreter', zh: '翻译', en: 'Interpreters' },
    ];

    // 将 cat-pills 轻包裹渐隐容器
    if (catBox && !catBox.parentElement.classList.contains('b06-cat-wrap')) {
      const wrap = document.createElement('div');
      wrap.className = 'b06-cat-wrap';
      catBox.before(wrap);
      wrap.append(catBox);
    }

    // 多城筛选行（仅 >=2 城渲染；切酒店只列过夜城）
    let cityBar = $('#b06-city-bar', itemGroup);
    if (!cityBar && catBox) {
      cityBar = document.createElement('div');
      cityBar.id = 'b06-city-bar';
      cityBar.className = 'b06-city-bar';
      catBox.parentElement.after(cityBar);
    }
    if (cityBar) {
      if (isMultiCity()) {
        const cities = st.cat === 'hotel'
          ? [{ id: 'all', zh: '全部城市', en: 'All cities' }, { id: 'wuyuan', zh: '婺源', en: 'Wuyuan' }]
          : [{ id: 'all', zh: '全部城市', en: 'All cities' }, { id: 'wuyuan', zh: '婺源', en: 'Wuyuan' }, { id: 'jingdezhen', zh: '景德镇', en: 'Jingdezhen' }];
        // 酒店仅 1 过夜城时隐藏城市行并重置
        if (cities.length <= 2) {
          st.city = 'all';
          cityBar.hidden = true;
          cityBar.innerHTML = '';
        } else {
          cityBar.hidden = false;
          cityBar.innerHTML = `<span class="b06-city-lbl">${txt('城市', 'City')}</span>` + cities.map((c) => {
            const on = st.city === c.id;
            return `<button type="button" class="chip chip--s${on ? ' is-on' : ''}" aria-pressed="${on}" data-b06-city="${c.id}">${esc(isEn() ? c.en : c.zh)}</button>`;
          }).join('');
          $$('[data-b06-city]', cityBar).forEach((b) => {
            b.onclick = () => { st.city = b.dataset.b06City; st.singleLimit = 6; renderProducts(); };
          });
        }
      } else {
        st.city = 'all';
        cityBar.hidden = true;
        cityBar.innerHTML = '';
      }
    }

    if (catBox) {
      catBox.hidden = false;
      catBox.innerHTML = cats.map((c) => {
        const on = st.cat === c.id;
        const cnt = visibleSingles(c.id).length;
        const lbl = isEn() ? c.en : c.zh;
        return `<button type="button" class="chip chip--s${on ? ' is-on' : ''}" role="tab" aria-selected="${on}" data-b06-cat="${c.id}">${esc(lbl)}${c.id !== 'all' ? ` (${cnt})` : ''}</button>`;
      }).join('');
      $$('[data-b06-cat]', catBox).forEach((b) => {
        b.onclick = () => { st.cat = b.dataset.b06Cat; st.singleLimit = 6; renderProducts(); };
      });
    }

    // 4) 渲染单品列表或诚实缺口卡（全部每类 <= 2 条，单类 6 条起 +6 至 20）
    let list = visibleSingles();
    if (st.cat === 'all') {
      const catOrder = ['hotel', 'activity', 'transfer', 'charter', 'guide', 'interpreter'];
      const grouped = [];
      catOrder.forEach((cid) => {
        grouped.push(...list.filter((x) => x.cat === cid).slice(0, 2));
      });
      list = grouped;
    }
    const shownList = st.cat === 'all' ? list : list.slice(0, st.singleLimit);

    let itemFoot = $('#b06-item-foot');
    if (!itemFoot) {
      itemFoot = document.createElement('div');
      itemFoot.id = 'b06-item-foot';
      itemFoot.className = 'b06-sec-foot';
      cardsBox.after(itemFoot);
    }
    if (zeroSlot) { zeroSlot.hidden = true; zeroSlot.innerHTML = ''; }

    if (!shownList.length) {
      cardsBox.className = '';
      const catMeta = cats.find((c) => c.id === st.cat) || cats[0];
      const catName = isEn() ? catMeta.en.toLowerCase() : catMeta.zh;
      const cityName = st.city === 'jingdezhen' ? txt('景德镇', 'Jingdezhen') : txt('婺源', 'Wuyuan');
      const pax = tripPax();
      const capReason = pax >= 7 && (st.cat === 'transfer' || st.cat === 'charter' || st.cat === 'guide');
      const gapTitle = capReason
        ? txt(`暂无可容纳 ${pax} 人的可直订${catName}`, `No instant-book ${catName} for ${pax} guests`)
        : txt(`${cityName}暂无可直订${catName}`, `No instant-book ${catName} in ${cityName}`);
      cardsBox.innerHTML = renderGapCard(
        gapTitle,
        txt('可由当地服务商人工核实并报价', 'Local suppliers can check and quote for you'),
        `${cityName} · ${catName} (${pax || 2} ${txt('人', 'guests')})`,
        aiLocked
      );
      itemFoot.innerHTML = '';
      bindGapBtn(cardsBox);
    } else {
      cardsBox.className = 'b06-cards';
      cardsBox.innerHTML = shownList.map((s) => {
        const booked = st.bookedIds.has(s.id);
        const pending = !booked && st.pendingIds.has(s.id);
        const unavail = !isExpiredMode() && !!s.unavail;
        const tags = [];
        if (s.upliftFromZh) tags.push(DV.ui.tag({ text: isEn() ? `From ${s.upliftFromEn} · serves ${s.cityEn}` : `${s.upliftFromZh}出发 · 服务${s.cityZh}`, cls: 'tag--upd b06-tag-muted' }));
        if (s.langTagZh) tags.push(DV.ui.tag({ text: isEn() ? s.langTagEn : s.langTagZh, cls: 'tag--upd b06-tag-muted' }));
        if (unavail) {
          const unavailTxt = (s.unavailLead && s.leadDays >= 1)
            ? txt(`需提前 ${s.leadDays} 天`, `Book ${s.leadDays}+ days ahead`)
            : txt('所选日暂不可订', 'Unavailable on your dates');
          tags.push(DV.ui.tag({ text: unavailTxt, cls: 'tag--upd b06-tag-warn' }));
        }

        const orderTag = booked
          ? DV.ui.tag({ text: txt('已预订', 'Booked'), cls: 'tag--upd' })
          : (pending ? DV.ui.tag({ text: txt('待支付', 'Payment pending'), cls: 'tag--upd b06-tag-warn' }) : '');
        const btnTxt = (booked || pending) ? txt('查看订单', 'View order') : (unavail ? txt('查看详情', 'View details') : txt('立即预订', 'Book now'));
        const btnCls = (booked || pending || unavail) ? 'btn--line' : 'btn--brand-soft';

        return `
          <article class="b06-card${unavail ? ' is-unavail' : ''}" data-b06-single="${s.id}">
            <div class="b06-card-ph"><img src="${s.img}" alt="${esc(isEn() ? s.titleEn : s.titleZh)}"></div>
            <div class="b06-card-body">
              <div class="b06-card-eyebrow">
                <span>${esc(isEn() ? `${s.catEn} · ${s.cityEn}` : `${s.catZh} · ${s.cityZh}`)}</span>
                ${orderTag}
              </div>
              <h4 class="b06-card-title">${esc(isEn() ? s.titleEn : s.titleZh)}</h4>
              <p class="b06-card-meta">${esc(isEn() ? s.metaEn : s.metaZh)}</p>
              ${tags.length ? `<div class="b06-card-tags">${tags.join('')}</div>` : ''}
              <div class="b06-card-foot">
                <div class="b06-card-price">${fmtCardPriceStacked(s.unitPrice, s.origCur, 'card', isEn() ? s.sufEn : s.sufZh)}</div>
                <button type="button" class="btn btn--s ${btnCls}" data-b06-buy="${s.id}" ${aiLocked && !booked && !pending ? 'disabled' : ''}>${esc(btnTxt)}</button>
              </div>
            </div>
          </article>`;
      }).join('');

      $$('[data-b06-single]', cardsBox).forEach((card) => {
        card.onclick = (e) => { if (!e.target.closest('button')) openDrawer('single', card.dataset.b06Single); };
      });
      $$('[data-b06-buy]', cardsBox).forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const sid = btn.dataset.b06Buy;
          if (st.bookedIds.has(sid) || st.pendingIds.has(sid)) { location.href = 'bookings.html'; return; }
          openDrawer('single', sid);
        };
      });

      if (st.cat !== 'all' && list.length > shownList.length && st.singleLimit < 20) {
        itemFoot.innerHTML = `<button type="button" class="u" id="b06-items-more">${txt('查看更多', 'Show more')}</button>`;
        $('#b06-items-more', itemFoot).onclick = () => { st.singleLimit = Math.min(20, st.singleLimit + 6); renderProducts(); };
      } else {
        itemFoot.innerHTML = '';
      }
    }

    // 更新顶栏页签角标总数（全城口径：整程 <=10 + 非排斥单品总条数，0 不显 0）
    const totalAll = Math.min(routesAll.length, 10) + visibleSingles('all', 'all').length;
    const tabSup = $('.tab[data-to="s-products"] sup');
    if (tabSup) { tabSup.textContent = totalAll > 0 ? String(totalAll) : ''; tabSup.hidden = totalAll <= 0; }
  }

  function renderGapCard(title, sub, note, disabled) {
    return `
      <div class="b06-gap">
        <div class="b06-gap-copy">
          <strong>${esc(title)}</strong>
          <p>${esc(sub)}</p>
        </div>
        <button type="button" class="btn btn--m btn--brand-soft" data-b06-gap="${esc(note)}" ${disabled ? 'disabled' : ''}>${txt('去定制询价', 'Request custom quote')}</button>
      </div>`;
  }
  function bindGapBtn(root) {
    $$('[data-b06-gap]', root).forEach((b) => {
      b.onclick = () => openCustomQuote(b.dataset.b06Gap);
    });
  }

  /* ───────── 7. 渲染 #s-sups（B07 三层净简服务商卡 · 外卡折叠直开无返回键） ───────── */
  function findActiveTripQuote() {
    if (!window.DVStore) return null;
    const tid = new URLSearchParams((location.hash || '').replace(/^#/, '')).get('tid') || 'wuyuan';
    const stObj = DVStore.get();
    for (const [qid, q] of Object.entries(stObj.quotes || {})) {
      if (q && q.tripId === tid && !q.closed) return { id: qid, supId: (q.sups && q.sups[0]) || '' };
    }
    return null;
  }

  function renderSuppliers() {
    const ol = $('#s-sups .sups, #s-sups .b07-sups');
    if (!ol) return;
    const activeQ = findActiveTripQuote();
    ol.className = 'sups b07-sups';
    ol.innerHTML = SUPPLIERS.map((s) => {
      const exp = st.expandedSups.has(s.id);
      const fits = isEn() ? s.fitsEn : s.fitsZh;
      const name = isEn() ? s.nameEn : s.nameZh;
      const isQuoted = !!(activeQ && activeQ.supId === s.id);
      return `
        <li class="b07-sup" data-b07-sup="${s.id}">
          <div class="b07-sup-head">
            <div class="b07-sup-av"><img src="${s.avatar}" alt="${esc(name)}"></div>
            <div class="b07-sup-id">
              <div class="b07-sup-h"><h4>${esc(name)}</h4>${ic('verified', 'ic ic-16 is-ok')}</div>
              <p class="b07-sup-sub">${esc(isEn() ? s.roleEn : s.roleZh)}</p>
            </div>
            <div class="b07-sup-acts">
              <button type="button" class="btn btn--s btn--line" data-b07-open="${s.id}">${txt('企业档案', 'Profile')}</button>
              ${isQuoted
                ? `<a class="btn btn--s btn--added" href="quote.html#id=${encodeURIComponent(activeQ.id)}">${ic('check', 'ic ic-16')}<span>${txt('查看报价', 'View quote')}</span></a>`
                : `<button type="button" class="btn btn--s btn--brand-soft" data-quote="${s.id}">${txt('向这家询价', 'Request quote')}</button>`}
            </div>
          </div>
          <div class="b07-sup-mid">
            <p class="b07-sup-desc">${esc(isEn() ? s.descEn : s.descZh)}</p>
            <ul class="b07-sup-fits">
              ${fits.map((f) => `<li class="${f.ok ? '' : 'is-todo'}">${ic(f.ok ? 'check' : 'ask', `ic ic-14${f.ok ? ' is-ok' : ''}`)}<span>${esc(f.t)}</span></li>`).join('')}
            </ul>
          </div>
          <div class="b07-sup-foot">
            <div class="b07-sup-foot-bar">
              <span>${esc(isEn() ? s.tzEn : s.tzZh)}</span>
              ${s.services.length
                ? `<button type="button" class="b07-svtoggle" data-b07-sv="${s.id}" aria-expanded="${exp}"><span>${txt(`可直订服务 (${s.services.length})`, `Direct-book items (${s.services.length})`)}</span>${ic('down', 'ic ic-16')}</button>`
                : `<span>${txt('支持按行程全定制报价', 'Full custom quotes available')}</span>`}
            </div>
            ${exp && s.services.length ? `
              <div>
                ${s.services.map((sv) => `
                  <button type="button" class="b07-sup-mini" data-b07-jump="${sv.type}:${sv.id}">
                    <span class="ph"><img src="${sv.img}" alt="${esc(isEn() ? sv.nameEn : sv.nameZh)}"></span>
                    <div><strong>${esc(isEn() ? sv.nameEn : sv.nameZh)}</strong><span>${esc(isEn() ? sv.subEn : sv.subZh)}</span></div>
                    <span class="num">${fmtCardPrice(sv.price, sv.origCur || 'USD', 'card', isEn() ? sv.sufEn : sv.sufZh)}</span>
                  </button>`).join('')}
              </div>` : ''}
          </div>
        </li>`;
    }).join('');

    $$('[data-b07-sup]', ol).forEach((li) => {
      li.onclick = (e) => { if (!e.target.closest('button, a')) openDrawer('supplier', li.dataset.b07Sup, null, { returnTo: null }); };
    });
    $$('[data-b07-open]', ol).forEach((b) => {
      b.onclick = (e) => { e.stopPropagation(); openDrawer('supplier', b.dataset.b07Open, null, { returnTo: null }); };
    });
    $$('[data-b07-sv]', ol).forEach((b) => {
      b.onclick = (e) => {
        e.stopPropagation();
        const id = b.dataset.b07Sv;
        if (st.expandedSups.has(id)) st.expandedSups.delete(id);
        else st.expandedSups.add(id);
        renderSuppliers();
      };
    });
    // 外卡折叠项直开无返回键
    $$('[data-b07-jump]', ol).forEach((b) => {
      b.onclick = (e) => {
        e.stopPropagation();
        const [tp, id] = b.dataset.b07Jump.split(':');
        openDrawer(tp === 'route' ? 'route' : 'single', id, null, { returnTo: null });
      };
    });
  }

  /* ───────── 8. 右侧纯白无遮罩详情抽屉宿主与全局 1 层返栈 ───────── */
  function ensureDrawerEl() {
    let d = $('#b06-drawer');
    if (!d) {
      d = document.createElement('aside');
      d.id = 'b06-drawer';
      d.className = 'b04-drawer b06-drawer';
      d.setAttribute('aria-label', txt('商品与服务商详情', 'Item and supplier details'));
      d.hidden = true;
      document.body.append(d);
    }
    return d;
  }

  function closeDrawer() {
    if (st.routeMapInst) { st.routeMapInst.destroy(); st.routeMapInst = null; }
    st.drawer = null;
    st.expanded = false;
    st.checking = false;
    st.intercept = null;
    const d = $('#b06-drawer');
    if (d) { d.hidden = true; d.classList.remove('is-expanded'); d.innerHTML = ''; }
  }

  function openDrawer(type, id, data = null, opts = {}) {
    $$('.b04-drawer:not(#b06-drawer)').forEach((x) => x.remove());
    // 跨抽屉全局最多 1 层返回栈：第 2 跳互跳清空旧栈顶防无限套娃
    const returnTo = opts.returnTo !== undefined ? opts.returnTo : null;
    st.drawer = { type, id, data, returnTo };
    if (type === 'route' || type === 'single') resetDraftForItem(type, id);
    if (type === 'single' && opts.prefillDateISO && /^\d{4}-\d{2}-\d{2}$/.test(opts.prefillDateISO)) {
      st.sCheckIn = opts.prefillDateISO;
      st.sDateUnpicked = false;
      st.sDateConflict = false;
    }
    const d = ensureDrawerEl();
    d.hidden = false;
    d.classList.toggle('is-expanded', st.expanded);
    renderDrawer();
    const sc = $('.b06-drawer-scroll', d);
    if (sc) sc.scrollTop = 0;
  }

  function drawerTopControlsHtml() {
    const hasBack = !!(st.drawer && st.drawer.returnTo);
    return `
      <div class="detail-win-acts">
        ${hasBack ? `<button type="button" class="detail-win-btn" id="b06-d-back" aria-label="${txt('返回', 'Back')}">${ic('back', 'ic ic-18')}</button>` : ''}
        <button type="button" class="detail-win-btn" id="b06-d-close" aria-label="${txt('关闭', 'Close')}">${ic('x', 'ic ic-18')}</button>
        <button type="button" class="detail-win-btn b06-d-exp${st.expanded ? ' is-on' : ''}" id="b06-d-exp" aria-label="${st.expanded ? txt('收起弹层', 'Collapse') : txt('展开整页', 'Expand')}">${ic(st.expanded ? 'collapse-pane' : 'expand-pane', 'ic ic-18')}</button>
      </div>`;
  }

  function bindDrawerChrome(d) {
    const backBtn = $('#b06-d-back', d);
    if (backBtn && st.drawer && st.drawer.returnTo) {
      const target = st.drawer.returnTo;
      backBtn.onclick = () => {
        if (target.type === 'b04-add') {
          closeDrawer();
          if (window.DVB04 && DVB04.openAddDrawer) DVB04.openAddDrawer(target.day || 2, 'items');
          return;
        }
        openDrawer(target.type, target.id, target.data || null, { returnTo: null });
      };
    }
    const closeBtn = $('#b06-d-close', d);
    if (closeBtn) closeBtn.onclick = closeDrawer;
    const expBtn = $('#b06-d-exp', d);
    if (expBtn) {
      expBtn.onclick = () => {
        st.expanded = !st.expanded;
        d.classList.toggle('is-expanded', st.expanded);
        renderDrawer();
      };
    }
    $$('[data-b06-to]', d).forEach((tab) => {
      tab.onclick = () => {
        const sc = $('.b06-drawer-scroll', d);
        const target = $(`#${tab.dataset.b06To}`, d);
        if (sc && target) {
          sc.scrollTo({ top: Math.max(0, Math.round(target.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - 16)), behavior: 'smooth' });
        }
        $$('[data-b06-to]', d).forEach((x) => x.classList.toggle('is-on', x === tab));
      };
    });
  }

  function attachAiContext(label, reopenSpec) {
    if (isAiBusy()) return;
    // ≤1023px 全宽自动收起抽屉防输入框被遮死；桌面整页态收起回常规抽屉
    if (DV.isMobile()) {
      closeDrawer();
      if (window.DVTRIP && DVTRIP.setView) DVTRIP.setView('chat');
    } else if (st.expanded) {
      st.expanded = false;
      const d = $('#b06-drawer');
      if (d) d.classList.remove('is-expanded');
      renderDrawer();
    }
    const box = $('#composer-ctx');
    if (box) {
      box.hidden = false;
      box.innerHTML = `${ic('pencil', 'ic ic-14')}<button type="button" class="u" id="b06-ctx-reopen">${esc(txt(`正在了解：${label}`, `Asking about: ${label}`))}</button><button type="button" id="b06-ctx-x" aria-label="${txt('清除', 'Clear')}">${ic('x', 'ic ic-14')}</button>`;
      $('#b06-ctx-x', box).onclick = () => { box.hidden = true; box.innerHTML = ''; };
      $('#b06-ctx-reopen', box).onclick = () => { if (reopenSpec) openDrawer(reopenSpec.type, reopenSpec.id, reopenSpec.data || null); };
    }
    $('#ask')?.focus();
    toast(txt('已带入左侧对话', 'Attached to chat'), { info: true });
  }

  function renderDrawer() {
    if (!st.drawer) return;
    if (st.routeMapInst) { st.routeMapInst.destroy(); st.routeMapInst = null; }
    const d = ensureDrawerEl();
    if (st.drawer.type === 'route') renderRouteDrawer(d);
    else if (st.drawer.type === 'single') renderSingleDrawer(d, st.drawer.id);
    else renderSupplierDrawer(d, st.drawer.id);
  }

  function renderInterceptTopBanner(catId) {
    if (!st.intercept) return '';
    if (st.intercept.kind === 'offshelf') {
      return `
        <div class="b06-banner b06-banner--danger" style="margin-bottom:16px">
          <div class="b06-banner-l">${ic('alert', 'ic ic-18')}<span>${txt('该商品已下架', 'This item is no longer available')}</span></div>
          <div class="b06-banner-acts">
            <button type="button" class="btn btn--s btn--line" id="b06-int-similar" data-cat="${esc(catId)}">${txt('换个同类', 'See similar')}</button>
            <button type="button" class="btn btn--s btn--brand-soft" id="b06-int-quote">${txt('去定制询价', 'Custom quote')}</button>
          </div>
        </div>`;
    }
    if (st.intercept.kind === 'capfail') {
      return `
        <div class="b06-banner b06-banner--warn" style="margin-bottom:16px">
          <div class="b06-banner-l">${ic('alert', 'ic ic-18')}<span>${txt('余位或容量不足，请改选或询价', 'Not enough capacity—adjust or request a quote')}</span></div>
          <div class="b06-banner-acts">
            <button type="button" class="btn btn--s btn--brand-soft" id="b06-int-quote">${txt('去定制询价', 'Custom quote')}</button>
          </div>
        </div>`;
    }
    if (st.intercept.kind === 'error') {
      return `
        <div class="b06-banner b06-banner--warn" style="margin-bottom:16px">
          <div class="b06-banner-l">${ic('alert', 'ic ic-18')}<span>${txt('核价失败，未扣款，请重试或询价', 'Price check failed. Not charged—retry or ask')}</span></div>
          <div class="b06-banner-acts">
            <button type="button" class="btn btn--s btn--line" id="b06-int-retry">${txt('重试', 'Retry')}</button>
          </div>
        </div>`;
    }
    return '';
  }

  /* ── 抽屉 A：整程线路详情（支持有班期直订 + 无班期定向询价 + 多方案 + 成人/儿童/单房差加减器） ── */
  function renderRouteDrawer(d) {
    const ov = (st.drawer && st.drawer.data) || null;
    const r = ROUTES.find((x) => x.id === st.drawer.id) || ROUTES[0];
    const sup = SUPPLIERS.find((x) => x.id === r.supId) || SUPPLIERS[0];
    const provName = (ov && ov.supName) || (isEn() ? sup.nameEn : sup.nameZh);
    const routeTitle = (ov && ov.title) || (isEn() ? r.titleEn : r.titleZh);
    const booked = st.bookedRoutes.has(r.id);
    const aiLocked = isAiBusy();
    const isOff = !!(st.intercept && st.intercept.kind === 'offshelf');
    const isReprice = !!(st.intercept && st.intercept.kind === 'reprice');

    const hasPrice = typeof r.price === 'number' && r.price > 0;
    const canDirectBook = !!(r.hasValidDep && hasPrice);
    const activePlan = (r.plans || []).find((p) => p.id === st.routePlanId) || { delta: 0 };
    const adultUnit = hasPrice ? r.price + (activePlan.delta || 0) : 0;
    const childUnit = hasPrice && r.childPrice > 0 ? r.childPrice + Math.round((activePlan.delta || 0) * 0.6) : 0;
    const addonsOrig = (r.addons || []).reduce((sum, a) => sum + ((a.mandatory || st.rAddons.has(a.id)) ? a.price : 0), 0);
    const depPicked = canDirectBook && st.depIdx >= 0 && r.deps[st.depIdx] && !r.deps[st.depIdx].full ? r.deps[st.depIdx] : null;
    const readyToBook = !!(canDirectBook && depPicked && st.rAdults >= 1 && !isOff);
    const origTotal = readyToBook
      ? (adultUnit * st.rAdults + childUnit * st.rChildren + (r.singleSupPrice || 0) * st.rSingleSup + addonsOrig)
      : adultUnit;
    const dispTotal = hasPrice ? fmtTotalDisplay(isReprice ? st.intercept.newOrig : origTotal, r.origCur, 'bar') : { html: '', plain: '', cross: false, origExact: '' };
    const fbCount = st.feedbackCounts[r.id] || 0;
    const isGand = r.id === 'gandongbei-5d';
    const isJx6 = r.id === 'jiangxi-6d';
    const baseChapters = isGand ? GANDONGBEI_CHAPTERS : (isJx6 ? JIANGXI6D_CHAPTERS : ROUTE_CHAPTERS);
    const routeChapters = baseChapters
      .map((ch) => ({ ...ch, days: ch.days.filter((dy) => dy.day <= (r.days || 6)) }))
      .filter((ch) => ch.days.length > 0);

    let bottomLeftSub = '';
    if (!canDirectBook) {
      bottomLeftSub = txt('实际价格以服务商确认为准', 'Final price confirmed by supplier');
    } else if (!depPicked) {
      bottomLeftSub = txt('请先选择出发班期', 'Select a departure date first');
    } else if (st.rAdults < 1) {
      bottomLeftSub = txt('请先选择出行人数', 'Select number of travellers first');
    } else {
      const baseMeta = txt(
        `${st.rAdults} 成人${st.rChildren ? ` · ${st.rChildren} 儿童` : ''}${st.rSingleSup ? ` · ${st.rSingleSup} 份单房差` : ''}`,
        `${st.rAdults} ${st.rAdults === 1 ? 'adult' : 'adults'}${st.rChildren ? ` · ${st.rChildren} child` : ''}${st.rSingleSup ? ` · ${st.rSingleSup} single room` : ''}`
      );
      bottomLeftSub = dispTotal.cross
        ? txt(`仅供参考，实付 ${dispTotal.origExact}（以发卡行汇率为准）`, `Approx. Charged in ${dispTotal.origExact} at card rate`)
        : baseMeta;
    }

    d.innerHTML = `
      <div class="b06-drawer-top">
        ${drawerTopControlsHtml()}
        <div class="b06-drawer-tabs">
          <button type="button" class="tab is-on" data-b06-to="b06-r-top">${txt('概览', 'Overview')}</button>
          <button type="button" class="tab" data-b06-to="b06-r-it">${txt('每日行程', 'Itinerary')}</button>
          ${canDirectBook ? `<button type="button" class="tab" data-b06-to="b06-r-dep">${txt('班期', 'Dates')}</button>` : ''}
          <button type="button" class="tab" data-b06-to="b06-r-pol">${txt('费用与退改', 'Policies')}</button>
        </div>
        <div class="b06-drawer-top-acts">
          <button type="button" class="b06-ai-ask" id="b06-r-ai" ${aiLocked ? 'disabled' : ''}><svg aria-hidden="true"><use href="#cat"/></svg><span>${txt('问 AI', 'Ask AI')}</span></button>
        </div>
      </div>

      <div class="b06-drawer-scroll">
        <div class="b06-drawer-wrap">
          ${renderInterceptTopBanner('all')}
          <section id="b06-r-top">
            <h1 style="font-size:30px;line-height:36px;text-wrap:balance">${esc(routeTitle)}</h1>
            <div class="b06-prov-row">
              <button type="button" class="b06-prov-btn" id="b06-open-prov">
                ${ic('verified', 'ic ic-16 is-ok')}
                <strong>${esc(provName)}</strong>
                ${ic('chev', 'ic ic-16')}
              </button>
              ${isFallbackEn() ? DV.ui.tag({ text: 'Shown in English', cls: 'tag--upd b06-tag-muted' }) : ''}
            </div>
            <div class="b06-rmeta-line num">
              <span class="b06-rmeta-item"><strong>${esc(isEn() ? r.eyebrowEn : r.eyebrowZh)}</strong></span>
              <span class="b06-rmeta-item">${ic('check', 'ic')}<span>${esc(isEn() ? r.specsEn : r.specsZh)}</span></span>
            </div>
            <div class="b06-rmap-host" id="b06-route-map"></div>
          </section>

          <section class="b06-sec" id="b06-r-it">
            <div class="b06-sec-head">
              <h2>${txt('每日行程', 'Day-by-day')}</h2>
              <span>${txt('点击地图站点或日期快速定位', 'Click any pin or day to jump')}</span>
            </div>
            <div class="b06-rdstrip">
              <div class="b06-rdstrip-groups">
                ${routeChapters.map((ch) => `
                  <div class="b06-rdstrip-grp">
                    <span class="b06-rdstrip-city">${esc(isEn() ? ch.shortEn : ch.shortZh)}</span>
                    <div class="b06-rdstrip-days">
                      ${ch.days.map((dy) => `
                        <button type="button" class="b06-rdstrip-day${dy.day === st.activeDay ? ' is-on' : ''}" data-jday="${dy.day}" data-jcity="${ch.num}">
                          <b>D${dy.day}</b><span>${esc(isEn() ? dy.tagEn : dy.tagZh)}</span>
                        </button>`).join('')}
                    </div>
                  </div>`).join('')}
              </div>
            </div>
            <div class="b06-rflow">
              ${routeChapters.map((ch) => `
                ${ch.legBefore ? `
                  <div class="b06-rleg-row">
                    <span class="b06-rrail-ic" aria-hidden="true">${ic(ch.legBefore.icon, 'ic')}</span>
                    <div class="b06-rleg-pill">
                      <div class="b06-rleg-main"><strong>${esc(isEn() ? ch.legBefore.routeEn : ch.legBefore.routeZh)}</strong><span>${esc(isEn() ? ch.legBefore.metaEn : ch.legBefore.metaZh)}</span></div>
                      <span class="b06-rleg-dur num">${ic('clock', 'ic')}${esc(isEn() ? ch.legBefore.durEn : ch.legBefore.durZh)}</span>
                    </div>
                  </div>` : ''}
                <section class="b06-rcity${ch.num === st.activeCity ? ' is-active' : ''}" id="b06-rcity-${ch.num}">
                  <span class="b06-rcity-badge num" aria-hidden="true">${ch.num}</span>
                  <div class="b06-rbento${ch.bento.length === 2 ? ' b06-rbento--2' : ''}">
                    ${ch.bento.map((src) => `<div class="b06-rbento-i"><img src="${src}" alt=""></div>`).join('')}
                  </div>
                  <div class="b06-rcity-hd">
                    <div class="b06-rcity-hd-top">
                      <h3>${esc(isEn() ? ch.cityEn : ch.cityZh)}</h3>
                      <span class="b06-rcity-nights num">${esc(isEn() ? ch.nightsEn : ch.nightsZh)}</span>
                    </div>
                    <p class="b06-rcity-desc">${esc(isEn() ? ch.introEn : ch.introZh)}</p>
                  </div>
                  <div class="b06-rstay">
                    <span class="b06-rstay-rail" aria-hidden="true">${ic('bed', 'ic')}</span>
                    <div class="b06-rstay-ph"><img src="${ch.stay.img}" alt=""></div>
                    <div class="b06-rstay-copy">
                      <span class="b06-rstay-eyebrow">${esc(isEn() ? ch.stay.eyeEn : ch.stay.eyeZh)}</span>
                      <strong>${esc(isEn() ? ch.stay.nameEn : ch.stay.nameZh)}</strong>
                      <span>${esc(isEn() ? ch.stay.metaEn : ch.stay.metaZh)}</span>
                    </div>
                  </div>
                  ${ch.days.map((dy) => `
                    <div class="b06-rday-grp" id="b06-rday-${dy.day}">
                      <div class="b06-rday-hd">
                        <strong>${esc(isEn() ? dy.labelEn : dy.labelZh)}</strong>
                        <span class="b06-rday-meal">${ic('fork', 'ic')}${esc(isEn() ? dy.mealEn : dy.mealZh)}</span>
                      </div>
                      <div class="b06-rstops">
                        ${dy.stops.map((sp) => `
                          <div class="b06-rstop">
                            <span class="b06-rstop-rail" aria-hidden="true">${ic(sp.icon, 'ic')}</span>
                            <div class="b06-rstop-ph"><img src="${sp.img}" alt=""></div>
                            <div class="b06-rstop-copy">
                              <div class="b06-rstop-top"><strong>${esc(isEn() ? sp.nameEn : sp.nameZh)}</strong><small>${esc(isEn() ? sp.tagEn : sp.tagZh)}</small></div>
                              <p>${esc(isEn() ? sp.descEn : sp.descZh)}</p>
                            </div>
                          </div>`).join('')}
                      </div>
                    </div>`).join('')}
                </section>`).join('')}
            </div>
          </section>

          ${canDirectBook ? `
            <section class="b06-sec" id="b06-r-dep">
              <div class="b06-sec-head">
                <h2>${txt('班期与人数', 'Dates & travellers')}</h2>
                <span>${txt('仅对本单生效，不改原行程', 'For this booking only—won’t edit your trip')}</span>
              </div>
              ${r.plans.length > 1 ? `
                <div class="b06-plans" role="radiogroup" aria-label="${txt('价格方案', 'Price plan')}">
                  ${r.plans.map((p) => {
                    const on = p.id === st.routePlanId;
                    return `<button type="button" class="chip chip--s${on ? ' is-on' : ''}" role="radio" aria-checked="${on}" data-b06-plan="${p.id}" ${st.checking ? 'disabled' : ''}>${esc(isEn() ? p.en : p.zh)}</button>`;
                  }).join('')}
                </div>` : ''}
              <div class="b06-deps num">
                ${r.deps.map((dp, idx) => {
                  const on = idx === st.depIdx;
                  return `
                    <button type="button" class="b06-dep${on ? ' is-on' : ''}" data-b06-dep="${idx}" ${dp.full || st.checking ? 'disabled' : ''}>
                      <span class="b06-dep-top"><span>${esc(isEn() ? dp.dateEn : dp.dateZh)}</span>${on ? DV.ui.tag({ text: txt('已选', 'Selected'), cls: 'tag--upd' }) : ''}</span>
                      ${dp.full
                        ? `<strong style="font-size:15px">${txt('已满', 'Full')}</strong><span class="b06-route-sub">${txt('选其他日期', 'Pick another date')}</span>`
                        : `${fmtCardPrice(adultUnit, r.origCur, 'card', txt(' / 成人', ' / adult'))}<span class="b06-route-sub">${childUnit ? txt(`儿童 ${fmtRaw(unitInDisplay(childUnit, r.origCur).val, curCode())}`, `Child ${fmtRaw(unitInDisplay(childUnit, r.origCur).val, curCode())}`) : txt('可订', 'Available')}</span>`}
                    </button>`;
                }).join('')}
              </div>

              <div class="b06-qty-list" style="margin-top:16px">
                <div class="b06-qty-row">
                  <div class="b06-qty-copy">
                    <strong>${txt('成人', 'Adults')}</strong>
                    <span>${fmtRaw(unitInDisplay(adultUnit, r.origCur).val, curCode())}${txt(' / 人', ' / person')}</span>
                  </div>
                  <div class="stepper" role="group" aria-label="${txt('成人人数', 'Adults')}">
                    <button type="button" data-rstep="adult:-1" ${st.rAdults <= 0 || st.checking ? 'disabled' : ''} aria-label="${txt('减少成人', 'Fewer adults')}">${ic('minus', 'ic ic-16')}</button>
                    <output class="num">${st.rAdults}</output>
                    <button type="button" data-rstep="adult:1" ${st.rAdults >= 20 || st.checking ? 'disabled' : ''} aria-label="${txt('增加成人', 'More adults')}">${ic('plus', 'ic ic-16')}</button>
                  </div>
                </div>
                ${childUnit > 0 ? `
                  <div class="b06-qty-row">
                    <div class="b06-qty-copy">
                      <strong>${txt('儿童', 'Children')}</strong>
                      <span>${fmtRaw(unitInDisplay(childUnit, r.origCur).val, curCode())}${txt(' / 人', ' / person')}</span>
                    </div>
                    <div class="stepper" role="group" aria-label="${txt('儿童人数', 'Children')}">
                      <button type="button" data-rstep="child:-1" ${st.rChildren <= 0 || st.checking ? 'disabled' : ''} aria-label="${txt('减少儿童', 'Fewer children')}">${ic('minus', 'ic ic-16')}</button>
                      <output class="num">${st.rChildren}</output>
                      <button type="button" data-rstep="child:1" ${st.rChildren >= 20 || st.checking ? 'disabled' : ''} aria-label="${txt('增加儿童', 'More children')}">${ic('plus', 'ic ic-16')}</button>
                    </div>
                  </div>` : ''}
                ${r.singleSupPrice > 0 && st.rAdults >= 1 ? `
                  <div class="b06-qty-row">
                    <div class="b06-qty-copy">
                      <strong>${txt('单房差', 'Single supplement')}</strong>
                      <span>${fmtRaw(unitInDisplay(r.singleSupPrice, r.origCur).val, curCode())}${txt(' / 份 · 1 人默认独住，多人可按需增选', ' / room · required for 1 adult')}</span>
                    </div>
                    <div class="stepper" role="group" aria-label="${txt('单房差份数', 'Single supplement')}">
                      <button type="button" data-rstep="sup:-1" ${(st.rAdults === 1 ? st.rSingleSup <= 1 : st.rSingleSup <= 0) || st.checking ? 'disabled' : ''} aria-label="${txt('减少单房差', 'Fewer single rooms')}">${ic('minus', 'ic ic-16')}</button>
                      <output class="num">${st.rSingleSup}</output>
                      <button type="button" data-rstep="sup:1" ${st.rSingleSup >= st.rAdults || st.checking ? 'disabled' : ''} aria-label="${txt('增加单房差', 'More single rooms')}">${ic('plus', 'ic ic-16')}</button>
                    </div>
                  </div>` : ''}
              </div>
              ${r.addons.length ? renderAddonList(r.addons, st.rAddons, r.origCur, 'raddon') : ''}
            </section>` : `
            <section class="b06-sec">
              <div class="b06-sec-head">
                <h2>${txt('日期与报价', 'Dates & quote')}</h2>
                <span>${hasPrice ? txt('当前暂无可直订班期，可直接向服务商询价', 'No fixed dates listed—ask the supplier directly') : txt('本路线按出行日期与人数一团一议，可直接向服务商询价', 'Quoted by date & group size—ask the supplier directly')}</span>
              </div>
            </section>`}

          <section class="b06-sec" id="b06-r-pol">
            <div class="b06-sec-head"><h2>${txt('费用与退改', 'Included & cancellation')}</h2></div>
            <div class="b06-inc">
              <div>
                <h3>${txt('包含', 'Included')}</h3>
                <ul>
                  <li>${ic('check', 'ic ic-18 y')}<span>${txt(`${r.nights} 晚精选酒店（含每日早餐）`, `${r.nights} nights boutique stay with breakfast`)}</span></li>
                  <li>${ic('check', 'ic ic-18 y')}<span>${txt('行程内首道门票与当地交通', 'Listed entries & local transport')}</span></li>
                  <li>${ic('check', 'ic ic-18 y')}<span>${txt('持证英语导游与全部税费', 'Licensed English guide & all taxes')}</span></li>
                </ul>
              </div>
              <div>
                <h3>${txt('不含', 'Not included')}</h3>
                <ul>
                  <li>${ic('minus', 'ic ic-18 n')}<span>${txt('往返中国机票与签证费', 'International flights & visa')}</span></li>
                  <li>${ic('minus', 'ic ic-18 n')}<span>${txt('未注明餐食与个人消费', 'Unlisted meals & personal costs')}</span></li>
                </ul>
              </div>
            </div>
            <div class="b06-cxl">
              <ol class="b06-cxl-line">
                <li class="is-ok"><b>${txt('全额退款', 'Full refund')}</b><span class="num">${txt('出发前 7 天 23:59 前（UTC+8）', '7+ days ahead (UTC+8)')}</span></li>
                <li><b>${txt('退 50%', '50% refund')}</b><span class="num">${txt('出发前 3–6 天', '3–6 days ahead')}</span></li>
                <li><b>${txt('不可退', 'Non-refundable')}</b><span class="num">${txt('出发前 72 小时内', 'Within 72h')}</span></li>
              </ol>
              <div class="b06-pol-foot">
                <span>${txt('下单后由商家确认，退改按北京时间计', 'Confirmed by supplier · Beijing Time')}</span>
                <button type="button" class="u" id="b06-fb-btn" ${fbCount >= 3 ? 'disabled' : ''}>${fbCount >= 3 ? txt('今日已反馈', 'Feedback sent') : txt('信息有误？反馈', 'Report an issue')}</button>
              </div>
            </div>
          </section>
        </div>
      </div>

      <div class="b06-drawer-bottom-wrap">
        ${isReprice ? renderRepriceBanner(st.intercept) : ''}
        <div class="b06-drawer-bottom">
          <div class="b06-drawer-bottom-l">
            <span>${!hasPrice ? `<strong class="b06-ponreq">${txt('询价核实', 'Price on request')}</strong>` : (readyToBook || isReprice ? dispTotal.html : fmtCardPrice(adultUnit, r.origCur, 'bar', txt(' 起 / 人', ' / person')))}</span>
            <span class="sub">${esc(bottomLeftSub)}</span>
          </div>
          <div class="b06-drawer-bottom-acts">
            ${isReprice ? `
              <button type="button" class="btn btn--m btn--line" id="b06-reprice-no">${txt('暂不预订', 'Not now')}</button>
              <button type="button" class="btn btn--l btn--brand${st.checking ? ' is-loading' : ''}" id="b06-reprice-go" ${st.checking ? 'disabled' : ''}>${st.checking ? `<i class="spin"></i>${txt('校验中…', 'Checking…')}` : txt('按新价继续预订', 'Continue at new price')}</button>
            ` : (canDirectBook ? `
              <button type="button" class="btn btn--m btn--line" id="b06-r-custom" ${aiLocked || st.checking ? 'disabled' : ''}>${txt('询价', 'Request quote')}</button>
              <button type="button" class="btn btn--l ${booked ? 'btn--brand-soft' : 'btn--brand'}${st.checking ? ' is-loading' : ''}" id="b06-r-book" ${(!readyToBook && !booked) || aiLocked || st.checking ? 'disabled' : ''}>
                ${st.checking ? `<i class="spin"></i>${txt('校验中…', 'Checking…')}` : (isOff ? txt('已下架', 'Unavailable') : (booked ? txt('查看订单', 'View order') : txt('立即预订', 'Book now')))}
              </button>
            ` : `
              <button type="button" class="btn btn--l btn--brand" id="b06-r-custom" ${aiLocked ? 'disabled' : ''}>${txt('向该服务商询价', 'Ask this supplier')}</button>
            `)}
          </div>
        </div>
      </div>`;

    bindDrawerChrome(d);
    bindInterceptActions(d, r.id, 'all', routeTitle);
    const scrollToEl = (el) => {
      const sc = $('.b06-drawer-scroll', d);
      if (sc && el) sc.scrollTo({ top: Math.max(0, Math.round(el.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - 16)), behavior: 'smooth' });
    };

    const mapHost = $('#b06-route-map', d);
    if (mapHost && window.DVMap) {
      const mapOpts = {
        lang: isEn() ? 'en' : 'zh',
        onSelect(pt) {
          if (pt.chapter) {
            st.activeCity = pt.chapter;
            st.activeDay = pt.day || st.activeDay;
            $$('.b06-rcity', d).forEach((sec) => sec.classList.toggle('is-active', sec.id === `b06-rcity-${pt.chapter}`));
            $$('[data-jday]', d).forEach((b) => b.classList.toggle('is-on', Number(b.dataset.jday) === st.activeDay));
          }
        },
        onAction(pt) { scrollToEl(pt.day ? $(`#b06-rday-${pt.day}`, d) : $(`#b06-rcity-${pt.chapter}`, d)); },
      };
      const mapCfg = isGand ? gandongbeiMapConfig(mapOpts) : (isJx6 ? jiangxiMapConfig(mapOpts) : DVMap.huizhouRouteConfig(mapOpts));
      if (!isGand && !isJx6 && mapCfg.filters && mapCfg.filters[0] && r.days) {
        mapCfg.filters[0].label = isEn() ? `All ${r.days} days` : `全程 ${r.days} 天`;
      }
      st.routeMapInst = DVMap.mount(mapHost, mapCfg);
    }

    $$('[data-jday]', d).forEach((b) => {
      b.onclick = () => {
        st.activeDay = Number(b.dataset.jday);
        st.activeCity = Number(b.dataset.jcity);
        $$('[data-jday]', d).forEach((x) => x.classList.toggle('is-on', x === b));
        $$('.b06-rcity', d).forEach((sec) => sec.classList.toggle('is-active', sec.id === `b06-rcity-${st.activeCity}`));
        if (st.routeMapInst) st.routeMapInst.selectPoint(st.activeCity === 1 ? 'c1-hc' : (st.activeCity === 2 ? 'c2-wy' : 'c3-jdz'), { openCallout: true });
        scrollToEl($(`#b06-rday-${st.activeDay}`, d));
      };
    });

    // 点服务商名进企业档案抽屉（全局最多 1 层返回栈：若当前已在返栈内则清空防套娃）
    $('#b06-open-prov', d).onclick = () => openDrawer('supplier', r.supId, null, { returnTo: st.drawer.returnTo ? null : { type: 'route', id: r.id, data: ov } });
    $('#b06-r-ai', d).onclick = () => attachAiContext(routeTitle, { type: 'route', id: r.id, data: ov });
    $('#b06-fb-btn', d)?.addEventListener('click', () => openFeedbackModal(r.id, routeTitle));

    $$('[data-b06-plan]', d).forEach((b) => { b.onclick = () => { st.routePlanId = b.dataset.b06Plan; st.intercept = null; renderDrawer(); }; });
    $$('[data-b06-dep]', d).forEach((b) => { b.onclick = () => { st.depIdx = Number(b.dataset.b06Dep); st.intercept = null; renderDrawer(); }; });
    $$('[data-rstep]', d).forEach((b) => {
      b.onclick = () => {
        const [k, deltaStr] = b.dataset.rstep.split(':');
        const delta = Number(deltaStr);
        if (k === 'adult') {
          st.rAdults = Math.max(0, Math.min(20, st.rAdults + delta));
          if (st.rAdults === 1) st.rSingleSup = 1;
          else if (st.rSingleSup > st.rAdults) st.rSingleSup = st.rAdults;
        } else if (k === 'child') {
          st.rChildren = Math.max(0, Math.min(20, st.rChildren + delta));
        } else if (k === 'sup') {
          const minS = st.rAdults === 1 ? 1 : 0;
          st.rSingleSup = Math.max(minS, Math.min(st.rAdults, st.rSingleSup + delta));
        }
        st.intercept = null;
        renderDrawer();
      };
    });
    $$('[data-raddon]', d).forEach((inp) => {
      inp.onchange = () => {
        const aid = inp.dataset.raddon;
        if (inp.checked) st.rAddons.add(aid); else st.rAddons.delete(aid);
        st.intercept = null;
        renderDrawer();
      };
    });

    const quoteBtn = $('#b06-r-custom', d);
    if (quoteBtn) {
      quoteBtn.onclick = () => openSingleSupplierQuote({
        supId: r.supId,
        itemTitle: routeTitle,
        itemMeta: `${depPicked && !isExpiredMode() ? (isEn() ? depPicked.dateEn : depPicked.dateZh) : txt('日期待定', 'Dates flexible')} · ${txt(`${st.rAdults || 2} 人`, `${st.rAdults || 2} guests`)}`,
        refPriceText: hasPrice ? dispTotal.plain : '',
      });
    }
    const bookBtn = $('#b06-r-book', d);
    if (bookBtn) {
      bookBtn.onclick = () => {
        if (booked) { location.href = 'bookings.html'; return; }
        runBookValidation({
          kind: 'route', id: r.id, title: routeTitle,
          meta: `${isEn() ? depPicked.dateEn : depPicked.dateZh} · ${st.rAdults}${txt(' 成人', ' adults')}${st.rChildren ? ` · ${st.rChildren}${txt(' 儿童', ' child')}` : ''}`,
          origTotal, origCur: r.origCur,
        });
      };
    }
    bindRepriceButtons(d, { kind: 'route', id: r.id, title: routeTitle, meta: routeTitle, origTotal, origCur: r.origCur });
  }

  /* ── 抽屉 B：五类单品纯白详情抽屉（六类算价、必选附加项、撞期换日/询价、无加入行程/分享/收藏） ── */
  function renderSingleDrawer(d, itemId) {
    const ov = (st.drawer && st.drawer.data) || null;
    const s = SINGLES.find((x) => x.id === itemId) || SINGLES[0];
    const sup = SUPPLIERS.find((x) => x.id === s.supId) || SUPPLIERS[0];
    const title = (ov && ov.title) || (isEn() ? s.titleEn : s.titleZh);
    const provName = (ov && ov.supName) || (isEn() ? sup.nameEn : sup.nameZh);
    const eyebrow = isEn() ? `${s.catEn} · ${s.cityEn}` : `${s.catZh} · ${s.cityZh}`;
    const booked = st.bookedIds.has(s.id);
    const pending = !booked && st.pendingIds.has(s.id);
    const aiLocked = isAiBusy();
    const isOff = !!(st.intercept && st.intercept.kind === 'offshelf');
    const isReprice = !!(st.intercept && st.intercept.kind === 'reprice');
    const pax = tripPax();
    const fbCount = st.feedbackCounts[s.id] || 0;

    // 算价（原币种）
    const addonsOrig = (s.addons || []).reduce((sum, a) => sum + ((a.mandatory || st.sAddons.has(a.id)) ? a.price : 0), 0);
    let origTotal = 0;
    let specSummary = '';
    let zeroSelectionMsg = '';
    let softCapacityWarn = '';

    if (s.cat === 'hotel') {
      const rm = s.specs.find((x) => x.id === st.sSpecId) || s.specs[0];
      origTotal = rm.price * st.sQty * st.sNights + addonsOrig;
      specSummary = txt(`${st.sQty} 间 · ${st.sNights} 晚`, `${st.sQty} ${st.sQty === 1 ? 'room' : 'rooms'} · ${st.sNights} ${st.sNights === 1 ? 'night' : 'nights'}`);
      if (pax > 0 && st.sQty * rm.maxGuests < pax) softCapacityWarn = txt('房间可住人数少于行程人数，请核对', 'Rooms hold fewer guests than your trip');
    } else if (s.cat === 'activity') {
      let totCnt = 0;
      s.tickets.forEach((tk) => { const n = st.sTicketCounts[tk.id] || 0; totCnt += n; origTotal += tk.price * n; });
      if (totCnt === 0) zeroSelectionMsg = txt('请至少选择 1 张票', 'Select at least 1 ticket');
      else origTotal += addonsOrig;
      specSummary = txt(`${totCnt} 张票`, `${totCnt} ${totCnt === 1 ? 'ticket' : 'tickets'}`);
    } else if (s.cat === 'transfer') {
      const vh = (s.vehicles || []).find((x) => x.id === st.sSpecId) || s.vehicles[0];
      origTotal = vh.price * st.sQty + addonsOrig;
      specSummary = txt(`${isEn() ? vh.en : vh.zh} × ${st.sQty} 辆`, `${isEn() ? vh.en : vh.zh} × ${st.sQty}`);
    } else if (s.cat === 'charter') {
      const vh = (s.vehicles || []).find((x) => x.id === st.sSpecId) || s.vehicles[0];
      origTotal = vh.price * st.sQty * st.sDays + addonsOrig;
      specSummary = txt(`${st.sQty} 辆 · ${st.sDays} 天`, `${st.sQty} car · ${st.sDays}d`);
    } else if (s.cat === 'guide' || s.cat === 'interpreter') {
      const dur = (s.durations || []).find((x) => x.id === st.sSpecId) || s.durations[0];
      const mult = dur.isHalf ? st.sDays * st.sHalfQty : st.sDays;
      origTotal = dur.price * st.sQty * mult + addonsOrig;
      const roleWord = s.cat === 'guide' ? txt('名导游', 'guide') : txt('名译员', 'interpreter');
      specSummary = dur.isHalf
        ? txt(`${st.sQty} ${roleWord} · ${mult} 个半天`, `${st.sQty} ${roleWord} · ${mult} half-days`)
        : txt(`${st.sQty} ${roleWord} · ${st.sDays} 天`, `${st.sQty} ${roleWord} · ${st.sDays}d`);
    }

    const canBook = !st.sDateUnpicked && !st.sDateConflict && !zeroSelectionMsg && !isOff;
    const dispTotal = fmtTotalDisplay(isReprice ? st.intercept.newOrig : origTotal, s.origCur, 'bar');
    const dateBtnText = st.sDateUnpicked
      ? txt('选择出行日期', 'Select dates')
      : (s.cat === 'hotel'
        ? `${fmtDateShort(st.sCheckIn)} – ${fmtDateShort(st.sCheckOut)} · ${st.sNights}${txt(' 晚', 'N')}`
        : ((s.cat === 'charter' || s.cat === 'guide' || s.cat === 'interpreter') && st.sDays > 1
          ? `${fmtDateShort(st.sCheckIn)} · ${st.sDays}${txt(' 天', 'd')}`
          : fmtDateShort(st.sCheckIn)));

    let bottomSub = '';
    if (st.sDateUnpicked) bottomSub = txt('请先选择出行日期', 'Select dates first');
    else if (st.sDateConflict) bottomSub = txt('所选日暂不可订', 'Unavailable on your dates');
    else if (zeroSelectionMsg) bottomSub = zeroSelectionMsg;
    else if (dispTotal.cross) bottomSub = txt(`仅供参考，实付 ${dispTotal.origExact}（以发卡行汇率为准）`, `Approx. Charged in ${dispTotal.origExact} at card rate`);
    else bottomSub = `${specSummary} · ${txt('含税', 'taxes incl.')}`;

    d.innerHTML = `
      <div class="b06-drawer-top">
        ${drawerTopControlsHtml()}
        <div class="b06-drawer-tabs">
          <button type="button" class="tab is-on" data-b06-to="b06-s-top">${txt('概览', 'Overview')}</button>
          <button type="button" class="tab" data-b06-to="b06-s-spec">${txt('日期与规格', 'Options')}</button>
          <button type="button" class="tab" data-b06-to="b06-s-pol">${txt('退改与须知', 'Policies')}</button>
        </div>
        <div class="b06-drawer-top-acts">
          <button type="button" class="b06-ai-ask" id="b06-s-ai" ${aiLocked ? 'disabled' : ''}><svg aria-hidden="true"><use href="#cat"/></svg><span>${txt('问 AI', 'Ask AI')}</span></button>
        </div>
      </div>

      <div class="b06-drawer-scroll">
        <div class="b06-drawer-wrap">
          ${renderInterceptTopBanner(s.cat)}
          <section id="b06-s-top">
            ${s.cat === 'hotel' ? `
              <div class="b06-gal">
                <div class="b06-gal-i"><img src="${s.img}" alt="${esc(title)}"></div>
                <div class="b06-gal-i"><img src="img/pool-room-bath.jpg" alt=""></div>
                <div class="b06-gal-i"><img src="img/pool-room-wood.jpg" alt=""></div>
                <div class="b06-gal-i"><img src="img/pool-doorway-tree.jpg" alt=""></div>
                <div class="b06-gal-i"><img src="img/pool-tea-set.jpg" alt=""></div>
              </div>` : `
              <div class="b06-gal b06-gal--single"><div class="b06-gal-i"><img src="${s.img}" alt="${esc(title)}"></div></div>`}
            <p class="sub">${esc(eyebrow)}</p>
            <h1 style="font-size:30px;line-height:36px;margin-top:4px;text-wrap:balance">${esc(title)}</h1>
            <div class="b06-prov-row">
              <button type="button" class="b06-prov-btn" id="b06-s-prov">
                ${ic('verified', 'ic ic-16 is-ok')}
                <strong>${esc(provName)}</strong>
                ${ic('chev', 'ic ic-16')}
              </button>
              ${booked ? DV.ui.tag({ text: txt('已预订', 'Booked'), cls: 'tag--upd' }) : (pending ? DV.ui.tag({ text: txt('待支付', 'Payment pending'), cls: 'tag--upd b06-tag-warn' }) : '')}
              ${isFallbackEn() ? DV.ui.tag({ text: 'Shown in English', cls: 'tag--upd b06-tag-muted' }) : ''}
            </div>
            ${renderSingleFactsHtml(s)}
          </section>

          <section class="b06-sec" id="b06-s-spec">
            <div class="b06-sec-head">
              <h2>${txt('日期与规格', 'Dates & options')}</h2>
              <span>${txt('仅对本单生效，不改原行程', 'For this booking only—won’t edit your trip')}</span>
            </div>

            <div class="b06-ctrl-row" style="margin-bottom:16px">
              <div class="b06-ctrl-lbl">
                <strong>${s.cat === 'hotel' ? txt('入住与退房', 'Check-in & out') : txt('使用日期', 'Service date')}</strong>
                <span>${st.sDateUnpicked ? txt('请先选择日期核实可订与价格', 'Pick dates to check availability') : txt(`需提前 ${s.leadDays} 天预订`, `Book ${s.leadDays}+ day ahead`)}</span>
              </div>
              <div class="b06-date-ctrl">
                ${DV.ui.selectBtn({ id: 'b06-s-datebtn', icon: 'cal', text: dateBtnText, label: txt('选择日期', 'Select dates'), disabled: st.checking })}
              </div>
            </div>

            ${st.sDateConflict ? `
              <div class="b06-conflict-box" style="margin-bottom:16px">
                <div class="b06-conflict-box-l">${ic('alert', 'ic ic-18')}<span>${txt(`${dateBtnText} 暂不可订，可改选日期或发起询价`, `Unavailable on ${dateBtnText}. Change dates or request a quote`)}</span></div>
                <button type="button" class="btn btn--s btn--brand-soft" id="b06-conflict-quote" ${aiLocked ? 'disabled' : ''}>${txt('按原日期去询价', 'Request quote for my dates')}</button>
              </div>` : ''}

            ${renderSingleControlsHtml(s, pax, softCapacityWarn)}
            ${s.addons && s.addons.length ? renderAddonList(s.addons, st.sAddons, s.origCur, 'saddon') : ''}
          </section>

          <section class="b06-sec" id="b06-s-pol">
            <div class="b06-sec-head"><h2>${txt('退改与须知', 'Cancellation & notes')}</h2></div>
            <div class="b06-cxl" style="margin-top:0;padding-top:0;border-top:0">
              <ol class="b06-cxl-line b06-cxl-line--2">
                <li class="is-ok"><b>${txt('全额退款', 'Full refund')}</b><span class="num">${txt('开始前 48 小时（UTC+8）', '48h before start (UTC+8)')}</span></li>
                <li><b>${txt('不可退', 'Non-refundable')}</b><span class="num">${txt('开始前 48 小时内', 'Within 48h of start')}</span></li>
              </ol>
              ${renderHonestNoticeHtml(s)}
              <div class="b06-pol-foot">
                <span>${txt('全款含税，付款后商家 24 小时内确认', 'Tax included · supplier confirms in 24h')}</span>
                <button type="button" class="u" id="b06-fb-btn" ${fbCount >= 3 ? 'disabled' : ''}>${fbCount >= 3 ? txt('今日已反馈', 'Feedback sent') : txt('信息有误？反馈', 'Report an issue')}</button>
              </div>
            </div>
          </section>
        </div>
      </div>

      <div class="b06-drawer-bottom-wrap">
        ${isReprice ? renderRepriceBanner(st.intercept) : ''}
        <div class="b06-drawer-bottom">
          <div class="b06-drawer-bottom-l">
            <span>${canBook || isReprice ? dispTotal.html : fmtCardPrice(s.unitPrice, s.origCur, 'bar', isEn() ? s.sufEn : s.sufZh)}</span>
            <span class="sub">${esc(bottomSub)}</span>
          </div>
          <div class="b06-drawer-bottom-acts">
            ${isReprice ? `
              <button type="button" class="btn btn--m btn--line" id="b06-reprice-no">${txt('暂不预订', 'Not now')}</button>
              <button type="button" class="btn btn--l btn--brand${st.checking ? ' is-loading' : ''}" id="b06-reprice-go" ${st.checking ? 'disabled' : ''}>${st.checking ? `<i class="spin"></i>${txt('校验中…', 'Checking…')}` : txt('按新价继续预订', 'Continue at new price')}</button>
            ` : `
              ${booked || pending ? `<a class="btn btn--m btn--line" href="bookings.html">${txt('查看订单', 'View order')}</a>` : ''}
              <button type="button" class="btn btn--l btn--brand${st.checking ? ' is-loading' : ''}" id="b06-s-book" ${!canBook || aiLocked || st.checking ? 'disabled' : ''}>
                ${st.checking ? `<i class="spin"></i>${txt('校验中…', 'Checking…')}` : (isOff ? txt('已下架', 'Unavailable') : txt('立即预订', 'Book now'))}
              </button>
            `}
          </div>
        </div>
      </div>`;

    bindDrawerChrome(d);
    bindInterceptActions(d, s.id, s.cat, title);
    $('#b06-s-prov', d).onclick = () => openDrawer('supplier', s.supId, null, { returnTo: st.drawer.returnTo ? null : { type: 'single', id: s.id, data: ov } });
    $('#b06-s-ai', d).onclick = () => attachAiContext(title, { type: 'single', id: s.id, data: ov });
    $('#b06-fb-btn', d)?.addEventListener('click', () => openFeedbackModal(s.id, title));

    const conflictQ = $('#b06-conflict-quote', d);
    if (conflictQ) conflictQ.onclick = () => openCustomQuote(`${title} · ${dateBtnText}`);

    // 日期选择器（复用官方 DV.pickDate）
    const dateBtn = $('#b06-s-datebtn', d);
    if (dateBtn) {
      dateBtn.onclick = () => {
        const isRange = s.cat === 'hotel' || s.cat === 'charter' || s.cat === 'guide' || s.cat === 'interpreter';
        const minD = DV.addDays(new Date(), Math.max(1, s.leadDays || 1));
        const initStart = st.sCheckIn ? DV.toDate(st.sCheckIn) : DV.addDays(new Date(), 20);
        const initEnd = s.cat === 'hotel'
          ? DV.addDays(initStart, st.sNights)
          : DV.addDays(initStart, Math.max(0, st.sDays - 1));
        DV.pickDate({
          anchor: dateBtn,
          label: txt('选择日期', 'Select dates'),
          start: initStart,
          end: isRange ? initEnd : null,
          range: isRange,
          minDays: s.cat === 'hotel' ? 2 : 1,
          maxDays: s.cat === 'hotel' ? 30 : 14,
          minDate: minD,
          okLabel: txt('确认日期', 'Apply'),
          onOk: (startD, endD) => {
            st.sCheckIn = DV.toISO(startD);
            if (s.cat === 'hotel') {
              const eD = (endD && +endD > +startD) ? endD : DV.addDays(startD, 2);
              st.sCheckOut = DV.toISO(eD);
              st.sNights = Math.max(1, Math.round((+eD - +startD) / 86400000));
            } else if (isRange) {
              const eD = (endD && +endD >= +startD) ? endD : startD;
              st.sDays = Math.max(1, Math.round((+eD - +startD) / 86400000) + 1);
            }
            st.sDateUnpicked = false;
            st.sDateConflict = false;
            st.intercept = null;
            renderDrawer();
            toast(txt('已更新本单日期', 'Booking dates updated'));
          },
        });
      };
    }

    // 绑定单品规格、加减器、半天份数、附加服务
    $$('[data-sspec]', d).forEach((b) => { b.onclick = () => { st.sSpecId = b.dataset.sspec; st.intercept = null; renderDrawer(); }; });
    $$('[data-sqty]', d).forEach((b) => {
      b.onclick = () => {
        const delta = Number(b.dataset.sqty);
        st.sQty = Math.max(1, Math.min(10, st.sQty + delta));
        st.intercept = null;
        renderDrawer();
      };
    });
    $$('[data-tkstep]', d).forEach((b) => {
      b.onclick = () => {
        const [tid, ds] = b.dataset.tkstep.split(':');
        st.sTicketCounts[tid] = Math.max(0, Math.min(20, (st.sTicketCounts[tid] || 0) + Number(ds)));
        st.intercept = null;
        renderDrawer();
      };
    });
    $$('[data-halfqty]', d).forEach((b) => {
      b.onclick = () => { st.sHalfQty = Number(b.dataset.halfqty); st.intercept = null; renderDrawer(); };
    });
    $$('[data-saddon]', d).forEach((inp) => {
      inp.onchange = () => {
        const aid = inp.dataset.saddon;
        if (inp.checked) st.sAddons.add(aid); else st.sAddons.delete(aid);
        st.intercept = null;
        renderDrawer();
      };
    });

    const bookBtn = $('#b06-s-book', d);
    if (bookBtn) {
      bookBtn.onclick = () => runBookValidation({
        kind: 'single', id: s.id, title,
        meta: `${dateBtnText} · ${specSummary}`,
        origTotal, origCur: s.origCur,
      });
    }
    bindRepriceButtons(d, { kind: 'single', id: s.id, title, meta: `${dateBtnText} · ${specSummary}`, origTotal, origCur: s.origCur });
  }

  function renderSingleFactsHtml(s) {
    if (s.cat === 'hotel') {
      return `<div class="b06-facts">
        <div class="b06-fact is-ok">${ic('cal', 'ic ic-18')}<div><strong>${txt(`入住 ${s.checkIn} · 退房 ${s.checkOut}`, `Check-in ${s.checkIn} · Out ${s.checkOut}`)}</strong><span>${esc(isEn() ? s.facilitiesEn : s.facilitiesZh)}</span></div></div>
        <div class="b06-fact">${ic('pin', 'ic ic-18')}<div><strong>${esc(isEn() ? s.addressEn : s.addressZh)}</strong><span>${esc(isEn() ? s.metaEn : s.metaZh)}</span></div></div>
      </div>`;
    }
    if (s.cat === 'activity') {
      return `<div class="b06-facts">
        <div class="b06-fact is-ok">${ic('pin', 'ic ic-18')}<div><strong>${esc(isEn() ? s.venueEn : s.venueZh)}</strong><span>${esc(isEn() ? s.metaEn : s.metaZh)}</span></div></div>
        <div class="b06-fact">${ic('ticket', 'ic ic-18')}<div><strong>${s.entryType === 'realname' ? txt('实名入场', 'ID entry') : txt('电子票入场', 'E-ticket entry')}</strong><span>${txt('当日有效，含全部税费', 'Valid on selected date · tax incl.')}</span></div></div>
      </div>`;
    }
    if (s.cat === 'transfer' || s.cat === 'charter') {
      return `<div class="b06-facts">
        <div class="b06-fact is-ok">${ic('car', 'ic ic-18')}<div><strong>${esc(isEn() ? s.svcTypeEn : s.svcTypeZh)}</strong><span>${esc(isEn() ? s.metaEn : s.metaZh)}</span></div></div>
        <div class="b06-fact">${ic('clock', 'ic ic-18')}<div><strong>${s.overtimeZh ? esc(isEn() ? s.overtimeEn : s.overtimeZh) : txt('免费等候 60 分钟', '60-min free wait')}</strong><span>${txt('航班与具体地址在结账页填写', 'Flight & address entered at checkout')}</span></div></div>
      </div>`;
    }
    if (s.cat === 'guide') {
      return `<div class="b06-facts">
        <div class="b06-fact is-ok">${ic('lang', 'ic ic-18')}<div><strong>${esc(isEn() ? s.metaEn : s.metaZh)}</strong><span>${esc(isEn() ? s.domainEn : s.domainZh)}</span></div></div>
        <div class="b06-fact">${ic('pin', 'ic ic-18')}<div><strong>${esc(isEn() ? s.scopeEn : s.scopeZh)}</strong><span>${txt('集合地址与时间在结账页填写', 'Meeting point & time at checkout')}</span></div></div>
      </div>`;
    }
    // interpreter（仅翻译展资质说明，无超时费）
    return `<div class="b06-facts">
      <div class="b06-fact is-ok">${ic('lang', 'ic ic-18')}<div><strong>${esc(isEn() ? s.formEn : s.formZh)} · ${esc(isEn() ? s.industriesEn : s.industriesZh)}</strong><span>${s.nda ? txt('可签保密协议', 'NDA available') : ''}</span></div></div>
      <div class="b06-fact">${ic('shield', 'ic ic-18')}<div><strong>${txt('译员资质', 'Credentials')}</strong><span>${esc(isEn() ? s.qualEn : s.qualZh)}</span></div></div>
    </div>`;
  }

  function renderSingleControlsHtml(s, pax, softCapacityWarn) {
    if (s.cat === 'hotel') {
      return `
        <div class="b06-opts">
          ${s.specs.map((rm) => {
            const on = rm.id === st.sSpecId;
            return `<div class="b06-opt${on ? ' is-sel' : ''}">
              <div class="b06-opt-ph"><img src="${rm.img}" alt=""></div>
              <div class="b06-opt-copy"><strong>${esc(isEn() ? rm.en : rm.zh)}</strong><span>${esc(isEn() ? rm.subEn : rm.subZh)}</span></div>
              <div class="b06-opt-end">
                <div class="b06-opt-price num">${fmtCardPrice(rm.price, s.origCur, 'card', txt(' / 晚', ' / night'))}</div>
                ${on ? `<span class="b06-opt-picked">${ic('okfill', 'ic ic-18')}${txt('已选', 'Selected')}</span>` : `<button type="button" class="btn btn--s btn--line" data-sspec="${rm.id}" ${st.checking ? 'disabled' : ''}>${txt('选择', 'Select')}</button>`}
              </div>
            </div>`;
          }).join('')}
        </div>
        <div class="b06-qty-list" style="border-top:0">
          <div class="b06-qty-row">
            <div class="b06-qty-copy">
              <strong>${txt('间数', 'Rooms')}</strong>
              ${softCapacityWarn ? `<span class="b06-inline-note b06-inline-note--warn">${esc(softCapacityWarn)}</span>` : `<span>${txt('1–10 间', '1–10 rooms')}</span>`}
            </div>
            <div class="stepper" role="group" aria-label="${txt('房间数量', 'Rooms')}">
              <button type="button" data-sqty="-1" ${st.sQty <= 1 || st.checking ? 'disabled' : ''} aria-label="${txt('减少间数', 'Fewer rooms')}">${ic('minus', 'ic ic-16')}</button>
              <output class="num">${st.sQty}</output>
              <button type="button" data-sqty="1" ${st.sQty >= 10 || st.checking ? 'disabled' : ''} aria-label="${txt('增加间数', 'More rooms')}">${ic('plus', 'ic ic-16')}</button>
            </div>
          </div>
        </div>`;
    }
    if (s.cat === 'activity') {
      const hasChild = s.tickets.some((t) => t.role === 'child');
      return `
        <div class="b06-qty-list">
          ${s.tickets.map((tk) => {
            const cnt = st.sTicketCounts[tk.id] || 0;
            return `<div class="b06-qty-row">
              <div class="b06-qty-copy"><strong>${esc(isEn() ? tk.en : tk.zh)}</strong><span>${esc(isEn() ? tk.subEn : tk.subZh)}</span></div>
              <div class="b06-qty-end">
                <span class="num">${fmtCardPrice(tk.price, s.origCur, 'card')}</span>
                <div class="stepper" role="group" aria-label="${esc(isEn() ? tk.en : tk.zh)}">
                  <button type="button" data-tkstep="${tk.id}:-1" ${cnt <= 0 || st.checking ? 'disabled' : ''} aria-label="${txt('减少', 'Decrease')}">${ic('minus', 'ic ic-16')}</button>
                  <output class="num">${cnt}</output>
                  <button type="button" data-tkstep="${tk.id}:1" ${cnt >= 20 || st.checking ? 'disabled' : ''} aria-label="${txt('增加', 'Increase')}">${ic('plus', 'ic ic-16')}</button>
                </div>
              </div>
            </div>`;
          }).join('')}
        </div>
        ${!hasChild ? `<p class="b06-inline-note" style="margin-top:8px">${txt('无单独儿童票，请按需选成人或通用票', 'No child ticket—add adult or general tickets')}</p>` : ''}`;
    }
    if (s.cat === 'transfer' || s.cat === 'charter') {
      const fitList = (s.vehicles || []).filter((v) => pax <= 0 || v.maxPax >= pax);
      return `
        <div class="b06-opts">
          ${fitList.map((v) => {
            const on = v.id === st.sSpecId;
            return `<div class="b06-opt b06-opt--compact${on ? ' is-sel' : ''}">
              <div class="b06-opt-copy"><strong>${esc(isEn() ? v.en : v.zh)}</strong><span>${txt(`可载 ${v.maxPax} 人 · ${v.bags} 件行李`, `Up to ${v.maxPax} guests · ${v.bags} bags`)}</span></div>
              <div class="b06-opt-end">
                <div class="b06-opt-price num">${fmtCardPrice(v.price, s.origCur, 'card', s.cat === 'charter' ? txt(' / 天', ' / day') : txt(' / 趟', ' / trip'))}</div>
                ${on ? `<span class="b06-opt-picked">${ic('okfill', 'ic ic-18')}${txt('已选', 'Selected')}</span>` : `<button type="button" class="btn btn--s btn--line" data-sspec="${v.id}" ${st.checking ? 'disabled' : ''}>${txt('选择', 'Select')}</button>`}
              </div>
            </div>`;
          }).join('')}
        </div>
        <div class="b06-qty-list" style="border-top:0">
          <div class="b06-qty-row">
            <div class="b06-qty-copy"><strong>${txt('车辆数', 'Vehicles')}</strong><span>${txt('1–10 辆', '1–10 vehicles')}</span></div>
            <div class="stepper" role="group" aria-label="${txt('车辆数', 'Vehicles')}">
              <button type="button" data-sqty="-1" ${st.sQty <= 1 || st.checking ? 'disabled' : ''} aria-label="${txt('减少车辆', 'Fewer vehicles')}">${ic('minus', 'ic ic-16')}</button>
              <output class="num">${st.sQty}</output>
              <button type="button" data-sqty="1" ${st.sQty >= 10 || st.checking ? 'disabled' : ''} aria-label="${txt('增加车辆', 'More vehicles')}">${ic('plus', 'ic ic-16')}</button>
            </div>
          </div>
        </div>`;
    }
    // guide / interpreter（明确 1 名导游/译员，半天支持每日 1 或 2 份）
    const activeDur = (s.durations || []).find((x) => x.id === st.sSpecId) || s.durations[0];
    const whoLbl = s.cat === 'guide' ? txt('导游人数', 'Number of guides') : txt('译员人数', 'Number of interpreters');
    const whoSub = s.cat === 'guide' ? txt('按导游人数计，1 名最多带团 ' + s.maxPax + ' 人', `Per guide · up to ${s.maxPax} guests`) : txt('按译员人数计，默认 1 名', 'Per interpreter · default 1');
    return `
      <div class="b06-opts">
        ${s.durations.map((dur) => {
          const on = dur.id === st.sSpecId;
          return `<div class="b06-opt b06-opt--compact">
            <div class="b06-opt-copy"><strong>${esc(isEn() ? dur.en : dur.zh)}</strong></div>
            <div class="b06-opt-end">
              <div class="b06-opt-price num">${fmtCardPrice(dur.price, s.origCur, 'card')}</div>
              ${on ? `<span class="b06-opt-picked">${ic('okfill', 'ic ic-18')}${txt('已选', 'Selected')}</span>` : `<button type="button" class="btn btn--s btn--line" data-sspec="${dur.id}" ${st.checking ? 'disabled' : ''}>${txt('选择', 'Select')}</button>`}
            </div>
          </div>`;
        }).join('')}
      </div>
      <div class="b06-qty-list" style="border-top:0">
        ${activeDur.isHalf ? `
          <div class="b06-qty-row">
            <div class="b06-qty-copy"><strong>${txt('每日半天份数', 'Half-days per day')}</strong></div>
            <div class="seg-pill" role="radiogroup" aria-label="${txt('每日半天份数', 'Half-days per day')}">
              <button type="button" class="${st.sHalfQty === 1 ? 'is-on' : ''}" role="radio" aria-checked="${st.sHalfQty === 1}" data-halfqty="1">${txt('1 个半天', '1 half-day')}</button>
              <button type="button" class="${st.sHalfQty === 2 ? 'is-on' : ''}" role="radio" aria-checked="${st.sHalfQty === 2}" data-halfqty="2">${txt('2 个半天', '2 half-days')}</button>
            </div>
          </div>` : ''}
        <div class="b06-qty-row">
          <div class="b06-qty-copy"><strong>${esc(whoLbl)}</strong><span>${esc(whoSub)}</span></div>
          <div class="stepper" role="group" aria-label="${esc(whoLbl)}">
            <button type="button" data-sqty="-1" ${st.sQty <= 1 || st.checking ? 'disabled' : ''} aria-label="${txt('减少', 'Decrease')}">${ic('minus', 'ic ic-16')}</button>
            <output class="num">${st.sQty}</output>
            <button type="button" data-sqty="1" ${st.sQty >= 10 || st.checking ? 'disabled' : ''} aria-label="${txt('增加', 'Increase')}">${ic('plus', 'ic ic-16')}</button>
          </div>
        </div>
      </div>`;
  }

  function renderAddonList(addons, selectedSet, origCur, attrName) {
    return `
      <div class="b06-addon-list">
        ${addons.map((a) => {
          const on = a.mandatory || selectedSet.has(a.id);
          return `<div class="b06-addon-item">
            <label class="b06-addon-l${a.mandatory ? ' is-lock' : ''}">
              ${DV.ui.checkbox({ checked: on, disabled: a.mandatory || st.checking, attrs: `data-${attrName}="${a.id}"` })}
              <span><strong>${esc(isEn() ? a.en : a.zh)}</strong><span>${a.mandatory ? txt('每单必含', 'Included per order') : txt('按单加购', 'Optional per order')}</span></span>
            </label>
            <span class="num">+${fmtRaw(unitInDisplay(a.price, origCur).val, curCode())}</span>
          </div>`;
        }).join('')}
      </div>`;
  }

  function renderHonestNoticeHtml(s) {
    if (s.cat === 'hotel') return `<p class="sub">${txt('外宾接待与无障碍设施以预订确认为准。', 'Foreign-guest & accessibility details are confirmed on booking.')}</p>`;
    if (s.cat === 'activity' && s.entryType === 'realname') return `<p class="sub">${txt('入园须持与下单一致的护照或有效证件。', 'Bring the passport or ID matching your booking.')}</p>`;
    if (s.cat === 'transfer' || s.cat === 'charter') return `<p class="sub">${txt('上下车地址与航班/车次在下一步确认页填写。', 'Pickup address and flight/train number are entered at checkout.')}</p>`;
    return `<p class="sub">${txt('集合地址与开始时间在下一步确认页填写。', 'Meeting point and start time are entered at checkout.')}</p>`;
  }

  function renderRepriceBanner(info) {
    const oldTxt = fmtExactOrig(info.oldOrig, info.origCur);
    const newTxt = fmtExactOrig(info.newOrig, info.origCur);
    const diff = info.newOrig - info.oldOrig;
    const diffTxt = `${diff > 0 ? '+' : '−'}${fmtExactOrig(Math.abs(diff), info.origCur)}`;
    return `
      <div class="b06-reprice-bar">
        <span><strong>${txt('价格已更新，确认新价后继续', 'Price updated—confirm to continue')}</strong></span>
        <span class="num"><span class="b06-reprice-was">${esc(oldTxt)}</span><strong>${esc(newTxt)}</strong> (${esc(diffTxt)})</span>
      </div>`;
  }

  function bindRepriceButtons(d, payload) {
    const noBtn = $('#b06-reprice-no', d);
    if (noBtn) noBtn.onclick = () => { st.intercept = null; renderDrawer(); toast(txt('已刷新为最新价格', 'Updated to latest price'), { info: true }); };
    const goBtn = $('#b06-reprice-go', d);
    if (goBtn) goBtn.onclick = () => runBookValidation({ ...payload, confirmedNewPrice: true });
  }

  function bindInterceptActions(d, id, catId, title) {
    const sim = $('#b06-int-similar', d);
    if (sim) {
      sim.onclick = () => {
        st.removedIds.add(id);
        st.cat = catId || 'all';
        closeDrawer();
        renderProducts();
        $('#s-products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        toast(txt('已为你切换同类推荐', 'Showing similar options'), { info: true });
      };
    }
    const q = $('#b06-int-quote', d);
    if (q) q.onclick = () => { closeDrawer(); openCustomQuote(title); };
    const rt = $('#b06-int-retry', d);
    if (rt) rt.onclick = () => { st.intercept = null; renderDrawer(); };
  }

  /* ── 抽屉 C：服务商企业档案抽屉（B07 v2.0 · 点本城可直订服务进入整程/单品带 1 层返栈） ── */
  function renderSupplierDrawer(d, supId) {
    const s = SUPPLIERS.find((x) => x.id === supId) || SUPPLIERS[0];
    const name = isEn() ? s.nameEn : s.nameZh;

    d.innerHTML = `
      <div class="b06-drawer-top">
        ${drawerTopControlsHtml()}
        <strong style="font-size:15px;margin-left:8px">${txt('服务商档案', 'Supplier profile')}</strong>
      </div>

      <div class="b06-drawer-scroll">
        <div class="b06-drawer-wrap">
          <div class="b07-prof-hero">
            <div class="b07-prof-av"><img src="${s.avatar}" alt="${esc(name)}"></div>
            <div>
              <div class="b07-sup-h"><h2 style="font-size:22px;line-height:28px">${esc(name)}</h2>${ic('verified', 'ic ic-18 is-ok')}</div>
              <p class="b07-sup-sub" style="margin-top:4px">${esc(isEn() ? `${s.roleEn} · ${s.tzEn}` : `${s.roleZh} · ${s.tzZh}`)}</p>
              <p class="b07-sup-desc" style="margin-top:8px">${esc(isEn() ? s.descEn : s.descZh)}</p>
            </div>
          </div>

          <div class="b07-prof-creds">
            <span>${ic('check', 'ic ic-16')}${txt('营业执照已核验', 'Business licence verified')}</span>
            <span>${ic('check', 'ic ic-16')}${txt('旅游经营许可已核验', 'Tourism permit verified')}</span>
          </div>

          <dl class="b07-dl">
            <div class="b07-dl-row"><dt>${txt('服务目的地', 'Destinations')}</dt><dd>${esc((isEn() ? s.selfEn : s.selfZh).join(' · '))}<span class="b07-dl-sub">${txt('合作协同：', 'Partner: ')}${esc((isEn() ? s.partnerEn : s.partnerZh).join(' · '))}</span></dd></div>
            <div class="b07-dl-row"><dt>${txt('业务与客群', 'Segments')}</dt><dd>${esc(isEn() ? s.bizEn : s.bizZh)}</dd></div>
            <div class="b07-dl-row"><dt>${txt('团量与提前期', 'Group & lead')}</dt><dd>${esc(isEn() ? s.paxEn : s.paxZh)}</dd></div>
            <div class="b07-dl-row"><dt>${txt('导游语种', 'Languages')}</dt><dd>${esc(isEn() ? s.langsEn : s.langsZh)}</dd></div>
            <div class="b07-dl-row"><dt>${txt('服务类型', 'Services')}</dt><dd>${esc(isEn() ? s.typesEn : s.typesZh)}</dd></div>
            <div class="b07-dl-row"><dt>${txt('可定制程度', 'Customization')}</dt><dd>${esc(isEn() ? s.customEn : s.customZh)}</dd></div>
            <div class="b07-dl-row"><dt>${txt('服务承诺', 'Communication')}</dt><dd>${esc(isEn() ? s.promiseEn : s.promiseZh)}</dd></div>
          </dl>

          ${s.services.length ? `
            <div style="margin-top:24px">
              <div class="b06-sec-head" style="margin-bottom:8px">
                <h2 style="font-size:16px;line-height:22px">${txt('本城可直订服务', 'Direct-book items here')}</h2>
                <span>${txt('全款直订 · 24h 内确认', 'Full upfront · 24h confirm')}</span>
              </div>
              ${s.services.map((sv) => `
                <button type="button" class="b07-sup-mini" data-b07-djump="${sv.type}:${sv.id}">
                  <span class="ph"><img src="${sv.img}" alt=""></span>
                  <div><strong>${esc(isEn() ? sv.nameEn : sv.nameZh)}</strong><span>${esc(isEn() ? sv.subEn : sv.subZh)}</span></div>
                  <span class="num">${fmtCardPrice(sv.price, sv.origCur || 'USD', 'card', isEn() ? sv.sufEn : sv.sufZh)}</span>
                </button>`).join('')}
            </div>` : ''}

          <div class="b07-safety">${ic('shield', 'ic ic-18')}<span>${txt('站内沟通与付款可享跨境履约与退款保障。', 'Keep messaging and payments on DVGO for refund protection.')}</span></div>
        </div>
      </div>

      <div class="b06-drawer-bottom-wrap">
        <div class="b06-drawer-bottom">
          <div class="b06-drawer-bottom-l">
            <strong>${txt('免费询价', 'Free quote request')}</strong>
            <span class="sub">${txt('站内中英自动互译', 'In-app EN/ZH translation')}</span>
          </div>
          <div class="b06-drawer-bottom-acts">
            <button type="button" class="btn btn--l btn--brand" id="b07-ask-one">${txt('向这家询价', 'Request quote')}</button>
          </div>
        </div>
      </div>`;

    bindDrawerChrome(d);
    // 仅从服务商页签/询价窗直开的档案抽屉首次点进商品时，带 1 层返回栈（若本身从商品跳来，清空防套娃）
    $$('[data-b07-djump]', d).forEach((b) => {
      b.onclick = () => {
        const [tp, id] = b.dataset.b07Djump.split(':');
        const nextRet = st.drawer.returnTo ? null : { type: 'supplier', id: s.id };
        openDrawer(tp === 'route' ? 'route' : 'single', id, null, { returnTo: nextRet });
      };
    });
    $('#b07-ask-one', d).onclick = () => {
      closeDrawer();
      if (window.DVB08QuoteFlow && DVB08QuoteFlow.openQuoteDrawer) DVB08QuoteFlow.openQuoteDrawer(s.id, { locked: true });
      else toast(txt(`已向 ${name} 发送询价`, `Quote sent to ${name}`));
    };
  }

  /* ───────── 9. 历史单品直达老链接纯白居中纯展示页（#b06=legacy · 方案 A 对齐宪法） ───────── */
  function openLegacySinglePage(itemId = 'lakeside') {
    const s = SINGLES.find((x) => x.id === itemId) || SINGLES[0];
    const sup = SUPPLIERS.find((x) => x.id === s.supId) || SUPPLIERS[0];
    const title = isEn() ? s.titleEn : s.titleZh;
    const provName = isEn() ? sup.nameEn : sup.nameZh;
    const app = $('.app');
    if (app) app.hidden = true;
    document.title = `${title} · DVGO`;
    const page = document.createElement('div');
    page.id = 'b06-legacy-page';
    page.className = 'b06-legacy-page';
    page.setAttribute('role', 'region');
    page.setAttribute('aria-label', title);
    page.innerHTML = `
      <header class="b06-legacy-top">
        <a class="b06-legacy-brand" href="home.html"><svg aria-hidden="true"><use href="#cat"/></svg><span>DVGO</span></a>
        <a class="btn btn--s btn--line" href="trip.html#at=s-products">${txt('返回工作台', 'Back to workspace')}</a>
      </header>
      <div class="b06-legacy-scroll">
        <div class="b06-legacy-wrap">
          <div class="b06-gal">
            <div class="b06-gal-i"><img src="${s.img}" alt="${esc(title)}"></div>
            <div class="b06-gal-i"><img src="img/pool-room-bath.jpg" alt=""></div>
            <div class="b06-gal-i"><img src="img/pool-room-wood.jpg" alt=""></div>
            <div class="b06-gal-i"><img src="img/pool-doorway-tree.jpg" alt=""></div>
            <div class="b06-gal-i"><img src="img/pool-tea-set.jpg" alt=""></div>
          </div>
          <p class="sub">${esc(isEn() ? `${s.catEn} · ${s.cityEn}` : `${s.catZh} · ${s.cityZh}`)}</p>
          <h1 style="font-size:32px;line-height:38px;margin-top:4px">${esc(title)}</h1>
          <div class="b06-prov-row">
            <span class="b06-prov-btn">${ic('verified', 'ic ic-16 is-ok')}<strong>${esc(provName)}</strong></span>
          </div>
          ${renderSingleFactsHtml(s)}
          <section class="b06-sec">
            <div class="b06-sec-head"><h2>${txt('参考房型与价格', 'Rooms & reference rates')}</h2><span>${txt('不含行程上下文，仅供参考', 'Reference only')}</span></div>
            <div class="b06-opts">
              ${(s.specs || []).map((rm) => `
                <div class="b06-opt">
                  <div class="b06-opt-ph"><img src="${rm.img}" alt=""></div>
                  <div class="b06-opt-copy"><strong>${esc(isEn() ? rm.en : rm.zh)}</strong><span>${esc(isEn() ? rm.subEn : rm.subZh)}</span></div>
                  <div class="b06-opt-end num">${fmtCardPrice(rm.price, s.origCur, 'card', txt(' / 晚', ' / night'))}</div>
                </div>`).join('')}
            </div>
          </section>
          <section class="b06-sec">
            <div class="b06-sec-head"><h2>${txt('退改与须知', 'Policies')}</h2></div>
            ${renderHonestNoticeHtml(s)}
          </section>
        </div>
      </div>
      <footer class="b06-legacy-foot">
        <div class="b06-legacy-foot-in">
          <div>
            ${fmtCardPrice(s.unitPrice, s.origCur, 'bar', isEn() ? s.sufEn : s.sufZh)}
            <p class="sub">${txt('在行程中核实可订日期后即可下单', 'Plan a trip to check live dates and book')}</p>
          </div>
          <a class="btn btn--l btn--brand" href="home.html#q=${encodeURIComponent(isEn() ? `Plan a trip to ${s.cityEn}` : `规划${s.cityZh}行程`)}">${txt('去规划行程并预订', 'Plan a trip to book')}</a>
        </div>
      </footer>`;
    document.body.append(page);
  }

  /* ───────── 10. 初始化、对外 API 与深链路由 ───────── */
  function shouldMountShelves() {
    if (STAGE === 'vague' || STAGE === 'vague2' || STAGE === 'warmup' || H.get('intent')) return false;
    if (['vague', 'vague-city', 'biz', 'nights', 'biggroup', 'readonly', 'readonly-client'].includes(B03)) return false;
    if (window.DVB03_ACTIVE_TRIP || (H.get('tid') && H.get('tid') !== 'wuyuan')) return false;
    return true;
  }

  function getBookableForCanvas(day = 2, opts = {}) {
    const pax = opts.pax != null ? Number(opts.pax) : tripPax();
    const bizDay = !!(opts.biz && day <= 2);
    const multi = isMultiCity();
    const allowCats = new Set(['activity', 'charter', 'guide', 'interpreter']);
    return SINGLES.filter((s) => {
      if (st.removedIds.has(s.id)) return false;
      if (!multi && s.multiCityOnly) return false;
      if (!allowCats.has(s.cat)) return false;
      if (s.unavail) return false; // 画布抽屉专属剔除撞期不可订商品
      if (bizDay && s.cat === 'guide') return false; // 商务日过滤纯观光导游
      if (pax > 0) {
        if (s.cat === 'charter' && !(s.vehicles || []).some((v) => v.maxPax >= pax)) return false;
        if (s.cat === 'guide' && s.maxPax && s.maxPax < pax) return false;
      }
      return true;
    }).map((s) => {
      const { val, cross, disp } = unitInDisplay(s.unitPrice, s.origCur);
      const pre = cross ? txt('约 ', 'Approx. ') : '';
      return {
        id: s.id,
        cat: s.cat,
        img: s.img,
        title: isEn() ? s.titleEn : s.titleZh,
        meta: isEn() ? s.metaEn : s.metaZh,
        priceText: pre + fmtRaw(val, disp),
        unitText: String(isEn() ? s.sufEn : s.sufZh).trim(),
        usdEst: s.origCur === 'USD' ? s.unitPrice : Math.round(s.unitPrice / FX),
        maxPax: s.cat === 'charter' ? Math.max(...(s.vehicles || []).map((v) => v.maxPax)) : (s.maxPax || 20),
      };
    });
  }

  window.DVB06 = {
    openRoute: (id = 'huizhou-jdz', data = null, opts = {}) => openDrawer('route', id, data, opts),
    openSingle: (id = 'lakeside', data = null, opts = {}) => openDrawer('single', id, data, opts),
    openSupplier: (id = 'shanjv', data = null, opts = {}) => openDrawer('supplier', id, data, opts),
    getBookableForCanvas,
    jumpToCategory: (cat = 'all', city = 'all') => {
      st.cat = cat;
      if (isMultiCity()) st.city = city;
      renderProducts();
      if (DV.isMobile() && window.DVTRIP && DVTRIP.setView) DVTRIP.setView('trip');
      $('#s-products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    closeDrawer,
    refresh: () => { if (shouldMountShelves()) { renderProducts(); renderSuppliers(); } },
  };

  function syncDemoWorkspaceContext() {
    if (B06 === 'group') {
      $$('[data-name]').forEach((el) => { el.textContent = txt('婺源 3 日 · 10 人团', '3 days in Wuyuan · 10 guests'); });
      const mu = $('#chat .msg-user');
      if (mu) mu.textContent = txt('1月 10 人团队去婺源玩 3 天，希望节奏慢些，逛古村。', '3 days in Wuyuan in January for a 10-person group, slow pace with old villages.');
      const ml = $('#first .lead');
      if (ml) ml.innerHTML = `${txt('已为 10 人团排好婺源 3 日行程：两晚连住古城、篁岭梯田，最后一天上午品茶。', 'Your 3-day Wuyuan route for 10 travellers is ready — old-town stay, Huangling terraces, and tea tasting on the last morning.')}<span data-b03-jump="1" hidden></span>`;
      const sp = $('#segpax');
      if (sp) sp.textContent = txt('10 位旅客', '10 travellers');
      const tot = $('#total');
      if (tot) tot.textContent = txt('大团询价', 'Group quote');
      const bsub = $('#bsub');
      if (bsub) bsub.textContent = txt('10 人整趟由服务商按团核价 · 含大巴与团队房', '10 travellers · custom group quote');
    } else if (B06 === 'multicity') {
      $$('[data-name]').forEach((el) => { el.textContent = txt('婺源与景德镇 4 日', '4 days in Wuyuan & Jingdezhen'); });
      const mu = $('#chat .msg-user');
      if (mu) mu.textContent = txt('1月 2 人去婺源和景德镇玩 4 天，想逛古村和陶瓷窑口。', '4 days in Wuyuan and Jingdezhen for 2 in January — old villages and ceramic kilns.');
      const ml = $('#first .lead');
      if (ml) ml.innerHTML = `${txt('已为你排好婺源与景德镇 4 日行程：婺源连住 2 晚、景德镇 1 晚，高铁 35 分钟直达。', 'Your 4-day Wuyuan & Jingdezhen route for 2 is ready — 2 nights in Wuyuan, 1 night in Jingdezhen, linked by a 35-min train.')}<span data-b03-jump="1" hidden></span>`;
      const spl = $('#segplace');
      if (spl) spl.textContent = txt('婺源 · 景德镇', 'Wuyuan · Jingdezhen');
      const sp = $('#segpax');
      if (sp) sp.textContent = txt('2 位旅客', '2 travellers');
      const tot = $('#total');
      if (tot) tot.textContent = 'US$680–820';
      const bsub = $('#bsub');
      if (bsub) bsub.textContent = txt('2 人 4 日整趟参考 · 不含往返大交通', 'Estimate for 2 · 4 days · transport not included');
    }
  }

  setTimeout(() => {
    if (B06 === 'legacy') { openLegacySinglePage('lakeside'); return; }
    if (shouldMountShelves()) {
      syncDemoWorkspaceContext();
      setTimeout(syncDemoWorkspaceContext, 620);
      renderProducts();
      renderSuppliers();
      document.addEventListener('click', (e) => {
        if (e.target.closest('#b03-currency')) {
          setTimeout(() => { renderProducts(); renderSuppliers(); if (st.drawer) renderDrawer(); }, 30);
        }
      });
    }
    if (B06 === 'route-detail') openDrawer('route', 'huizhou-jdz');
    else if (B06 === 'route-nodate') openDrawer('route', 'gandongbei-5d');
    else if (B06 === 'route-noprice') openDrawer('route', 'jiangxi-6d');
    else if (B06 === 'single-detail') openDrawer('single', 'lakeside');
    else if (B06 === 'conflict') openDrawer('single', 'oldstreet');
    else if (B06 === 'reprice') { openDrawer('single', 'lakeside'); setTimeout(() => { st.intercept = { kind: 'reprice', oldOrig: 1270, newOrig: 1350, origCur: 'CNY' }; renderDrawer(); }, 80); }
    else if (B06 === 'offshelf') openDrawer('single', 'lakeside');
    else if (B06 === 'capfail') { openDrawer('route', 'huizhou-jdz'); setTimeout(() => { st.intercept = { kind: 'capfail' }; renderDrawer(); }, 80); }
    else if (B06 === 'feedback') { openDrawer('single', 'lakeside'); setTimeout(() => openFeedbackModal('lakeside', isEn() ? 'Lakeside Courtyard Hotel' : '湖畔庭院酒店'), 120); }
    else if (B06 === 'nopax') openDrawer('route', 'huizhou-jdz');
    else if (['group', 'multicity', 'expired', 'ai-busy'].includes(B06)) $('#s-products')?.scrollIntoView({ behavior: 'instant', block: 'start' });
    else if (B07 === 'drawer') openDrawer('supplier', 'shanjv');
  }, 220);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && st.drawer && !DV.layer) closeDrawer();
  });
})();
