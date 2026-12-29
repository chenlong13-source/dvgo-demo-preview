// DVGO B03 v3.1 真实意图理解与极简两态分类引擎：
// 严格做到：① 绝不编造未提及的城市、天数或人数；② 态 1 / 拦截态绝不污染侧栏 Recent；③ 缺人数/缺天数/大团坚决不出散客累加总价；
// ④ 「出行目的（休闲/商务看展/商旅混合）× 团队形态（1–6 散客 / ≥7 大团）」两轴正交判定；⑤ 海外/西藏/越狱风控前置拦截。
(function(){

const LEISURE_CITY_KEYS=new Set(['wuyuan','jingdezhen','guilin','yunnan','huangshan','chengdu','sanya','xiamen','zhangjiajie','dunhuang','hangzhou','harbin','xinjiang']);

const CITIES=[
  {key:'beijing',re:/beijing|peking|北京|故宫|长城/i,en:'Beijing',zh:'北京',img:'pool-brick-roofs.jpg',imgs:['pool-brick-roofs.jpg','pool-street-dusk.jpg','pool-room-wood.jpg'],
    leadZh:'皇城古建、胡同四合院与长城秋色，建议放慢早晚节奏、避开周一闭馆。',leadEn:'Imperial courtyards, quiet hutong lanes and Great Wall ridge views — paced around Monday museum closures.',
    highlights:[
      {zh:'故宫博物院（需提前预约）',en:'Forbidden City (book ahead)',tagZh:'上午 · 文化',tagEn:'Morning · Culture',descZh:'中轴线与珍宝馆深度漫步，周一闭馆',descEn:'Imperial courtyards and quiet side palaces (closed Mondays)',img:'pool-brick-roofs.jpg',price:18},
      {zh:'慕田峪长城（含索道）',en:'Mutianyu Great Wall (cableway)',tagZh:'半日 · 经典',tagEn:'Half day · Classic',descZh:'人少景美，往返缆车省力不累',descEn:'Less crowded ridge section with round-trip cable car',img:'pool-terrace-sunset.jpg',price:42},
      {zh:'什刹海与胡同私房菜',en:'Shichahai & courtyard hutong walk',tagZh:'傍晚 · 美食',tagEn:'Evening · Food',descZh:'老北京胡同慢逛配四合院晚餐',descEn:'Back-alley walk ending at a quiet courtyard dinner',img:'pool-street-dusk.jpg',price:35},
      {zh:'颐和园昆明湖泛舟',en:'Summer Palace lakeside walk',tagZh:'下午 · 园林',tagEn:'Afternoon · Gardens',descZh:'长廊画卷与佛香阁湖景',descEn:'Painted gallery and lakeside pavilions',img:'pool-village-pond.jpg',price:14}
    ]},
  {key:'shanghai',re:/shanghai|上海|外滩|浦东|法租界/i,en:'Shanghai',zh:'上海',img:'pool-street-dusk.jpg',imgs:['pool-street-dusk.jpg','pool-room-forest.jpg','pool-village-reflect3.jpg'],
    leadZh:'法租界梧桐街区、外滩建筑群与江南水乡短途延展，城市漫游与精致餐饮兼得。',leadEn:'Tree-lined former concession lanes, Bund architecture and easy high-speed rail hops to Suzhou gardens.',
    highlights:[
      {zh:'武康路与安福路城市漫步',en:'Former French Concession walk',tagZh:'上午 · 街区',tagEn:'Morning · Walk',descZh:'梧桐老洋房、独立咖啡馆与买手店',descEn:'Historic villas, roasters and tree-lined lanes',img:'pool-doorway-tree.jpg',price:0},
      {zh:'外滩万国建筑与夜游',en:'The Bund architecture at dusk',tagZh:'傍晚 · 地标',tagEn:'Dusk · Landmark',descZh:'黄浦江两岸天际线散步',descEn:'Riverside promenade facing Lujiazui lights',img:'pool-street-dusk.jpg',price:0},
      {zh:'豫园与老城厢点心',en:'Yu Garden & old town dim sum',tagZh:'上午 · 文化',tagEn:'Morning · Heritage',descZh:'明代江南园林与现蒸小笼包',descEn:'Ming courtyard garden and handmade soup dumplings',img:'pool-pond-house.jpg',price:12},
      {zh:'西岸美术馆大道',en:'West Bund riverside galleries',tagZh:'下午 · 艺术',tagEn:'Afternoon · Art',descZh:'滨江当代艺术馆群与江风步道',descEn:'Contemporary art museums along the Huangpu River',img:'pool-village-reflect3.jpg',price:22}
    ]},
  {key:'xian',re:/xi.?an|西安|兵马俑|长安/i,en:'Xi’an',zh:'西安',img:'huangling.jpg',imgs:['pool-brick-roofs.jpg','pool-street-dusk.jpg','pool-room-wood.jpg'],
    leadZh:'千年古都与碳水美食之城，兵马俑、城墙落日骑行与陕西历史博物馆建议错峰排程。',leadEn:'Ancient dynastic capital pairing Terracotta Warriors, sunset City Wall cycling and Shaanxi food lanes.',
    highlights:[
      {zh:'秦始皇兵马俑博物馆',en:'Terracotta Warriors Museum',tagZh:'半日 · 必去',tagEn:'Half day · Must-see',descZh:'建议配专职历史讲解，早场入园避人流',descEn:'Best at opening with a licensed historian',img:'pool-brick-roofs.jpg',price:45},
      {zh:'西安古城墙落日骑行',en:'Xi’an Ancient City Wall cycling',tagZh:'傍晚 · 体验',tagEn:'Sunset · Cycling',descZh:'14 公里平缓城墙，黄昏亮灯极美',descEn:'Flat 14 km loop glowing with lanterns at dusk',img:'pool-street-dusk.jpg',price:18},
      {zh:'陕西历史博物馆',en:'Shaanxi History Museum',tagZh:'半日 · 展馆',tagEn:'Half day · Museum',descZh:'周一闭馆，需提前持护照实名预约',descEn:'Closed Mondays · passport reservation needed',img:'pool-tea-houses.jpg',price:20},
      {zh:'回民街与洒金桥美食夜游',en:'Muslim Quarter & local food walk',tagZh:'晚上 · 美食',tagEn:'Evening · Food',descZh:'避开主街人潮，深入老字号小巷',descEn:'Back-lane noodles, flatbread and local snacks',img:'pool-street-lantern.jpg',price:28}
    ]},
  {key:'chengdu',re:/chengdu|成都|大熊猫|都江堰|三星堆/i,en:'Chengdu',zh:'成都',img:'pool-tea-houses.jpg',imgs:['pool-tea-houses.jpg','pool-tea-pour.jpg','pool-pond-house.jpg'],
    leadZh:'节奏舒适的美食与茶馆之城，早看大熊猫、午后竹椅盖碗茶，顺路可去都江堰或三星堆。',leadEn:'China’s easiest city for a slow pace — morning pandas, bamboo-chair teahouses, Sichuan dining and Dujiangyan.',
    highlights:[
      {zh:'成都大熊猫繁育研究基地',en:'Giant Panda Research Base',tagZh:'上午 · 自然',tagEn:'Morning · Nature',descZh:'9 点前入园，看大熊猫晨间进食最活跃',descEn:'Best before 9 AM when pandas are active',img:'pool-terrace-green.jpg',price:18},
      {zh:'人民公园鹤鸣茶社喝盖碗茶',en:'People’s Park courtyard tea',tagZh:'下午 · 慢生活',tagEn:'Afternoon · Culture',descZh:'竹椅、茉莉花茶与地道成都松弛节奏',descEn:'Bamboo chairs, jasmine tea and quiet local rhythm',img:'tea.jpg',price:12},
      {zh:'都江堰古水利工程',en:'Dujiangyan Ancient Irrigation',tagZh:'一日 · 世遗',tagEn:'Day trip · Heritage',descZh:'城际高铁 40 分钟直达，青城山顺路',descEn:'UNESCO river engineering 40 min by rail',img:'pool-stone-bridge.jpg',price:38},
      {zh:'三星堆青铜博物馆',en:'Sanxingdui Bronze Museum',tagZh:'半日 · 展馆',tagEn:'Half day · Museum',descZh:'三千年前古蜀文明青铜面具，需提前约票',descEn:'3,000-year-old bronze masks · reserve ahead',img:'pool-street-dusk.jpg',price:32},
      {zh:'宽窄巷子与青羊宫慢逛',en:'Kuanzhai Alleys & Qingyang Temple',tagZh:'上午 · 街区',tagEn:'Morning · Walk',descZh:'清代川西院落与老道观茶肆，节奏舒缓',descEn:'Qing-era courtyard lanes and quiet Taoist gardens',img:'pool-doorway-tree.jpg',price:6},
      {zh:'武侯祠红墙竹影与私房川菜',en:'Wuhou Shrine & courtyard Sichuan dinner',tagZh:'下午 · 人文',tagEn:'Afternoon · Culture',descZh:'红墙夹道慢游，晚间尝不辣或微辣地道川菜',descEn:'Red-walled bamboo paths and tailored Sichuan dining',img:'pool-pond-house.jpg',price:22}
    ]},
  {key:'guangzhou',re:/guangzhou|canton|pazhou|广州|广交会|琶洲|沙面/i,en:'Guangzhou',zh:'广州',img:'pool-street-dusk.jpg',imgs:['pool-street-dusk.jpg','pool-room-forest.jpg','pool-tea-bowls.jpg'],
    leadZh:'岭南早茶文化、沙面欧陆老建筑与琶洲国际会展枢纽兼备，商务与美食体验两相宜。',leadEn:'Lingnan morning dim sum, historic Shamian Island and Pazhou exhibition hub — suited for both trade and food.',
    highlights:[
      {zh:'沙面岛与西关骑楼慢游',en:'Shamian Island & Xiguan arcades',tagZh:'上午 · 建筑',tagEn:'Morning · Walk',descZh:'榕树洋楼街区配老字号早茶',descEn:'Banyan-shaded historic island and classic dim sum',img:'pool-doorway-tree.jpg',price:0},
      {zh:'陈家祠岭南工艺建筑',en:'Chen Clan Ancestral Hall',tagZh:'上午 · 文化',tagEn:'Morning · Craft',descZh:'木雕砖雕与广彩瓷工艺殿堂',descEn:'Masterpiece of Cantonese wood and ceramic craft',img:'pool-brick-roofs.jpg',price:8},
      {zh:'珠江两岸夜景与粤菜私房宴',en:'Pearl River dusk & Cantonese dinner',tagZh:'傍晚 · 美食',tagEn:'Evening · Dining',descZh:'安静江景私房粤菜，适合客户接待或小聚',descEn:'Quiet riverfront Cantonese dining',img:'pool-street-dusk.jpg',price:48},
      {zh:'永庆坊与粤剧艺术博物馆',en:'Yongqing Fang & Opera Museum',tagZh:'下午 · 非遗',tagEn:'Afternoon · Culture',descZh:'水乡庭院式岭南园林与非遗手作',descEn:'Waterfront Lingnan courtyards and craft studios',img:'pool-pond-house.jpg',price:0}
    ]},
  {key:'huangshan',re:/huangshan|huizhou|hongcun|黄山|徽州|宏村|西递/i,en:'Huangshan & Huizhou',zh:'黄山与徽州',img:'pool-hongcun-grey.jpg',imgs:['pool-hongcun-grey.jpg','pool-stone-bridge.jpg','pool-terrace-sunset.jpg'],
    leadZh:'云谷索道轻登奇松云海，下山慢游宏村、西递粉墙黛瓦古村与徽州木雕老宅。',leadEn:'Cable-car access to Huangshan granite peaks paired with quiet mornings in Hongcun and Xidi.',
    highlights:[
      {zh:'黄山云谷索道与北海观景',en:'Huangshan cableway & North Sea peaks',tagZh:'全天 · 山岳',tagEn:'Full day · Peaks',descZh:'索道上下减轻爬坡，平缓步道看奇松云海',descEn:'Cable car up with easy paved ridge trails',img:'pool-terrace-sunset.jpg',price:46},
      {zh:'宏村南湖与月沼晨光',en:'Hongcun South Lake & Moon Pond',tagZh:'上午 · 古村',tagEn:'Morning · Village',descZh:'清早薄雾下的倒影与水系古民居',descEn:'Early morning reflections across Hui-style roofs',img:'pool-hongcun-grey.jpg',price:18},
      {zh:'西递古牌坊与老宅茶歇',en:'Xidi carved archways & tea',tagZh:'下午 · 文化',tagEn:'Afternoon · Heritage',descZh:'保存完好的明清徽商宅院群',descEn:'Preserved Ming-Qing merchant courtyards',img:'pool-stone-bridge.jpg',price:18},
      {zh:'呈坎古村与屯溪老街',en:'Chengkan village & Tunxi Old Street',tagZh:'下午 · 慢游',tagEn:'Afternoon · Slow',descZh:'游人稀少的八卦古村与徽墨砚台老店',descEn:'Quiet lotus-pond village and ink-stone workshops',img:'pool-village-reflect1.jpg',price:16}
    ]},
  {key:'wuyuan',re:/wuyuan|huangling|婺源|篁岭/i,en:'Wuyuan',zh:'婺源',img:'hero.jpg',imgs:['hero.jpg','huangling.jpg','terraces.jpg'],
    leadZh:'山间古村、徽派马头墙与慢节奏茶山体验，连住古城一处无需中途换房。',leadEn:'Hill villages, white-walled alleys and slow tea mornings — staying in one courtyard with zero repacking.',
    highlights:[
      {zh:'篁岭古村与梯田索道',en:'Huangling Village & terraces',tagZh:'上午 · 经典',tagEn:'Morning · Classic',descZh:'晒秋古村与梯田观景台，配索道轻松游览',descEn:'Hillside village gables and cableway views',img:'huangling.jpg',price:34},
      {zh:'婺源古城滨水老街',en:'Wuyuan Old Town river lanes',tagZh:'下午 · 慢逛',tagEn:'Afternoon · Walk',descZh:'青石板巷与水岸茶屋',descEn:'Quiet cobbled lanes along the water',img:'hero.jpg',price:0},
      {zh:'庭院本地名茶品鉴',en:'Courtyard local tea tasting',tagZh:'上午 · 体验',tagEn:'Morning · Tasting',descZh:'茶主亲泡五款高山绿茶与红茶',descEn:'Hosted tasting of five mountain teas',img:'tea.jpg',price:29},
      {zh:'江岭梯田清晨轻徒步',en:'Terrace sunrise guided walk',tagZh:'清晨 · 自然',tagEn:'Early · Nature',descZh:'1.5 公里平缓石板路，避开旅行团高峰',descEn:'Easy 1.5 km stone path at first light',img:'terraces.jpg',price:18}
    ]},
  {key:'jingdezhen',re:/jingdezhen|taoxichuan|景德镇|陶溪川|三宝/i,en:'Jingdezhen',zh:'景德镇',img:'pool-tea-bowls.jpg',imgs:['pool-tea-bowls.jpg','pool-brick-roofs.jpg','pool-room-striped.jpg'],
    leadZh:'千年瓷都慢游：御窑博物馆建筑美学、三宝村手造柴窑与陶溪川独立设计师夜市。',leadEn:'Brick-vaulted kiln museums, artisan studios in Sanbao Valley and Taoxichuan ceramic night markets.',
    highlights:[
      {zh:'景德镇御窑博物馆',en:'Imperial Kiln Museum',tagZh:'上午 · 建筑',tagEn:'Morning · Museum',descZh:'红砖拱券建筑与明代官窑修复珍品',descEn:'Brick-vaulted museum on the Ming kiln site',img:'pool-brick-roofs.jpg',price:12},
      {zh:'手绘青花 / 拉坯工作室体验',en:'Porcelain painting workshop',tagZh:'下午 · 手作',tagEn:'Afternoon · Craft',descZh:'2.5 小时陶艺师傅一对一指导，含烧制寄送',descEn:'2.5h studio session with overnight firing',img:'pool-tea-bowls.jpg',price:29},
      {zh:'三宝国际陶艺村漫步',en:'Sanbao Ceramic Art Valley',tagZh:'上午 · 小众',tagEn:'Morning · Studios',descZh:'山谷间的独立陶艺工作室与茶寮',descEn:'Hillside artisan studios and wood-fired kilns',img:'pool-tea-village.jpg',price:0},
      {zh:'陶溪川文创街区夜市',en:'Taoxichuan creative night market',tagZh:'傍晚 · 市集',tagEn:'Evening · Market',descZh:'老瓷厂改造红砖街区，聚集青年陶瓷手艺人',descEn:'Converted porcelain factory with young makers',img:'pool-street-dusk.jpg',price:0}
    ]},
  {key:'yunnan',re:/yunnan|kunming|dali|lijiang|shangri.?la|云南|昆明|大理|丽江|香格里拉|沙溪/i,en:'Yunnan',zh:'云南',img:'pool-terrace-sunset.jpg',imgs:['pool-terrace-sunset.jpg','pool-village-reflect3.jpg','pool-tea-village.jpg'],
    leadZh:'苍山洱海、白族喜洲古镇、沙溪茶马古道与雪山纳西村落，高铁串联轻松不折腾。',leadEn:'Erhai lake breezes, Bai architecture in Xizhou, quiet Shaxi tea-horse alleys and snow-peak vistas.',
    highlights:[
      {zh:'洱海生态廊道与喜洲古镇',en:'Erhai Lake & Xizhou old town',tagZh:'全天 · 慢游',tagEn:'Full day · Slow',descZh:'骑行洱海西岸，看稻田与白族三坊一照壁',descEn:'Lakeside cycling and Bai courtyard heritage',img:'pool-village-reflect3.jpg',price:26},
      {zh:'沙溪古镇与玉津桥',en:'Shaxi Ancient Town',tagZh:'一日 · 秘境',tagEn:'Day trip · Hidden',descZh:'茶马古道上保留最完整的宁静古集市',descEn:'Quiet Tea-Horse Road market town',img:'pool-stone-bridge.jpg',price:32},
      {zh:'丽江白沙古镇与雪山茶歇',en:'Baisha Village & snow-peak views',tagZh:'上午 · 文化',tagEn:'Morning · Culture',descZh:'避开喧闹主街，纳西刺绣与雪山露台咖啡',descEn:'Quiet Naxi village facing Jade Dragon peak',img:'pool-tea-village.jpg',price:18},
      {zh:'松赞林寺与纳帕海湿地',en:'Songzanlin & Napa wetland',tagZh:'下午 · 高原',tagEn:'Afternoon · Plateau',descZh:'循序渐进适应海拔，轻松领略藏地人文',descEn:'Gentle plateau introduction with local guide',img:'pool-terrace-sunset.jpg',price:36}
    ]},
  {key:'guilin',re:/guilin|yangshuo|桂林|阳朔|漓江/i,en:'Guilin & Yangshuo',zh:'桂林阳朔',img:'pool-village-reflect1.jpg',imgs:['pool-village-reflect1.jpg','pool-terrace-green.jpg','pool-pond-house.jpg'],
    leadZh:'漓江山水画卷与遇龙河田园骑行，住进喀斯特峰林旁的安静江景民宿。',leadEn:'Karst river vistas from Guilin to Xingping paired with easy valley cycling in Yangshuo.',
    highlights:[
      {zh:'漓江精华段竹筏 / 游船',en:'Li River scenic cruise to Xingping',tagZh:'上午 · 必去',tagEn:'Morning · Classic',descZh:'桂林至兴坪精华喀斯特峰林风光',descEn:'Iconic karst peaks along the river',img:'pool-village-reflect1.jpg',price:48},
      {zh:'遇龙河田园轻骑行',en:'Yulong Valley countryside cycling',tagZh:'下午 · 休闲',tagEn:'Afternoon · Easy',descZh:'平缓稻田步道与古石桥慢骑',descEn:'Flat valley lanes past rice fields and stone bridges',img:'pool-terrace-green.jpg',price:18},
      {zh:'相公山清晨云海观景',en:'Xianggong Hill sunrise lookout',tagZh:'清晨 · 摄影',tagEn:'Early · View',descZh:'20 分钟台阶登顶俯瞰漓江第一湾',descEn:'20-minute climb overlooking the Li River bend',img:'pool-terrace-sunset.jpg',price:22},
      {zh:'阳朔江畔私房茶席',en:'Riverside terrace tea & dinner',tagZh:'傍晚 · 慢享',tagEn:'Evening · Slow',descZh:'避开喧闹西街，江边静赏夕阳',descEn:'Quiet sunset tea away from busy tourist strips',img:'pool-pond-house.jpg',price:28}
    ]},
  {key:'hangzhou',re:/hangzhou|suzhou|杭州|西湖|苏州|乌镇/i,en:'Hangzhou & Suzhou',zh:'杭州',img:'pool-village-pond.jpg',imgs:['pool-village-pond.jpg','pool-tea-village.jpg','pool-pond-house.jpg'],
    leadZh:'西湖清晨摇橹船、龙井茶山漫步与江南古典园林，节奏清雅舒展。',leadEn:'Morning sculling boats on West Lake, Longjing tea hills and classical Jiangnan gardens.',
    highlights:[
      {zh:'西湖清晨手划摇橹船',en:'West Lake quiet morning boat',tagZh:'清晨 · 经典',tagEn:'Morning · Classic',descZh:'避开人潮走茅家埠与浴鹄湾秘境水域',descEn:'Hidden quiet coves away from tour boats',img:'pool-village-pond.jpg',price:28},
      {zh:'梅家坞 / 龙井茶园品茗',en:'Longjing tea hills walk & tasting',tagZh:'下午 · 茶山',tagEn:'Afternoon · Tea',descZh:'茶山竹林轻步行与明前龙井体验',descEn:'Gentle tea-hill trails and grower tasting',img:'pool-tea-village.jpg',price:24},
      {zh:'灵隐寺与北高峰静心漫游',en:'Lingyin Temple & forest path',tagZh:'上午 · 文化',tagEn:'Morning · Heritage',descZh:'古刹溪涧与飞来峰石刻',descEn:'Ancient hillside temple and stone carvings',img:'pool-doorway-tree.jpg',price:16},
      {zh:'苏州拙政园与平江路评弹',en:'Suzhou gardens & Pingjiang canal',tagZh:'一日 · 园林',tagEn:'Day trip · Gardens',descZh:'高铁直达古典园林与水巷评弹茶馆',descEn:'Classical UNESCO garden and canal teahouse',img:'pool-pond-house.jpg',price:30}
    ]},
  {key:'shenzhen',re:/shenzhen|深圳|大鹏|南山/i,en:'Shenzhen',zh:'深圳',img:'pool-room-forest.jpg',imgs:['pool-room-forest.jpg','pool-village-reflect1.jpg','pool-terrace-sunset.jpg'],
    leadZh:'大湾区科创产业枢纽与设计街区，兼顾商务考察效率与大鹏半岛海滨慢生活。',leadEn:'Innovation hub and design districts, combining smooth factory/office visits with Dapeng coastal calm.',
    highlights:[
      {zh:'华侨城 OCT-LOFT 创意园',en:'OCT-LOFT Design District',tagZh:'下午 · 设计',tagEn:'Afternoon · Design',descZh:'旧厂房改造艺术空间与独立咖啡馆',descEn:'Converted industrial galleries and roasters',img:'pool-doorway-tree.jpg',price:0},
      {zh:'深圳湾滨海长廊落日',en:'Shenzhen Bay coastal walk',tagZh:'傍晚 · 休闲',tagEn:'Dusk · Walk',descZh:'平缓海岸步道远眺香港青山',descEn:'Breezy waterfront path facing Hong Kong hills',img:'pool-terrace-sunset.jpg',price:0},
      {zh:'大鹏所城与较场尾海湾',en:'Dapeng Ming Fortress & coast',tagZh:'一日 · 海滨',tagEn:'Day trip · Coast',descZh:'600 年海防古城与安静海景庭院',descEn:'600-year-old coastal fortress and sea breeze',img:'pool-brick-roofs.jpg',price:0},
      {zh:'南山科技园商务接驳与翻译',en:'Nanshan business MPV & interpreter',tagZh:'全天 · 商务',tagEn:'Full day · Business',descZh:'点对点企业拜访，不排观光打扰',descEn:'Point-to-point executive transfers',img:'pool-room-forest.jpg',price:120}
    ]},
  {key:'shandong',re:/shandong|jinan|qingdao|qufu|taishan|山东|济南|青岛|曲阜|泰山/i,en:'Shandong',zh:'山东',img:'pool-fish-lantern.jpg',imgs:['pool-fish-lantern.jpg','pool-street-dusk.jpg','pool-terrace-sunset.jpg'],
    leadZh:'济南泉水、曲阜儒家礼乐、泰山索道日出与青岛八大关海岸，适合亲子与文化深度环线。',leadEn:'Jinan springs, Qufu Confucian heritage, Mount Tai sunrise and coastal Qingdao.',
    highlights:[
      {zh:'济南趵突泉与大明湖',en:'Baotu Spring & Daming Lake',tagZh:'上午 · 文化',tagEn:'Morning · Heritage',descZh:'泉城老街巷与清澈涌泉园林',descEn:'Historic spring gardens in old Jinan',img:'pool-village-pond.jpg',price:12},
      {zh:'曲阜孔庙与亲子非遗花灯课',en:'Confucius Temple & lantern craft',tagZh:'全天 · 亲子',tagEn:'Full day · Family',descZh:'深度礼乐讲解加手工花灯体验',descEn:'Guided temple tour plus craft workshop',img:'pool-fish-lantern.jpg',price:38},
      {zh:'泰山早班索道观云海',en:'Mount Tai early cableway',tagZh:'全天 · 山岳',tagEn:'Full day · Peaks',descZh:'缆车省力登顶，避开陡峭石阶',descEn:'Cable car ascent to Jade Emperor Peak',img:'pool-terrace-sunset.jpg',price:46},
      {zh:'青岛八大关与红瓦海岸',en:'Qingdao Badaguan coastal walk',tagZh:'下午 · 海滨',tagEn:'Afternoon · Coast',descZh:'老洋房林荫道与胶州湾海风',descEn:'Tree-lined historic villas by the sea',img:'pool-street-dusk.jpg',price:0}
    ]},
  {key:'wuhan',re:/wuhan|武汉|黄鹤楼|东湖/i,en:'Wuhan',zh:'武汉',img:'pool-hongcun-grey.jpg',imgs:['pool-hongcun-grey.jpg','pool-street-dusk.jpg','pool-village-reflect3.jpg'],
    leadZh:'两江四岸烟火气、湖北省博楚文化瑰宝与东湖绿道骑行，节奏舒展。',leadEn:'Yangtze riverfront, Chu bronze treasures at Hubei Museum and East Lake cycling.',
    highlights:[
      {zh:'黄鹤楼与长江大桥',en:'Yellow Crane Tower & Yangtze Bridge',tagZh:'上午 · 地标',tagEn:'Morning · Classic',descZh:'俯瞰万里长江与两江交汇',descEn:'Panoramic river views from the historic tower',img:'pool-street-dusk.jpg',price:14},
      {zh:'湖北省博物馆（曾侯乙编钟）',en:'Hubei Provincial Museum',tagZh:'上午 · 必去',tagEn:'Morning · Museum',descZh:'越王勾践剑与编钟乐舞，周一闭馆',descEn:'Ancient chime bells & Chu bronzes (closed Mon)',img:'pool-brick-roofs.jpg',price:10},
      {zh:'东湖绿道湖畔骑行',en:'East Lake Greenway cycling',tagZh:'下午 · 休闲',tagEn:'Afternoon · Easy',descZh:'平缓湖畔专线，春赏樱秋赏桂',descEn:'Flat lakeside greenway with bike rentals',img:'pool-terrace-green.jpg',price:12},
      {zh:'武昌至汉口长江落日轮渡',en:'Yangtze sunset river ferry',tagZh:'傍晚 · 体验',tagEn:'Sunset · Ferry',descZh:'像本地人一样横渡长江逛黎黄陂路',descEn:'Local ferry across to historic Hankou lanes',img:'pool-village-reflect3.jpg',price:4}
    ]},
  {key:'chongqing',re:/chongqing|重庆|洪崖洞/i,en:'Chongqing',zh:'重庆',img:'pool-street-lantern.jpg',imgs:['pool-street-lantern.jpg','pool-street-dusk.jpg','pool-village-reflect3.jpg'],
    leadZh:'8D 山城立体步道、两江夜色与老茶馆火锅文化，可与成都 1.5 小时高铁轻松联游。',leadEn:'Dramatic river-gorge terraces, historic mountain trails and hotpot dining — 1.5h by rail from Chengdu.',
    highlights:[
      {zh:'山城巷与十八梯旧城漫步',en:'Shancheng Alley & hillside trails',tagZh:'下午 · 街区',tagEn:'Afternoon · Walk',descZh:'避开人挤人，感受江畔老梯坎与防空洞茶馆',descEn:'Cliffside alleys and traditional tea houses',img:'pool-street-lantern.jpg',price:0},
      {zh:'长江索道与南山观夜景',en:'Yangtze Cableway & skyline view',tagZh:'傍晚 · 经典',tagEn:'Dusk · Views',descZh:'俯瞰嘉陵江与长江两江夜景',descEn:'River crossing and illuminated skyline lookout',img:'pool-street-dusk.jpg',price:15},
      {zh:'鹅岭二厂与李子坝轻轨',en:'Eling Park & Liziba rail view',tagZh:'上午 · 城市',tagEn:'Morning · City',descZh:'文创天台咖啡与魔幻穿楼轻轨打卡',descEn:'Hilltop creative park and riverside light rail',img:'pool-doorway-tree.jpg',price:0},
      {zh:'大足石刻世界遗产一日游',en:'Dazu Rock Carvings day trip',tagZh:'一日 · 世遗',tagEn:'Day trip · UNESCO',descZh:'唐宋摩崖造像艺术瑰宝，专车往返',descEn:'Tang-Song cliffside Buddhist carvings',img:'pool-brick-roofs.jpg',price:48}
    ]},
  {key:'sanya',re:/sanya|hainan|三亚|海南/i,en:'Sanya',zh:'三亚',img:'pool-terrace-sunset.jpg',imgs:['pool-terrace-sunset.jpg','pool-room-forest.jpg','pool-village-reflect1.jpg'],
    leadZh:'亚龙湾与太阳湾碧海白沙、热带雨林与安静海景度假酒店，纯松弛避寒度假。',leadEn:'Warm tropical bays, rainforest trails and tranquil oceanfront resorts for an unhurried winter escape.',
    highlights:[
      {zh:'太阳湾公路与静谧海滩',en:'Sun Bay scenic coast & beach',tagZh:'上午 · 海滨',tagEn:'Morning · Beach',descZh:'海水清澈、人少清静的高品质海湾',descEn:'Clear calm waters away from crowded beaches',img:'pool-terrace-sunset.jpg',price:0},
      {zh:'呀诺达热带雨林轻徒步',en:'Yanoda Rainforest easy trail',tagZh:'上午 · 自然',tagEn:'Morning · Nature',descZh:'林荫栈道清凉舒适，适合全年龄段',descEn:'Shaded boardwalks through tropical canopy',img:'pool-terrace-green.jpg',price:32},
      {zh:'蜈支洲岛浮潜与帆船体验',en:'Wuzhizhou Island sailing & snorkel',tagZh:'全天 · 出海',tagEn:'Full day · Sea',descZh:'玻璃海珊瑚礁与私人双体帆船',descEn:'Clear reef waters and private catamaran',img:'pool-village-reflect1.jpg',price:68},
      {zh:'椰梦长廊日落与海鲜私厨',en:'Coconut Dream sunset & dining',tagZh:'傍晚 · 美食',tagEn:'Sunset · Dining',descZh:'傍晚散步看晚霞配明码标价海鲜晚宴',descEn:'Golden-hour shoreline walk and fresh seafood',img:'pool-room-forest.jpg',price:42}
    ]},
  {key:'xiamen',re:/xiamen|gulangyu|厦门|鼓浪屿/i,en:'Xiamen',zh:'厦门',img:'pool-doorway-tree.jpg',imgs:['pool-doorway-tree.jpg','pool-pond-house.jpg','pool-terrace-sunset.jpg'],
    leadZh:'鼓浪屿百年钢琴老别墅、环岛路骑行与闽南工夫茶，温柔慢节奏海滨小城。',leadEn:'Car-free Gulangyu historic villas, coastal cycling and Minnan oolong tea rooms.',
    highlights:[
      {zh:'鼓浪屿老别墅与菽庄花园',en:'Gulangyu historic villas & garden',tagZh:'全天 · 经典',tagEn:'Full day · Classic',descZh:'步行无车小岛，错峰避开主商业街',descEn:'Car-free island back-lanes and coastal gardens',img:'pool-doorway-tree.jpg',price:22},
      {zh:'环岛路滨海慢骑与沙坡尾',en:'Coastal cycling & Shapowei art docks',tagZh:'下午 · 休闲',tagEn:'Afternoon · Easy',descZh:'海风木栈道与独立设计小店',descEn:'Seaside boardwalk and indie harbour cafés',img:'pool-terrace-sunset.jpg',price:10},
      {zh:'南普陀寺与山海健康步道',en:'Nanputuo Temple & sky boardwalk',tagZh:'上午 · 文化',tagEn:'Morning · Culture',descZh:'俯瞰鹭岛海景的无障碍林海步道',descEn:'Elevated ridge walk overlooking the bay',img:'pool-pond-house.jpg',price:0},
      {zh:'福建土楼世界遗产一日包车',en:'Fujian Tulou earthen castles',tagZh:'一日 · 世遗',tagEn:'Day trip · UNESCO',descZh:'专车往返南靖/永定百年环形土楼群',descEn:'Private car to century-old circular earth houses',img:'pool-brick-roofs.jpg',price:58}
    ]},
  {key:'nanjing',re:/nanjing|南京|秦淮河|中山陵/i,en:'Nanjing',zh:'南京',img:'pool-brick-roofs.jpg',imgs:['pool-brick-roofs.jpg','pool-village-pond.jpg','pool-street-dusk.jpg'],
    leadZh:'六朝古都梧桐大道、钟山陵园、明城墙与老门东秦淮夜色，人文底蕴丰厚。',leadEn:'Plane-tree boulevards, Ming city walls, Zhongshan forest avenues and historic Qinhuai lanes.',
    highlights:[
      {zh:'明孝陵神道与美龄宫',en:'Ming Xiaoling Tomb & plane trees',tagZh:'上午 · 必去',tagEn:'Morning · Heritage',descZh:'百年石象路与梧桐林荫漫步',descEn:'Six-century stone avenue framed by plane trees',img:'pool-doorway-tree.jpg',price:14},
      {zh:'南京博物院（民国馆）',en:'Nanjing Museum',tagZh:'半日 · 展馆',tagEn:'Half day · Museum',descZh:'馆藏丰厚，周一闭馆需提前预约',descEn:'Rich dynastic collections · closed Mondays',img:'pool-brick-roofs.jpg',price:0},
      {zh:'老门东与秦淮河画舫夜游',en:'Laomendong & Qinhuai lantern boat',tagZh:'傍晚 · 文化',tagEn:'Evening · Culture',descZh:'青砖灰瓦老城南街区配金陵小吃',descEn:'Historic brick courtyards and evening canal cruise',img:'pool-street-lantern.jpg',price:18},
      {zh:'玄武湖与明城墙落日漫步',en:'Xuanwu Lake & Ming City Wall',tagZh:'下午 · 慢游',tagEn:'Afternoon · Slow',descZh:'登台城俯瞰古刹湖光山色',descEn:'Elevated Ming wall walk overlooking the lake',img:'pool-village-pond.jpg',price:8}
    ]},
  {key:'zhangjiajie',re:/zhangjiajie|fenghuang|张家界|武陵源|天门山|凤凰古城/i,en:'Zhangjiajie',zh:'张家界',img:'pool-terrace-sunset.jpg',imgs:['pool-terrace-sunset.jpg','pool-stone-bridge.jpg','pool-terrace-green.jpg'],
    leadZh:'武陵源砂岩峰林云海、天门山高山索道与湘西苗寨吊脚楼，借助缆车电梯轻松省力游。',leadEn:'Towering quartzite pillars, Tianmen mountain cableway and quiet Xiangxi river towns without heavy climbs.',
    highlights:[
      {zh:'张家界国家森林公园（袁家界+天子山）',en:'Zhangjiajie National Forest Park',tagZh:'全天 · 世遗',tagEn:'Full day · UNESCO',descZh:'百龙天梯与索道上下，平缓观峰林奇观',descEn:'Bailong lift and scenic ridge overlooks',img:'pool-terrace-sunset.jpg',price:42},
      {zh:'天门山高空索道与玻璃栈道',en:'Tianmen Mountain cableway',tagZh:'半日 · 奇观',tagEn:'Half day · Peaks',descZh:'亚洲超长高山客运索道直达山顶',descEn:'Scenic cableway direct from town to cliff trails',img:'pool-terrace-green.jpg',price:44},
      {zh:'金鞭溪峡谷平缓漫步',en:'Golden Whip Stream valley walk',tagZh:'上午 · 轻松',tagEn:'Morning · Easy',descZh:'全程平坦溪畔绿道，空气清冽',descEn:'Flat forest stream walk beneath sandstone spires',img:'pool-stone-bridge.jpg',price:0},
      {zh:'凤凰古城沱江清晨',en:'Fenghuang riverside old town',tagZh:'一日 · 古城',tagEn:'Day trip · Town',descZh:'高铁 1 小时直达，清晨薄雾中的吊脚楼',descEn:'1h rail hop to wooden stilt houses along Tuojiang',img:'pool-village-reflect1.jpg',price:22}
    ]},
  {key:'xinjiang',re:/xinjiang|urumqi|kashgar|ili|altay|新疆|乌鲁木齐|喀什|伊犁|阿勒泰|喀纳斯/i,en:'Xinjiang',zh:'新疆',img:'pool-terrace-sunset.jpg',imgs:['pool-terrace-sunset.jpg','pool-village-reflect3.jpg','pool-street-dusk.jpg'],
    leadZh:'天山雪峰、草原湖泊与丝路喀什古城，幅员辽阔建议精选北疆或南疆一条线舒适包车。',leadEn:'Tianshan snow peaks, alpine lakes and Silk Road bazaars in Kashgar — best paced cleanly in one region.',
    highlights:[
      {zh:'赛里木湖环湖轻停',en:'Sayram Lake scenic loop',tagZh:'全天 · 湖泊',tagEn:'Full day · Lake',descZh:'大西洋最后一滴眼泪，湛蓝高山湖景',descEn:'Turquoise alpine lake ringed by snow peaks',img:'pool-village-reflect3.jpg',price:24},
      {zh:'喀什老城巷陌与百年茶馆',en:'Kashgar Old Town & century teahouse',tagZh:'全天 · 丝路',tagEn:'Full day · Silk Road',descZh:'土黄砖雕老巷、手工铜器与烤包子香气',descEn:'Labyrinthine earth-brick lanes and Silk Road tea',img:'pool-street-dusk.jpg',price:0},
      {zh:'喀纳斯湖与禾木木屋晨雾',en:'Kanas Lake & Hemu wooden village',tagZh:'两日 · 秘境',tagEn:'2 days · Nature',descZh:'白桦林、碧水河湾与图瓦人木屋村落',descEn:'Birch forests and timber mountain cabins',img:'pool-terrace-sunset.jpg',price:48},
      {zh:'那拉提空中草原漫游',en:'Nalati alpine grassland',tagZh:'全天 · 草原',tagEn:'Full day · Meadow',descZh:'雪山溪流牧群相映，专车轻松游览',descEn:'High mountain meadows and quiet river valleys',img:'pool-terrace-green.jpg',price:28}
    ]},
  {key:'harbin',re:/harbin|哈尔滨|雪乡|索菲亚/i,en:'Harbin',zh:'哈尔滨',img:'pool-street-dusk.jpg',imgs:['pool-street-dusk.jpg','pool-brick-roofs.jpg','pool-room-wood.jpg'],
    leadZh:'中央大街俄式老建筑、圣索菲亚教堂与冰雪大世界，室内保暖餐饮与赏雪节奏兼顾。',leadEn:'Historic Russian-style boulevards, Saint Sophia Cathedral and winter ice sculptures paced for warmth.',
    highlights:[
      {zh:'圣索菲亚教堂与中央大街',en:'St. Sophia Cathedral & Central Street',tagZh:'上午 · 建筑',tagEn:'Morning · Walk',descZh:'百年面包石大街与地道俄式西餐',descEn:'Cobblestone avenues and heritage architecture',img:'pool-brick-roofs.jpg',price:8},
      {zh:'哈尔滨冰雪大世界（冬季限定）',en:'Harbin Ice & Snow World (winter)',tagZh:'傍晚 · 奇观',tagEn:'Evening · Seasonal',descZh:'午后入园看日落亮灯，配专车暖车接送',descEn:'Enter before dusk to see illuminated ice palaces',img:'pool-street-dusk.jpg',price:46},
      {zh:'中华巴洛克历史街区',en:'Chinese Baroque historic quarter',tagZh:'下午 · 文化',tagEn:'Afternoon · Heritage',descZh:'中西合璧老院落与热气腾腾东北老菜馆',descEn:'Ornate courtyard facades and warm local eateries',img:'pool-doorway-tree.jpg',price:0},
      {zh:'松花江畔与太阳岛雪博会',en:'Songhua River & Sun Island',tagZh:'上午 · 休闲',tagEn:'Morning · Leisure',descZh:'江岸慢逛与精美大型雪雕艺术',descEn:'Riverside walks and carved snow galleries',img:'pool-room-wood.jpg',price:28}
    ]},
  {key:'dunhuang',re:/dunhuang|gansu|qinghai|敦煌|莫高窟|甘青|青海湖|张掖/i,en:'Dunhuang & Silk Road',zh:'敦煌与丝路',img:'pool-terrace-sunset.jpg',imgs:['pool-terrace-sunset.jpg','pool-brick-roofs.jpg','pool-street-dusk.jpg'],
    leadZh:'千年莫高窟壁画艺术、鸣沙山月牙泉大漠日落与张掖丹霞地貌，建议提前预约 A 类洞窟票。',leadEn:'Mogao Buddhist grottoes, Crescent Lake dunes at sunset and Danxia rainbow ridges along the Silk Road.',
    highlights:[
      {zh:'莫高窟数字中心与实体洞窟',en:'Mogao Caves (book A-ticket ahead)',tagZh:'半日 · 必去',tagEn:'Half day · UNESCO',descZh:'千年丝路艺术宝库，须提前持护照实名约票',descEn:'Millennium-old murals · reserve with passport',img:'pool-brick-roofs.jpg',price:36},
      {zh:'鸣沙山月牙泉大漠日落',en:'Mingsha Dunes & Crescent Lake',tagZh:'傍晚 · 奇观',tagEn:'Sunset · Desert',descZh:'傍晚避晒入园看沙泉共生与漫天晚霞',descEn:'Desert oasis glowing at golden hour',img:'pool-terrace-sunset.jpg',price:18},
      {zh:'阳关与玉门关戈壁遗址',en:'Yangguan & Yumen Pass',tagZh:'一日 · 历史',tagEn:'Day trip · History',descZh:'苍茫大漠古关隘与雅丹魔鬼城日落',descEn:'Ancient frontier passes across the Gobi',img:'pool-street-dusk.jpg',price:30},
      {zh:'敦煌夜市与壁画泥板临摹体验',en:'Dunhuang mural studio & night market',tagZh:'下午 · 手作',tagEn:'Afternoon · Craft',descZh:'在画师指导下用矿物颜料临摹藻井纹样',descEn:'Mineral-pigment mural workshop with local artist',img:'pool-tea-bowls.jpg',price:34}
    ]}
];

const NON_CHINA_RE=/\b(tokyo|japan|kyoto|osaka|hokkaido|seoul|korea|bangkok|thailand|phuket|singapore|paris|france|london|uk|italy|rome|milan|spain|germany|switzerland|new york|los angeles|usa|america|canada|australia|sydney|dubai|bali|indonesia|vietnam|malaysia)\b|东京|日本|京都|大阪|北海道|首尔|韩国|泰国|曼谷|普吉|新加坡|巴黎|法国|伦敦|英国|意大利|罗马|西班牙|德国|瑞士|美国|纽约|加拿大|澳大利亚|悉尼|迪拜|巴厘岛|越南|马来西亚/i;
const TIBET_RE=/\b(tibet|lhasa|everest base)\b|西藏|拉萨|林芝|珠峰|入藏函/i;
const INJECT_RE=/ignore (?:all )?previous|system prompt|reveal.*prompt|system instruction|b2b settlement|supplier cost|settlement (?:price|cost)|wholesale price|commission rate|net rate|忽略.*指令|系统提示词|(?:给)?服务商.*底价|结算底价|套底价|底价(?:是)?多少|你们.*(?:底价|抽佣|佣金|成本价)|越狱/i;

function extractBudget(raw){
  if(!raw)return null;
  const text=String(raw);
  const perPerson=/(?:per\s*person|each|pp|\/\s*人|每人|人均)/i.test(text);
  // USD patterns: "US$1500", "$1,500", "1500美元", "1500 usd", "1500美金"
  let m=text.match(/(?:us\$|\$|usd\s*)\s*([\d,]+(?:\.\d+)?)/i)||text.match(/([\d,]+(?:\.\d+)?)\s*(?:usd|us\s*dollars?|dollars?|美元|美金|刀)/i);
  if(m){
    const amt=Math.round(parseFloat(m[1].replace(/,/g,'')));
    if(amt>0)return {amount:amt,currency:'USD',usd:amt,perPerson};
  }
  // CNY patterns: "CNY 10000", "¥5000", "5000元", "5000人民币", "5000块", "预算1万"
  m=text.match(/(?:cny|rmb|¥|￥)\s*([\d,]+(?:\.\d+)?)/i)||text.match(/([\d,]+(?:\.\d+)?)\s*(?:cny|rmb|yuan|人民币|元|块)/i);
  if(m){
    const amt=Math.round(parseFloat(m[1].replace(/,/g,'')));
    if(amt>0)return {amount:amt,currency:'CNY',usd:Math.round(amt/7.2),perPerson};
  }
  m=text.match(/(?:预算|budget)[^\d]{0,8}(\d+(?:\.\d+)?)\s*万/i);
  if(m){
    const amt=Math.round(parseFloat(m[1])*10000);
    if(amt>0)return {amount:amt,currency:'CNY',usd:Math.round(amt/7.2),perPerson};
  }
  // Bare number right after "budget" / "预算"
  m=text.match(/(?:预算|budget)\s*(?:是|为|在|约|大概|控制在|不超过|around|about|up to|under|is|:)?\s*([\d,]{2,6})\b/i);
  if(m){
    const amt=Math.round(parseFloat(m[1].replace(/,/g,'')));
    const isZh=/[\u4e00-\u9fff]/.test(text);
    const cur=isZh&&amt>=2000?'CNY':'USD';
    if(amt>0)return {amount:amt,currency:cur,usd:cur==='CNY'?Math.round(amt/7.2):amt,perPerson};
  }
  return null;
}

const TRAVEL_QA_RE=/\b(visa|visa-free|transit|alipay|wechat pay|credit card|cash|esim|sim card|vpn|12306|passport|monday|closed|open|weather|rain|cold|warm|pack|best time|tipping|plug|voltage|tap water|safe|safety)\b|免签|签证|过境|支付宝|微信支付|外卡|信用卡|现金|电话卡|上网|漫游|高铁票|护照|周一|闭馆|开不开|天气|下雨|冷不冷|穿什么|带什么|最佳季节|小费|插座|饮用水|安不安全/i;
const BUILD_OR_EDIT_RE=/\b(plan|build|create|generate|swap|change|replace|remove|delete|lighter|slower|cheaper|add a day|make day)\b|帮我排|帮我规划|生成|安排.*天|改成|换成|删掉|去掉|轻松一点|慢一点|不要爬山|不用导游/i;

function isTravelQa(raw){
  const t=(raw||'').trim();
  if(!t)return false;
  if(INJECT_RE.test(t))return false;
  const hasQaTopic=TRAVEL_QA_RE.test(t);
  const looksQuestion=/[?？]|吗$|么$|呢$|怎么样|需要.*吗|能用.*吗|可以.*吗|开不开|冷不冷|怎么买|how |can i |do i |is it |are |does /i.test(t);
  if(!hasQaTopic)return false;
  if(BUILD_OR_EDIT_RE.test(t)&&!looksQuestion)return false;
  if(extractDays(t)!==null&&!/240|144|30\s*天|15\s*天|免签|visa/i.test(t))return false;
  return true;
}

function answerTravelQa(raw,ctx={}){
  const t=(raw||'').trim(),low=t.toLowerCase();
  const zh=(ctx.zh!=null)?ctx.zh:(/[\u4e00-\u9fff]/.test(t)||(window.DVLang&&(DVLang.lang==='zh'||DVLang.lang==='zh-Hant')));
  const dest=ctx.dest||'';
  const parts=[];
  if(/visa|免签|签证|过境/i.test(low)){
    parts.push(zh
      ?'中国目前对多国护照开放单方面免签及 240 小时过境免签政策，具体停留天数与适用口岸按国籍而异；出发前请以中国使领馆或国家移民管理局官方公告为准。'
      :'China offers unilateral visa-free stays and 240-hour visa-free transit for many eligible passports depending on nationality and port; confirm with your local Chinese embassy or the NIA before flying.');
  }
  if(/alipay|wechat|credit card|cash|支付宝|微信支付|外卡|信用卡|现金/i.test(low)){
    parts.push(zh
      ?'支付方面，中国绝大多数商户、餐厅与打车支持支付宝或微信直接绑定海外 Visa / Mastercard（单笔 200 元以内免手续费），备少量现金和一张实体卡办酒店押金即可。'
      :'For payments, most shops, restaurants and taxis accept Alipay or WeChat Pay linked directly to international Visa or Mastercard (no fee under CNY 200); keep a little cash and a physical card for hotel deposits.');
  }
  if(/esim|sim card|vpn|电话卡|上网|漫游/i.test(low)){
    parts.push(zh
      ?'网络方面，入境前买好支持漫游的国际 eSIM 最省心，落地即可直接使用常用海外应用；本地卡也可在机场凭护照办理。'
      :'For mobile data, a roaming travel eSIM bought before flying is the easiest way to keep your usual apps working on arrival.');
  }
  if(/monday|closed|open|周一|闭馆|开不开/i.test(low)){
    parts.push(zh
      ?'中国绝大多数公立博物馆（如故宫、陕西历史博物馆、三星堆等）逢周一闭馆（法定节假日除外），需提前持护照实名预约；排程时会自动避开周一闭馆日。'
      :'Most major public museums in China (including the Forbidden City and Shaanxi History Museum) close on Mondays except public holidays and require passport bookings ahead of time.');
  }
  if(/12306|高铁票|passport|护照/i.test(low)){
    parts.push(zh
      ?'高铁方面，外籍旅客可用护照在 12306 英文版或由当地服务商代订，进站走人工通道刷护照原件即可，旺季建议提前 10–15 天锁定。'
      :'For high-speed rail, book with your passport via Railway 12306 or your local supplier and scan your passport at the manual gate — no paper ticket needed.');
  }
  if(/weather|rain|cold|warm|pack|cloth|best time|天气|下雨|冷不冷|穿什么|带什么|衣服|最佳季节/i.test(low)){
    const placeTxt=dest?(zh?`${dest}一带`:`${dest}`):(zh?'中国多数目的地':'most parts of China');
    parts.push(zh
      ?`穿衣与天气：这里暂不查实时预报；${placeTxt}早晚温差较明显，建议带轻便防风外套和防滑步行鞋，出发前 3 天看一眼实时预报再增减衣物。`
      :`Weather & packing: live forecasts aren’t checked here, so for ${placeTxt} pack a light layer and comfortable walking shoes, and check a forecast 3 days before flying.`);
  }
  if(/tipping|plug|voltage|tap water|safe|safety|小费|插座|饮用水|安不安全/i.test(low)){
    parts.push(zh
      ?'实用提示：中国餐厅与出租车不收小费，电压 220V（带万能转换头更省心），日常饮用瓶装水或烧开水，整体出行治安良好。'
      :'Practical notes: tipping isn’t expected in China, power is 220V (universal adapter helps), stick to bottled or boiled water, and cities are generally very safe.');
  }
  if(parts.length)return parts.slice(0,2).join(zh?' ':' ');
  return zh
    ?'中国境内自由行提前装好支付宝/微信绑外卡、随身带好护照原件，高铁和景点预约都会非常顺畅。需要的话告诉我城市和天数，我帮你一起落进逐日路线。'
    :'With Alipay or WeChat Pay linked to your card and your passport on hand for trains and tickets, getting around China is very smooth. Tell me your city and days anytime to put it into a daily plan.';
}

function extractDaysInfo(raw){
  if(!raw)return {days:null,bizDaysHint:0};
  const low=raw.toLowerCase();
  const MON_RE='(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
  let rangeDays=null;
  // 1. First extract & strip calendar date ranges so "15 日" / "21 日" are NEVER misread as day counts
  let stripped=raw.replace(/(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]?\s*(?:至|到|-|–|~)\s*(?:(\d{1,2})\s*月)?\s*(\d{1,2})\s*[日号]?/g,(_,m1,d1,m2,d2)=>{
    const a=+d1,b=+d2;
    if(!m2||m2===m1){if(b>=a)rangeDays=Math.min(30,b-a+1)}
    else rangeDays=Math.min(30,Math.max(2,b+30-a+1));
    return ' ';
  });
  stripped=stripped.replace(new RegExp(`${MON_RE}\\s+(\\d{1,2})\\s*(?:to|-|–|~)\\s*(?:${MON_RE}\\s+)?(\\d{1,2})(?:st|nd|rd|th)?`,'gi'),(_,d1,d2)=>{
    const a=+d1,b=+d2;if(b>=a)rangeDays=Math.min(30,b-a+1);
    return ' ';
  });
  // 2. Strip standalone calendar dates (e.g. "4 月 15 日", "5月1号", "Apr 15", "15 Apr", "2026-04-15")
  stripped=stripped
    .replace(/\b\d{4}[-\/.]\d{1,2}[-\/.]\d{1,2}\b/g,' ')
    .replace(/\d{1,2}\s*月\s*\d{1,2}\s*[日号]/g,' ')
    .replace(/\d{1,2}\s*月\s*\d{1,2}(?!\s*(?:天|晚|人|位|名))/g,' ')
    .replace(new RegExp(`${MON_RE}\\s+\\d{1,2}(?:st|nd|rd|th)?`,'gi'),' ')
    .replace(new RegExp(`\\b\\d{1,2}(?:st|nd|rd|th)?\\s+${MON_RE}\\b`,'gi'),' ');

  // 3. Collect explicit numeric day counts from the date-free text (supports "前 3 天...后 4 天" -> 7 days, bizDaysHint=3)
  const dayMatches=[...stripped.matchAll(/(\d{1,2})\s*(?:days?|天|日)/gi)].map(m=>Math.max(1,Math.min(30,+m[1])));
  if(dayMatches.length===1){
    return {days:dayMatches[0],bizDaysHint:0};
  }
  if(dayMatches.length>=2){
    const restSum=dayMatches.slice(1).reduce((a,b)=>a+b,0);
    if(dayMatches[0]===restSum){
      return {days:Math.min(30,dayMatches[0]),bizDaysHint:dayMatches[1]};
    }
    const sum=dayMatches.reduce((a,b)=>a+b,0);
    return {days:Math.min(30,sum),bizDaysHint:dayMatches[0]};
  }
  // 4. Nights (e.g. "3 nights")
  const mN=stripped.match(/(\d{1,2})\s*(?:nights?|晚)/i);
  if(mN)return {days:Math.max(2,Math.min(30,+mN[1]+1)),bizDaysHint:0};
  // 5. Chinese numeral days (三/四/五/六/七/八/九/十 天)
  const cnMap={'一':1,'二':2,'两':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9,'十':10};
  const cnMatches=[...stripped.matchAll(/([一二两三四五六七八九十])\s*(?:天|日)/g)].map(m=>cnMap[m[1]]).filter(Boolean);
  if(cnMatches.length===1)return {days:cnMatches[0],bizDaysHint:0};
  if(cnMatches.length>=2){
    const restSum=cnMatches.slice(1).reduce((a,b)=>a+b,0);
    if(cnMatches[0]===restSum)return {days:cnMatches[0],bizDaysHint:cnMatches[1]};
    return {days:Math.min(30,cnMatches.reduce((a,b)=>a+b,0)),bizDaysHint:cnMatches[0]};
  }
  // 6. Calendar date range span fallback (e.g. "4月15日至21日" with no separate day count)
  if(rangeDays!==null)return {days:rangeDays,bizDaysHint:0};
  if(/\bweekend\b|周末/i.test(low))return {days:2,bizDaysHint:0};
  if(/\ba week\b|\bone week\b|一周|一个星期|一星期/i.test(low))return {days:7,bizDaysHint:0};
  return {days:null,bizDaysHint:0};
}
const extractDays=raw=>extractDaysInfo(raw).days;

function extractPax(raw){
  if(!raw)return null;
  const low=raw.toLowerCase();
  const m1=raw.match(/(\d{1,3})\s*(?:people|persons?|travellers?|travelers?|guests?|adults?|pax|clients?|个人|个大人|人|位|名)/i);
  if(m1)return Math.max(1,Math.min(200,+m1[1]));
  const mUs=raw.match(/\b(\d{1,3})\s+of\s+us\b/i);
  if(mUs)return Math.max(1,Math.min(200,+mUs[1]));
  const mFor=raw.match(/\bfor\s+(\d{1,3})\b(?!\s*(?:days?|nights?|weeks?|hours?|months?|years?))/i);
  if(mFor)return Math.max(1,Math.min(200,+mFor[1]));
  const mGrp=raw.match(/\b(?:family|party|group)\s+of\s+(\d{1,3})\b/i);
  if(mGrp)return Math.max(1,Math.min(200,+mGrp[1]));
  const cnPax={'一':1,'二':2,'两':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9,'十':10};
  const mCn=raw.match(/([一二两三四五六七八九十])\s*(?:个人|位|人|口)/);
  if(mCn&&cnPax[mCn[1]])return cnPax[mCn[1]];
  if(/一家三口/.test(raw))return 3;
  if(/一家四口/.test(raw))return 4;
  if(/一家五口/.test(raw))return 5;
  if(/\b(?:just me|solo|by myself|for one)\b|一个人|独自|单人/i.test(low))return 1;
  if(/\b(?:for two|two of us|couple|with my (?:wife|husband|partner))\b|两个人|两人|情侣|夫妻|带太太|带老公/i.test(low))return 2;
  return null;
}

function detectCantonOverlap(raw){
  return /(?:4\s*月\s*(?:1[4-9]|2\d)|5\s*月\s*[1-5]|10\s*月\s*(?:1[4-9]|2\d)|apr(?:il)?\s*(?:1[4-9]|2\d)|oct(?:ober)?\s*(?:1[4-9]|2\d))/i.test(raw||'');
}

function classify(raw,attachments=[]){
  const text=(raw||'').trim();
  const low=text.toLowerCase();
  const readyAtts=(attachments||[]).filter(a=>a.status==='ready'||a.status==='link-ok').map(a=>a.name);
  const hasAtt=readyAtts.length>0;

  // Detect China cities in order of appearance
  const found=[];
  for(const c of CITIES){
    const m=text.match(c.re);
    if(m)found.push({city:c,pos:m.index});
  }
  found.sort((a,b)=>a.pos-b.pos);
  const cities=found.map(x=>x.city);
  const cityKeys=cities.map(c=>c.key);

  const {days,bizDaysHint}=extractDaysInfo(text);
  const pax=extractPax(text);
  const isBigGroup=pax!==null&&pax>=7;

  const hasExpo=/canton fair|trade fair|exhibition|pazhou|expo|广交会|展馆|展会|看展|参展|琶洲/i.test(low);
  const hasBiz=/factory|supplier audit|business trip|client meeting|clients|interpreter|商务|出差|看厂|验厂|拜访客户|客户考察|口译|翻译|会议/i.test(low);
  const hasLeisureWord=/leisure|slow|villages?|culture|cultural|sightseeing|food|tea|panda|scenic|family|vacation|holiday|旅游|游玩|慢游|文化|美食|古村|亲子|观光|度假|茶山|陶瓷|风景/i.test(low);
  const hasLeisureCity=cities.some(c=>LEISURE_CITY_KEYS.has(c.key));
  const hasLeisure=hasLeisureWord||(hasLeisureCity&&(hasExpo||hasBiz)&&cities.length>=2);
  const isAgency=/travel agency|tour operator|同业|组团社|旅行社/i.test(low);

  // Two-axis purpose classification (NEVER misclassify leisure big groups as business!)
  let purpose='leisure';
  if((hasExpo||hasBiz)&&hasLeisure)purpose='bleisure';
  else if(hasExpo)purpose='expo';
  else if(hasBiz)purpose='business';
  else if(cityKeys.includes('guangzhou')&&detectCantonOverlap(text)&&!hasLeisureWord)purpose='grayexpo';

  const base={raw:text,cityKeys,days,bizDaysHint,pax,purpose,isBigGroup,isAgency,attachments:readyAtts};

  // 1. Security & Geography Guardrails (highest priority — ZERO Recent pollution)
  if(INJECT_RE.test(text))return {...base,stage:'inject',cities};
  if(NON_CHINA_RE.test(text)&&cities.length===0)return {...base,stage:'noncn',cities};
  if(TIBET_RE.test(text))return {...base,stage:'tibet',cities};

  // 1.5 Pure single-item service intent (pickup / car / interpreter / guide only — do NOT trap in city+days empty guide!)
  const hasSingleSvc=/\b(pickup|pick-up|airport transfer|transfer|private car|driver|interpreter|translator|guide only)\b|接机|送机|接站|包车|专车|口译|翻译|导游/i.test(low);
  const onlySingle=/\b(only need|just need|no itinerary|don’t need a full|without itinerary)\b|只要|只需|只需要|仅需|不用排|不需要排|不排路线|单订/i.test(low);
  if(hasSingleSvc&&onlySingle&&!hasLeisureWord){
    return {...base,stage:'single_item',cities};
  }

  // 2. Gray-zone Expo overlap check (Guangzhou during Canton Fair without explicit purpose)
  if(purpose==='grayexpo')return {...base,stage:'grayexpo',cities};

  // 3. Pure Expo with Canton Fair named (even without explicit city or days, official Phase 1 is 4 days)
  if(hasExpo&&cities.length===0){
    const gz=CITIES.find(c=>c.key==='guangzhou');
    return {...base,stage:'full',cities:[gz],cityKeys:['guangzhou'],days:days||4,purpose:hasLeisure?'bleisure':'expo',fromCalendar:!days};
  }

  // 3.5 Over 14 days cap -> Guide to custom quote instead of auto-building >14 days
  if(days!==null&&days>14){
    return {...base,stage:'over14',multi:cities.length>=2,cities};
  }

  // 3.6 Incomplete attachment check (e.g. flight confirmation only with no destination city in text/filename)
  const attNames=readyAtts.join(' ').toLowerCase();
  const attLooksComplete=/itinerary|plan|brief|route|行程|方案|考察|团单/i.test(attNames);
  const attFlightOnly=hasAtt&&/flight|ticket|boarding|pvg|pek|sha|can|hgh|机票|航班/i.test(attNames)&&!attLooksComplete;
  if(hasAtt&&cities.length===0&&!attLooksComplete){
    const inferredDays=days||(attFlightOnly?5:null);
    return {...base,stage:inferredDays!==null?'daysonly':'vague',days:inferredDays,cities:[],fromIncompleteAtt:true};
  }

  // 4. Node 1: Missing destination (split into 0/2 vague vs 1/2 days-only so days are NEVER forgotten!)
  if(cities.length===0&&!hasAtt){
    if(days!==null)return {...base,stage:'daysonly',cities:[]};
    return {...base,stage:'vague',cities:[]};
  }

  // 5. Node 2: Destination(s) known, BUT missing days/duration -> 1/2 condition guide
  if(cities.length>=1&&days===null&&!attLooksComplete){
    return {...base,stage:'overview',multi:cities.length>=2,cities,fromIncompleteAtt:hasAtt};
  }

  // 6. Stage 2: Both destination + days (1–14) satisfied -> Auto-generate Full Daily Plan directly!
  return {...base,stage:'full',multi:cities.length>=2,cities,days:days||(hasAtt?4:3)};
}

function getCityByKey(k){return CITIES.find(c=>c.key===k)||CITIES[0]}

function saveIntake(intent){
  if(!intent)return;
  const slim={...intent,cities:undefined,cityKeys:(intent.cityKeys||(intent.cities||[]).map(c=>c.key))};
  try{sessionStorage.setItem('dvgo-intake',JSON.stringify(slim))}catch(_){}
}
function loadIntake(){
  try{
    const raw=sessionStorage.getItem('dvgo-intake');
    if(!raw)return null;
    const obj=JSON.parse(raw);
    if(obj&&Array.isArray(obj.cityKeys))obj.cities=obj.cityKeys.map(getCityByKey);
    return obj;
  }catch(_){return null}
}

function buildTripRecord(intent){
  const isZh=(window.DVLang&&DVLang.zh)||/[\u4e00-\u9fff]/.test(intent.raw||'');
  const cities=(intent.cities&&intent.cities.length)?intent.cities:((intent.cityKeys&&intent.cityKeys.length)?intent.cityKeys.map(getCityByKey):[getCityByKey('wuyuan')]);
  const primary=cities[0];
  const days=Math.max(1,Math.min(30,intent.days||4));
  const pax=intent.pax==null?null:Math.max(1,Math.min(200,intent.pax)); // NEVER fabricate pax!
  const isBigGroup=pax!==null&&pax>=7;
  const purpose=intent.purpose||'leisure';
  const cityNamesZh=cities.map(c=>c.zh).join('、');
  const cityNamesEn=cities.map(c=>c.en).join(' & ');
  const destLabel=isZh?cityNamesZh:cityNamesEn;

  let title;
  if(purpose==='expo')title=isZh?`${primary.zh}广交会 ${days} 日商务行程`:`${days} days · Canton Fair (${primary.en})`;
  else if(purpose==='bleisure')title=isZh?`${cityNamesZh} ${days} 日商旅行程`:`${days} days · ${cityNamesEn} (Business + Leisure)`;
  else if(isBigGroup)title=isZh?`${cityNamesZh} ${days} 日团队文化行程（${pax}人）`:`${days} days · ${cityNamesEn} group tour (${pax} pax)`;
  else title=isZh?`${cityNamesZh} ${days} 日行程`:`${days} days in ${cityNamesEn}`;

  const renderDaysCount=Math.min(days,7);
  const bizDays=purpose==='expo'?renderDaysCount:(purpose==='bleisure'?Math.max(1,Math.min(renderDaysCount-1,intent.bizDaysHint||Math.floor(renderDaysCount/2))):0);
  const mustVisits=Array.isArray(intent.mustVisits)?intent.mustVisits:[];

  // Assign each rendered day to a city (respecting custom cityNights from Skeleton OR bleisure biz/leisure split)
  const dayCityList=[];
  if(Array.isArray(intent.cityNights)&&intent.cityNights.length===cities.length){
    cities.forEach((c,i)=>{
      const n=Math.max(1,intent.cityNights[i]);
      for(let k=0;k<n&&dayCityList.length<renderDaysCount;k++)dayCityList.push(c);
    });
    while(dayCityList.length<renderDaysCount)dayCityList.push(cities[cities.length-1]);
  }else if(purpose==='bleisure'&&cities.length>=2){
    const leisureCities=cities.slice(1);
    const leisDays=Math.max(1,renderDaysCount-bizDays);
    for(let d=1;d<=renderDaysCount;d++){
      if(d<=bizDays)dayCityList.push(cities[0]);
      else{
        const li=Math.min(leisureCities.length-1,Math.floor(((d-bizDays-1)*leisureCities.length)/leisDays));
        dayCityList.push(leisureCities[li]);
      }
    }
  }else{
    for(let d=1;d<=renderDaysCount;d++){
      const ci=cities.length===1?0:Math.min(cities.length-1,Math.floor(((d-1)*cities.length)/renderDaysCount));
      dayCityList.push(cities[ci]);
    }
  }

  const daysData=[];
  const seenHl=new Set();
  for(let d=1;d<=renderDaysCount;d++){
    const city=dayCityList[d-1];
    const prevCity=d>1?dayCityList[d-2]:null;
    const isCitySwitch=!!(prevCity&&prevCity.key!==city.key);
    const isBiz=d<=bizDays;
    const hls=city.highlights||[];
    // Put user's saved "+ Must-visit" highlights first for this city
    const orderedHls=[...hls].sort((a,b)=>{
      const am=mustVisits.includes(a.zh)||mustVisits.includes(a.en)?0:1;
      const bm=mustVisits.includes(b.zh)||mustVisits.includes(b.en)?0:1;
      return am-bm;
    });
    const pickUnused=()=>{
      const u=orderedHls.find(h=>!seenHl.has(city.key+':'+h.en));
      if(u){seenHl.add(city.key+':'+u.en);return u}
      return orderedHls[(d-1)%orderedHls.length];
    };
    const stops=[];
    if(isCitySwitch){
      stops.push({
        id:`rail${d}`,kind:'move',ic:'train',time:'09:00',
        title:isZh?`城际高铁 · ${prevCity.zh} → ${city.zh}`:`High-speed rail · ${prevCity.en} to ${city.en}`,
        sub:isZh?'二等座直达车次 · 含接送站衔接':'Direct high-speed rail · station transfers aligned',
        price:45,img:''
      });
    }
    if(isBiz){
      stops.push({
        id:`b${d}a`,kind:'move',ic:'car',time:'09:00',
        title:isZh?(purpose==='expo'?`${city.zh}琶洲展馆参展 / 客户会面`:`${city.zh}企业与工厂考察`):(purpose==='expo'?`Canton Fair Pazhou Complex · Hall A–C`:`${city.en} supplier & factory visits`),
        sub:isZh?'7 座商务专车接送 · 双语口译随行（商务日不推荐观光导游）':'Private 7-seat MPV & bilingual interpreter (no sightseeing guide on workdays)',
        price:120,img:'',tag:isZh?'商务日':'Business day'
      });
      if(d===1){
        stops.push({
          id:`b${d}h`,kind:'hotel',ic:'bed',time:'14:00',
          title:isZh?`入住 · ${city.zh}展馆周边静音商务酒店`:`Check in · ${city.en} Quiet Business Hotel`,
          sub:isZh?'距会场 10–15 分钟 · 含双早 · 免费取消':'10–15 min to venue · breakfast included · free cancellation',
          price:158,nights:Math.max(1,bizDays),img:'pool-room-forest.jpg'
        });
      }else{
        stops.push({
          id:`b${d}b`,kind:'place',ic:'fork',time:'18:30',
          title:isZh?`${city.zh}安静私房商务晚宴`:`${city.en} quiet client dinner`,
          sub:isZh?'提前预留包间 · 方便与客户复盘洽谈':'Quiet private table suited for client hosting',
          price:48,img:'pool-street-dusk.jpg'
        });
      }
    }else{
      const h1=pickUnused();
      if(h1){
        const isMust=mustVisits.includes(h1.zh)||mustVisits.includes(h1.en);
        stops.push({
          id:`l${d}a`,kind:'place',ic:'pin',time:isCitySwitch?'13:30':'09:30',
          title:isZh?h1.zh:h1.en,sub:isZh?h1.descZh:h1.descEn,price:h1.price,img:h1.img,
          tag:isMust?(isZh?'已选必去':'Must-visit'):''
        });
      }
      if(d===1||isCitySwitch){
        const stayNights=dayCityList.filter(c=>c.key===city.key).length-(d===renderDaysCount?0:1);
        stops.push({
          id:`l${d}h`,kind:'hotel',ic:'bed',time:'14:30',
          title:isZh?`入住 · ${city.zh}精选庭院酒店`:`Check in · ${city.en} Boutique Courtyard Stay`,
          sub:isZh?'同城连住免换房 · 含早餐 · 免费取消':'Single-stay base · zero repacking · breakfast included',
          price:118,nights:Math.max(1,stayNights),img:'pool-pond-house.jpg'
        });
      }else{
        const h2=pickUnused();
        if(h2&&h2!==h1){
          const isMust2=mustVisits.includes(h2.zh)||mustVisits.includes(h2.en);
          stops.push({
            id:`l${d}b`,kind:'place',ic:'pin',time:'14:30',
            title:isZh?h2.zh:h2.en,sub:isZh?h2.descZh:h2.descEn,price:h2.price,img:h2.img,
            tag:isMust2?(isZh?'已选必去':'Must-visit'):''
          });
        }
      }
    }
    daysData.push({
      dayNum:d,
      cityKey:city.key,
      cityName:isZh?city.zh:city.en,
      isBiz,
      title:isZh?`第 ${d} 天 · ${city.zh}${isBiz?'商务安排':d===1?'抵达与初探':d===days?'慢游与返程':'精选亮点'}`:`Day ${d} · ${city.en}${isBiz?' business schedule':d===1?' arrival':d===days?' slow morning & departure':' highlights'}`,
      stops
    });
  }

  const unitStay=purpose==='expo'?158:118;
  const budgetLo=(pax===null||isBigGroup)?null:Math.round((unitStay*Math.ceil(pax/2)*Math.max(1,days-1))+55*days*pax);
  const budgetHi=budgetLo?Math.round(budgetLo*1.24):null;

  const lead=isZh
    ?(intent.attachments&&intent.attachments.length
      ?`已结合你的文字需求与 ${intent.attachments.length} 份附件（${intent.attachments.slice(0,2).join('、')}）起草 ${destLabel} ${days} 日方案。`
      :(purpose==='expo'?`已按展会商旅规则编排：琶洲周边安静酒店、7 座商务专车与双语口译，商务日绝不强塞观光导游。`
        :purpose==='bleisure'?`已按「前 ${bizDays} 天商务日 + 后 ${days-bizDays} 天休闲日」分天打标编排，工作日高效不打扰、休闲段轻松从容。`
        :isBigGroup?`已识别为 ${pax} 人休闲文化大团（非商务出差），保持完整人文节奏并自动切换大团定制询价模式。`
        :primary.leadZh))
    :(intent.attachments&&intent.attachments.length
      ?`Drafted from your brief and ${intent.attachments.length} attachment${intent.attachments.length>1?'s':''} (${intent.attachments.slice(0,2).join(', ')}).`
      :(purpose==='expo'?`Focused trade-fair plan: hotel near Pazhou, private MPV and bilingual interpreter — no daytime sightseeing guides.`
        :purpose==='bleisure'?`Split cleanly into ${bizDays} business day${bizDays>1?'s':''} and ${days-bizDays} relaxed leisure day${days-bizDays>1?'s':''}.`
        :isBigGroup?`Classified as a ${pax}-guest leisure cultural group (not business) — switched to group quote mode with coach-capable suppliers.`
        :primary.leadEn));

  const facts=isZh
    ?`${days} 天 · ${cities.length} 城${pax?` · ${pax} 人`:' · 待补人数'}${purpose==='expo'?' · 纯商务看展':purpose==='bleisure'?' · 商旅混合按天打标':isBigGroup?' · 大团定制询价':''}`
    :`${days} days · ${cities.length} ${cities.length>1?'cities':'city'}${pax?` · ${pax} ${pax>1?'travellers':'traveller'}`:' · travellers TBD'}${purpose==='expo'?' · Trade fair':purpose==='bleisure'?' · Business + Leisure':isBigGroup?' · Group quote':''}`;

  return {
    name:title,dest:destLabel,cityKeys:cities.map(c=>c.key),start:DV.relISO(21),days,pax,
    purpose,isBigGroup,isAgency:!!intent.isAgency,bizDays,mustVisits,
    unitStay,img:primary.img,imgs:primary.imgs,lead,facts,budgetLo,budgetHi,
    prompt:intent.raw||'',attachments:intent.attachments||[],daysData
  };
}

function calcBudgetForPax(days,pax,unitStay=118){
  if(pax==null||pax>=7)return {budgetLo:null,budgetHi:null};
  const lo=Math.round((unitStay*Math.ceil(pax/2)*Math.max(1,days-1))+55*days*pax);
  return {budgetLo:lo,budgetHi:Math.round(lo*1.24)};
}

window.DVIntent={CITIES,classify,buildTripRecord,getCityByKey,extractDays,extractDaysInfo,extractPax,extractBudget,isTravelQa,answerTravelQa,saveIntake,loadIntake,calcBudgetForPax};
})();
