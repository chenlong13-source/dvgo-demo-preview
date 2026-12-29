/* B08 版本 A · 单商直连与会话轻议价交互状态机（全量复用 DV.ui.* / DV.openLayer / DVToast / DVAuth） */
(function(){
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  const ic = (name, cls = 'ic') => DV.ic(name, cls);
  const toast = (msg, opts) => window.DVToast ? DVToast(msg, opts) : null;
  const RATE = 7.2;

  /* ───────── 演示数据（严格标注示意 · 零假评分/响应时长） ───────── */
  const SUPPLIERS = [
    { id: 'wh', av: '山居', avEn: 'WH', name: '婺源山居旅行', nameEn: 'Wuyuan Hillside Travel', base: '江西婺源 · 英语 / 中文', baseEn: 'Wuyuan, Jiangxi · EN / ZH', tz: '江西婺源 · 北京时间 14:05', tzEn: 'Wuyuan · 14:05 Beijing Time', note: '擅长徽州古村慢游与精品庭院住宿', noteEn: 'Slow village routes & courtyard stays' },
    { id: 'jh', av: '赣韵', avEn: 'JH', name: '赣韵定制地接社', nameEn: 'Jiangxi Heritage Tours', base: '江西南昌 · 英语 / 中文 / 日语', baseEn: 'Nanchang · EN / ZH / JA', tz: '江西南昌 · 北京时间 14:05', tzEn: 'Nanchang · 14:05 Beijing Time', note: '可承接商旅包车、展会口译与小团定制', noteEn: 'Business cars, interpreters & small groups' },
    { id: 'ql', av: '齐鲁', avEn: 'QJ', name: '齐鲁文化定制社', nameEn: 'Qilu Journeys', base: '山东济南 · 英语 / 中文', baseEn: 'Jinan, Shandong · EN / ZH', tz: '山东济南 · 北京时间 14:05', tzEn: 'Jinan · 14:05 Beijing Time', note: '家庭与跨城深度路线定制', noteEn: 'Family & multi-city tailored routes' }
  ];

  const SCENES = {
    full: {
      tier: 'L3', tierZh: '完整行程级', tierEn: 'Full itinerary',
      titleZh: '婺源 3 天古村慢游', titleEn: '3 days in Wuyuan',
      destZh: '江西婺源', destEn: 'Wuyuan, Jiangxi',
      datesZh: '2027年1月15日–17日（3 天）', datesEn: 'Jan 15–17, 2027 (3 days)',
      pax: 2, img: 'hero.jpg', estLo: 420, estHi: 520, estReady: true,
      summaryZh: '已排 3 天古村与茶山行程，连住老城庭院 2 晚，不含往返大交通。',
      summaryEn: '3-day village & tea route, 2 nights in one old-town stay. Trains not included.',
      partsZh: [
        { id: 'car', label: '3 天当地专车与司机', sub: '未选单品 · 需报价', on: true },
        { id: 'stay', label: '老城庭院住宿 2 晚', sub: '期望安静大床房', on: true },
        { id: 'guide', label: '第 2 天英文向导与茶农体验', sub: '半日私享安排', on: true }
      ],
      partsEn: [
        { id: 'car', label: '3-day private car & driver', sub: 'Needs quote', on: true },
        { id: 'stay', label: 'Old-town courtyard stay · 2 nights', sub: 'Quiet queen room', on: true },
        { id: 'guide', label: 'Day 2 English guide & tea visit', sub: 'Half-day private', on: true }
      ]
    },
    l1: {
      tier: 'L1', tierZh: '需求级', tierEn: 'Brief only',
      titleZh: '广交会 4 天商务车与英文口译', titleEn: 'Canton Fair · 4-day car & interpreter',
      destZh: '广州 · 佛山', destEn: 'Guangzhou & Foshan',
      datesZh: '2027年4月15日–18日（4 天）', datesEn: 'Apr 15–18, 2027 (4 days)',
      pax: 3, img: 'pool-stone-bridge.jpg', estLo: 0, estHi: 0, estReady: false,
      summaryZh: '跳过详细行程与参考估算，仅按目的地、人数与时间直接向服务商询价。',
      summaryEn: 'Skips full itinerary and estimate. Send straight to a supplier with 3 basics.',
      partsZh: [
        { id: 'car', label: '7 座商务车（含展馆早晚接送与佛山看厂）', sub: '缺口必填', on: true },
        { id: 'interp', label: '机电行业中英陪同口译（4 天）', sub: '缺口必填', on: true },
        { id: 'hotel', label: '佛山顺德厂区周边外宾可住酒店 1 晚', sub: '当地无直订房源', on: true }
      ],
      partsEn: [
        { id: 'car', label: '7-seat MPV (Canton Fair & Foshan visits)', sub: 'Core need', on: true },
        { id: 'interp', label: 'EN/ZH technical interpreter (4 days)', sub: 'Core need', on: true },
        { id: 'hotel', label: '1 night foreign-guest stay in Foshan', sub: 'No direct listing', on: true }
      ]
    },
    group: {
      tier: 'L1', tierZh: '大团定制', tierEn: 'Group quote',
      titleZh: '云南 8 天团队定制（18 人）', titleEn: '8 days in Yunnan · Group of 18',
      destZh: '云南大理 · 丽江', destEn: 'Dali & Lijiang, Yunnan',
      datesZh: '2027年5月10日–17日（8 天）', datesEn: 'May 10–17, 2027 (8 days)',
      pax: 18, img: 'pool-terrace-green.jpg', estLo: 0, estHi: 0, estReady: false,
      summaryZh: '满 7 人自动停用散客单价乘算，直接以目标预算向地接社获取团队协议报价。',
      summaryEn: '7+ travellers switch off retail totals and request a custom group quote.',
      partsZh: [
        { id: 'bus', label: '33 座旅游大巴全程随行（含行李舱）', sub: '大团协议价', on: true },
        { id: 'rooms', label: '四星酒店 9 间双床房 + 领队单间', sub: '合同分房', on: true },
        { id: 'guide', label: '全程英文持证领队向导', sub: '8 天', on: true }
      ],
      partsEn: [
        { id: 'bus', label: '33-seat coach with luggage bay', sub: 'Group rate', on: true },
        { id: 'rooms', label: '9 twin rooms + 1 tour leader room', sub: 'Group block', on: true },
        { id: 'guide', label: 'Licensed English-speaking guide', sub: '8 days', on: true }
      ]
    }
  };

  /* ───────── 全局演示状态 ───────── */
  function freshState() {
    const siteLang = (window.DVLang && DVLang.lang === 'en') ? 'en' : 'zh';
    const siteCur = (window.DVStore && DVStore.getCurrency) ? DVStore.getCurrency() : 'USD';
    return {
      step: 3,
      lang: siteLang,
      cur: siteCur,
      scene: 'full',
      estFailed: false,
      simGuest: false,
      simSpam: false,
      drawerOpen: false,
      drawerExpanded: false,
      scope: 'all',
      pickedSup: 'wh',
      reqDest: '',
      reqDates: '',
      reqPax: 2,
      reqNote: '',
      reqFile: null,
      sentRef: '',
      listTab: 'quotes',
      listFilter: 'all',
      listSearch: '',
      activeQuoteId: 'Q-801204',
      chatMode: 'v1', // v1 | negotiating | v2 | timeout | declined
      s3RightTab: 'quote', // quote | brief
      s3MobTab: 'quote', // quote | chat (for <1120px)
      gateMode: 'ok', // ok | expired | overlap | changed | callback
      payPhase: 'checkout', // checkout | paying | wait | confirmed | supplier_declined
      coAgreed: false,
      coName: 'Lin Kai',
      coPhone: '13800138000',
      coEmail: 'kai.lin@dvgo.travel',
      coInvoice: '',
      quotes: [
        {
          id: 'Q-801204',
          tripZh: '婺源 3 天古村慢游', tripEn: '3 days in Wuyuan',
          tierZh: '完整行程级', tierEn: 'Full itinerary',
          img: 'hero.jpg', supId: 'wh', status: 'quoted',
          datesZh: '2027年1月15日–17日', datesEn: 'Jan 15–17, 2027',
          pax: 2, origCur: 'USD',
          v1: {
            ver: 'v1', total: 460,
            nameZh: '婺源 3 天古村专车慢游（含 2 晚精品庭院）',
            nameEn: '3-day Wuyuan private car & courtyard stay',
            expZh: '剩余 68 小时（北京时间 1月2日 14:00 · 你的当地时间 14:00）',
            expEn: '68h left (Jan 2, 14:00 Beijing Time · 14:00 local)',
            inclZh: ['老城临水精品庭院 2 晚（含双早）', '3 天 5 座专车含油费与停车费', '篁岭门票与往返索道（2 人）', '第 2 天半日英文向导与茶农拜访'],
            inclEn: ['2 nights riverside courtyard stay (breakfast included)', '3-day private car, fuel & parking', 'Huangling entry & return cable car (2 adults)', 'Day 2 half-day English guide & tea visit'],
            exclZh: ['往返婺源高铁或机票', '午晚餐与个人消费'],
            exclEn: ['Trains or flights to Wuyuan', 'Lunches, dinners & personal spend'],
            polZh: ['出发前 7 天（北京时间 23:59 前）全额退', '出发前 3 天退 50%，之后不可退', '可开具公司英文电子收据'],
            polEn: ['Full refund until 7 days before start (Beijing Time)', '50% back until 3 days before; non-refundable after', 'Company PDF receipt available'],
            file: 'Wuyuan-3Day-Quote-v1.pdf · 860 KB'
          },
          v2: null,
          msgs: [
            { who: 'sys', at: '昨天 10:15', atEn: 'Yesterday 10:15', textZh: '已发出询价', textEn: 'Request sent' },
            { who: 'sup', at: '昨天 15:40', atEn: 'Yesterday 15:40', orig: '你好，行程很清晰。已按 2 人含 2 晚临水庭院、全程专车和篁岭索道做好首版报价，明细见右侧报价卡。', textZh: '你好，行程很清晰。已按 2 人含 2 晚临水庭院、全程专车和篁岭索道做好首版报价，明细见右侧报价卡。', textEn: 'Thanks for the clear plan. I put together our first quote for 2 guests with riverside stays, private car and Huangling cable car on the right.', showAlt: false }
          ]
        },
        {
          id: 'Q-616382',
          tripZh: '徽州古村 4 天包车行', tripEn: 'Huizhou villages by car',
          tierZh: '路线级', tierEn: 'Route brief',
          img: 'pool-stone-bridge.jpg', supId: 'jh', status: 'timeout',
          datesZh: '2027年3月20日–23日', datesEn: 'Mar 20–23, 2027',
          pax: 2, origCur: 'USD', v1: null, v2: null,
          msgs: [
            { who: 'sys', at: '3 天前 11:20', textZh: '你已向赣韵定制地接社发送询价单（Q-616382）', textEn: 'Request sent to Jiangxi Heritage Tours (Q-616382)' },
            { who: 'sys', at: '刚刚', textZh: '已满 48 个工作小时未收到首份报价，已解锁改发其他服务商', textEn: 'No quote after 48 business hours. You can switch suppliers now.' }
          ]
        },
        {
          id: 'Q-530914',
          tripZh: '山东春节 7 天家庭定制', tripEn: '7 days in Shandong for Spring Festival',
          tierZh: '完整行程级', tierEn: 'Full itinerary',
          img: 'pool-fish-lantern.jpg', supId: 'ql', status: 'quoted',
          datesZh: '2027年2月8日–14日', datesEn: 'Feb 8–14, 2027',
          pax: 4, origCur: 'USD',
          v1: {
            ver: 'v1', total: 2860,
            nameZh: '山东春节 4 人家庭专车定制', nameEn: 'Shandong Spring Festival · family of 4',
            expZh: '剩余 51 小时（北京时间 1月1日 21:00）', expEn: '51h left (Jan 1, 21:00 Beijing Time)',
            inclZh: ['6 晚家庭房（济南/曲阜/泰安/青岛）', '7 天商务车含司机', '泰山索道与孔庙门票', '第 2–4 天英文向导'],
            inclEn: ['6 nights family rooms (Jinan, Qufu, Tai’an, Qingdao)', '7-day private MPV & driver', 'Mount Tai cable car & Confucius Temple tickets', 'English guide on days 2–4'],
            exclZh: ['往返大交通', '大部分午晚餐'],
            exclEn: ['Arrival & departure transport', 'Most lunches & dinners'],
            polZh: ['出发前 14 天全额退', '出发前 7 天退 50%，之后不可退'],
            polEn: ['Full refund until 14 days prior', '50% back until 7 days prior'],
            file: 'Shandong-Family-Plan.pdf · 1.2 MB'
          },
          v2: null,
          msgs: [
            { who: 'sys', at: '2 天前 10:05', textZh: '你已向齐鲁文化定制社发送询价单（Q-530914）', textEn: 'Request sent to Qilu Journeys (Q-530914)' },
            { who: 'sup', at: '今天 11:30', orig: '家庭房和泰山早班索道已核实档期，具体每天安排都在附件 PDF 里。', textZh: '家庭房和泰山早班索道已核实档期，具体每天安排都在附件 PDF 里。', textEn: 'Family rooms and early Mount Tai cable car are confirmed available. Full schedule is in the PDF.', showAlt: false }
          ]
        }
      ]
    };
  }

  let ST = freshState();

  const isZh = () => ST.lang === 'zh';
  const t = (zh, en) => isZh() ? zh : en;
  const supById = id => SUPPLIERS.find(s => s.id === id) || SUPPLIERS[0];
  const curQuote = () => ST.quotes.find(q => q.id === ST.activeQuoteId) || ST.quotes[0];

  function fmtMoney(usdAmt, tier) {
    const val = ST.cur === 'CNY' ? Math.round(usdAmt * RATE) : Math.round(usdAmt);
    const raw = ST.cur === 'CNY' ? `CNY ${val.toLocaleString('en-US')}` : `US$${val.toLocaleString('en-US')}`;
    if (tier && DV.ui && DV.ui.price) return DV.ui.price(raw, { tier });
    return `<span class="num">${esc(raw)}</span>`;
  }
  function fmtRange(lo, hi, tier) {
    const a = ST.cur === 'CNY' ? Math.round(lo * RATE) : Math.round(lo);
    const b = ST.cur === 'CNY' ? Math.round(hi * RATE) : Math.round(hi);
    const raw = ST.cur === 'CNY' ? `CNY ${a.toLocaleString('en-US')}–${b.toLocaleString('en-US')}` : `US$${a.toLocaleString('en-US')}–${b.toLocaleString('en-US')}`;
    if (tier && DV.ui && DV.ui.price) return DV.ui.price(raw, { tier });
    return `<span class="num">${esc(raw)}</span>`;
  }

  function syncSceneDefaults() {
    const sc = SCENES[ST.scene];
    ST.reqDest = t(sc.destZh, sc.destEn);
    ST.reqDates = t(sc.datesZh, sc.datesEn);
    ST.reqPax = sc.pax;
  }
  syncSceneDefaults();

  /* ───────── 页面语言与路由同步（100% 纯净 C 端，零内置演示栏） ───────── */
  function renderTopbar() {
    document.documentElement.lang = isZh() ? 'zh-CN' : 'en';
  }

  /* ───────── 阶段 1：工作台发起单商询价 ───────── */
  function renderStep1() {
    const sc = SCENES[ST.scene];
    const isGroup = sc.pax >= 7;
    const estUnavailable = ST.estFailed || !sc.estReady;
    const dockMain = isGroup
      ? `<strong>${t('大团需定制报价', 'Group quote')}</strong>`
      : estUnavailable
        ? `<strong>${t('估算暂未就绪', 'Estimate not ready')}</strong>`
        : fmtRange(sc.estLo, sc.estHi, 'bar');
    const dockSub = isGroup
      ? t(`${sc.pax} 人停用散客乘算 · 询价免费`, `${sc.pax} travellers · retail totals hidden`)
      : estUnavailable
        ? t('不影响直接向服务商获取正式报价', 'You can still request a formal quote now')
        : t(`${sc.pax} 人参考区间 · 接受报价后才付款`, `Estimate for ${sc.pax} · pay only if accepted`);

    const sentObj = ST.sentRef ? ST.quotes.find(q => q.id === ST.sentRef) : null;
    const sentSup = sentObj ? supById(sentObj.supId) : null;

    return `
      <header class="od-head">
        <a class="back" href="trips.html">${ic('back', 'ic ic-18')}<span>${t('行程', 'Trips')}</span></a>
        <h1 tabindex="-1">${esc(t(sc.titleZh, sc.titleEn))}</h1>
      </header>

      <div class="b08-stage1-grid">
        <section class="b08-chat-col" aria-label="${t('左侧对话', 'Chat')}">
          <div class="b08-chat-head">
            <strong>${esc(t(sc.titleZh, sc.titleEn))}</strong>
            <span class="sub">${t('已保存', 'Saved')}</span>
          </div>
          <div class="b08-chat-list">
            <p class="msg-user">${esc(ST.scene === 'l1' ? t('广交会期间 3 人，只要 4 天商务车和机电英文口译，另外佛山住 1 晚。', '3 of us for Canton Fair — just need a 4-day MPV, EN/ZH interpreter, and 1 night in Foshan.') : ST.scene === 'group' ? t('18 人团队 5 月去云南 8 天，需要大巴和酒店协议价。', 'Group of 18 for 8 days in Yunnan in May. Need coach and group hotel rates.') : t('2 个人 1 月去婺源 3 天，想住老城庭院、包车慢游。', '2 of us for 3 days in Wuyuan in Jan, slow pace with a courtyard stay and private car.'))}</p>
            <div class="msg-ai">
              <div class="cat"><svg><use href="#cat"/></svg></div>
              <div class="msg-ai-body">
                <p class="lead">${esc(t(sc.summaryZh, sc.summaryEn))}</p>
                ${sentObj ? `
                  <div class="b08-qstatus">
                    <div class="b08-qstatus-top">
                      <strong>${ic('ok', 'ic ic-16')}${t('询价已发出', 'Request sent')}</strong>
                      ${DV.ui.tag({ text: sentObj.id, cls: 'dv-tag' })}
                    </div>
                    <p>${esc(t(sentSup.name, sentSup.nameEn))} · ${t('预计 1–2 个工作日回复', 'Replies in 1–2 business days')}</p>
                    <div class="b08-qstatus-foot">
                      <button type="button" class="btn btn--s btn--brand-soft" data-open-sent="${esc(sentObj.id)}">${t('进入会话工作区', 'Open conversation')}</button>
                      <button type="button" class="u" data-goto="2">${t('查看询价单列表', 'All quotes')}</button>
                    </div>
                  </div>
                ` : `<p class="sub">${t('点击右侧底栏「发给服务商报价」，可在不离开当前页的情况下选 1 家本地服务商发单。', 'Click “Request quote” on the right to pick 1 local supplier without leaving this workspace.')}</p>`}
              </div>
            </div>
          </div>
        </section>

        <section class="b08-trip-pane" aria-label="${t('行程规划面板', 'Trip panel')}">
          <div class="b08-trip-top">
            <div class="b08-trip-badges">
              ${DV.ui.tag({ text: t(sc.tierZh, sc.tierEn), cls: 'dv-tag' })}
              ${estUnavailable ? DV.ui.tag({ text: t('不阻塞发询价', 'Quote unlocked'), cls: 'dv-tag b08-tag--muted' }) : ''}
            </div>
            <h2>${esc(t(sc.titleZh, sc.titleEn))}</h2>
            <p class="sub">${esc(t(sc.datesZh, sc.datesEn))} · ${esc(isZh() ? `${sc.pax} 人` : `${sc.pax} travellers`)}</p>
          </div>
          <div class="b08-trip-photo"><img src="img/${esc(sc.img)}" alt="${esc(t(sc.titleZh, sc.titleEn))}"></div>
          <div class="b08-trip-facts">
            <div class="b08-fact-card"><span>${t('目的地', 'Destination')}</span><strong>${esc(t(sc.destZh, sc.destEn))}</strong></div>
            <div class="b08-fact-card"><span>${t('同行人数', 'Travellers')}</span><strong class="num">${isZh() ? `${sc.pax} 人` : `${sc.pax} guests`}</strong></div>
            <div class="b08-fact-card"><span>${t('发单模式', 'Mode')}</span><strong>${t('单商直连', '1 supplier')}</strong></div>
          </div>
          <div class="b08-trip-dock">
            <div class="b08-dock-price">
              ${dockMain}
              <span class="sub">${esc(dockSub)}</span>
            </div>
            <button type="button" class="btn btn--l ${ST.drawerOpen ? 'btn--brand-soft' : 'btn--brand'}" id="b08-open-drawer">${t('发给服务商报价', 'Request quote')}</button>
          </div>
        </section>
      </div>
    `;
  }

  /* ───────── 阶段 1 右侧纯白无遮罩询价抽屉 ───────── */
  function renderDrawer() {
    const root = $('#b08-drawer-root');
    if (!ST.drawerOpen) { root.innerHTML = ''; return; }
    const sc = SCENES[ST.scene];
    const parts = isZh() ? sc.partsZh : sc.partsEn;
    const head = DV.ui.drawerHead({
      title: t('发送询价单', 'Request a quote'),
      sub: t(`${sc.tierZh} · 单商直连，发送后停留在当前页`, `${sc.tierEn} · 1 supplier, stay on this page`),
      closeLabel: t('关闭抽屉', 'Close drawer'),
      headCls: 'b08-drawer-head',
      expanded: ST.drawerExpanded,
      expandId: 'b08-drawer-exp'
    });

    root.innerHTML = `
      <aside class="b04-drawer b08-drawer${ST.drawerExpanded ? ' is-expanded' : ''}" role="dialog" aria-modal="false" aria-label="${t('发送询价单', 'Request a quote')}">
        ${head}
        <div class="b08-drawer-body">
          ${ST.estFailed ? `<div class="b08-inline-warn">${ic('info', 'ic ic-18')}<span>${t('参考预算暂未就绪，不影响服务商为你出具正式报价。', 'Estimate isn’t ready yet. You can still get a formal quote.')}</span></div>` : ''}
          ${ST.simGuest ? `<div class="b08-inline-warn">${ic('user', 'ic ic-18')}<span>${t('当前为游客体验态：点击发送时原地弹登录窗，登录后保留全部已填内容。', 'Guest mode: sending opens sign-in in place and keeps everything you filled.')}</span></div>` : ''}

          <div class="b08-dsec">
            <div class="b08-dsec-h">
              <h3>${t('1. 本次询价范围', '1. What to quote')}</h3>
              ${DV.ui.tag({ text: t(sc.tierZh, sc.tierEn), cls: 'dv-tag' })}
            </div>
            <div class="b08-scope-grid" role="radiogroup" aria-label="${t('询价范围', 'Quote scope')}">
              <button type="button" class="radio-card${ST.scope === 'all' ? ' is-on' : ''}" role="radio" aria-checked="${ST.scope === 'all'}" data-scope="all">
                <strong>${t('整趟行程', 'Entire trip')}</strong>
                <span>${t('打包行程内全部未订项', 'All unbooked items together')}</span>
              </button>
              <button type="button" class="radio-card${ST.scope === 'part' ? ' is-on' : ''}" role="radio" aria-checked="${ST.scope === 'part'}" data-scope="part">
                <strong>${t('仅询部分服务', 'Selected items only')}</strong>
                <span>${t('只发勾选的用车、住宿或口译', 'Send only checked services')}</span>
              </button>
            </div>
            ${ST.scope === 'part' ? `
              <div class="b08-part-list">
                ${parts.map((p, idx) => `<label class="b08-part-row">${DV.ui.checkbox({ value: p.id, checked: p.on, attrs: `data-part="${idx}"` })}<span>${esc(p.label)}</span><small>${esc(p.sub)}</small></label>`).join('')}
              </div>
            ` : ''}
          </div>

          <div class="b08-dsec">
            <div class="b08-dsec-h"><h3>${t('2. 三项最少必填', '2. Three essentials')}</h3><span class="sub">${t('自动回写需求单', 'Syncs to trip brief')}</span></div>
            <div class="b08-req-grid">
              <div class="b08-field"><label for="b08-dest">${t('目的地', 'Destination')}</label><input class="input" id="b08-dest" value="${esc(ST.reqDest)}"></div>
              <div class="b08-field"><label for="b08-dates">${t('出发时间与天数', 'Dates & days')}</label><input class="input" id="b08-dates" value="${esc(ST.reqDates)}"></div>
              <div class="b08-field"><label for="b08-pax">${t('同行人数（1–200）', 'Travellers (1–200)')}</label><input class="input num" id="b08-pax" inputmode="numeric" value="${ST.reqPax}"></div>
            </div>
          </div>

          <div class="b08-dsec">
            <div class="b08-dsec-h"><h3>${t('3. 选择 1 家本地服务商', '3. Pick 1 local supplier')}</h3><span class="sub">${t('满 48 工作小时未报可换商', 'Switch after 48 business hrs')}</span></div>
            <div class="b08-sup-list" role="radiogroup" aria-label="${t('选择服务商', 'Choose a supplier')}">
              ${SUPPLIERS.map(s => `
                <button type="button" class="radio-card b08-sup-card${ST.pickedSup === s.id ? ' is-on' : ''}" role="radio" aria-checked="${ST.pickedSup === s.id}" data-pick-sup="${s.id}">
                  <span class="b08-sup-av">${esc(t(s.av, s.avEn))}</span>
                  <span class="b08-sup-info">
                    <strong>${esc(t(s.name, s.nameEn))}</strong>
                    <span class="b08-sup-meta">${ic('verified', 'ic ic-16')}<span>${t('执照已核验', 'Licence verified')}</span><span>·</span><span>${esc(t(s.base, s.baseEn))}</span></span>
                    <span class="sub">${esc(t(s.note, s.noteEn))}</span>
                  </span>
                  ${ST.pickedSup === s.id ? DV.ui.tag({ text: t('已选', 'Selected'), cls: 'dv-tag' }) : ''}
                </button>
              `).join('')}
            </div>
          </div>

          <div class="b08-dsec">
            <div class="b08-dsec-h"><h3>${t('4. 备注与单文件附件（选填）', '4. Notes & file (optional)')}</h3><span class="sub">${t('PDF/DOCX/XLSX/JPG/PNG · ≤10 MB', '1 file up to 10 MB')}</span></div>
            <textarea class="input ta" id="b08-note" rows="3" maxlength="500" placeholder="${t('如：需要安静大床房、老人少爬坡、期望目标预算或公司电子收据', 'e.g. quiet room, light walking, target budget or company receipt')}">${esc(ST.reqNote)}</textarea>
            <div class="b08-upload-row">
              <input type="file" id="b08-file-in" hidden accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png">
              <button type="button" class="btn btn--s btn--line" id="b08-file-btn">${ic('clip', 'ic ic-16')}<span>${t('上传 1 个文件', 'Attach 1 file')}</span></button>
              <button type="button" class="btn btn--s btn--line" id="b08-file-sim">${t('填入示例分房表.xlsx', 'Use sample room-list.xlsx')}</button>
              ${ST.reqFile ? `<span class="b08-file-chip${ST.reqFile.err ? ' is-err' : ''}">${ic(ST.reqFile.err ? 'alert' : 'file', 'ic ic-16')}<span>${esc(ST.reqFile.name)}</span><span class="sub">${esc(ST.reqFile.size)}</span><button type="button" class="u" id="b08-file-del">${t('移除', 'Remove')}</button></span>` : ''}
            </div>
          </div>

          <div id="b08-drawer-err"></div>
        </div>
        <footer class="b08-drawer-foot">
          <p class="sub">${t('询价免费，接受报价后才付款。预计 1–2 个工作日回复，满 48 工作小时未报可改发其他服务商。', 'Free to request. Replies take 1–2 business days; switch suppliers if no quote after 48 business hours.')}</p>
          <button type="button" class="btn btn--l btn--brand btn--block" id="b08-submit-req">${t('发送询价', 'Send request')}</button>
        </footer>
      </aside>
    `;

    $('[data-close]', root).onclick = () => { ST.drawerOpen = false; renderAll(); };
    const expBtn = $('#b08-drawer-exp', root);
    if (expBtn) expBtn.onclick = () => {
      ST.drawerExpanded = !ST.drawerExpanded;
      const panel = $('#b08-panel');
      if (panel) panel.classList.toggle('b08-panel-drawer', ST.drawerOpen && !ST.drawerExpanded);
      renderDrawer();
    };
    $$('[data-scope]', root).forEach(b => b.onclick = () => { ST.scope = b.dataset.scope; renderDrawer(); });
    $$('[data-part]', root).forEach(cb => cb.onchange = () => { parts[+cb.dataset.part].on = cb.checked; });
    $$('[data-pick-sup]', root).forEach(b => b.onclick = () => { ST.pickedSup = b.dataset.pickSup; renderDrawer(); });
    $('#b08-dest', root).oninput = e => { ST.reqDest = e.target.value; };
    $('#b08-dates', root).oninput = e => { ST.reqDates = e.target.value; };
    $('#b08-pax', root).oninput = e => { ST.reqPax = Math.max(1, Math.min(200, parseInt(e.target.value.replace(/\D/g, ''), 10) || 1)); };
    $('#b08-note', root).oninput = e => { ST.reqNote = e.target.value; };
    $('#b08-file-btn', root).onclick = () => $('#b08-file-in', root).click();
    $('#b08-file-in', root).onchange = e => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const bad = !/\.(pdf|docx|xlsx|jpe?g|png)$/i.test(f.name) || f.size > 10 * 1024 * 1024;
      ST.reqFile = { name: f.name, size: bad ? t('格式或大小超限', 'Unsupported or >10 MB') : `${Math.max(1, Math.round(f.size / 1024))} KB`, err: bad };
      renderDrawer();
    };
    $('#b08-file-sim', root).onclick = () => { ST.reqFile = { name: 'Room-list-2027.xlsx', size: '184 KB', err: false }; renderDrawer(); };
    const delF = $('#b08-file-del', root);
    if (delF) delF.onclick = () => { ST.reqFile = null; renderDrawer(); };

    $('#b08-submit-req', root).onclick = () => {
      const errBox = $('#b08-drawer-err', root);
      if (!ST.reqDest.trim() || !ST.reqDates.trim()) {
        errBox.innerHTML = `<div class="b08-inline-err">${ic('alert', 'ic ic-18')}<span>${t('请先补全目的地与出发时间。', 'Add destination and rough dates first.')}</span></div>`;
        return;
      }
      if (ST.reqFile && ST.reqFile.err) {
        errBox.innerHTML = `<div class="b08-inline-err">${ic('alert', 'ic ic-18')}<span>${t('请移除异常附件后再发送。', 'Remove the unsupported file before sending.')}</span></div>`;
        return;
      }
      if (ST.simSpam) {
        errBox.innerHTML = `<div class="b08-inline-err">${ic('alert', 'ic ic-18')}<span>${t('7 天内你已向该服务商发过近似询价，请直接在原会话补充需求；或今日 24 小时已达 5 次上限。', 'A similar request was sent to this supplier within 7 days, or you reached the daily limit of 5.')}</span></div>`;
        return;
      }
      const finishSend = () => {
        const ref = 'Q-' + String(Math.floor(810000 + Math.random() * 89999));
        const sup = supById(ST.pickedSup);
        const newQ = {
          id: ref,
          tripZh: sc.titleZh, tripEn: sc.titleEn,
          tierZh: sc.tierZh, tierEn: sc.tierEn,
          img: sc.img, supId: sup.id, status: 'quoted',
          datesZh: ST.reqDates, datesEn: ST.reqDates,
          pax: ST.reqPax, origCur: 'USD',
          v1: {
            ver: 'v1', total: ST.scene === 'group' ? 6840 : ST.scene === 'l1' ? 1120 : 460,
            nameZh: `${sc.titleZh} · 首版报价方案`, nameEn: `${sc.titleEn} · Initial quote`,
            expZh: '剩余 71 小时（北京时间 3 天后 14:00）', expEn: '71h left (in 3 days, 14:00 Beijing Time)',
            inclZh: sc.partsZh.filter(p => ST.scope === 'all' || p.on).map(p => p.label),
            inclEn: sc.partsEn.filter(p => ST.scope === 'all' || p.on).map(p => p.label),
            exclZh: ['往返大交通', '个人额外消费'], exclEn: ['Arrival/departure flights or trains', 'Personal expenses'],
            polZh: ['出发前 7 天全额退（北京时间 23:59 前）', '出发前 3 天退 50%，之后不可退'],
            polEn: ['Full refund until 7 days before start (Beijing Time)', '50% back until 3 days prior'],
            file: `${ref}-Proposal-v1.pdf · 920 KB`
          },
          v2: null,
          msgs: [
            { who: 'sys', at: t('刚刚', 'Just now'), textZh: '已发出询价', textEn: 'Request sent' },
            { who: 'sup', at: t('刚刚', 'Just now'), orig: '已收到你的需求，首版报价已附在右侧卡片，预算或细节可随时点「要求调整」。', textZh: '已收到你的需求，首版报价已附在右侧卡片，预算或细节可随时点「要求调整」。', textEn: 'Got your brief — our initial quote is on the right. Tap “Request changes” anytime if you want to adjust budget or details.', showAlt: false }
          ]
        };
        ST.quotes.unshift(newQ);
        ST.sentRef = ref;
        ST.activeQuoteId = ref;
        ST.chatMode = 'v1';
        ST.drawerOpen = false;
        renderAll();
        toast(t(`已发送给${sup.name}`, `Sent to ${sup.nameEn}`));
      };

      if (ST.simGuest) {
        if (window.DVAuth) {
          DVAuth.open({
            mode: 'guest', scene: 'rfq',
            onSuccess: () => { ST.simGuest = false; finishSend(); }
          });
        } else {
          DV.openLayer({
            kind: 'modal', label: t('登录后发送', 'Sign in to send'),
            html: `<button type="button" class="layer-x" data-close aria-label="${t('关闭', 'Close')}">${ic('x', 'ic ic-18')}</button><h3>${t('登录以发送询价', 'Sign in to send request')}</h3><p class="sub">${t('已填写的目的地、备注和附件均已为你保留。', 'Everything you entered is saved.')}</p><div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>${t('暂不登录', 'Cancel')}</button><button type="button" class="btn btn--m btn--brand" id="b08-fake-login">${t('立即登录并发送', 'Sign in & send')}</button></div>`
          });
          $('#b08-fake-login').onclick = () => { DV.closeLayer(); ST.simGuest = false; finishSend(); };
        }
        return;
      }
      finishSend();
    };
  }

  /* ───────── 阶段 2：我的订单内独立「询价单」分页签 ───────── */
  function renderStep2() {
    const kw = ST.listSearch.trim().toLowerCase();
    const list = ST.quotes.filter(q => {
      if (ST.listFilter !== 'all' && q.status !== ST.listFilter) return false;
      if (kw) {
        const sup = supById(q.supId);
        const hay = `${q.id} ${q.tripZh} ${q.tripEn} ${sup.name} ${sup.nameEn}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
    const statusTag = q => {
      if (q.status === 'quoted') return DV.ui.tag({ text: t('已报价 · 有效', 'Quoted'), cls: 'dv-tag' });
      if (q.status === 'timeout') return DV.ui.tag({ text: t('满 48 工作小时未报', '48h timed out'), cls: 'dv-tag b08-tag--warn' });
      if (q.status === 'closed') return DV.ui.tag({ text: t('已放弃', 'Closed'), cls: 'dv-tag b08-tag--muted' });
      return DV.ui.tag({ text: t('待回复', 'Waiting'), cls: 'dv-tag b08-tag--muted' });
    };

    return `
      <header class="od-head">
        <h1 tabindex="-1">${t('我的订单', 'Bookings')}</h1>
      </header>
      <div class="b08-book-bar">
        <div class="days filter" role="tablist" aria-label="${t('订单分类', 'Booking tabs')}">
          <button type="button" class="day${ST.listTab === 'up' ? ' is-on' : ''}" role="tab" aria-selected="${ST.listTab === 'up'}" data-ltab="up">${t('即将出行', 'Upcoming')}</button>
          <button type="button" class="day${ST.listTab === 'quotes' ? ' is-on' : ''}" role="tab" aria-selected="${ST.listTab === 'quotes'}" data-ltab="quotes">${t('询价单', 'Quotes')} <span class="num">${ST.quotes.length}</span></button>
          <button type="button" class="day${ST.listTab === 'past' ? ' is-on' : ''}" role="tab" aria-selected="${ST.listTab === 'past'}" data-ltab="past">${t('历史订单', 'Past')}</button>
        </div>
        ${ST.listTab === 'quotes' ? `<input class="input b08-search" id="b08-qsearch" value="${esc(ST.listSearch)}" placeholder="${t('搜索目的地、单号或服务商', 'Search trip, ref or supplier')}">` : ''}
      </div>
      ${ST.listTab === 'quotes' ? `
        <div class="b08-filter-chips">
          ${[['all', t('全部', 'All')], ['quoted', t('已报价', 'Quoted')], ['timeout', t('待改发', 'Timed out')], ['closed', t('已关闭', 'Closed')]].map(([k, l]) =>
            `<button type="button" class="chip chip--s${ST.listFilter === k ? ' is-on' : ''}" data-lf="${k}">${l}</button>`
          ).join('')}
        </div>
        <div class="b08-qlist">
          ${list.length ? list.map(q => {
            const sup = supById(q.supId);
            const curOffer = q.v2 || q.v1;
            return `<a class="row b08-qrow" href="#step=3&qid=${esc(q.id)}" data-open-q="${esc(q.id)}">
              <span class="ph"><img src="img/${esc(q.img)}" alt=""></span>
              <span class="b08-qrow-mid">
                <span class="b08-qrow-top"><strong>${esc(t(q.tripZh, q.tripEn))}</strong>${statusTag(q)}${DV.ui.tag({ text: t(q.tierZh, q.tierEn), cls: 'dv-tag b08-tag--muted' })}</span>
                <span class="sub num">${esc(q.id)} · ${esc(t(sup.name, sup.nameEn))} · ${esc(t(q.datesZh, q.datesEn))} · ${isZh() ? `${q.pax} 人` : `${q.pax} guests`}</span>
              </span>
              <span class="b08-qrow-end">
                ${curOffer ? `<b>${fmtMoney(curOffer.total, 'card')}</b><span class="sub">${curOffer.ver === 'v2' ? t('新版报价 · 查看', 'Updated quote · Open') : t('首版报价 · 查看', 'Initial quote · Open')}</span>` : `<span class="sub">${q.status === 'timeout' ? t('一键改发他商', 'Switch supplier') : t('等待首份报价', 'Awaiting quote')}</span>`}
              </span>
            </a>`;
          }).join('') : `<div class="b08-timeout-card">${DV.ui.emptyCat('search', { size: 'sm' })}<strong>${t('没有匹配的询价单', 'No matching quote requests')}</strong><button type="button" class="btn btn--s btn--line" id="b08-clear-search">${t('清空筛选', 'Clear filters')}</button></div>`}
        </div>
      ` : `
        <div class="b08-qlist">
          <div class="b08-timeout-card">
            <strong>${t('已有 3 笔常规订单（演示聚焦「询价单」分页签）', '3 standard bookings (focus on the Quotes tab)')}</strong>
            <button type="button" class="btn btn--m btn--brand-soft" data-ltab="quotes">${t('切回询价单分页签', 'Back to Quotes tab')}</button>
          </div>
        </div>
      `}
    `;
  }

  /* ───────── 阶段 3：左右双栏会话议价工作台（左对话 + 右报价/需求内容） ───────── */
  function renderStep3() {
    const q = curQuote();
    const sup = supById(q.supId);
    const isTimeout = ST.chatMode === 'timeout' || (!q.v1 && q.status === 'timeout');
    const isDeclined = ST.chatMode === 'declined';
    const hasV2 = ST.chatMode === 'v2' && !!q.v2;
    const activeOffer = (!isTimeout && !isDeclined) ? (hasV2 ? q.v2 : q.v1) : null;
    const isExpired = ST.gateMode === 'expired';
    const sc = SCENES[ST.scene];

    let offerHtml = '';
    if (isTimeout) {
      offerHtml = `
        <article class="b08-timeout-card">
          <div class="b08-timeout-top">
            ${DV.ui.emptyCat('quote', { size: 'sm' })}
            <div>
              ${DV.ui.tag({ text: t('满 48 个工作小时未收到报价', 'No quote after 48 business hours'), cls: 'dv-tag b08-tag--warn' })}
              <h3 style="margin-top:8px">${esc(t(sup.name, sup.nameEn))} ${t('暂未出具首份报价', 'hasn’t quoted yet')}</h3>
              <p class="sub" style="margin-top:4px">${t('你可以直接改发其他匹配服务商，或提交给平台在 1 个工作日内通过邮件协助撮合。', 'Switch to another verified supplier now, or ask DVGO to assist by email within 1 business day.')}</p>
            </div>
          </div>
          <div class="b08-timeout-acts">
            <button type="button" class="btn btn--m btn--brand" id="b08-switch-sup">${t('一键改发其他服务商', 'Switch supplier')}</button>
            <button type="button" class="btn btn--m btn--line" id="b08-ask-assist">${t('提交平台协助（1 工作日邮件）', 'Ask DVGO by email (1 business day)')}</button>
          </div>
        </article>`;
    } else if (isDeclined) {
      offerHtml = `
        <article class="b08-timeout-card">
          ${DV.ui.tag({ text: t('已暂不考虑', 'Marked not interested'), cls: 'dv-tag b08-tag--muted' })}
          <h3>${t('你已暂停采纳该服务商报价', 'You passed on this quote')}</h3>
          <p class="sub">${t('左侧沟通记录保持只读可查，如需恢复可直接重开报价或改发其他服务商。', 'Your chat on the left stays readable. Reopen anytime or pick another supplier.')}</p>
          <div class="b08-timeout-acts">
            <button type="button" class="btn btn--m btn--brand-soft" id="b08-reopen-q">${t('恢复查看报价', 'Reopen quote')}</button>
            <button type="button" class="btn btn--m btn--line" id="b08-switch-sup">${t('改发其他服务商', 'Switch supplier')}</button>
          </div>
        </article>`;
    } else if (activeOffer) {
      const each = Math.round(activeOffer.total / Math.max(1, q.pax));
      const diffAmt = hasV2 && q.v1 ? activeOffer.total - q.v1.total : 0;
      offerHtml = `
        <article class="qq b08-s3-qcard" id="quote">
          <div class="qq-top">
            <div>
              <p class="eyebrow">${DV.ui.tag({ text: hasV2 ? t('新版报价 v2 · 当前有效', 'Updated quote v2 · Active') : t('首版报价 v1 · 有效', 'Quote v1 · Active'), cls: 'dv-tag' })}</p>
              <h3>${esc(t(activeOffer.nameZh, activeOffer.nameEn))}</h3>
              <p class="sub">${esc(t(q.datesZh, q.datesEn))} · ${isZh() ? `${q.pax} 人` : `${q.pax} travellers`}</p>
            </div>
            <div class="qq-price">
              <b>${fmtMoney(activeOffer.total, 'hero')}</b>
              <span class="sub num">${t(`约人均 ${ST.cur === 'CNY' ? 'CNY ' + Math.round(each * RATE) : 'US$' + each} · 原币种 USD 结算`, `About ${ST.cur === 'CNY' ? 'CNY ' + Math.round(each * RATE) : 'US$' + each} each · Charged in USD`)}</span>
            </div>
          </div>

          ${hasV2 ? `<div class="b08-diff-bar">${ic('check', 'ic ic-16')}<span>${t(`较 v1 下调 ${ST.cur === 'CNY' ? 'CNY ' + Math.abs(Math.round(diffAmt * RATE)) : 'US$' + Math.abs(diffAmt)} · 保留全程专车与向导，调整 2 晚为精品庭院大床房`, `Reduced by ${ST.cur === 'CNY' ? 'CNY ' + Math.abs(Math.round(diffAmt * RATE)) : 'US$' + Math.abs(diffAmt)} vs v1 · Same private car & guide, adjusted courtyard room tier`)}</span></div>` : ''}

          <div class="b08-exp-row${isExpired ? ' is-bad' : ''}">
            <span class="b08-ctx-item">${ic(isExpired ? 'alert' : 'clock', 'ic ic-16')}<strong>${isExpired ? t('该报价已过期 · 暂不可直接付款', 'This quote has expired · payment locked') : esc(t(activeOffer.expZh, activeOffer.expEn))}</strong></span>
            ${isExpired ? `<button type="button" class="btn btn--s btn--brand-soft" id="b08-refresh-exp">${t('请服务商刷新报价', 'Ask to refresh')}</button>` : `<span class="sub">${t('过期后需重新确认', 'Reconfirm after expiry')}</span>`}
          </div>

          <div class="qq-cols">
            <div>
              <h4>${t('费用包含', 'Included')}</h4>
              <ul class="ticks">${(isZh() ? activeOffer.inclZh : activeOffer.inclEn).map(x => `<li>${ic('check', 'ic ic-16')}<span>${esc(x)}</span></li>`).join('')}</ul>
            </div>
            <div>
              <h4>${t('费用不含', 'Not included')}</h4>
              <ul class="dots">${(isZh() ? activeOffer.exclZh : activeOffer.exclEn).map(x => `<li><span>${esc(x)}</span></li>`).join('')}</ul>
              <h4 class="qq-pol-h">${t('取消与退款政策', 'Cancellation policy')}</h4>
              <ul class="dots">${(isZh() ? activeOffer.polZh : activeOffer.polEn).map(x => `<li><span>${esc(x)}</span></li>`).join('')}</ul>
            </div>
          </div>

          <button type="button" class="qq-file" id="b08-pdf-btn">${ic('clip', 'ic ic-18')}<span>${esc(activeOffer.file.split(' · ')[0])}</span><span class="sub">${esc(activeOffer.file.split(' · ')[1] || '')}</span></button>
        </article>
        ${hasV2 && q.v1 ? `
          <div class="b08-old-quote">
            <div>
              <strong>${esc(t(q.v1.nameZh, q.v1.nameEn))} · ${fmtMoney(q.v1.total)}</strong>
              <p class="sub">${t('v1 首版报价 · 已被 v2 取代，不可付款', 'Quote v1 · Superseded by v2, locked')}</p>
            </div>
            ${DV.ui.tag({ text: t('已作废', 'Superseded'), cls: 'dv-tag b08-tag--muted' })}
          </div>` : ''}
      `;
    }

    const briefHtml = `
      <section class="b08-co-card">
        <h2>${t('你发出的原始需求', 'Your original request')}</h2>
        <div class="fields">
          <div class="field"><span class="field-name">${t('行程标题', 'Trip')}</span><span class="field-val">${esc(t(q.tripZh, q.tripEn))}</span></div>
          <div class="field"><span class="field-name">${t('出发日期', 'Dates')}</span><span class="field-val">${esc(t(q.datesZh, q.datesEn))}</span></div>
          <div class="field"><span class="field-name">${t('同行人数', 'Travellers')}</span><span class="field-val num">${isZh() ? `${q.pax} 人` : `${q.pax} guests`}</span></div>
          <div class="field"><span class="field-name">${t('服务商', 'Supplier')}</span><span class="field-val">${esc(t(sup.name, sup.nameEn))} · ${esc(t(sup.base, sup.baseEn))}</span></div>
          <div class="field"><span class="field-name">${t('包含需求项', 'Requested items')}</span><span class="field-val">${(isZh() ? sc.partsZh : sc.partsEn).map(p => esc(p.label)).join(' · ')}</span></div>
        </div>
      </section>
    `;

    const msgsToShow = isTimeout ? [
      { who: 'sys', at: '3 天前 10:15', atEn: '3 days ago', textZh: '已发出询价', textEn: 'Request sent' },
      { who: 'sys', at: '刚刚', atEn: 'Just now', textZh: '满 48 工作小时未报价 · 已解锁改发', textEn: 'No quote after 48 business hours · Ready to switch' }
    ] : q.msgs.filter(m => hasV2 || !m.v2Only);
    const fmtAt = m => isZh() ? (m.at || '') : (m.atEn || (m.at === '刚刚' ? 'Just now' : m.at || ''));

    return `
      <div class="b08-s3-shell">
        <header class="b08-s3-bar">
          <div class="b08-s3-bar-l">
            <a class="iconbtn" href="#step=2" data-back-list aria-label="${t('返回订单', 'Back to Bookings')}">${ic('back', 'ic ic-18')}</a>
            <div class="b08-s3-bar-id">
              <h1 tabindex="-1">${esc(t(sup.name, sup.nameEn))}</h1>
              <p class="sub num">${esc(t(q.tripZh, q.tripEn))} · ${esc(t(sup.tz, sup.tzEn))} · ${t('1–2 工作日回复', 'Replies in 1–2 business days')}</p>
            </div>
          </div>
          <button type="button" class="iconbtn" id="b08-more" aria-label="${t('更多操作', 'More options')}" aria-haspopup="menu" aria-expanded="false">${ic('more', 'ic ic-18')}</button>
        </header>

        <div class="b08-s3-mobbar">
          <div class="seg-pill" role="tablist" aria-label="${t('切换视图', 'Switch pane')}">
            <button type="button" class="${ST.s3MobTab === 'quote' ? 'is-on' : ''}" role="tab" aria-selected="${ST.s3MobTab === 'quote'}" data-mobtab="quote">${t('报价方案', 'Quote')}</button>
            <button type="button" class="${ST.s3MobTab === 'chat' ? 'is-on' : ''}" role="tab" aria-selected="${ST.s3MobTab === 'chat'}" data-mobtab="chat">${t('双语对话', 'Chat')}</button>
          </div>
        </div>

        <div class="b08-s3-split" data-mob="${ST.s3MobTab}">
          <section class="b08-s3-chat" aria-label="${t('双语沟通记录', 'Messages')}">
            <div class="b08-s3-tscroll">
              <ol class="thread" id="b08-thread">
                ${msgsToShow.map((m, i) => {
                  const atTxt = fmtAt(m);
                  if (m.who === 'sys') return `<li class="m-sys"><span class="num">${esc(atTxt)} · ${esc(t(m.textZh, m.textEn))}</span></li>`;
                  if (m.adj) {
                    return `<li class="m m--me"><div><div class="b08-adj-card"><strong>${t('已发送调整请求', 'Change request sent')}</strong><span>${esc(m.adj.reasons.join(' · '))}</span>${m.adj.target ? `<small>${t('期望目标价：', 'Target budget: ')}${esc(m.adj.target)}</small>` : ''}${m.adj.note ? `<small>${esc(m.adj.note)}</small>` : ''}</div><span class="m-t num">${esc(atTxt)}</span></div></li>`;
                  }
                  const showTransToggle = !isZh() && m.who === 'sup' && !!m.orig;
                  const body = m.who === 'sup' ? (showTransToggle && m.showAlt ? m.orig : t(m.textZh, m.textEn)) : (m.textZh || m.textEn);
                  const metaLine = showTransToggle
                    ? `<span class="m-meta num">${esc(atTxt)} · ${m.showAlt ? 'Original' : 'Translated'} · <button type="button" class="u" data-morig="${i}">${m.showAlt ? 'Show English' : 'Show original'}</button></span>`
                    : `<span class="m-t num">${esc(atTxt)}</span>`;
                  return `<li class="m m--${m.who}">${m.who === 'sup' ? `<span class="sup-av sup-av--s">${esc(t(sup.av, sup.avEn))}</span>` : ''}<div><p class="m-b${(showTransToggle && m.showAlt) ? ' is-orig' : ''}"${(showTransToggle && m.showAlt) ? ' translate="no" lang="zh-CN"' : ''}>${esc(body)}</p>${metaLine}</div></li>`;
                }).join('')}
              </ol>
            </div>
            <div class="b08-s3-comp">
              <form class="composer qcomp" id="b08-msg-form">
                <label class="vh" for="b08-msg-in">${t('发送消息', 'Send message')}</label>
                <textarea id="b08-msg-in" rows="1" maxlength="1000" placeholder="${t('补充需求或提问…', 'Ask a question or suggest a change')}"></textarea>
                <button type="submit" class="send" aria-label="${t('发送', 'Send')}">${ic('up', 'ic')}</button>
              </form>
              <p class="b08-s3-safe">${t('站内沟通与付款均受 DVGO 退改保障', 'Messages and payments inside DVGO are protected')}</p>
            </div>
          </section>

          <section class="b08-s3-content" aria-label="${t('报价与需求内容', 'Quote and brief')}">
            <div class="b08-s3-rtabs">
              <div class="b08-s3-rtab-list" role="tablist" aria-label="${t('方案内容切换', 'Quote content tabs')}">
                <button type="button" class="tab${ST.s3RightTab === 'quote' ? ' is-on' : ''}" role="tab" aria-selected="${ST.s3RightTab === 'quote'}" data-rtab="quote">${t('报价方案', 'Quote')}</button>
                <button type="button" class="tab${ST.s3RightTab === 'brief' ? ' is-on' : ''}" role="tab" aria-selected="${ST.s3RightTab === 'brief'}" data-rtab="brief">${t('原始需求', 'Your request')}</button>
              </div>
              <span class="sub num">${esc(q.id)}</span>
            </div>
            <div class="b08-s3-rscroll">
              <div class="b08-s3-rinner">
                ${ST.s3RightTab === 'brief' ? briefHtml : offerHtml}
              </div>
            </div>
            ${activeOffer && ST.s3RightTab === 'quote' ? `
              <footer class="b08-s3-rdock">
                <div class="b08-s3-rdock-p">
                  <b>${fmtMoney(activeOffer.total, 'bar')}</b>
                  <span class="sub">${t('接受前不扣款 · 改价自动作废旧版', 'No charge until checkout')}</span>
                </div>
                <div class="b08-s3-rdock-acts">
                  <button type="button" class="btn btn--m btn--brand-soft" id="b08-adjust-btn">${t('要求调整', 'Request changes')}</button>
                  <button type="button" class="btn btn--m btn--brand" id="b08-accept-btn"${isExpired ? ' disabled' : ''}>${t('接受并去结账', 'Accept & checkout')}</button>
                </div>
              </footer>
            ` : ''}
          </section>
        </div>
      </div>
    `;
  }

  /* ───────── 阶段 4：总控宪法第 11 项 · 4 道防误付硬拦沙盒 ───────── */
  function renderStep4() {
    const gates = [
      { id: 'expired', tag: t('核验 ①', 'Check 1'), title: t('报价过期提醒', 'Expired quote lock'), desc: t('超过 72 小时有效期将暂停结账，引导回会话请服务商确认最新价格。', 'Past the 72h expiry, checkout pauses with a prompt to refresh the quote.') },
      { id: 'overlap', tag: t('核验 ②', 'Check 2'), title: t('同晚已订日期冲突', 'Paid-date overlap check'), desc: t('结账前校验同晚是否已有已付或待付订单，避免重复预订与重复扣款。', 'Stops checkout if the same nights already have a paid or 30-min pending booking.') },
      { id: 'changed', tag: t('核验 ③', 'Check 3'), title: t('行程变更二次确认', 'Trip change confirm'), desc: t('收到报价后若改过日期、天数、人数、城市或酒店，结账前弹出核对确认。', 'If dates, travellers, cities or stays changed after quoting, asks you to confirm.') },
      { id: 'callback', tag: t('核验 ④', 'Check 4'), title: t('跨页日期偏离保护', 'Cross-tab date protection'), desc: t('付款完成时若另一页改了出行日期，由你选择对齐已付日期或保留提醒。', 'If another tab moved trip dates during checkout, asks whether to align or keep a notice.') }
    ];

    return `
      <header class="od-head">
        <a class="back" href="#step=3" data-goto="3">${ic('back', 'ic ic-18')}<span>${t('返回报价', 'Back to quote')}</span></a>
        <h1 tabindex="-1">${t('结账前安全核验', 'Pre-checkout checks')}</h1>
        <p class="page-sub">${t('点击任一项查看对应场景下的拦截提醒。', 'Select any item to preview its checkout alert.')}</p>
      </header>
      <div class="b08-gate-grid">
        ${gates.map(g => `
          <article class="b08-gate-card">
            <div>
              <div class="b08-gate-head">${DV.ui.tag({ text: g.tag, cls: 'dv-tag b08-tag--warn' })}</div>
              <h3 style="margin-top:12px">${esc(g.title)}</h3>
              <p style="margin-top:8px">${esc(g.desc)}</p>
            </div>
            <div><button type="button" class="btn btn--m btn--brand-soft" data-fire-gate="${g.id}">${t('查看弹窗效果', 'Preview alert')}</button></div>
          </article>
        `).join('')}
      </div>
      <div class="b08-sim-bar" style="margin-top:24px;justify-content:space-between">
        <span class="b08-sim-lbl">${t('全部核验通过后进入确认订单页，30 分钟内完成付款', 'When all 4 checks pass, proceed to unified checkout')}</span>
        <button type="button" class="btn btn--m btn--brand" id="b08-pass-gates">${t('核验通过，去结账', 'All clear, go to checkout')}</button>
      </div>
    `;
  }

  /* ───────── 阶段 5：统一确认订单页 + 30 分钟付款 + 统一订单闭环 ───────── */
  function renderStep5() {
    const q = curQuote();
    const sup = supById(q.supId);
    const offer = q.v2 || q.v1 || ST.quotes[0].v1;

    if (ST.payPhase === 'checkout') {
      return `
        <header class="od-head">
          <a class="back" href="#step=3" data-goto="3">${ic('back', 'ic ic-18')}<span>${t('返回报价', 'Back to quote')}</span></a>
          <h1 tabindex="-1">${t('确认订单', 'Confirm order')}</h1>
          <p class="page-sub">${t('核对报价方案与退改政策，提交后前往 Stripe 并在 30 分钟内完成全款支付。', 'Review quote terms and cancellation policy, then pay in full via Stripe within 30 minutes.')}</p>
        </header>
        <div class="b08-co-grid">
          <div style="display:grid;gap:16px">
            <section class="b08-co-card">
              <h2>${t('已选方案明细', 'Selected quote details')}</h2>
              <div class="fields">
                <div class="field"><span class="field-name">${t('方案名称', 'Plan')}</span><span class="field-val">${esc(t(offer.nameZh, offer.nameEn))}</span></div>
                <div class="field"><span class="field-name">${t('服务商', 'Supplier')}</span><span class="field-val">${esc(t(sup.name, sup.nameEn))}</span></div>
                <div class="field"><span class="field-name">${t('服务起止日', 'Service dates')}</span><span class="field-val">${esc(t(q.datesZh, q.datesEn))} · ${isZh() ? `${q.pax} 人` : `${q.pax} guests`}</span></div>
                <div class="field"><span class="field-name">${t('退改政策', 'Cancellation')}</span><span class="field-val">${esc((isZh() ? offer.polZh : offer.polEn).join('；'))}</span></div>
              </div>
            </section>
            <section class="b08-co-card">
              <h2>${t('订单联系人与收据', 'Contact & receipt')}</h2>
              <div class="b08-co-fields">
                <div class="b08-field"><label for="co-name">${t('主出行人 / 联系人', 'Lead traveller')}</label><input class="input" id="co-name" value="${esc(ST.coName)}"></div>
                <div class="b08-field"><label for="co-phone">${t('联系电话', 'Phone')}</label><input class="input num" id="co-phone" value="${esc(ST.coPhone)}"></div>
                <div class="b08-field"><label for="co-email">${t('联系邮箱（接收确认单）', 'Email')}</label><input class="input" id="co-email" value="${esc(ST.coEmail)}"></div>
                <div class="b08-field"><label for="co-inv">${t('公司电子收据抬头（选填）', 'Company receipt title (optional)')}</label><input class="input" id="co-inv" value="${esc(ST.coInvoice)}" placeholder="${t('如：Acme GmbH', 'e.g. Acme GmbH')}"></div>
              </div>
              <label class="b08-co-agree">${DV.ui.checkbox({ id: 'co-agree', checked: ST.coAgreed })}<span>${t('我已核对服务起止日期、费用含/不含及本方案取消与退款政策，知晓实付按原币种 USD 结算。', 'I reviewed the dates, inclusions and cancellation terms, and understand payment is settled in USD.')}</span></label>
            </section>
          </div>
          <aside class="b08-co-sum">
            <h3>${t('费用汇总', 'Summary')}</h3>
            <div class="b08-co-sum-row"><span>${esc(t(q.tripZh, q.tripEn))} · ${offer.ver === 'v2' ? t('新版报价', 'Updated') : t('首版报价', 'Initial')}</span><span>${fmtMoney(offer.total, 'card')}</span></div>
            <div class="b08-co-sum-row"><span>${t('付款方式', 'Payment')}</span><span>${t('全款 · 30 分钟窗口', 'Full · 30 min window')}</span></div>
            <div class="b08-co-sum-tot"><span>${t('实付合计', 'Total due')}</span><strong>${fmtMoney(offer.total, 'bar')}</strong></div>
            <p class="sub">${t('付款后服务商将在 24 小时内确认接单；拒单或超时由 DVGO 客服 1 个工作日内原路全额退。', 'Supplier confirms within 24 hours, or DVGO refunds in full within 1 business day.')}</p>
            <button type="button" class="btn btn--l btn--brand btn--block" id="b08-pay-now">${t('去付款', 'Pay now')}</button>
          </aside>
        </div>
      `;
    }

    const stMeta = {
      paying: { cls: 'busy', icn: '<i class="spin" aria-hidden="true"></i>', h: t('正在核验付款结果', 'Confirming your payment'), p: t('已从 Stripe 返回，正在等待服务端核验真实到账（通常 1 分钟内），请勿重复支付。', 'Checking payment with Stripe (usually under 1 minute). Please don’t pay again.') },
      wait: { cls: 'warn', icn: ic('wait', 'ic'), h: t('已付款，等待服务商接单确认', 'Paid · Waiting for supplier confirmation'), p: t('订单已推送至商家统一订单中心，服务商将在 24 小时内确认；若拒单或超时，DVGO 客服将在 1 个工作日内原路全额退款。', 'Sent to the supplier’s order center. If declined or not confirmed within 24h, DVGO refunds in full within 1 business day.') },
      confirmed: { cls: 'ok', icn: ic('ok', 'ic'), h: t('服务商已接单确认', 'Confirmed by supplier'), p: t('行程日期已锁定保护；出发前可按政策在线申请取消（每单限 1 次）。', 'Dates are locked on your trip plan. You can request cancellation once before service starts.') },
      supplier_declined: { cls: 'bad', icn: ic('alert', 'ic'), h: t('服务商已拒单 · 全额待退款', 'Supplier declined · Full refund pending'), p: t('DVGO 客服将在 1 个工作日内通过 Stripe 原路退回全款，预计 3–10 个工作日到账。', 'DVGO support will issue a full refund to your card within 1 business day (arrives in 3–10 business days).') }
    }[ST.payPhase];

    const stepState = ST.payPhase === 'paying'
      ? [['now', t('核验付款', 'Checking')], ['todo', t('服务商确认', 'Supplier confirms')], ['todo', t('已确认', 'Confirmed')], ['todo', t('已完成', 'Completed')]]
      : ST.payPhase === 'wait'
        ? [['done', t('已付款', 'Paid')], ['now', t('服务商确认（24h 内）', 'Supplier confirms')], ['todo', t('已确认', 'Confirmed')], ['todo', t('已完成', 'Completed')]]
        : ST.payPhase === 'confirmed'
          ? [['done', t('已付款', 'Paid')], ['done', t('服务商已接单', 'Confirmed')], ['now', t('待出行', 'Ready to go')], ['todo', t('已完成', 'Completed')]]
          : [['done', t('已付款', 'Paid')], ['x', t('服务商拒单', 'Declined')], ['off', t('已确认', 'Confirmed')], ['off', t('已完成', 'Completed')]];

    return `
      <header class="od-head">
        <a class="back" href="#step=2" data-goto="2">${ic('back', 'ic ic-18')}<span>${t('订单', 'Bookings')}</span></a>
        <p class="eyebrow num">${t('询价方案订单', 'Custom quote order')} · B-209412</p>
        <h1 tabindex="-1">${esc(t(offer.nameZh, offer.nameEn))}</h1>
      </header>
      <section class="od-status">
        <div class="od-st">
          <span class="od-st-ic is-${stMeta.cls}">${stMeta.icn}</span>
          <div><h2>${esc(stMeta.h)}</h2><p>${esc(stMeta.p)}</p></div>
        </div>
        ${ST.payPhase === 'supplier_declined' ? `<div class="od-refund">${ic('wait', 'ic ic-18')}<p><b>${t('全额待退款', 'Full refund pending')} · ${fmtMoney(offer.total)}</b> — ${t('客服 1 个工作日内按原支付方式退回，3–10 个工作日到账。', 'Refund started within 1 business day; arrives in 3–10 business days.')}</p></div>` : ''}
        <ol class="steps">${stepState.map(([s, l]) => `<li class="step is-${s}"><span class="step-dot">${s === 'done' ? ic('check', 'ic ic-16') : s === 'x' ? ic('x', 'ic ic-16') : ''}</span><span class="step-l">${esc(l)}</span></li>`).join('')}</ol>
      </section>
      ${ST.payPhase === 'confirmed' ? `<section class="sec od-sec"><div class="vch"><div><p class="sub">${t('到店或集合时出示此确认码', 'Show this code when you arrive')}</p><p class="vch-code num">DVG-A801-94Q2</p><p class="vch-meet">${esc(t(q.datesZh, q.datesEn))} · ${esc(t(sup.name, sup.nameEn))}</p></div><button type="button" class="btn btn--m btn--line" id="b08-ord-pdf">${t('预览确认单', 'View voucher')}</button></div></section>` : ''}
    `;
  }

  /* ───────── 弹窗交互：要求调整（议价）/ 4 道防误付拦截 / 换商 ───────── */
  function openAdjustModal() {
    const q = curQuote();
    const curOffer = (ST.chatMode === 'v2' && q.v2) ? q.v2 : q.v1;
    const reasons = isZh()
      ? ['超出预算', '更换酒店或房型', '调整用车或导游', '修改日期或天数', '增减体验项目', '其他需求']
      : ['Over budget', 'Change hotel/room', 'Adjust car/guide', 'Change dates/days', 'Add/remove activities', 'Other'];
    const curSym = ST.cur === 'CNY' ? 'CNY' : 'US$';
    const sug = ST.cur === 'CNY' ? Math.round((curOffer.total - 65) * RATE) : curOffer.total - 65;

    const el = DV.openLayer({
      kind: 'modal', label: t('要求调整方案与报价', 'Request quote changes'),
      html: `
        <button type="button" class="layer-x" data-close aria-label="${t('关闭', 'Close')}">${ic('x', 'ic ic-18')}</button>
        <h3>${t('要求调整报价方案', 'Request changes')}</h3>
        <p class="sub">${t('说明你想调整的方向或目标预算，服务商提交新版报价后将自动取代当前旧价。', 'Tell the supplier what to adjust. Their new quote will replace this one automatically.')}</p>
        <div class="b08-modal-body">
          <div class="b08-field">
            <label>${t('调整方向（可多选）', 'What to adjust')}</label>
            <div class="b08-reason-grid">${reasons.map((r, i) => `<label class="b08-reason-item">${DV.ui.checkbox({ value: r, checked: i === 0 })}<span>${esc(r)}</span></label>`).join('')}</div>
          </div>
          <div class="b08-field">
            <label for="b08-target-p">${t('期望目标总价（选填）', 'Target total (optional)')}</label>
            <div class="input-group"><span class="b08-cur-pre num">${curSym}</span><input class="input num" id="b08-target-p" value="${sug}" inputmode="numeric"></div>
          </div>
          <div class="b08-field">
            <label for="b08-adj-note">${t('补充说明（选填）', 'Details (optional)')}</label>
            <textarea class="input ta" id="b08-adj-note" rows="2" placeholder="${t('如：保留专车与向导，酒店换成普通庭院房即可', 'e.g. keep private car & guide, simpler room tier is fine')}"></textarea>
          </div>
        </div>
        <div class="layer-foot">
          <button type="button" class="btn btn--m btn--line" data-close>${t('取消', 'Cancel')}</button>
          <button type="button" class="btn btn--m btn--brand" id="b08-send-adj">${t('发送调整请求', 'Send request')}</button>
        </div>`
    });
    $('#b08-send-adj', el).onclick = () => {
      const picked = $$('.b08-reason-item input:checked', el).map(i => i.value);
      if (!picked.length) { toast(t('请至少勾选一项调整方向', 'Select at least one reason')); return; }
      const targetVal = $('#b08-target-p', el).value.trim();
      const noteVal = $('#b08-adj-note', el).value.trim();
      q.msgs.push({
        who: 'me', at: t('刚刚', 'Just now'),
        adj: { reasons: picked, target: targetVal ? `${curSym} ${targetVal}` : '', note: noteVal }
      });
      DV.closeLayer();
      toast(t('已发出调整请求，模拟服务商 1 秒后发来 v2', 'Change request sent · v2 arriving…'));
      renderAll();
      setTimeout(() => {
        ensureV2(q);
        ST.chatMode = 'v2';
        renderAll();
        toast(t('已收到新版报价 v2，旧价 v1 已作废', 'New quote v2 received · v1 locked'));
      }, 1100);
    };
  }

  function ensureV2(q) {
    if (q.v2 || !q.v1) return;
    q.v2 = {
      ...q.v1,
      ver: 'v2',
      total: Math.max(100, q.v1.total - 65),
      nameZh: q.v1.nameZh.replace('含 2 晚精品庭院', '精品庭院大床房'),
      nameEn: q.v1.nameEn,
      expZh: '剩余 72 小时（新有效期 · 北京时间 3 天后 14:10）',
      expEn: '72h left (fresh expiry · in 3 days, 14:10 Beijing Time)',
      file: q.v1.file.replace('v1', 'v2')
    };
    q.msgs.push(
      { who: 'sys', at: '刚刚', atEn: 'Just now', v2Only: true, textZh: '已更新报价 v2', textEn: 'Updated to quote v2' },
      { who: 'sup', at: '刚刚', atEn: 'Just now', v2Only: true, orig: '按你的预算已为你保留同样专车与向导，将两晚调整为精品庭院大床房，总价立减 US$65，新版报价卡 v2 已更新在右侧。', textZh: '按你的预算已为你保留同样专车与向导，将两晚调整为精品庭院大床房，总价立减 US$65，新版报价卡 v2 已更新在右侧。', textEn: 'Kept the same private car and guide while adjusting the room tier — saves US$65 in total. Updated quote v2 is on the right.', showAlt: false }
    );
  }

  function fireGateModal(gateId) {
    if (gateId === 'expired') {
      ST.gateMode = 'expired';
      DV.openLayer({
        kind: 'modal', label: t('报价已过期', 'Quote expired'),
        html: `<button type="button" class="layer-x" data-close aria-label="${t('关闭', 'Close')}">${ic('x', 'ic ic-18')}</button><h3>${t('该报价已超过 72 小时有效期', 'This quote has expired')}</h3><p class="sub">${t('为防止房态或汇率变动导致履约失败，过期报价已锁定不可结账。请先请服务商刷新报价与新有效期。', 'Expired quotes cannot be paid. Ask the supplier to confirm current pricing and a new expiry.')}</p><div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>${t('关闭', 'Close')}</button><button type="button" class="btn btn--m btn--brand" id="g-act">${t('请服务商刷新报价', 'Ask to refresh')}</button></div>`
      });
      $('#g-act').onclick = () => { ST.gateMode = 'ok'; DV.closeLayer(); toast(t('已通知服务商刷新报价', 'Refresh requested')); };
    } else if (gateId === 'overlap') {
      DV.openLayer({
        kind: 'modal', label: t('检测到日期重叠', 'Booking overlap detected'),
        html: `<button type="button" class="layer-x" data-close aria-label="${t('关闭', 'Close')}">${ic('x', 'ic ic-18')}</button><h3>${t('该方案与你已付酒店日期重叠', 'Dates overlap an existing booking')}</h3><p class="sub">${t('你在 1月15日–17日 已有已付住宿单（B-204517），直接付款会导致重复预订。建议先回会话请服务商核减住宿后再报价。', 'You already paid for a stay on Jan 15–17 (B-204517). Ask the supplier to remove accommodation before paying.')}</p><div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>${t('取消', 'Cancel')}</button><button type="button" class="btn btn--m btn--brand" id="g-act">${t('回会话请服务商核减', 'Ask to deduct stay')}</button></div>`
      });
      $('#g-act').onclick = () => { DV.closeLayer(); ST.step = 3; renderAll(); openAdjustModal(); };
    } else if (gateId === 'changed') {
      DV.openLayer({
        kind: 'modal', label: t('行程关键条件已变更', 'Trip details changed'),
        html: `<button type="button" class="layer-x" data-close aria-label="${t('关闭', 'Close')}">${ic('x', 'ic ic-18')}</button><h3>${t('收到报价后你修改了行程条件', 'Your trip changed after this quote')}</h3><p class="sub">${t('同行人数已由 2 人改为 3 人，但当前报价仍按 2 人核算。请先回会话让服务商重报；若明确按旧条件履约需手动确认并留痕。', 'Travellers changed from 2 to 3, while this quote covers 2. Reconfirm with the supplier first, or confirm paying the original terms.')}</p><div class="layer-foot"><button type="button" class="btn btn--m btn--line" id="g-old">${t('仍按原 2 人条件付款', 'Pay original 2-guest terms')}</button><button type="button" class="btn btn--m btn--brand" id="g-sync">${t('回会话请服务商重报', 'Sync & reconfirm')}</button></div>`
      });
      $('#g-old').onclick = () => { DV.closeLayer(); toast(t('已留痕确认按原条件结账', 'Confirmed original terms')); ST.step = 5; ST.payPhase = 'checkout'; renderAll(); };
      $('#g-sync').onclick = () => { DV.closeLayer(); ST.step = 3; renderAll(); openAdjustModal(); };
    } else if (gateId === 'callback') {
      DV.openLayer({
        kind: 'modal', label: t('跨页日期偏离保护', 'Dates shifted during checkout'),
        html: `<button type="button" class="layer-x" data-close aria-label="${t('关闭', 'Close')}">${ic('x', 'ic ic-18')}</button><h3>${t('付款完成，但行程日期已在另一页修改', 'Paid — trip dates shifted in another tab')}</h3><p class="sub">${t('本单已按 1月15日–17日 付款成功，而当前工作台行程被改为 1月20日–22日。请选择如何回写行程：', 'Payment succeeded for Jan 15–17, while another tab moved your trip to Jan 20–22. Choose how to update:')}</p><div class="layer-foot"><button type="button" class="btn btn--m btn--line" id="g-keep">${t('保留新日程并挂提醒', 'Keep new dates with alert')}</button><button type="button" class="btn btn--m btn--brand" id="g-align">${t('对齐已付日期（推荐）', 'Align to paid dates')}</button></div>`
      });
      $('#g-align').onclick = () => { DV.closeLayer(); toast(t('已对齐 1月15日–17日 并锁定已付项', 'Aligned to paid dates')); };
      $('#g-keep').onclick = () => { DV.closeLayer(); toast(t('已保留新日程并在顶栏挂载核对提醒', 'Kept new dates with warning')); };
    }
  }

  function openSwitchSupModal() {
    const q = curQuote();
    const others = SUPPLIERS.filter(s => s.id !== q.supId);
    let pick = others[0].id;
    const el = DV.openLayer({
      kind: 'modal', label: t('改发其他服务商', 'Switch supplier'),
      html: `<button type="button" class="layer-x" data-close aria-label="${t('关闭', 'Close')}">${ic('x', 'ic ic-18')}</button><h3>${t('一键改发其他匹配服务商', 'Switch to another supplier')}</h3><p class="sub">${t('原需求、日期与备注自动带入，无需重填。', 'Your dates, brief and notes carry over automatically.')}</p>
        <div class="b08-sup-list" style="margin-top:16px">${others.map(s => `<button type="button" class="radio-card b08-sup-card${s.id === pick ? ' is-on' : ''}" data-sw="${s.id}"><span class="b08-sup-av">${esc(t(s.av, s.avEn))}</span><span class="b08-sup-info"><strong>${esc(t(s.name, s.nameEn))}</strong><span class="sub">${esc(t(s.base, s.baseEn))}</span></span></button>`).join('')}</div>
        <div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>${t('取消', 'Cancel')}</button><button type="button" class="btn btn--m btn--brand" id="b08-sw-go">${t('确认改发', 'Send to new supplier')}</button></div>`
    });
    $$('[data-sw]', el).forEach(b => b.onclick = () => { pick = b.dataset.sw; $$('[data-sw]', el).forEach(x => x.classList.toggle('is-on', x.dataset.sw === pick)); });
    $('#b08-sw-go', el).onclick = () => {
      const next = supById(pick);
      q.supId = next.id;
      q.status = 'quoted';
      if (!q.v1) q.v1 = JSON.parse(JSON.stringify(ST.quotes[0].v1));
      q.msgs.push({ who: 'sys', at: t('刚刚', 'Just now'), textZh: `已改发给${next.name}，原需求自动带入`, textEn: `Switched request to ${next.nameEn}` });
      ST.chatMode = 'v1';
      DV.closeLayer();
      renderAll();
      toast(t(`已改发给${next.name}`, `Switched to ${next.nameEn}`));
    };
  }

  function syncRailLang() {
    const map = isZh()
      ? [
          ['Home', '首页'], ['Inbox', '通知'], ['Signature brands', '标志性品牌'], ['Recent', '最近'], ['Show more', '展开'], ['Show fewer', '收起'],
          ['3 days in Wuyuan', '婺源 3 天'], ['Weekend in Jingdezhen', '景德镇周末'], ['7 days in Shandong for Spring Festival', '山东春节 7 天家庭游'],
          ['Huizhou villages by car', '徽州古村包车'], ['3 days in Wuhan', '武汉 3 天'], ['States & Flows', '状态与流程']
        ]
      : [
          ['首页', 'Home'], ['通知', 'Inbox'], ['标志性品牌', 'Signature brands'], ['最近', 'Recent'], ['展开', 'Show more'], ['收起', 'Show fewer'],
          ['婺源 3 天', '3 days in Wuyuan'], ['景德镇周末', 'Weekend in Jingdezhen'], ['山东春节 7 天家庭游', '7 days in Shandong for Spring Festival'],
          ['徽州古村包车', 'Huizhou villages by car'], ['武汉 3 天', '3 days in Wuhan'], ['状态与流程', 'States & Flows']
        ];
    const applyNodes = sel => $$(sel).forEach(el => {
      const cur = el.textContent.trim();
      const hit = map.find(([from]) => from === cur);
      if (hit) el.textContent = hit[1];
    });
    applyNodes('.rail .rail-label, .rail .rail-recent-h, .rail .rail-expand, .rail .rail-tname, #dv-flow-host .dv-flow-fab span');
  }

  /* ───────── 总渲染与事件绑定 ───────── */
  function renderAll() {
    renderTopbar();
    syncRailLang();
    const panel = $('#b08-panel');
    if (panel) {
      panel.classList.toggle('b08-panel-drawer', ST.drawerOpen && !ST.drawerExpanded);
      panel.classList.toggle('is-split', ST.step === 3);
    }
    const main = $('#b08-main');
    if (ST.step === 1) main.innerHTML = renderStep1();
    else if (ST.step === 2) main.innerHTML = renderStep2();
    else if (ST.step === 3) main.innerHTML = renderStep3();
    else if (ST.step === 4) main.innerHTML = renderStep4();
    else main.innerHTML = renderStep5();
    renderDrawer();
    bindMain();
  }

  function bindMain() {
    const main = $('#b08-main');
    // Step 1
    $$('[data-sc]', main).forEach(b => b.onclick = () => { ST.scene = b.dataset.sc; syncSceneDefaults(); renderAll(); });
    $$('[data-tog]', main).forEach(b => b.onclick = () => { ST[b.dataset.tog] = !ST[b.dataset.tog]; renderAll(); });
    const openDr = $('#b08-open-drawer', main);
    if (openDr) openDr.onclick = () => { ST.drawerOpen = true; renderAll(); };
    $$('[data-open-sent]', main).forEach(b => b.onclick = () => { ST.activeQuoteId = b.dataset.openSent; ST.chatMode = 'v1'; ST.step = 3; renderAll(); });
    $$('[data-back-list]', main).forEach(b => b.onclick = e => { e.preventDefault(); ST.step = 2; renderAll(); });
    $$('[data-goto]', main).forEach(b => b.onclick = e => { e.preventDefault(); ST.step = +b.dataset.goto; renderAll(); });

    // Step 2
    $$('[data-ltab]', main).forEach(b => b.onclick = () => { ST.listTab = b.dataset.ltab; renderAll(); });
    $$('[data-lf]', main).forEach(b => b.onclick = () => { ST.listFilter = b.dataset.lf; renderAll(); });
    const qs = $('#b08-qsearch', main);
    if (qs) qs.oninput = e => { ST.listSearch = e.target.value; renderAll(); $('#b08-qsearch').focus(); };
    const clrS = $('#b08-clear-search', main);
    if (clrS) clrS.onclick = () => { ST.listFilter = 'all'; ST.listSearch = ''; renderAll(); };
    $$('[data-open-q]', main).forEach(b => b.onclick = e => {
      e.preventDefault();
      ST.activeQuoteId = b.dataset.openQ;
      const q = curQuote();
      ST.chatMode = q.status === 'timeout' ? 'timeout' : (q.v2 ? 'v2' : 'v1');
      ST.step = 3; renderAll();
    });

    // Step 3
    $$('[data-cmode]', main).forEach(b => b.onclick = () => {
      const m = b.dataset.cmode;
      const q = curQuote();
      if (m === 'v2') ensureV2(q);
      ST.chatMode = m;
      ST.s3RightTab = 'quote';
      ST.gateMode = 'ok';
      renderAll();
    });
    $$('[data-rtab]', main).forEach(b => b.onclick = () => { ST.s3RightTab = b.dataset.rtab; renderAll(); });
    $$('[data-mobtab]', main).forEach(b => b.onclick = () => { ST.s3MobTab = b.dataset.mobtab; renderAll(); });
    const adjBtn = $('#b08-adjust-btn', main);
    if (adjBtn) adjBtn.onclick = openAdjustModal;
    const moreBtn = $('#b08-more', main);
    if (moreBtn) moreBtn.onclick = () => {
      const existing = $('.qs-more-pop');
      if (existing) { existing.remove(); moreBtn.setAttribute('aria-expanded', 'false'); return; }
      const pop = document.createElement('div');
      pop.className = 'layer layer--pop layer--menu qs-more-pop';
      pop.setAttribute('role', 'menu');
      pop.innerHTML = `
        <a class="menu-item" role="menuitem" href="trip.html">${ic('pencil', 'ic ic-18')}<span>${t('回到行程继续编辑', 'Edit trip plan')}</span></a>
        <button type="button" class="menu-item" role="menuitem" data-bm="sw">${ic('send', 'ic ic-18')}<span>${t('换一家服务商', 'Switch supplier')}</span></button>
        <button type="button" class="menu-item menu-item--danger" role="menuitem" data-bm="close">${ic('x', 'ic ic-18')}<span>${t('结束本次询价', 'Close request')}</span></button>
      `;
      document.body.appendChild(pop);
      const r = moreBtn.getBoundingClientRect();
      pop.style.top = Math.round(r.bottom + 6) + 'px';
      pop.style.right = Math.max(12, Math.round(innerWidth - r.right)) + 'px';
      moreBtn.setAttribute('aria-expanded', 'true');
      const closePop = () => { pop.remove(); moreBtn.setAttribute('aria-expanded', 'false'); };
      $('[data-bm="sw"]', pop).onclick = () => { closePop(); openSwitchSupModal(); };
      $('[data-bm="close"]', pop).onclick = () => { closePop(); ST.chatMode = 'declined'; curQuote().status = 'closed'; renderAll(); toast(t('已结束本次询价', 'Request closed')); };
      setTimeout(() => document.addEventListener('pointerdown', e => { if (!pop.contains(e.target) && !moreBtn.contains(e.target)) closePop(); }, { once: true }), 0);
    };
    const reBtn = $('#b08-reopen-q', main);
    if (reBtn) reBtn.onclick = () => { ST.chatMode = curQuote().v2 ? 'v2' : 'v1'; curQuote().status = 'quoted'; renderAll(); };
    const swBtn = $('#b08-switch-sup', main);
    if (swBtn) swBtn.onclick = openSwitchSupModal;
    const astBtn = $('#b08-ask-assist', main);
    if (astBtn) astBtn.onclick = () => toast(t('已登记，平台将在 1 个工作日内邮件联系', 'Logged · DVGO will email within 1 business day'));
    const refBtn = $('#b08-refresh-exp', main);
    if (refBtn) refBtn.onclick = () => { ST.gateMode = 'ok'; renderAll(); toast(t('已请服务商刷新有效期', 'Refresh requested')); };
    const accBtn = $('#b08-accept-btn', main);
    if (accBtn) accBtn.onclick = () => {
      const q = curQuote(), offer = (ST.chatMode === 'v2' && q.v2) ? q.v2 : q.v1;
      DV.openLayer({
        kind: 'modal', label: t('确认接受报价', 'Accept quote'),
        html: `<button type="button" class="layer-x" data-close aria-label="${t('关闭', 'Close')}">${ic('x', 'ic ic-18')}</button><h3>${t('接受这份报价并去结账？', 'Accept this quote?')}</h3><p class="sub">${esc(t(offer.nameZh, offer.nameEn))} · ${fmtMoney(offer.total)} · ${esc(t(q.datesZh, q.datesEn))}。${t('下一步核对条款后才付款，当前未扣款。', 'Review terms next — nothing is charged yet.')}</p><div class="layer-foot"><button type="button" class="btn btn--m btn--line" data-close>${t('再看看', 'Cancel')}</button><button type="button" class="btn btn--m btn--brand" id="b08-acc-go">${t('确认并去结账', 'Continue to checkout')}</button></div>`
      });
      $('#b08-acc-go').onclick = () => { DV.closeLayer(); ST.step = 5; ST.payPhase = 'checkout'; renderAll(); };
    };
    const pdfBtn = $('#b08-pdf-btn', main);
    if (pdfBtn) pdfBtn.onclick = () => {
      const q = curQuote(), offer = (ST.chatMode === 'v2' && q.v2) ? q.v2 : q.v1, sup = supById(q.supId);
      if (DV.openDocModal) {
        DV.openDocModal({
          title: t(offer.nameZh, offer.nameEn), subtitle: `${t(sup.name, sup.nameEn)} · ${q.id}`, code: q.id,
          rows: [[t('服务日期', 'Dates'), t(q.datesZh, q.datesEn)], [t('人数', 'Travellers'), isZh() ? `${q.pax} 人` : `${q.pax} guests`]],
          sections: [{ h: t('费用包含', 'Included'), items: isZh() ? offer.inclZh : offer.inclEn }, { h: t('费用不含', 'Not included'), items: isZh() ? offer.exclZh : offer.exclEn }],
          total: ST.cur === 'CNY' ? `CNY ${Math.round(offer.total * RATE)}` : `US$${offer.total}`,
          policy: isZh() ? offer.polZh : offer.polEn, opener: pdfBtn
        });
      }
    };
    $$('[data-morig]', main).forEach(b => b.onclick = () => {
      const m = curQuote().msgs[+b.dataset.morig];
      if (m) { m.showAlt = !m.showAlt; renderAll(); }
    });
    const mForm = $('#b08-msg-form', main);
    if (mForm) mForm.onsubmit = e => {
      e.preventDefault();
      const inp = $('#b08-msg-in', main), txt = inp.value.trim();
      if (!txt) return;
      const q = curQuote();
      q.msgs.push({ who: 'me', at: t('刚刚', 'Just now'), textZh: txt, textEn: txt });
      renderAll();
      toast(t('消息已发送', 'Message sent'));
      setTimeout(() => {
        q.msgs.push({
          who: 'sup', at: t('刚刚', 'Just now'),
          orig: '收到你的留言，如需调整预算或房型可直接点右侧「要求调整」，我会发一份新版报价卡给你确认。',
          textZh: '收到你的留言，如需调整预算或房型可直接点右侧「要求调整」，我会发一份新版报价卡给你确认。',
          textEn: 'Got it — if you’d like to adjust the price or room tier, tap “Request changes” on the right and I’ll send a fresh quote card.',
          showAlt: false
        });
        if (ST.step === 3) renderAll();
      }, 1200);
    };

    // Step 4
    $$('[data-fire-gate]', main).forEach(b => b.onclick = () => fireGateModal(b.dataset.fireGate));
    const passG = $('#b08-pass-gates', main);
    if (passG) passG.onclick = () => { ST.gateMode = 'ok'; ST.step = 5; ST.payPhase = 'checkout'; renderAll(); };

    // Step 5
    const coName = $('#co-name', main); if (coName) coName.oninput = e => { ST.coName = e.target.value; };
    const coPhone = $('#co-phone', main); if (coPhone) coPhone.oninput = e => { ST.coPhone = e.target.value; };
    const coEmail = $('#co-email', main); if (coEmail) coEmail.oninput = e => { ST.coEmail = e.target.value; };
    const coInv = $('#co-inv', main); if (coInv) coInv.oninput = e => { ST.coInvoice = e.target.value; };
    const coAgree = $('#co-agree', main);
    if (coAgree) coAgree.onchange = () => { ST.coAgreed = coAgree.checked; };
    const payNow = $('#b08-pay-now', main);
    if (payNow) payNow.onclick = () => {
      if (!ST.coAgreed) { toast(t('请先勾选同意服务条款与退改政策', 'Agree to the terms and cancellation policy first')); return; }
      ST.payPhase = 'paying';
      renderAll();
      setTimeout(() => {
        if (ST.step === 5 && ST.payPhase === 'paying') {
          ST.payPhase = 'wait';
          renderAll();
          toast(t('付款已到账，已推给服务商确认', 'Payment received · Sent to supplier'));
        }
      }, 1400);
    };
    $$('[data-pphase]', main).forEach(b => b.onclick = () => { ST.payPhase = b.dataset.pphase; renderAll(); });
    const ordPdf = $('#b08-ord-pdf', main);
    if (ordPdf) ordPdf.onclick = () => {
      const q = curQuote(), offer = q.v2 || q.v1;
      if (DV.openDocModal) DV.openDocModal({ title: t(offer.nameZh, offer.nameEn), subtitle: 'B-209412', code: 'DVG-A801-94Q2', rows: [[t('服务日期', 'Dates'), t(q.datesZh, q.datesEn)]], total: `US$${offer.total}`, policy: isZh() ? offer.polZh : offer.polEn, opener: ordPdf });
    };
  }

  /* ───────── hash 路由同步（支持直达与浏览器前进/后退） ───────── */
  function applyHash() {
    const hash = new URLSearchParams((location.hash || '').replace(/^#/, ''));
    const stParam = parseInt(hash.get('step'), 10);
    ST.step = (stParam >= 1 && stParam <= 5) ? stParam : 3;
    ST.scene = SCENES[hash.get('scene')] ? hash.get('scene') : 'full';
    ST.estFailed = hash.get('est') === 'fail';
    ST.simGuest = hash.get('guest') === '1';
    ST.simSpam = hash.get('spam') === '1';
    ST.drawerOpen = hash.get('drawer') === '1';
    if (hash.get('qid') && ST.quotes.some(q => q.id === hash.get('qid'))) ST.activeQuoteId = hash.get('qid');
    const cm = hash.get('cmode');
    ST.chatMode = cm || (curQuote().status === 'timeout' ? 'timeout' : 'v1');
    if (ST.chatMode === 'v2') ensureV2(curQuote());
    ST.s3RightTab = 'quote';
    ST.payPhase = hash.get('pphase') || 'checkout';
    if (hash.get('lang') === 'en') ST.lang = 'en';
    else if (hash.get('lang') === 'zh') ST.lang = 'zh';
    else ST.lang = (window.DVLang && DVLang.lang === 'en') ? 'en' : 'zh';
    ST.cur = (window.DVStore && DVStore.getCurrency) ? DVStore.getCurrency() : 'USD';
    syncSceneDefaults();
    renderAll();
  }

  window.addEventListener('hashchange', applyHash);
  document.addEventListener('DOMContentLoaded', () => { syncRailLang(); setTimeout(syncRailLang, 50); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && ST.drawerOpen && !$('.layer')) { ST.drawerOpen = false; renderAll(); }
  });

  applyHash();
})();
