/* B06（六类商品外露卡 + 纯白无卡片详情抽屉 + 真实交互地图）+ B07（服务商三层净简卡 + 企业档案抽屉）
   严格单仓增量模块：不破坏 B03/B04/B01/B02/B12，完整兼容中/英双语与独立下单闭环。 */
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
  const isEn = () => /^en/i.test((window.DVLang && DVLang.lang) || document.documentElement.lang || 'en');
  const txt = (zh, en) => (isEn() ? en : zh);
  const curCode = () => {
    const c = (window.DVB03 && DVB03.currency) ? DVB03.currency() : (localStorage.getItem('dvgo_currency') || localStorage.getItem('dvgo-cur') || 'USD');
    return c === 'CNY' ? 'CNY' : 'USD';
  };
  const fmt = (usd, tier = 'card', suf = '') => {
    const isCny = curCode() === 'CNY';
    const v = isCny ? Math.round(usd * 7.2) : usd;
    const raw = (isCny ? `CNY ${v.toLocaleString('en-US')}` : `US$${v.toLocaleString('en-US')}`) + suf;
    return `<span class="b06-pnum b06-pnum--${tier}">${DV.ui.price(raw, { tier })}</span>`;
  };
  const fmtPlain = (usd) => {
    const isCny = curCode() === 'CNY';
    const v = isCny ? Math.round(usd * 7.2) : usd;
    return isCny ? `CNY ${v.toLocaleString('en-US')}` : `US$${v.toLocaleString('en-US')}`;
  };

  /* ───────── 业务数据（100% 对齐 PRD-36 v1.6、工作台 v1.2 线路字段 & 企业档案 8 组公开项） ───────── */
  const ROUTES_SMALL = [
    {
      id: 'huizhou-jdz', img: 'img/hero.jpg',
      eyebrowZh: '6 天 5 晚 · 黄山 / 宏村 / 婺源 / 景德镇', eyebrowEn: '6 days · 5 nights · Huangshan / Hongcun / Wuyuan / Jingdezhen',
      badgeZh: '精准匹配', badgeEn: 'Best match', badgeCls: 'tag--upd is-still',
      titleZh: '徽州古村与景德镇 6 日私家线', titleEn: 'Huizhou Villages & Jingdezhen 6-Day Private Route',
      specsZh: '私家团 · 英文导游 · 商务专车 + 高铁 · 多班期可订', specsEn: 'Private tour · English guide · Car + HSR · Fixed departures',
      price: 960, subZh: '婺源山居旅行', subEn: 'Wuyuan Hillside Travel',
    },
    {
      id: 'wuyuan-3d', img: 'img/huangling.jpg',
      eyebrowZh: '3 天 2 晚 · 婺源', eyebrowEn: '3 days · 2 nights · Wuyuan',
      badgeZh: '', badgeEn: '', badgeCls: '',
      titleZh: '婺源徽州古村与梯田 3 日慢游', titleEn: 'Wuyuan Villages & Terraces 3-Day Slow Route',
      specsZh: '精品小团（≤6 人）· 含缆车与茶艺 · 可自选出发日', specsEn: 'Small group (<=6) · Cable car & tea · Flexible start date',
      price: 298, subZh: '婺源山居旅行', subEn: 'Wuyuan Hillside Travel',
    },
    {
      id: 'gandongbei-5d', img: 'img/pool-hongcun-buildings.jpg',
      eyebrowZh: '5 天 4 晚 · 婺源 / 景德镇 / 瑶里', eyebrowEn: '5 days · 4 nights · Wuyuan / Jingdezhen / Yaoli',
      badgeZh: '延伸参考', badgeEn: 'Extended option', badgeCls: 'tag--upd is-still b06-tag-warn',
      titleZh: '赣东北古村与景德镇手作陶瓷 5 日', titleEn: 'Northeast Jiangxi Villages & Pottery 5-Day Loop',
      specsZh: '私家团 · 英文服务 · 详情可微调询价', specsEn: 'Private tour · English service · Tailorable via quote',
      price: 520, subZh: '瓷都商旅定制社', subEn: 'Jingdezhen Craft & Biz Travel',
    },
  ];

  const ROUTES_LARGE = [
    {
      id: 'huizhou-group', img: 'img/pool-terrace-gold.jpg',
      eyebrowZh: '6 天 5 晚 · 黄山 / 宏村 / 婺源 / 景德镇', eyebrowEn: '6 days · 5 nights · Huangshan / Hongcun / Wuyuan / Jingdezhen',
      badgeZh: '支持包团', badgeEn: 'Private group', badgeCls: 'tag--upd is-still',
      titleZh: '徽州古村与景德镇人文 6 日团队线', titleEn: 'Huizhou & Jingdezhen Heritage 6-Day Group Route',
      specsZh: '团体行程 · 10–30 人 · 33 座大巴', specsEn: 'Group tour · 10–30 guests · 33-seat coach',
      subZh: '婺源山居旅行 · 按人数与房型核价', subEn: 'Wuyuan Hillside Travel · Quoted by group size',
    },
    {
      id: 'jdz-buyer-group', img: 'img/pool-brick-roofs.jpg',
      eyebrowZh: '5 天 4 晚 · 景德镇 / 瑶里', eyebrowEn: '5 days · 4 nights · Jingdezhen / Yaoli',
      badgeZh: '支持包团', badgeEn: 'Private group', badgeCls: 'tag--upd is-still',
      titleZh: '景德镇陶瓷采购与窑口考察 5 日专团', titleEn: 'Jingdezhen Kiln & Sourcing 5-Day Delegation',
      specsZh: '团体行程 · 8–24 人 · 考斯特专车', specsEn: 'Group tour · 8–24 guests · Coaster coach',
      subZh: '瓷都商旅定制社 · 按人数与语种核价', subEn: 'Jingdezhen Craft & Biz Travel · Quoted by group & language',
    },
  ];

  const SINGLES = [
    {
      id: 'lakeside', cat: 'hotel', catZh: '酒店', catEn: 'Stay', cityZh: '婺源', cityEn: 'Wuyuan',
      img: 'img/pool-pond-house.jpg',
      titleZh: '湖畔庭院酒店', titleEn: 'Lakeside Courtyard Hotel',
      metaZh: '庭院大床房 · 可住 2 人 · 含早', metaEn: 'Courtyard King · Sleeps 2 · Breakfast',
      okZh: '四星 · 英语 / 中文服务 · 含免费 Wi-Fi', okEn: '4-star · English / Chinese · Free Wi-Fi',
      unitPrice: 86, sufZh: ' / 间·晚', sufEn: ' / room·night',
    },
    {
      id: 'huangling', cat: 'activity', catZh: '活动', catEn: 'Activity', cityZh: '婺源', cityEn: 'Wuyuan',
      img: 'img/huangling.jpg',
      titleZh: '篁岭古村含往返缆车', titleEn: 'Huangling Village & Return Cable Car',
      metaZh: '景点 · 实名入场 · 成人 / 通用票', metaEn: 'Attraction · Passport entry · Adult ticket',
      okZh: '含往返缆车 · 支持英文服务', okEn: 'Return cable car · English support',
      unitPrice: 34, sufZh: ' 起 / 人', sufEn: ' from / person',
    },
    {
      id: 'transfer', cat: 'transfer', catZh: '接送', catEn: 'Transfer', cityZh: '景德镇北站', cityEn: 'Jingdezhen N.',
      img: 'img/pool-village-reflect2.jpg',
      titleZh: '景德镇北站至婺源专车接站', titleEn: 'Jingdezhen North to Wuyuan Private Transfer',
      metaZh: '7 座商务车 · 可载 4 人 · 4 件行李', metaEn: '7-seat MPV · Up to 4 pax · 4 bags',
      okZh: '免费等候 60 分钟 · 中文 / 英语', okEn: '60-min free wait · Chinese / English',
      unitPrice: 68, sufZh: ' / 车·趟', sufEn: ' / vehicle',
    },
    {
      id: 'charter', cat: 'charter', catZh: '包车', catEn: 'Charter', cityZh: '婺源', cityEn: 'Wuyuan',
      img: 'img/pool-stone-bridge.jpg',
      titleZh: '婺源全天 7 座商务包车', titleEn: 'Wuyuan Full-Day 7-Seat Private Car',
      metaZh: '7 座商务车 · 可载 5 人 · 4 件行李', metaEn: '7-seat MPV · Up to 5 pax · 4 bags',
      okZh: '每天含 8 小时 / 100 公里', okEn: '8 hours / 100 km per day included',
      unitPrice: 118, sufZh: ' / 车·天', sufEn: ' / car·day',
    },
    {
      id: 'guide', cat: 'guide', catZh: '导游', catEn: 'Guide', cityZh: '婺源', cityEn: 'Wuyuan',
      img: 'img/pool-terrace-person.jpg',
      titleZh: '徽州古村专职英语导游', titleEn: 'Huizhou Licensed English Guide',
      metaZh: '英语 / 中文 · 半天 / 全天 · 最多 6 人', metaEn: 'EN / ZH · Half or full day · Up to 6',
      okZh: '文化历史 · 可跨城服务', okEn: 'History & heritage · Intercity ready',
      unitPrice: 85, sufZh: ' 起 / 半天', sufEn: ' from / half day',
    },
    {
      id: 'interpreter', cat: 'interpreter', catZh: '翻译', catEn: 'Interpreter', cityZh: '景德镇', cityEn: 'Jingdezhen',
      img: 'img/pool-tea-bowls.jpg',
      titleZh: '景德镇窑口与展厅商务口译', titleEn: 'Jingdezhen Kiln & Showroom Interpreter',
      metaZh: '中—英 · 商务口译 · 全天 8 小时', metaEn: 'ZH–EN · Business interpreting · 8h day',
      okZh: '消费品 / 建材家居 · 可签保密协议', okEn: 'Ceramics & trade · NDA available',
      unitPrice: 160, sufZh: ' / 天', sufEn: ' / day',
    },
  ];

  const SUPPLIERS = [
    {
      id: 'shanjv', avatar: 'img/pool-pond-house.jpg',
      nameZh: '婺源山居旅行', nameEn: 'Wuyuan Hillside Travel',
      roleZh: '驻地 婺源 · 地接社 · 可按行程定制', roleEn: 'Based in Wuyuan · Local DMC · Tailorable',
      tzZh: '北京时间 (UTC+8) · 站内中英互译', tzEn: 'Beijing Time (UTC+8) · In-app EN/ZH translation',
      descZh: '专注徽州古村慢游与外宾小团接待，自有车队与签约导游。', descEn: 'Focused on slow Huizhou village tours and international small groups with local drivers and guides.',
      selfZh: ['婺源', '景德镇', '黄山', '宏村'], selfEn: ['Wuyuan', 'Jingdezhen', 'Huangshan', 'Hongcun'],
      partnerZh: ['杭州', '上海'], partnerEn: ['Hangzhou', 'Shanghai'],
      fitsZh: [{ ok: true, t: '自营 婺源 · 景德镇 · 黄山' }, { ok: true, t: '英语 / 中文导游' }, { ok: true, t: '1–12 人私家团' }, { ok: false, t: '瑶里住宿待确认' }],
      fitsEn: [{ ok: true, t: 'Direct in Wuyuan · Jingdezhen · Huangshan' }, { ok: true, t: 'English / Chinese guides' }, { ok: true, t: '1–12 pax private' }, { ok: false, t: 'Yaoli stay to confirm' }],
      bizZh: '定制私家团 · 跟团游（接待散客 / 家庭 / 企业客户）', bizEn: 'Private custom & guided tours (FIT / family / corporate)',
      paxZh: '1–12 人 · 最短提前 3 天预订', paxEn: '1–12 guests · Min 3 days advance notice',
      langsZh: '英语 · 中文 · 日语', langsEn: 'English · Chinese · Japanese',
      typesZh: '酒店 · 门票 · 接送 · 包车 · 导游', typesEn: 'Stays · Activities · Transfers · Charter · Guides',
      customZh: '支持按行程全定制或在标准线路上调整', customEn: 'Full custom itinerary or tailor any standard route',
      promiseZh: '站内中英自动互译 · 特殊饮食与定制需求可在询价中沟通', promiseEn: 'In-app EN/ZH auto-translation · Dietary & custom notes via quote chat',
      services: [
        { id: 'lakeside', nameZh: '湖畔庭院酒店', nameEn: 'Lakeside Courtyard Hotel', subZh: '四星 · 含早 · 英语 / 中文', subEn: '4-star · Breakfast · EN / ZH', price: 86, sufZh: ' / 间·晚', sufEn: ' / room·night', img: 'img/pool-pond-house.jpg' },
        { id: 'huangling', nameZh: '篁岭古村含往返缆车', nameEn: 'Huangling Village & Cable Car', subZh: '景点 · 实名入场 · 含往返缆车', subEn: 'Attraction · Passport entry · Cable car', price: 34, sufZh: ' 起 / 人', sufEn: ' from / person', img: 'img/huangling.jpg' },
      ],
    },
    {
      id: 'nanyue', avatar: 'img/pool-tea-bowls.jpg',
      nameZh: '瓷都商旅定制社', nameEn: 'Jingdezhen Craft & Biz Travel',
      roleZh: '驻地 景德镇 · 旅行社 · 商务与全定制', roleEn: 'Based in Jingdezhen · Travel agency · Business & custom',
      tzZh: '北京时间 (UTC+8) · 站内中英互译', tzEn: 'Beijing Time (UTC+8) · In-app EN/ZH translation',
      descZh: '承接景德镇窑口考察、陶瓷采购团与外宾多语定制方案。', descEn: 'Specializes in kiln visits, ceramic sourcing trips and multilingual custom plans.',
      selfZh: ['景德镇', '瑶里', '婺源', '九江'], selfEn: ['Jingdezhen', 'Yaoli', 'Wuyuan', 'Jiujiang'],
      partnerZh: ['南昌', '黄山'], partnerEn: ['Nanchang', 'Huangshan'],
      fitsZh: [{ ok: true, t: '自营 景德镇 · 瑶里 · 婺源' }, { ok: true, t: '英语 / 法语 / 日语' }, { ok: true, t: '1–30 人 · 接企业与同业团' }],
      fitsEn: [{ ok: true, t: 'Direct in Jingdezhen · Yaoli · Wuyuan' }, { ok: true, t: 'EN / FR / JA' }, { ok: true, t: '1–30 pax · Corporate & trade' }],
      bizZh: '定制私家团 · 商务考察（接待散客 / 企业 / 组团社同业）', bizEn: 'Custom private & business delegations (FIT / corporate / trade)',
      paxZh: '1–30 人 · 最短提前 5 天预订', paxEn: '1–30 guests · Min 5 days advance notice',
      langsZh: '英语 · 法语 · 日语 · 中文', langsEn: 'English · French · Japanese · Chinese',
      typesZh: '酒店 · 用车 · 翻译 · 导游 · 活动', typesEn: 'Stays · Transfers · Interpreters · Guides · Activities',
      customZh: '支持按采购与考察日程全定制报价', customEn: 'Full custom quote by sourcing & studio schedule',
      promiseZh: '站内中英自动互译 · 按行程出具正式明细报价单', promiseEn: 'In-app EN/ZH auto-translation · Itemized formal quotes',
      services: [],
    },
    {
      id: 'wannan', avatar: 'img/pool-stone-bridge.jpg',
      nameZh: '皖南人文旅行', nameEn: 'South Anhui Heritage Travel',
      roleZh: '驻地 黄山 · 地接社 · 合作覆盖婺源', roleEn: 'Based in Huangshan · Local DMC · Partner coverage in Wuyuan',
      tzZh: '北京时间 (UTC+8) · 站内中英互译', tzEn: 'Beijing Time (UTC+8) · In-app EN/ZH translation',
      descZh: '主打黄山与宏村徽派人文路线，婺源段由本地伙伴协同承接。', descEn: 'Huizhou heritage routes around Huangshan & Hongcun, partnering locally in Wuyuan.',
      selfZh: ['黄山', '宏村'], selfEn: ['Huangshan', 'Hongcun'],
      partnerZh: ['婺源'], partnerEn: ['Wuyuan'],
      fitsZh: [{ ok: true, t: '自营 黄山 · 宏村' }, { ok: true, t: '2–16 人' }, { ok: false, t: '英语导游待确认' }, { ok: false, t: '景德镇段未覆盖' }],
      fitsEn: [{ ok: true, t: 'Direct in Huangshan · Hongcun' }, { ok: true, t: '2–16 pax' }, { ok: false, t: 'English guide to confirm' }, { ok: false, t: 'Jingdezhen not covered' }],
      bizZh: '跟团游 · 定制私家团（接待散客 / 家庭）', bizEn: 'Guided & private tours (FIT / family)',
      paxZh: '2–16 人 · 最短提前 7 天预订', paxEn: '2–16 guests · Min 7 days advance notice',
      langsZh: '中文（英语导游需确认）', langsEn: 'Chinese (English guide to confirm)',
      typesZh: '酒店 · 用车 · 导游 · 门票', typesEn: 'Stays · Transfers · Guides · Tickets',
      customZh: '可在标准线路上调整', customEn: 'Adjustable on standard routes',
      promiseZh: '站内中英自动互译沟通', promiseEn: 'In-app EN/ZH auto-translation',
      services: [],
    },
  ];

  const ROUTE_CHAPTERS = [
    {
      num: 1, cityZh: '宏村 · 徽州古村', cityEn: 'Hongcun · Huizhou Villages', shortZh: '宏村', shortEn: 'Hongcun',
      nightsZh: 'Day 1–2 · 连住 2 晚', nightsEn: 'Day 1–2 · 2 nights',
      introZh: '水墨马头墙、月沼倒影与明清八卦古村。两晚连住古村精品酒店不换房，节奏轻松不赶路。',
      introEn: 'Whitewashed gables, Moon Pond reflections and Ming–Qing villages. Two nights in one stay with no repacking.',
      legBefore: { icon: 'car', routeZh: '黄山北站 / 机场 → 宏村', routeEn: 'Huangshan North / Airport → Hongcun', metaZh: '商务专车举英文名牌接站 · 无需中国手机号', metaEn: 'Name-sign MPV pickup · No Chinese phone needed', durZh: '约 1 小时', durEn: '~1h' },
      bento: ['img/pool-hongcun-buildings.jpg', 'img/pool-stone-bridge.jpg', 'img/pool-tea-houses.jpg'],
      stay: { img: 'img/pool-room-wood.jpg', eyeZh: '住宿 · 连住 2 晚 · 四星精选', eyeEn: 'Stay · 2 nights · 4-star boutique', nameZh: '宏村月沼四星精品酒店或同级', nameEn: 'Hongcun Moon Pond Boutique Hotel or similar', metaZh: '含每日中西双早 · 外宾可住 · 内置双语地址卡', metaEn: 'Daily breakfast · Foreign passports accepted · Bilingual card' },
      days: [
        {
          day: 1, tagZh: '宏村', tagEn: 'Hongcun', labelZh: 'Day 1 · 抵达黄山与宏村初探', labelEn: 'Day 1 · Arrival & Hongcun walk', mealZh: '晚含徽州家宴', mealEn: 'Welcome dinner incl.',
          stops: [
            { icon: 'gate', img: 'img/pool-hongcun-buildings.jpg', nameZh: '宏村南湖与徽派民居步行', nameEn: 'South Lake & Huizhou Lanes Walk', tagZh: '英语导游 · 约 2 小时', tagEn: 'English guide · ~2h', descZh: '本地持证英语导游讲解古水系与承志堂木雕，避开商业购物街。', descEn: 'Licensed English guide walks you through historic canals and timber halls, skipping tourist shops.' },
            { icon: 'walk', img: 'img/pool-doorway-tree.jpg', nameZh: '月沼夜色与古村自由漫步', nameEn: 'Moon Pond Evening Stroll', tagZh: '自由活动 · 轻松节奏', tagEn: 'Free time · Easy pace', descZh: '傍晚在古村静谧巷弄慢走，含当地徽州风味晚餐。', descEn: 'Unwind along quiet evening lanes with a local Huizhou dinner included.' },
          ],
        },
        {
          day: 2, tagZh: '呈坎', tagEn: 'Chengkan', labelZh: 'Day 2 · 呈坎八卦古村与西递牌坊群', labelEn: 'Day 2 · Chengkan & Xidi Archways', mealZh: '含中西早 · 午含徽州农家菜', mealEn: 'Breakfast & lunch incl.',
          stops: [
            { icon: 'gate', img: 'img/pool-stone-bridge.jpg', nameZh: '呈坎明清古建深度导览', nameEn: 'Chengkan Ancient Village Tour', tagZh: '英语导游 · 约 3 小时', tagEn: 'English guide · ~3h', descZh: '含首道门票与私家专车衔接，错峰游览永兴湖与宝纶阁。', descEn: 'Entry tickets and private car included; visit Baolun Hall ahead of crowds.' },
            { icon: 'tea', img: 'img/pool-tea-houses.jpg', nameZh: '西递石雕牌坊与黄山毛峰茶歇', nameEn: 'Xidi Stone Archways & Tea Break', tagZh: '自由漫步 · 约 2 小时', tagEn: 'Easy walk · ~2h', descZh: '午后轻步行，在老宅茶室慢品徽州新茶。', descEn: 'Relaxed afternoon walk and fresh Maofeng tea in a courtyard teahouse.' },
          ],
        },
      ],
    },
    {
      num: 2, cityZh: '婺源 · 篁岭与古茶山', cityEn: 'Wuyuan · Huangling & Tea Hills', shortZh: '婺源', shortEn: 'Wuyuan',
      nightsZh: 'Day 3–4 · 连住 2 晚', nightsEn: 'Day 3–4 · 2 nights',
      introZh: '乘缆车上悬崖晒秋古村，清晨漫步石城晨雾廊桥并亲手体验徽州制茶。',
      introEn: 'Ride the cable car up to Huangling’s terraced village, walk Shicheng at dawn and try hand-rolling tea.',
      legBefore: { icon: 'car', routeZh: '宏村 → 婺源篁岭', routeEn: 'Hongcun → Wuyuan Huangling', metaZh: '全程私家商务车直达 · 含首道门票与往返缆车', metaEn: 'Private MPV transfer · Entry & return cable car included', durZh: '约 1.5 小时', durEn: '~1.5h' },
      bento: ['img/huangling.jpg', 'img/pool-terrace-gold.jpg', 'img/pool-village-reflect2.jpg'],
      stay: { img: 'img/pool-pond-house.jpg', eyeZh: '住宿 · 连住 2 晚 · 四星庭院', eyeEn: 'Stay · 2 nights · 4-star courtyard', nameZh: '婺源湖畔庭院酒店或同级', nameEn: 'Lakeside Courtyard Hotel or similar', metaZh: '含每日中西双早 · 外宾可住 · 步行可达古城老街', metaEn: 'Daily breakfast · Foreign passports accepted · Near old street' },
      days: [
        {
          day: 3, tagZh: '篁岭', tagEn: 'Huangling', labelZh: 'Day 3 · 篁岭悬崖晒秋古村', labelEn: 'Day 3 · Huangling Cliff Village', mealZh: '含中西早 · 午含山谷餐厅', mealEn: 'Breakfast & valley lunch incl.',
          stops: [
            { icon: 'terrace', img: 'img/huangling.jpg', nameZh: '篁岭晒秋古村与高空梯田栈道', nameEn: 'Huangling Village & Terrace Walk', tagZh: '含往返缆车 · 约 3 小时', tagEn: 'Cable car incl. · ~3h', descZh: '凭有效护照原件实名入园，英语导游随行，全程零购物停留。', descEn: 'Passport-verified entry with English guide; zero shopping stops.' },
          ],
        },
        {
          day: 4, tagZh: '石城', tagEn: 'Shicheng', labelZh: 'Day 4 · 石城晨雾廊桥与手作制茶', labelEn: 'Day 4 · Shicheng Dawn & Tea Craft', mealZh: '含中西早 · 午含茶山简餐', mealEn: 'Breakfast & tea-hill lunch incl.',
          stops: [
            { icon: 'walk', img: 'img/pool-village-reflect2.jpg', nameZh: '石城古枫林与廊桥晨步', nameEn: 'Shicheng Covered Bridge Walk', tagZh: '英语导游 · 约 2.5 小时', tagEn: 'English guide · ~2.5h', descZh: '清晨错峰入村，步幅平缓适合拍照与慢走。', descEn: 'Quiet morning stroll along stone lanes and covered bridges.' },
            { icon: 'tea', img: 'img/pool-tea-set.jpg', nameZh: '手作制茶与古街茶室体验', nameEn: 'Hands-On Tea Rolling & Tasting', tagZh: '含体验课 · 约 2 小时', tagEn: 'Workshop incl. · ~2h', descZh: '英语导游随行翻译制茶工序，无需另付小费。', descEn: 'Guided tea workshop with English translation; no tips expected.' },
          ],
        },
      ],
    },
    {
      num: 3, cityZh: '景德镇 · 千年瓷都', cityEn: 'Jingdezhen · Porcelain Capital', shortZh: '景德镇', shortEn: 'Jingdezhen',
      nightsZh: 'Day 5–6 · 1 晚', nightsEn: 'Day 5–6 · 1 night',
      introZh: '35 分钟高铁直达瓷都，走进御窑遗址博物馆、亲手拉坯并逛独立陶瓷市集。',
      introEn: 'A 35-minute high-speed train into the porcelain capital for the Imperial Kiln Museum and wheel throwing.',
      legBefore: { icon: 'train', routeZh: '婺源站 → 景德镇北站', routeEn: 'Wuyuan Stn → Jingdezhen North', metaZh: '含高铁二等座实名票与两端专车举牌接送', metaEn: '2nd-class HSR ticket & station transfers at both ends', durZh: '35 分钟', durEn: '35 min' },
      bento: ['img/pool-tea-bowls.jpg', 'img/pool-brick-roofs.jpg'],
      stay: { img: 'img/pool-room-bath.jpg', eyeZh: '住宿 · 1 晚 · 四星精品', eyeEn: 'Stay · 1 night · 4-star boutique', nameZh: '景德镇陶溪川四星精品酒店或同级', nameEn: 'Taoxichuan Boutique Hotel or similar', metaZh: '含次日中西双早 · 外宾可住 · 毗邻文创街区', metaEn: 'Breakfast incl. · Foreign passports accepted · Near studios' },
      days: [
        {
          day: 5, tagZh: '御窑', tagEn: 'Kiln', labelZh: 'Day 5 · 御窑博物馆与陶瓷拉坯', labelEn: 'Day 5 · Imperial Kiln & Pottery', mealZh: '含中西早 · 晚含窑工特色餐', mealEn: 'Breakfast & dinner incl.',
          stops: [
            { icon: 'ticket', img: 'img/pool-tea-bowls.jpg', nameZh: '御窑博物馆与拉坯手作体验', nameEn: 'Imperial Kiln Museum & Wheel Throwing', tagZh: '实名入场 · 约 3 小时', tagEn: 'Passport entry · ~3h', descZh: '含首道门票与英语陶瓷向导讲解，亲手完成一件拉坯素坯。', descEn: 'Museum entry with specialist English guide plus a hands-on wheel session.' },
          ],
        },
        {
          day: 6, tagZh: '返程', tagEn: 'Depart', labelZh: 'Day 6 · 陶溪川文创街区与专车送站', labelEn: 'Day 6 · Taoxichuan & Drop-Off', mealZh: '含中西双早', mealEn: 'Breakfast incl.',
          stops: [
            { icon: 'walk', img: 'img/pool-brick-roofs.jpg', nameZh: '陶溪川独立窑口与市集漫步', nameEn: 'Taoxichuan Art Studios & Market', tagZh: '自由活动 · 上午', tagEn: 'Free morning', descZh: '自由挑选手作瓷器，提供中英双语打包寄送指引。', descEn: 'Browse independent ceramic studios with bilingual shipping guidance.' },
          ],
        },
      ],
    },
  ];

  const DEPARTURES = [
    { dateZh: '12月9日 (周三)', dateEn: 'Wed, Dec 9', price: 960, child: 680, full: false },
    { dateZh: '12月16日 (周三)', dateEn: 'Wed, Dec 16', price: 960, child: 680, full: false },
    { dateZh: '12月23日 (周三)', dateEn: 'Wed, Dec 23', price: 960, child: 680, full: true },
  ];

  const ROOMS = [
    { id: 'courtyard', nameZh: '庭院大床房', nameEn: 'Courtyard King Room', specZh: '大床 · 最多住 2 人 · 含早', specEn: 'King bed · Sleeps 2 · Breakfast', price: 86, img: 'img/pool-room-bath.jpg' },
    { id: 'lake', nameZh: '临湖景观大床房', nameEn: 'Lake-View King Room', specZh: '大床 · 最多住 2 人 · 含早', specEn: 'King bed · Sleeps 2 · Breakfast', price: 104, img: 'img/pool-room-forest.jpg' },
    { id: 'family', nameZh: '木质家庭双床房', nameEn: 'Timber Family Twin', specZh: '双床 · 最多住 4 人 · 不含早', specEn: '2 double beds · Sleeps 4 · Room only', price: 120, img: 'img/pool-room-wood.jpg' },
  ];

  /* ───────── 模块运行态 ───────── */
  const st = {
    cat: 'all',
    groupMode: B06 === 'group' ? 'large' : 'small',
    addedItems: new Set(['lakeside']),
    bookedItems: new Set(['huangling']),
    bookedRoutes: new Set(),
    expandedSups: new Set(),
    drawer: null, // null | { type: 'route'|'single'|'supplier', id: string }
    expanded: false,
    activeDay: 1,
    activeCity: 1,
    depIdx: 0,
    singleSup: false,
    roomId: 'courtyard',
    pickupAddon: false,
    savedIds: new Set(),
    routeMapInst: null,
  };

  function detectPaxGroup() {
    if (B06 === 'group') return 'large';
    const pax = (window.DVTRIP && DVTRIP.S && DVTRIP.S.pax) || 2;
    return pax >= 7 ? 'large' : 'small';
  }

  /* ───────── 独立结账确认弹窗（复用官方 DV.openLayer modal） ───────── */
  function openCheckout({ kind, id, title, meta, usd }) {
    const el = DV.openLayer({
      kind: 'modal',
      label: txt('独立预订确认', 'Standalone booking confirmation'),
      html: `
        ${DV.X || ''}
        <h3>${txt('确认独立预订', 'Confirm standalone booking')}</h3>
        <p class="sub" style="margin-top:4px">${txt('本单直接结算，不改动你的行程规划草稿', 'Paid separately — your itinerary draft stays untouched.')}</p>
        <div class="b06-co-summary">
          <div class="b06-co-row"><span>${txt('预订项目', 'Item')}</span><strong>${esc(title)}</strong></div>
          <div class="b06-co-row"><span>${txt('规格与说明', 'Details')}</span><span>${esc(meta)}</span></div>
          <div class="b06-co-row"><span>${txt('支付方式', 'Payment')}</span><span>Visa / Mastercard · ${txt('全款含税', 'Tax included')}</span></div>
          <div class="b06-co-row b06-co-total num"><strong>${txt('实付合计（含税）', 'Total (taxes incl.)')}</strong><strong>${fmtPlain(usd)}</strong></div>
        </div>
        <div style="display:flex;gap:8px;margin-top:16px">
          <button type="button" class="btn btn--m btn--line" id="b06-co-cancel" style="flex:1">${txt('暂不下单', 'Cancel')}</button>
          <button type="button" class="btn btn--m btn--brand" id="b06-co-pay" style="flex:2">${txt('去付款', 'Pay now')} · ${fmtPlain(usd)}</button>
        </div>`,
    });
    $('#b06-co-cancel', el).onclick = () => DV.closeLayer();
    $('#b06-co-pay', el).onclick = () => {
      if (kind === 'route') st.bookedRoutes.add(id);
      else st.bookedItems.add(id);
      DV.closeLayer();
      renderProducts();
      if (st.drawer) renderDrawer();
      toast(txt('独立订单已支付，发询价时将自动核减', 'Paid — auto-deducted if you request custom quotes'));
    };
  }

  /* ───────── 商详页专属单服务商询价弹窗（锁定当前路线/商品所属唯一服务商，禁多选） ───────── */
  function openSingleSupplierQuote({ supId = 'shanjv', itemTitle, itemMeta, refPriceUsd }) {
    const sup = SUPPLIERS.find((x) => x.id === supId) || SUPPLIERS[0];
    const supName = isEn() ? sup.nameEn : sup.nameZh;
    const el = DV.openLayer({
      kind: 'modal',
      label: txt(`向 ${supName} 询价`, `Request quote from ${supName}`),
      html: `
        ${DV.X || ''}
        <h3>${txt('向该服务商询价', 'Request a quote')}</h3>
        <p class="sub" style="margin-top:4px">${txt('仅发送给本路线对应服务商，免费询价，接受报价后再付款', 'Sent only to this route’s host. Free to ask — pay only if you accept.')}</p>
        <div class="b06-q-sup">
          <div class="b06-q-sup-av"><img src="${sup.avatar}" alt="${esc(supName)}"></div>
          <div class="b06-q-sup-info">
            <div class="b06-q-sup-h"><strong>${esc(supName)}</strong>${ic('verified', 'ic ic-16')}</div>
            <span>${esc(isEn() ? `${sup.roleEn} · ${sup.tzEn}` : `${sup.roleZh} · ${sup.tzZh}`)}</span>
          </div>
        </div>
        <div class="b06-co-summary">
          <div class="b06-co-row"><span>${txt('询价路线', 'Route')}</span><strong>${esc(itemTitle)}</strong></div>
          <div class="b06-co-row"><span>${txt('规格与班期', 'Details')}</span><span>${esc(itemMeta)}</span></div>
          ${refPriceUsd ? `<div class="b06-co-row num"><span>${txt('参考价格', 'Reference price')}</span><strong>${fmtPlain(refPriceUsd)}</strong></div>` : ''}
        </div>
        <div style="margin-top:16px">
          <label for="b06-q-note" class="sub" style="display:block;margin-bottom:6px">${txt('补充调整需求（选填）', 'Adjustments or notes (optional)')}</label>
          <textarea class="ta" id="b06-q-note" rows="3" placeholder="${txt('例如：想改成 4 天、升级酒店房型、或增加接机与儿童座椅', 'e.g. shorten to 4 days, upgrade hotel, or add airport pickup')}"></textarea>
        </div>
        <div style="display:flex;gap:8px;margin-top:16px">
          <button type="button" class="btn btn--m btn--line" id="b06-q-cancel" style="flex:1">${txt('取消', 'Cancel')}</button>
          <button type="button" class="btn btn--m btn--brand" id="b06-q-send" style="flex:2">${txt('发送询价', 'Send quote request')}</button>
        </div>`,
    });
    $('#b06-q-cancel', el).onclick = () => DV.closeLayer();
    $('#b06-q-send', el).onclick = () => {
      DV.closeLayer();
      toast(txt(`已发送询价给 ${supName}，收到报价将第一时间通知你`, `Quote request sent to ${supName}`));
    };
  }

  /* ───────── 渲染 #s-products（整程路线 + 六类单品，兼容只读与空态） ───────── */
  function renderProducts() {
    const pkgGrid = $('#pkg-grid');
    const cardsBox = $('#cards');
    const catBox = $('#cat-pills');
    const seeAll = $('#seeall');
    if (!pkgGrid || !cardsBox) return;

    st.groupMode = detectPaxGroup();
    const isLarge = st.groupMode === 'large';
    const routes = isLarge ? ROUTES_LARGE : ROUTES_SMALL;

    if (DEMO !== 'pkgempty') {
      pkgGrid.className = 'b06-routes';
      pkgGrid.innerHTML = routes.map((r) => {
        const booked = st.bookedRoutes.has(r.id);
        const badge = isEn() ? r.badgeEn : r.badgeZh;
        return `
          <article class="b06-route" data-b06-route="${r.id}">
            <div class="b06-route-ph"><img src="${r.img}" alt="${esc(isEn() ? r.titleEn : r.titleZh)}"></div>
            <div class="b06-route-body">
              <div class="b06-route-top">
                <span class="b06-route-eyebrow num">${esc(isEn() ? r.eyebrowEn : r.eyebrowZh)}</span>
                ${booked ? DV.ui.tag({ text: txt('已预订', 'Booked'), cls: 'tag--upd is-still' }) : (badge ? DV.ui.tag({ text: badge, cls: r.badgeCls }) : '')}
              </div>
              <h4 class="b06-route-title">${esc(isEn() ? r.titleEn : r.titleZh)}</h4>
              <p class="b06-route-meta">${esc(isEn() ? r.specsEn : r.specsZh)}</p>
              <div class="b06-route-foot">
                <div class="b06-card-price">
                  ${isLarge
                    ? `<strong style="font-size:17px;line-height:22px">${txt('按团定制报价', 'Custom group quote')}</strong><span class="b06-route-sub">${esc(isEn() ? r.subEn : r.subZh)}</span>`
                    : `${fmt(r.price, 'card', txt(' 起 / 人', ' from / person'))}<span class="b06-route-sub">${esc(isEn() ? r.subEn : r.subZh)}</span>`}
                </div>
                <button type="button" class="btn btn--s ${booked ? 'btn--line' : 'btn--brand-soft'}" data-b06-rcta="${r.id}">
                  ${isLarge ? txt('按团询价', 'Request group quote') : (booked ? txt('查看订单', 'View booking') : txt('立即预订', 'Book now'))}
                </button>
              </div>
            </div>
          </article>`;
      }).join('');

      $$('[data-b06-route]', pkgGrid).forEach((card) => {
        card.onclick = (e) => {
          if (e.target.closest('button')) return;
          openDrawer('route', card.dataset.b06Route);
        };
      });
      $$('[data-b06-rcta]', pkgGrid).forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          if (isLarge) { $('#s-sups')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
          openDrawer('route', btn.dataset.b06Rcta);
        };
      });
    }

    if (seeAll) seeAll.hidden = true;
    const cats = [
      { id: 'all', zh: '全部', en: 'All' },
      { id: 'hotel', zh: '酒店', en: 'Stays' },
      { id: 'activity', zh: '活动', en: 'Activities' },
      { id: 'transfer', zh: '接送', en: 'Transfers' },
      { id: 'charter', zh: '包车', en: 'Charter' },
      { id: 'guide', zh: '导游', en: 'Guides' },
      { id: 'interpreter', zh: '翻译', en: 'Interpreters' },
    ];
    if (catBox) {
      catBox.hidden = isLarge;
      catBox.innerHTML = cats.map((c) => {
        const on = st.cat === c.id;
        return `<button type="button" class="chip chip--s${on ? ' is-on' : ''}" role="tab" aria-selected="${on}" data-b06-cat="${c.id}">${esc(isEn() ? c.en : c.zh)}</button>`;
      }).join('');
      $$('[data-b06-cat]', catBox).forEach((b) => {
        b.onclick = () => { st.cat = b.dataset.b06Cat; renderProducts(); };
      });
    }

    if (isLarge) {
      cardsBox.className = '';
      cardsBox.innerHTML = `<div class="b06-group-note">${ic('info', 'ic ic-18')}<span>${txt('当前团队人数 ≥ 7 人，系统已自动隐藏散客小车与个人单品，请优先查看上方团队整程或直接向当地服务商发起包团询价。', 'For groups of 7+, individual small-car items are hidden. Browse group routes above or request a tailored quote below.')}</span></div>`;
      return;
    }

    const list = st.cat === 'all' ? SINGLES : SINGLES.filter((x) => x.cat === st.cat);
    cardsBox.className = 'b06-cards';
    cardsBox.innerHTML = list.map((s) => {
      const added = st.addedItems.has(s.id);
      const booked = st.bookedItems.has(s.id);
      return `
        <article class="b06-card" data-b06-single="${s.id}">
          <div class="b06-card-ph"><img src="${s.img}" alt="${esc(isEn() ? s.titleEn : s.titleZh)}"></div>
          <div class="b06-card-body">
            <div class="b06-card-eyebrow">
              <span>${esc(isEn() ? `${s.catEn} · ${s.cityEn}` : `${s.catZh} · ${s.cityZh}`)}</span>
              ${booked
                ? DV.ui.tag({ text: txt('已预订', 'Booked'), cls: 'tag--upd is-still' })
                : `<button type="button" class="b06-tripbtn${added ? ' is-in' : ''}" data-b06-add="${s.id}">${ic(added ? 'check' : 'plus', 'ic')}<span>${added ? txt('已在行程', 'In trip') : txt('行程', 'Trip')}</span></button>`}
            </div>
            <h4 class="b06-card-title">${esc(isEn() ? s.titleEn : s.titleZh)}</h4>
            <p class="b06-card-meta">${esc(isEn() ? s.metaEn : s.metaZh)}</p>
            <p class="b06-card-ok">${ic('check', 'ic')}<span>${esc(isEn() ? s.okEn : s.okZh)}</span></p>
            <div class="b06-card-foot">
              <div class="b06-card-price">${fmt(s.unitPrice, 'card', isEn() ? s.sufEn : s.sufZh)}</div>
              <button type="button" class="btn btn--s ${booked ? 'btn--line' : 'btn--brand-soft'}" data-b06-buy="${s.id}">
                ${booked ? txt('查看订单', 'View booking') : txt('立即预订', 'Book now')}
              </button>
            </div>
          </div>
        </article>`;
    }).join('');

    $$('[data-b06-single]', cardsBox).forEach((card) => {
      card.onclick = (e) => {
        if (e.target.closest('button')) return;
        openDrawer('single', card.dataset.b06Single);
      };
    });
    $$('[data-b06-add]', cardsBox).forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const id = btn.dataset.b06Add;
        if (st.addedItems.has(id)) { st.addedItems.delete(id); toast(txt('已移出行程参考', 'Removed from trip')); }
        else { st.addedItems.add(id); toast(txt('已加入行程参考', 'Added to trip')); }
        renderProducts();
        if (window.DVB09 && DVB09.syncB06Added) DVB09.syncB06Added(st.addedItems);
      };
    });
    $$('[data-b06-buy]', cardsBox).forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const item = SINGLES.find((x) => x.id === btn.dataset.b06Buy);
        if (!item) return;
        if (st.bookedItems.has(item.id)) {
          toast(txt('已付独立订单：B-204518（待出行）', 'Paid standalone booking: B-204518'), { info: true });
          return;
        }
        openDrawer('single', item.id);
      };
    });

    const tabSup = $('.tab[data-to="s-products"] sup');
    if (tabSup) tabSup.textContent = String(routes.length + (isLarge ? 0 : SINGLES.length));
  }

  /* ───────── 渲染 #s-sups（B07 三层净简服务商卡 · 一期单选直发 + 企业档案抽屉） ───────── */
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
              <div class="b07-sup-h">
                <h4>${esc(name)}</h4>
                ${ic('verified', 'ic ic-16 is-ok')}
              </div>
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
                  <button type="button" class="b07-sup-mini" data-b07-jump="${sv.id}">
                    <span class="ph"><img src="${sv.img}" alt="${esc(isEn() ? sv.nameEn : sv.nameZh)}"></span>
                    <div><strong>${esc(isEn() ? sv.nameEn : sv.nameZh)}</strong><span>${esc(isEn() ? sv.subEn : sv.subZh)}</span></div>
                    <span class="num">${fmt(sv.price, 'card', isEn() ? sv.sufEn : sv.sufZh)}</span>
                  </button>`).join('')}
              </div>` : ''}
          </div>
        </li>`;
    }).join('');

    $$('[data-b07-sup]', ol).forEach((li) => {
      li.onclick = (e) => {
        if (e.target.closest('button, a')) return;
        openDrawer('supplier', li.dataset.b07Sup);
      };
    });
    $$('[data-b07-open]', ol).forEach((b) => {
      b.onclick = (e) => { e.stopPropagation(); openDrawer('supplier', b.dataset.b07Open); };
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
    $$('[data-b07-jump]', ol).forEach((b) => {
      b.onclick = (e) => { e.stopPropagation(); openDrawer('single', b.dataset.b07Jump); };
    });
  }

  /* ───────── 纯白无卡片右侧详情抽屉宿主（复用官方 .b04-drawer） ───────── */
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
    const d = $('#b06-drawer');
    if (d) { d.hidden = true; d.classList.remove('is-expanded'); d.innerHTML = ''; }
  }

  function openDrawer(type, id, data = null) {
    // 关闭 B04 同位抽屉防重叠
    $$('.b04-drawer:not(#b06-drawer)').forEach((x) => x.remove());
    st.drawer = { type, id, data };
    const d = ensureDrawerEl();
    d.hidden = false;
    d.classList.toggle('is-expanded', st.expanded);
    renderDrawer();
    const sc = $('.b06-drawer-scroll', d);
    if (sc) sc.scrollTop = 0;
  }

  function bindDrawerChrome(d) {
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
    const shareBtn = $('#b06-d-share', d);
    if (shareBtn) shareBtn.onclick = () => toast(txt('链接已复制', 'Link copied'), { info: true });
    const saveBtn = $('#b06-d-save', d);
    if (saveBtn) {
      saveBtn.onclick = () => {
        const key = `${st.drawer.type}:${st.drawer.id}`;
        if (st.savedIds.has(key)) { st.savedIds.delete(key); toast(txt('已取消收藏', 'Removed from saved')); }
        else { st.savedIds.add(key); toast(txt('已加入收藏', 'Saved')); }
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

  function attachAiContext(label) {
    const box = $('#composer-ctx');
    if (box) {
      box.hidden = false;
      box.innerHTML = `${ic('pencil', 'ic ic-14')}<span>${txt(`让 AI 调整：${label}`, `Ask AI about: ${label}`)}</span><button type="button" id="b06-ctx-x" aria-label="${txt('清除上下文', 'Clear context')}">${ic('x', 'ic ic-14')}</button>`;
      $('#b06-ctx-x', box).onclick = () => { box.hidden = true; box.innerHTML = ''; };
    }
    $('#ask')?.focus();
    toast(txt('已带入左侧对话，可直接提问或对比', 'Attached to chat on the left'), { info: true });
  }

  function renderDrawer() {
    if (!st.drawer) return;
    if (st.routeMapInst) { st.routeMapInst.destroy(); st.routeMapInst = null; }
    const d = ensureDrawerEl();
    if (st.drawer.type === 'route') renderRouteDrawer(d);
    else if (st.drawer.type === 'single') renderSingleDrawer(d, st.drawer.id);
    else renderSupplierDrawer(d, st.drawer.id);
  }

  /* ── 抽屉 A：整程路线详情（Mindtrip × Layla 城市章节 + 真实交互地图 DVMap） ── */
  function renderRouteDrawer(d) {
    const ov = (st.drawer && st.drawer.data) || null;
    const dep = DEPARTURES[st.depIdx] || DEPARTURES[0];
    const basePerPax = ov && ov.price ? ov.price : dep.price;
    const totalUsd = basePerPax * 2 + (st.singleSup ? 210 : 0);
    const routeKey = (ov && ov.id) || (st.drawer && st.drawer.id) || 'huizhou-jdz';
    const booked = st.bookedRoutes.has(routeKey);
    const saved = st.savedIds.has(`route:${routeKey}`);
    const routeTitle = ov ? ov.title : txt('徽州古村与景德镇 6 日私家线', 'Huizhou Villages & Jingdezhen 6-Day Private Route');
    const routeProv = ov && ov.supName ? ov.supName : txt('婺源山居旅行', 'Wuyuan Hillside Travel');
    const routeMetaDays = ov ? txt(`${ov.days} 天 ${ov.nights} 晚 · ${ov.city}`, `${ov.days} days · ${ov.nights} nights · ${ov.city}`) : txt('6 天 5 晚 · 3 城', '6 days · 5 nights · 3 cities');
    const routeIntro = ov && ov.desc ? ov.desc : txt('串联宏村水墨古建、婺源梯田与瓷都景德镇，私家专车衔接高铁，含 5 晚精选酒店与核心门票。', 'Connects Hongcun villages, Wuyuan terraces and Jingdezhen porcelain studios by private car and high-speed rail, with 5 nights and key tickets included.');

    d.innerHTML = `
      <div class="b06-drawer-top">
        <div class="detail-win-acts">
          <button type="button" class="detail-win-btn" id="b06-d-close" aria-label="${txt('关闭', 'Close')}">${ic('x', 'ic ic-18')}</button>
          <button type="button" class="detail-win-btn${st.expanded ? ' is-on' : ''}" id="b06-d-exp" aria-label="${st.expanded ? txt('收起为侧栏', 'Collapse') : txt('展开整页', 'Expand')}">${ic(st.expanded ? 'collapse-pane' : 'expand-pane', 'ic ic-18')}</button>
        </div>
        <div class="b06-drawer-tabs">
          <button type="button" class="tab is-on" data-b06-to="b06-r-top">${txt('概览', 'Overview')}</button>
          <button type="button" class="tab" data-b06-to="b06-r-itin">${txt('路线行程', 'Itinerary')}</button>
          <button type="button" class="tab" data-b06-to="b06-r-dep">${txt('班期与价格', 'Departures')}</button>
          <button type="button" class="tab" data-b06-to="b06-r-pol">${txt('费用与政策', 'Policies')}</button>
        </div>
        <div class="b06-drawer-top-acts">
          <button type="button" class="b06-ai-ask" id="b06-r-ai"><svg aria-hidden="true"><use href="#cat"/></svg><span>${txt('问 AI', 'Ask AI')}</span></button>
          <button type="button" class="detail-win-btn" id="b06-d-share" aria-label="${txt('分享', 'Share')}">${ic('share', 'ic ic-18')}</button>
        </div>
      </div>

      <div class="b06-drawer-scroll">
        <div class="b06-drawer-wrap">
          <section id="b06-r-top">
            <h1 style="font-size:32px;line-height:38px;margin-top:4px">${esc(routeTitle)}</h1>
            <div class="b06-prov-row">
              <button type="button" class="b06-prov-btn" id="b06-open-prov" title="${txt('营业执照与经营许可已核验，点击查看企业档案', 'Licence verified · View supplier profile')}">
                ${ic('verified', 'ic ic-16 is-ok')}
                <strong>${esc(routeProv)}</strong>
                ${ic('chev', 'ic ic-16')}
              </button>
            </div>

            <div class="b06-rmeta-line" aria-label="${txt('路线基本信息', 'Route highlights')}">
              <span class="b06-rmeta-item"><strong>${esc(routeMetaDays)}</strong></span>
              <span class="b06-rmeta-item">${txt('私家团 · 英语导游', 'Private · English guide')}</span>
              <span class="b06-rmeta-item">${txt('商务专车 + 高铁', 'Private car + HSR')}</span>
              <span class="b06-rmeta-item">${ic('shield', 'ic')}${txt('全款含税 · 24h 确认', 'Taxes incl. · 24h confirm')}</span>
            </div>

            <p class="b06-rbrief-intro">${esc(routeIntro)}</p>
            <div class="b06-rmap-host" id="b06-route-map"></div>

            <div class="b06-rdstrip" id="b06-r-itin">
              <div class="b06-rdstrip-groups">
                ${ROUTE_CHAPTERS.map((c) => `
                  <div class="b06-rdstrip-grp">
                    <span class="b06-rdstrip-city">${esc(isEn() ? c.shortEn : c.shortZh)}</span>
                    <div class="b06-rdstrip-days num">
                      ${c.days.map((dy) => `
                        <button type="button" class="b06-rdstrip-day${st.activeDay === dy.day ? ' is-on' : ''}" data-jday="${dy.day}" data-jcity="${c.num}">
                          <b>D${dy.day}</b>
                          <span>${esc(isEn() ? dy.tagEn : dy.tagZh)}</span>
                        </button>`).join('')}
                    </div>
                  </div>`).join('')}
              </div>
            </div>

            <div class="b06-rflow">
              ${ROUTE_CHAPTERS.map((c) => `
                <div class="b06-rleg-row">
                  <span class="b06-rrail-ic" aria-hidden="true">${ic(c.legBefore.icon, 'ic')}</span>
                  <div class="b06-rleg-pill">
                    <div class="b06-rleg-main">
                      <strong>${esc(isEn() ? c.legBefore.routeEn : c.legBefore.routeZh)}</strong>
                      <span>${esc(isEn() ? c.legBefore.metaEn : c.legBefore.metaZh)}</span>
                    </div>
                    <span class="b06-rleg-dur num">${ic('clock', 'ic')}${esc(isEn() ? c.legBefore.durEn : c.legBefore.durZh)}</span>
                  </div>
                </div>
                <section class="b06-rcity${st.activeCity === c.num ? ' is-active' : ''}" id="b06-rcity-${c.num}">
                  <span class="b06-rcity-badge num" aria-hidden="true">${c.num}</span>
                  <div class="b06-rbento${c.bento.length === 2 ? ' b06-rbento--2' : ''}">
                    ${c.bento.map((src) => `<div class="b06-rbento-i"><img src="${src}" alt="${esc(isEn() ? c.cityEn : c.cityZh)}"></div>`).join('')}
                  </div>
                  <div class="b06-rcity-hd">
                    <div class="b06-rcity-hd-top">
                      <h3>${esc(isEn() ? c.cityEn : c.cityZh)}</h3>
                      <span class="b06-rcity-nights num">${esc(isEn() ? c.nightsEn : c.nightsZh)}</span>
                    </div>
                    <p class="b06-rcity-desc">${esc(isEn() ? c.introEn : c.introZh)}</p>
                  </div>
                  <div class="b06-rstay">
                    <span class="b06-rstay-rail" aria-hidden="true">${ic('bed', 'ic')}</span>
                    <div class="b06-rstay-ph"><img src="${c.stay.img}" alt="${esc(isEn() ? c.stay.nameEn : c.stay.nameZh)}"></div>
                    <div class="b06-rstay-copy">
                      <span class="b06-rstay-eyebrow">${esc(isEn() ? c.stay.eyeEn : c.stay.eyeZh)}</span>
                      <strong>${esc(isEn() ? c.stay.nameEn : c.stay.nameZh)}</strong>
                      <span>${esc(isEn() ? c.stay.metaEn : c.stay.metaZh)}</span>
                    </div>
                  </div>
                  ${c.days.map((dy) => `
                    <div class="b06-rday-grp" id="b06-rday-${dy.day}">
                      <div class="b06-rday-hd">
                        <strong>${esc(isEn() ? dy.labelEn : dy.labelZh)}</strong>
                        <span class="b06-rday-meal">${ic('fork', 'ic')}${esc(isEn() ? dy.mealEn : dy.mealZh)}</span>
                      </div>
                      <div class="b06-rstops">
                        ${dy.stops.map((sp) => `
                          <div class="b06-rstop">
                            <span class="b06-rstop-rail" aria-hidden="true">${ic(sp.icon, 'ic')}</span>
                            <div class="b06-rstop-ph"><img src="${sp.img}" alt="${esc(isEn() ? sp.nameEn : sp.nameZh)}"></div>
                            <div class="b06-rstop-copy">
                              <div class="b06-rstop-top">
                                <strong>${esc(isEn() ? sp.nameEn : sp.nameZh)}</strong>
                                <small>${esc(isEn() ? sp.tagEn : sp.tagZh)}</small>
                              </div>
                              <p>${esc(isEn() ? sp.descEn : sp.descZh)}</p>
                            </div>
                          </div>`).join('')}
                      </div>
                    </div>`).join('')}
                </section>`).join('')}
              <div class="b06-rleg-row">
                <span class="b06-rrail-ic" aria-hidden="true">${ic('car', 'ic')}</span>
                <div class="b06-rleg-pill">
                  <div class="b06-rleg-main">
                    <strong>${txt('景德镇北站 / 机场送站', 'Jingdezhen North / Airport Drop-Off')}</strong>
                    <span>${txt('按返程车次 / 航班定制专车发车时间', 'Private car timed to your departing train or flight')}</span>
                  </div>
                  <span class="b06-rleg-dur num">${ic('clock', 'ic')}${txt('约 25 分钟', '~25 min')}</span>
                </div>
              </div>
            </div>
          </section>

          <section class="b06-sec" id="b06-r-dep">
            <div class="b06-sec-head">
              <h2>${txt('班期与单房差', 'Departures & single supplement')}</h2>
              <span>${txt('2 位成人 · 已含全部税费', '2 adults · taxes included')}</span>
            </div>
            <div class="b06-deps num">
              ${DEPARTURES.map((dp, idx) => `
                <button type="button" class="b06-dep${idx === st.depIdx ? ' is-on' : ''}" data-b06-dep="${idx}" ${dp.full ? 'disabled' : ''}>
                  <span class="b06-dep-top"><span>${esc(isEn() ? dp.dateEn : dp.dateZh)}</span>${idx === st.depIdx ? DV.ui.tag({ text: txt('已选', 'Selected'), cls: 'tag--upd is-still' }) : ''}</span>
                  ${dp.full
                    ? `<strong style="font-size:15px">${txt('已售罄', 'Sold out')}</strong><span class="b06-route-sub">${txt('可选其他出发日', 'Pick another date')}</span>`
                    : `${fmt(dp.price, 'card', txt(' / 成人', ' / adult'))}<span class="b06-route-sub">${txt(`儿童 ${fmtPlain(dp.child)} · 可订`, `Child ${fmtPlain(dp.child)} · Available`)}</span>`}
                </button>`).join('')}
            </div>
            <div class="b06-addon-row">
              <div>
                <strong>${txt('需要单人独住一间（单房差）', 'Single room supplement')}</strong>
                <span>${txt('默认 2 人合住 1 间；单人出行或奇数同行独住 5 晚需补房差', 'Standard rate is twin share; add for private room across 5 nights')}</span>
              </div>
              <div class="b06-addon-end num">
                <strong>+${fmtPlain(210)}</strong>
                ${DV.ui.switch({ id: 'b06-sup-sw', checked: st.singleSup, label: txt('单人独住单房差', 'Single room supplement') })}
              </div>
            </div>
          </section>

          <section class="b06-sec" id="b06-r-pol">
            <div class="b06-sec-head"><h2>${txt('费用与取消政策', 'Included & cancellation')}</h2></div>
            <div class="b06-inc">
              <div>
                <h3>${txt('包含', 'Included')}</h3>
                <ul>
                  <li>${ic('check', 'ic ic-18 y')}<span>${txt('5 晚精选外宾酒店（含每日早餐）', '5 nights in foreign-friendly stays with breakfast')}</span></li>
                  <li>${ic('check', 'ic ic-18 y')}<span>${txt('宏村、篁岭缆车与御窑首道门票', 'Hongcun, Huangling cable car & Kiln Museum entry')}</span></li>
                  <li>${ic('check', 'ic ic-18 y')}<span>${txt('婺源–景德镇高铁二等座与全程专车', 'Wuyuan–Jingdezhen HSR & private car throughout')}</span></li>
                  <li>${ic('check', 'ic ic-18 y')}<span>${txt('三地持证英语导游陪同服务', 'Licensed English-speaking guide across all 3 cities')}</span></li>
                </ul>
              </div>
              <div>
                <h3>${txt('不含', 'Not included')}</h3>
                <ul>
                  <li>${ic('minus', 'ic ic-18 n')}<span>${txt('往返中国国际机票与签证费', 'International flights & China visa')}</span></li>
                  <li>${ic('minus', 'ic ic-18 n')}<span>${txt('未注明的午晚餐及个人消费', 'Unlisted meals & personal expenses')}</span></li>
                  <li>${ic('minus', 'ic ic-18 n')}<span>${txt(`单房差（单人独住 +${fmtPlain(210)}）`, `Single supplement (+${fmtPlain(210)})`)}</span></li>
                </ul>
              </div>
            </div>
            <div class="b06-cxl">
              <ol class="b06-cxl-line">
                <li class="is-ok"><b>${txt('全额退款', 'Full refund')}</b><span class="num">${txt('12月2日 23:59 前（北京时间）', 'Before Dec 2, 23:59 (UTC+8)')}</span></li>
                <li><b>${txt('退还 50%', '50% refund')}</b><span class="num">${txt('12月3日–6日（北京时间）', 'Dec 3–6 (UTC+8)')}</span></li>
                <li><b>${txt('不可退款', 'Non-refundable')}</b><span class="num">${txt('12月7日 00:00 起', 'From Dec 7, 00:00')}</span></li>
              </ol>
              <p class="sub">${txt('服务开始日北京时间 00:00 前可在线提交取消申请，商家 24 小时内审核，确认退款后客服 1 个工作日内原路退回。', 'Cancel online before 00:00 Beijing Time on start date. Supplier reviews within 24h; refund returns within 1 business day.')}</p>
            </div>
          </section>
        </div>
      </div>

      <div class="b06-drawer-bottom">
        <div class="b06-drawer-bottom-l">
          <span>${fmt(totalUsd, 'bar')}</span>
          <span class="sub">${txt(`2 成人 · 6 天 5 晚${st.singleSup ? ' · 含单房差' : ''} · 独立整程下单`, `2 adults · 6 days · 5 nights${st.singleSup ? ' · single room' : ''} · standalone`)}</span>
        </div>
        <div class="b06-drawer-bottom-acts">
          <button type="button" class="btn btn--m btn--line" id="b06-r-custom">${txt('询价', 'Request quote')}</button>
          <button type="button" class="btn btn--l ${booked ? 'btn--brand-soft' : 'btn--brand'}" id="b06-r-book">${booked ? txt('查看已付订单', 'View booking') : txt('立即预订', 'Book now')}</button>
        </div>
      </div>`;

    bindDrawerChrome(d);

    const scrollToEl = (el) => {
      const sc = $('.b06-drawer-scroll', d);
      if (!sc || !el) return;
      sc.scrollTo({ top: Math.max(0, Math.round(el.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - 16)), behavior: 'smooth' });
    };

    // 挂载真实 Web Mercator 交互地图
    const mapHost = $('#b06-route-map', d);
    if (mapHost && window.DVMap) {
      const cityPinMap = { 1: 'c1-hc', 2: 'c2-wy', 3: 'c3-jdz' };
      st.routeMapInst = DVMap.mount(mapHost, DVMap.huizhouRouteConfig({
        lang: isEn() ? 'en' : 'zh',
        onSelect(pt) {
          if (pt.chapter) {
            st.activeCity = pt.chapter;
            st.activeDay = pt.day || st.activeDay;
            $$('.b06-rcity', d).forEach((sec) => sec.classList.toggle('is-active', sec.id === `b06-rcity-${pt.chapter}`));
            $$('[data-jday]', d).forEach((b) => b.classList.toggle('is-on', Number(b.dataset.jday) === st.activeDay));
          }
        },
        onAction(pt) {
          const target = pt.day ? $(`#b06-rday-${pt.day}`, d) : $(`#b06-rcity-${pt.chapter}`, d);
          scrollToEl(target);
        },
      }));
      st.routeMapInst.setActiveId(cityPinMap[st.activeCity] || 'c1-hc');
    }

    $$('[data-jday]', d).forEach((b) => {
      b.onclick = () => {
        st.activeDay = Number(b.dataset.jday);
        st.activeCity = Number(b.dataset.jcity);
        $$('[data-jday]', d).forEach((x) => x.classList.toggle('is-on', x === b));
        $$('.b06-rcity', d).forEach((sec) => sec.classList.toggle('is-active', sec.id === `b06-rcity-${st.activeCity}`));
        const pinId = st.activeCity === 1 ? 'c1-hc' : (st.activeCity === 2 ? 'c2-wy' : 'c3-jdz');
        if (st.routeMapInst) st.routeMapInst.selectPoint(pinId, { openCallout: true });
        scrollToEl($(`#b06-rday-${st.activeDay}`, d));
      };
    });

    $('#b06-open-prov', d).onclick = () => openDrawer('supplier', (ov && ov.supData && ov.supData.id) || 'shanjv', (ov && ov.supData) || null);
    $('#b06-r-ai', d).onclick = () => attachAiContext(routeTitle);
    $$('[data-b06-dep]', d).forEach((b) => { b.onclick = () => { st.depIdx = Number(b.dataset.b06Dep); renderDrawer(); }; });
    $('#b06-sup-sw', d).onclick = () => { st.singleSup = !st.singleSup; renderDrawer(); };
    $('#b06-r-custom', d).onclick = () => {
      openSingleSupplierQuote({
        supId: 'shanjv',
        itemTitle: routeTitle,
        itemMeta: `${isEn() ? dep.dateEn : dep.dateZh} · ${txt('2 成人', '2 adults')}${st.singleSup ? txt(' · 含单房差', ' · single room') : ''}`,
        refPriceUsd: totalUsd,
      });
    };
    $('#b06-r-book', d).onclick = () => {
      if (booked) { toast(txt('已付整程订单：B-204602（已确认，原草稿保留）', 'Paid route booking: B-204602'), { info: true }); return; }
      openCheckout({
        kind: 'route', id: routeKey,
        title: routeTitle,
        meta: `${isEn() ? dep.dateEn : dep.dateZh} · ${txt('2 成人', '2 adults')}${st.singleSup ? txt(' · 含单房差', ' · single room') : ''}`,
        usd: totalUsd,
      });
    };
  }

  /* ── 抽屉 B：单品服务详情（纯白无次级卡片 · 按所点击单品真实切换全 6 类内容） ── */
  function renderSingleDrawer(d, itemId) {
    const ov = (st.drawer && st.drawer.data) || null;
    const item = ov ? {
      id: ov.id || itemId,
      cat: ov.cat || 'act',
      catZh: ov.catZh || '体验与门票',
      catEn: ov.catEn || 'Ticket & activity',
      cityZh: ov.city || '本地',
      cityEn: ov.city || 'Local',
      titleZh: ov.title,
      titleEn: ov.title,
      metaZh: ov.desc || '在地精选单品体验',
      metaEn: ov.desc || 'Curated local experience',
      okZh: '支持外宾护照核验 · 含税直订',
      okEn: 'Passport-ready · Taxes included',
      img: ov.img || 'img/pool-tea-set.jpg',
      unitPrice: Math.max(1, Number(ov.price) || 28),
      sufZh: '/ 人',
      sufEn: '/ person',
    } : (SINGLES.find((x) => x.id === itemId) || SINGLES[0]);
    const isHotel = item.id === 'lakeside';
    const room = ROOMS.find((r) => r.id === st.roomId) || ROOMS[0];
    const totalUsd = isHotel ? (room.price * 2 + (st.pickupAddon ? 28 : 0)) : item.unitPrice;
    const booked = st.bookedItems.has(item.id);
    const added = st.addedItems.has(item.id);
    const title = isEn() ? item.titleEn : item.titleZh;
    const eyebrow = isEn() ? `${item.catEn} · ${item.cityEn}` : `${item.catZh} · ${item.cityZh}`;
    const meta = isEn() ? item.metaEn : item.metaZh;
    const okLine = isEn() ? item.okEn : item.okZh;
    const suf = isEn() ? item.sufEn : item.sufZh;
    const provId = (ov && ov.supData && ov.supData.id) || (item.id === 'interpreter' ? 'nanyue' : 'shanjv');
    const provName = (ov && ov.supName) || (provId === 'nanyue'
      ? txt('瓷都商旅定制社', 'Jingdezhen Craft & Biz Travel')
      : txt('婺源山居旅行', 'Wuyuan Hillside Travel'));

    d.innerHTML = `
      <div class="b06-drawer-top">
        <div class="detail-win-acts">
          <button type="button" class="detail-win-btn" id="b06-d-close" aria-label="${txt('关闭', 'Close')}">${ic('x', 'ic ic-18')}</button>
          <button type="button" class="detail-win-btn${st.expanded ? ' is-on' : ''}" id="b06-d-exp" aria-label="${st.expanded ? txt('收起为侧栏', 'Collapse') : txt('展开整页', 'Expand')}">${ic(st.expanded ? 'collapse-pane' : 'expand-pane', 'ic ic-18')}</button>
        </div>
        <div class="b06-drawer-tabs">
          <button type="button" class="tab is-on" data-b06-to="b06-s-top">${txt('概览', 'Overview')}</button>
          ${isHotel ? `<button type="button" class="tab" data-b06-to="b06-s-rooms">${txt('房型', 'Rooms')}</button>` : ''}
          <button type="button" class="tab" data-b06-to="b06-s-inc">${txt('包含', 'Included')}</button>
          <button type="button" class="tab" data-b06-to="b06-s-pol">${txt('政策', 'Policies')}</button>
        </div>
        <div class="b06-drawer-top-acts">
          <button type="button" class="b06-ai-ask" id="b06-s-ai"><svg aria-hidden="true"><use href="#cat"/></svg><span>${txt('问 AI', 'Ask AI')}</span></button>
          <button type="button" class="detail-win-btn" id="b06-d-share" aria-label="${txt('分享', 'Share')}">${ic('share', 'ic ic-18')}</button>
        </div>
      </div>

      <div class="b06-drawer-scroll">
        <div class="b06-drawer-wrap">
          <section id="b06-s-top">
            ${isHotel ? `
              <div class="b06-gal">
                <div class="b06-gal-i"><img src="img/pool-pond-house.jpg" alt="${esc(title)}"></div>
                <div class="b06-gal-i"><img src="img/pool-room-bath.jpg" alt="${txt('庭院大床房', 'Courtyard room')}"></div>
                <div class="b06-gal-i"><img src="img/pool-room-wood.jpg" alt="${txt('木质客房', 'Timber room')}"></div>
                <div class="b06-gal-i"><img src="img/pool-doorway-tree.jpg" alt="${txt('古城入口', 'Old town lane')}"></div>
                <div class="b06-gal-i"><img src="img/pool-tea-set.jpg" alt="${txt('早餐茶区', 'Breakfast tea room')}"></div>
              </div>` : `
              <div class="b06-gal b06-gal--single">
                <div class="b06-gal-i"><img src="${item.img}" alt="${esc(title)}"></div>
              </div>`}
            <p class="sub">${esc(eyebrow)}</p>
            <h1 style="font-size:32px;line-height:38px;margin-top:4px">${esc(title)}</h1>
            <button type="button" class="b06-prov-btn" id="b06-s-prov" title="${txt('营业执照与经营许可已核验，点击查看企业档案', 'Licence verified · View supplier profile')}">
              ${ic('verified', 'ic ic-16 is-ok')}
              <strong>${esc(provName)}</strong>
              ${ic('chev', 'ic ic-16')}
            </button>
            <p class="b06-rbrief-intro" style="margin-top:16px">${isHotel
              ? txt('古城安静一侧的家族庭院酒店，面朝小湖。前台支持外宾护照登记与英文沟通，每日 07:30 供应中西式早餐。', 'A quiet family-run courtyard stay facing a small lake. Supports foreign passport registration and serves daily breakfast from 7:30 AM.')
              : esc(`${meta} · ${okLine}。${txt('支持独立下单直购，付款后商家 24 小时内确认接单，不覆盖你的行程草稿。', 'Book standalone with 24h supplier confirmation without changing your itinerary draft.')}`)}</p>
            <div class="b06-why">
              <h3>${txt('为什么适合你的行程', 'Why it fits your trip')}</h3>
              <ul>
                ${isHotel ? `
                  <li>${ic('check', 'ic ic-16')}<span>${txt('位于古城步行圈，老街与茶馆均步行可达', 'Walkable to the old street and courtyard teahouse')}</span></li>
                  <li>${ic('check', 'ic ic-16')}<span>${txt('两晚连住不换房，符合你偏好的慢节奏', 'Two nights in one stay — no repacking')}</span></li>` : `
                  <li>${ic('check', 'ic ic-16')}<span>${esc(meta)}</span></li>
                  <li>${ic('check', 'ic ic-16')}<span>${esc(okLine)}</span></li>`}
              </ul>
            </div>
            <div class="b06-facts">
              ${isHotel ? `
                <div class="b06-fact is-ok">${ic('cal', 'ic ic-18')}<div><strong>${txt('入住 14:00 · 退房 12:00', 'Check-in 14:00 · Check-out 12:00')}</strong><span>${txt('四星 · 含免费 Wi-Fi 与餐厅', '4-star · Free Wi-Fi & restaurant')}</span></div></div>
                <div class="b06-fact is-ok">${ic('lang', 'ic ic-18')}<div><strong>${txt('英语 / 中文前台服务', 'English & Chinese front desk')}</strong><span>${txt('需提前 1 天预订 · 可订至 2027-03', 'Min 1 day ahead · Bookable through Mar 2027')}</span></div></div>` : `
                <div class="b06-fact is-ok">${ic('ok', 'ic ic-18')}<div><strong>${esc(meta)}</strong><span>${esc(eyebrow)}</span></div></div>
                <div class="b06-fact is-ok">${ic('lang', 'ic ic-18')}<div><strong>${esc(okLine)}</strong><span>${txt('需提前 1 天预订 · 支持护照登记', 'Min 1 day ahead · Passport-ready')}</span></div></div>`}
              <div class="b06-fact">${ic('msg', 'ic ic-18')}<div><strong>${txt('站内沟通 · 双语地址卡', 'In-app chat · Bilingual address card')}</strong><span>${txt('无需中国手机号，支持中英互译', 'No Chinese phone needed')}</span></div></div>
              <div class="b06-fact">${ic('shield', 'ic ic-18')}<div><strong>${txt('全款含税 · 国际卡直付', 'Taxes incl. · International cards')}</strong><span>${txt('Visa / Mastercard，商家 24 小时内确认', 'Visa / Mastercard · Confirmed within 24h')}</span></div></div>
            </div>
          </section>

          ${isHotel ? `
          <section class="b06-sec" id="b06-s-rooms">
            <div class="b06-sec-head">
              <h2>${txt('选择房型', 'Select a room')}</h2>
              <span>${txt('每间每晚实付价（含税）', 'Per room per night · taxes included')}</span>
            </div>
            <div class="b06-opts">
              ${ROOMS.map((r) => {
                const on = r.id === st.roomId;
                return `
                  <div class="b06-opt">
                    <div class="b06-opt-ph"><img src="${r.img}" alt="${esc(isEn() ? r.nameEn : r.nameZh)}"></div>
                    <div class="b06-opt-copy">
                      <strong>${esc(isEn() ? r.nameEn : r.nameZh)}</strong>
                      <span>${esc(isEn() ? r.specEn : r.specZh)}</span>
                    </div>
                    <div class="b06-opt-end">
                      <div class="b06-opt-price num">
                        ${fmt(r.price, 'card', txt(' / 间·晚', ' / night'))}
                        <span class="b06-route-sub">${on ? txt(`2 晚共 ${fmtPlain(r.price * 2)}`, `${fmtPlain(r.price * 2)} for 2 nights`) : `+${fmtPlain((r.price - ROOMS[0].price) * 2)}`}</span>
                      </div>
                      ${on
                        ? `<span class="b06-opt-picked">${ic('okfill', 'ic ic-18')}${txt('已选', 'Selected')}</span>`
                        : `<button type="button" class="btn btn--s btn--line" data-b06-room="${r.id}">${txt('选择', 'Select')}</button>`}
                    </div>
                  </div>`;
              }).join('')}
            </div>
            <div class="b06-addon-row">
              <div>
                <strong>${txt('可选加购：婺源高铁站举牌接站', 'Optional add-on: Wuyuan HSR station pickup')}</strong>
                <span>${txt('司机出口举英文名牌等候，无需中国手机号', 'Name-sign pickup at exit · No Chinese phone needed')}</span>
              </div>
              <div class="b06-addon-end num">
                <strong>+${fmtPlain(28)}</strong>
                ${DV.ui.switch({ id: 'b06-pickup-sw', checked: st.pickupAddon, label: txt('加购高铁站接站', 'Add station pickup') })}
              </div>
            </div>
          </section>` : ''}

          <section class="b06-sec" id="b06-s-inc">
            <div class="b06-sec-head"><h2>${txt('费用包含与不含', 'What’s included')}</h2></div>
            <div class="b06-inc">
              <div>
                <h3>${txt('包含', 'Included')}</h3>
                <ul>
                  ${isHotel ? `
                    <li>${ic('check', 'ic ic-18 y')}<span>${txt(`2 晚 ${room.nameZh}`, `2 nights in ${room.nameEn}`)}</span></li>
                    <li>${ic('check', 'ic ic-18 y')}<span>${txt('每日早餐与免费 Wi-Fi', 'Daily breakfast & free Wi-Fi')}</span></li>` : `
                    <li>${ic('check', 'ic ic-18 y')}<span>${esc(title)}（${esc(meta)}）</span></li>
                    <li>${ic('check', 'ic ic-18 y')}<span>${esc(okLine)}</span></li>`}
                  <li>${ic('check', 'ic ic-18 y')}<span>${txt('全部税费与服务费', 'All taxes and service charges')}</span></li>
                </ul>
              </div>
              <div>
                <h3>${txt('不含', 'Not included')}</h3>
                <ul>
                  <li>${ic('minus', 'ic ic-18 n')}<span>${txt('未注明的餐食、门票及个人消费', 'Unlisted meals, tickets & personal extras')}</span></li>
                  <li>${ic('minus', 'ic ic-18 n')}<span>${txt('超出约定时长或里程的附加费（以确认单为准）', 'Overtime or extra-distance fees if applicable')}</span></li>
                </ul>
              </div>
            </div>
          </section>

          <section class="b06-sec" id="b06-s-pol">
            <div class="b06-sec-head"><h2>${txt('取消政策与须知', 'Cancellation policy')}</h2></div>
            <div class="b06-cxl" style="margin-top:0;padding-top:0;border-top:0">
              <ol class="b06-cxl-line b06-cxl-line--2">
                <li class="is-ok"><b>${txt('全额退款', 'Full refund')}</b><span class="num">${txt('服务开始前 48 小时（北京时间 UTC+8）', '48h before start (UTC+8)')}</span></li>
                <li><b>${txt('不可退款', 'Non-refundable')}</b><span class="num">${txt('服务开始前 48 小时内（北京时间 UTC+8）', 'Within 48h of start (UTC+8)')}</span></li>
              </ol>
              <p class="sub">${txt('服务开始日北京时间 00:00 前可在线提交取消申请，商家 24 小时内审核，确认退款后客服 1 个工作日内原路退回。', 'Cancel online before 00:00 Beijing Time on service date. Supplier reviews within 24h; refund returns within 1 business day.')}</p>
            </div>
          </section>
        </div>
      </div>

      <div class="b06-drawer-bottom">
        <div class="b06-drawer-bottom-l">
          <span>${fmt(totalUsd, 'bar', isHotel ? '' : suf)}</span>
          <span class="sub">${isHotel
            ? txt(`1 间 · 2 晚${st.pickupAddon ? ' · 含接站' : ''} · 含税 · 支持单独下单`, `1 room · 2 nights${st.pickupAddon ? ' · +pickup' : ''} · standalone`)
            : txt(`${item.catZh} · 含税 · 支持单独下单`, `${item.catEn} · taxes incl. · standalone`)}</span>
        </div>
        <div class="b06-drawer-bottom-acts">
          <button type="button" class="btn btn--m btn--line" id="b06-s-trip">${added ? txt('移出行程参考', 'Remove from trip') : txt('加入行程参考', 'Add to trip')}</button>
          <button type="button" class="btn btn--l ${booked ? 'btn--brand-soft' : 'btn--brand'}" id="b06-s-book">${booked ? txt('查看已付订单', 'View booking') : txt('立即预订', 'Book now')}</button>
        </div>
      </div>`;

    bindDrawerChrome(d);
    $('#b06-s-prov', d).onclick = () => openDrawer('supplier', provId, (ov && ov.supData) || null);
    $('#b06-s-ai', d).onclick = () => attachAiContext(title);
    $$('[data-b06-room]', d).forEach((b) => { b.onclick = () => { st.roomId = b.dataset.b06Room; renderDrawer(); }; });
    const pickupSw = $('#b06-pickup-sw', d);
    if (pickupSw) pickupSw.onclick = () => { st.pickupAddon = !st.pickupAddon; renderDrawer(); };
    $('#b06-s-trip', d).onclick = () => {
      if (st.addedItems.has(item.id)) st.addedItems.delete(item.id);
      else st.addedItems.add(item.id);
      if (shouldMountShelves()) renderProducts();
      else toast(st.addedItems.has(item.id) ? txt('已加入行程参考', 'Added to trip') : txt('已移出行程参考', 'Removed from trip'));
      renderDrawer();
    };
    $('#b06-s-book', d).onclick = () => {
      if (booked) { toast(txt(`已付独立订单：B-204619（${title} · 已确认）`, `Paid booking: B-204619 (${title})`), { info: true }); return; }
      openCheckout({
        kind: 'single', id: item.id,
        title: isHotel ? `${title} · ${isEn() ? room.nameEn : room.nameZh}` : title,
        meta: isHotel
          ? txt(`2 晚${st.pickupAddon ? ' + 高铁站举牌接站' : ''} · 独立单品订单`, `2 nights${st.pickupAddon ? ' + station pickup' : ''} · standalone`)
          : `${meta} · ${txt('独立单品订单', 'Standalone booking')}`,
        usd: totalUsd,
      });
    };
  }

  /* ── 抽屉 C：服务商企业档案抽屉（B07 纯白无盒 D3 列表 · 支持默认与任意实时城市服务商） ── */
  function renderSupplierDrawer(d, supId) {
    const ov = (st.drawer && st.drawer.data) || null;
    const baseS = SUPPLIERS.find((x) => x.id === supId) || SUPPLIERS[0];
    const s = ov ? {
      ...baseS,
      id: ov.id || supId,
      nameZh: ov.name || baseS.nameZh,
      nameEn: ov.name || baseS.nameEn,
      avatar: ov.avatar || baseS.avatar,
      roleZh: ov.role || baseS.roleZh,
      roleEn: ov.role || baseS.roleEn,
      descZh: ov.desc || baseS.descZh,
      descEn: ov.desc || baseS.descEn,
      selfZh: ov.city ? [ov.city] : baseS.selfZh,
      selfEn: ov.city ? [ov.city] : baseS.selfEn,
      partnerZh: ov.partner || ['周边联游目的地'],
      partnerEn: ov.partner || ['Nearby regional routes'],
      services: Array.isArray(ov.services) ? ov.services : baseS.services,
    } : baseS;
    const name = isEn() ? s.nameEn : s.nameZh;

    d.innerHTML = `
      <div class="b06-drawer-top">
        <div class="detail-win-acts">
          <button type="button" class="detail-win-btn" id="b06-d-close" aria-label="${txt('关闭', 'Close')}">${ic('x', 'ic ic-18')}</button>
          <button type="button" class="detail-win-btn${st.expanded ? ' is-on' : ''}" id="b06-d-exp" aria-label="${st.expanded ? txt('收起为侧栏', 'Collapse') : txt('展开整页', 'Expand')}">${ic(st.expanded ? 'collapse-pane' : 'expand-pane', 'ic ic-18')}</button>
        </div>
        <strong style="font-size:15px;margin-left:8px">${txt('服务商档案', 'Supplier profile')}</strong>
      </div>

      <div class="b06-drawer-scroll">
        <div class="b06-drawer-wrap">
          <div class="b07-prof-hero">
            <div class="b07-prof-av"><img src="${s.avatar}" alt="${esc(name)}"></div>
            <div>
              <div class="b07-sup-h">
                <h2 style="font-size:22px;line-height:28px">${esc(name)}</h2>
                ${ic('verified', 'ic ic-18 is-ok')}
              </div>
              <p class="b07-sup-sub" style="margin-top:4px">${esc(isEn() ? `${s.roleEn} · ${s.tzEn}` : `${s.roleZh} · ${s.tzZh}`)}</p>
              <p class="b07-sup-desc" style="margin-top:8px">${esc(isEn() ? s.descEn : s.descZh)}</p>
            </div>
          </div>

          <div class="b07-prof-creds">
            <span>${ic('check', 'ic ic-16')}${txt('营业执照已核验', 'Business licence verified')}</span>
            <span>${ic('check', 'ic ic-16')}${txt('旅游经营许可已核验', 'Tourism permit verified')}</span>
            <span>${ic('check', 'ic ic-16')}${txt('公开企业档案已确认', 'Public profile confirmed')}</span>
          </div>

          <dl class="b07-dl">
            <div class="b07-dl-row">
              <dt>${txt('服务目的地', 'Destinations')}</dt>
              <dd>${esc((isEn() ? s.selfEn : s.selfZh).join(' · '))}<span class="b07-dl-sub">${txt('合作协同：', 'Partner coverage: ')}${esc((isEn() ? s.partnerEn : s.partnerZh).join(' · '))}</span></dd>
            </div>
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
                <h2 style="font-size:16px;line-height:22px">${txt('可直订服务', 'Direct-book items')}</h2>
                <span>${txt('全款直订 · 商家 24h 内接单确认', 'Full upfront payment · 24h confirmation')}</span>
              </div>
              ${s.services.map((sv) => `
                <button type="button" class="b07-sup-mini" data-b07-djump="${sv.id}">
                  <span class="ph"><img src="${sv.img}" alt="${esc(isEn() ? sv.nameEn : sv.nameZh)}"></span>
                  <div><strong>${esc(isEn() ? sv.nameEn : sv.nameZh)}</strong><span>${esc(isEn() ? sv.subEn : sv.subZh)}</span></div>
                  <span class="num">${fmt(sv.price, 'card', isEn() ? sv.sufEn : sv.sufZh)}</span>
                </button>`).join('')}
            </div>` : ''}

          <div class="b07-safety">
            ${ic('shield', 'ic ic-18')}
            <span>${txt('所有沟通与国际卡付款均在 DVGO 站内完成，以保障跨境退款与履约留痕。', 'All messaging and international card payments stay inside DVGO for refund protection.')}</span>
          </div>
        </div>
      </div>

      <div class="b06-drawer-bottom">
        <div class="b06-drawer-bottom-l">
          <strong>${txt('免费询价', 'Free quote request')}</strong>
          <span class="sub">${txt('站内中英自动互译', 'In-app EN/ZH translation')}</span>
        </div>
        <div class="b06-drawer-bottom-acts">
          <button type="button" class="btn btn--l btn--brand" id="b07-ask-one">${txt('向这家询价', 'Request quote')}</button>
        </div>
      </div>`;

    bindDrawerChrome(d);
    $$('[data-b07-djump]', d).forEach((b) => {
      b.onclick = () => {
        const sv = (s.services || []).find((x) => x.id === b.dataset.b07Djump);
        openDrawer('single', b.dataset.b07Djump, (sv && sv.livePayload) || null);
      };
    });
    $('#b07-ask-one', d).onclick = () => {
      closeDrawer();
      if (window.DVB08QuoteFlow && DVB08QuoteFlow.openQuoteDrawer) {
        DVB08QuoteFlow.openQuoteDrawer(s.id, { locked: true });
      } else if (window.DVTRIP && DVTRIP.requestQuotes) {
        DVTRIP.requestQuotes(['wh']);
      } else {
        toast(txt(`已向 ${name} 发送询价`, `Quote request sent to ${name}`));
      }
    };
  }

  /* ───────── 初始化时机：等待 trip.js / prd59.js / b04-itinerary.js 就绪后安全接管默认行程的推荐与服务商区 ───────── */
  function shouldMountShelves() {
    if (STAGE === 'vague' || STAGE === 'vague2' || STAGE === 'warmup' || H.get('intent')) return false;
    if (['vague', 'vague-city', 'biz', 'nights', 'biggroup', 'readonly', 'readonly-client'].includes(B03)) return false;
    if (window.DVB03_ACTIVE_TRIP || (H.get('tid') && H.get('tid') !== 'wuyuan')) return false;
    return true;
  }

  window.DVB06 = {
    openRoute: (id = 'huizhou-jdz', data = null) => openDrawer('route', id, data),
    openSingle: (id = 'lakeside', data = null) => openDrawer('single', id, data),
    openSupplier: (id = 'shanjv', data = null) => openDrawer('supplier', id, data),
    closeDrawer,
    refresh: () => { if (shouldMountShelves()) { renderProducts(); renderSuppliers(); } },
  };

  setTimeout(() => {
    if (shouldMountShelves()) {
      renderProducts();
      renderSuppliers();
      // 同步页顶币种切换（USD / CNY）
      document.addEventListener('click', (e) => {
        if (e.target.closest('#b03-currency')) {
          setTimeout(() => { renderProducts(); renderSuppliers(); if (st.drawer) renderDrawer(); }, 30);
        }
      });
    }
    if (B06 === 'route-detail') openDrawer('route', 'huizhou-jdz');
    else if (B06 === 'single-detail') openDrawer('single', 'lakeside');
    else if (B06 === 'group') $('#s-products')?.scrollIntoView({ behavior: 'instant', block: 'start' });
    else if (B07 === 'drawer') openDrawer('supplier', 'shanjv');
  }, 220);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && st.drawer) closeDrawer();
  });
})();
