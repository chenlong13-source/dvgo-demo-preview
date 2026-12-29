/* DVGO v4.0 真实 Web Mercator 交互地图引擎（实时瓦片 + 零报错 2× 矢量地形底图 + 真实经纬度打点 + 缩放平移 + 地点卡 + 全屏地图） */
(function () {
  const esc = (s) => (window.DV && DV.ui && DV.ui.esc)
    ? DV.ui.esc(s)
    : String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ic = (name, cls = 'ic') => {
    const id = String(name || 'pin').replace(/^i-/, '');
    if (id === 'maximize' && typeof document !== 'undefined' && !document.getElementById('i-maximize')) {
      const defs = document.querySelector('svg defs');
      if (defs) defs.insertAdjacentHTML('beforeend', '<symbol id="i-maximize" viewBox="0 0 24 24" fill="none"><path d="M21 9V3H15" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 15V21H9" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/><path d="M21 3L13.5 10.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.5 13.5L3 21" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></symbol>');
    }
    return `<svg class="${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  };

  /* ───────── 球面墨卡托投影工具 ───────── */
  const TILE = 256;
  function latLngToWorld(lat, lng, z) {
    const scale = TILE * Math.pow(2, z);
    const x = ((lng + 180) / 360) * scale;
    const rad = Math.max(-85, Math.min(85, lat)) * (Math.PI / 180);
    const sin = Math.sin(rad);
    const y = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale;
    return { x, y };
  }
  function worldToLatLng(wx, wy, z) {
    const scale = TILE * Math.pow(2, z);
    const lng = (wx / scale) * 360 - 180;
    const n = Math.PI - (2 * Math.PI * wy) / scale;
    const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
    return { lat, lng };
  }

  /* ───────── 真实地理矢量底图数据（皖南·赣东北：黄山 / 宏村 / 婺源 / 景德镇真实经纬度） ───────── */
  const GEO_PARKS = [
    // 黄山风景区山脉
    [[30.18, 118.08], [30.16, 118.24], [30.06, 118.28], [30.01, 118.14], [30.07, 118.02]],
    // 黟县/宏村西递绿谷
    [[30.06, 117.82], [30.04, 117.98], [29.91, 117.95], [29.88, 117.81]],
    // 婺源北坡/石城清华森林带
    [[29.60, 117.64], [29.58, 117.92], [29.44, 117.98], [29.42, 117.68]],
    // 篁岭/江湾山岭
    [[29.42, 118.04], [29.40, 118.24], [29.26, 118.22], [29.28, 118.02]],
    // 瑶里古镇森林带
    [[29.56, 117.44], [29.54, 117.62], [29.40, 117.58], [29.42, 117.40]],
  ];

  const GEO_RIVERS = [
    // 新安江上游（休宁—黄山—屯溪）
    [[29.92, 118.04], [29.82, 118.18], [29.74, 118.30], [29.68, 118.46]],
    // 星江 / 乐安江（婺源—江湾—景德镇南）
    [[29.46, 118.14], [29.34, 118.02], [29.25, 117.86], [29.18, 117.64], [29.12, 117.36]],
    // 昌江（瑶里—浮梁—景德镇）
    [[29.54, 117.50], [29.42, 117.36], [29.30, 117.21], [29.16, 117.14]],
  ];

  const GEO_HIGHWAYS = [
    // G56 杭瑞高速（黄山—婺源—景德镇）
    { code: 'G56', pts: [[29.82, 118.42], [29.74, 118.28], [29.55, 118.10], [29.28, 117.89], [29.24, 117.58], [29.32, 117.24], [29.34, 116.96]] },
    // G35 济广高速（景德镇南北向）
    { code: 'G35', pts: [[29.64, 117.30], [29.38, 117.26], [29.22, 117.18], [28.98, 117.12]] },
    // S42 黄祁高速（宏村—休宁—黄山）
    { code: 'S42', pts: [[29.96, 117.82], [29.94, 117.98], [29.86, 118.14], [29.76, 118.28]] },
  ];

  const GEO_ROADS = [
    // 宏村—西递—呈坎—黄山北
    [[30.0029, 117.9857], [29.9038, 117.9896], [29.84, 118.12], [29.9182, 118.2825], [29.8054, 118.2738]],
    // 宏村—石城—婺源县城
    [[30.0029, 117.9857], [29.76, 117.88], [29.5037, 117.7795], [29.36, 117.84], [29.2484, 117.8614]],
    // 婺源县城—篁岭—江岭
    [[29.2484, 117.8614], [29.30, 118.00], [29.3321, 118.1264], [29.365, 118.155]],
    // 婺源—瑶里—景德镇
    [[29.2484, 117.8614], [29.38, 117.64], [29.46, 117.50], [29.3189, 117.2471]],
    // 景德镇市内主干
    [[29.3189, 117.2471], [29.2932, 117.2063], [29.2889, 117.2408]],
  ];

  const GEO_RAIL = [
    // 杭昌高铁（黄山北—黟县东—婺源—景德镇北）
    [[29.88, 118.42], [29.8054, 118.2738], [29.91, 118.02], [29.56, 117.95], [29.2392, 117.8781], [29.28, 117.54], [29.3189, 117.2471], [29.24, 116.96]],
  ];

  const GEO_PLACES = [
    { lat: 29.73, lng: 118.33, zh: '黄山市', en: 'Huangshan', minZ: 8, major: true },
    { lat: 29.29, lng: 117.18, zh: '景德镇市', en: 'Jingdezhen', minZ: 8, major: true },
    { lat: 29.25, lng: 117.86, zh: '婺源县', en: 'Wuyuan', minZ: 8, major: true },
    { lat: 29.93, lng: 117.94, zh: '黟县', en: 'Yi County', minZ: 9.2 },
    { lat: 29.79, lng: 118.18, zh: '休宁', en: 'Xiuning', minZ: 9.6 },
    { lat: 29.39, lng: 117.27, zh: '浮梁', en: 'Fuliang', minZ: 9.6 },
    { lat: 29.37, lng: 118.05, zh: '江湾镇', en: 'Jiangwan', minZ: 10.4 },
    { lat: 29.47, lng: 117.51, zh: '瑶里古镇', en: 'Yaoli', minZ: 9.8 },
    { lat: 29.26, lng: 117.84, zh: '紫阳镇', en: 'Ziyang', minZ: 11.2 },
    { lat: 29.285, lng: 117.252, zh: '陶溪川片区', en: 'Taoxichuan', minZ: 11.5 },
    { lat: 29.79, lng: 118.30, zh: '新安江', en: 'Xin’an River', minZ: 9.6, water: true },
    { lat: 29.20, lng: 117.58, zh: '乐安江', en: 'Le’an River', minZ: 9.8, water: true },
    { lat: 29.37, lng: 117.32, zh: '昌江', en: 'Changjiang', minZ: 10.2, water: true },
  ];

  /* ───────── 异步在线真实地图瓦片缓存（零 API Key、零水印、CORS* · 离线/受限网静默回退矢量底图） ───────── */
  const TILE_CACHE = new Map();
  let tilesBlocked = false;
  let pendingTiles = 0;
  function syncPending() {
    if (typeof window !== 'undefined') window.__DVMapPendingTiles = pendingTiles;
  }
  syncPending();
  function getCachedTile(z, x, y, isEn) {
    const max = Math.pow(2, z);
    const wx = ((x % max) + max) % max;
    if (y < 0 || y >= max) return null;
    const hit = TILE_CACHE.get(`${isEn ? 'en' : 'zh'}/${z}/${wx}/${y}`);
    return hit && hit.ok ? hit.img : null;
  }
  function requestTile(z, x, y, isEn, onReady) {
    if (tilesBlocked) return null;
    const max = Math.pow(2, z);
    const wx = ((x % max) + max) % max;
    if (y < 0 || y >= max) return null;
    const mode = isEn ? 'en' : 'zh';
    const key = `${mode}/${z}/${wx}/${y}`;
    const hit = TILE_CACHE.get(key);
    if (hit) return hit.ok ? hit.img : null;
    const entry = { img: null, ok: false };
    TILE_CACHE.set(key, entry);
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
    pendingTiles++;
    syncPending();
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      pendingTiles = Math.max(0, pendingTiles - 1);
      syncPending();
      if (img.naturalWidth > 0) {
        entry.img = img;
        entry.ok = true;
        onReady();
      }
    };
    img.onerror = () => {
      pendingTiles = Math.max(0, pendingTiles - 1);
      syncPending();
      entry.ok = false;
      const fails = [...TILE_CACHE.values()].filter((v) => v.img === null && !v.ok).length;
      if (fails >= 8) tilesBlocked = true;
    };
    if (isEn) {
      img.src = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/${z}/${y}/${wx}`;
    } else {
      const sub = ((wx + y) % 4) + 1;
      img.src = `https://webrd0${sub}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=2&style=8&x=${wx}&y=${y}&z=${z}`;
    }
    return null;
  }

  /* ───────── 挂载交互地图实例 ───────── */
  function mount(container, cfg) {
    if (!container) return null;
    const lang = cfg.lang || ((window.DVLang && DVLang.lang) || 'zh');
    const isEn = /^en/i.test(lang);
    const points = (cfg.points || []).map((p, idx) => ({ ...p, _idx: idx }));
    const routes = cfg.routes || [];
    const filters = cfg.filters || [];
    const showFullscreen = cfg.showFullscreen !== false;
    const enableWheelZoom = !!cfg.enableWheelZoom;
    const minZoom = cfg.minZoom || 7.0;
    const maxZoom = cfg.maxZoom || 15.2;

    const cam = {
      lat: cfg.center ? cfg.center[0] : 29.54,
      lng: cfg.center ? cfg.center[1] : 117.78,
      zoom: cfg.zoom || 9.4,
    };
    let activeFilter = cfg.initialFilter || 'all';
    let activeId = cfg.activeId || null;
    let calloutId = cfg.initialCalloutId || null;
    let animId = 0;
    let destroyed = false;

    container.innerHTML = `
      <div class="dv-map">
        <canvas class="dv-map-canvas" aria-label="${esc(cfg.ariaLabel || (isEn ? 'Interactive route map' : '交互式路线地图'))}"></canvas>
        <div class="dv-map-pins"></div>
        <div class="dv-map-top">
          ${filters.length ? `<div class="dv-map-bar" role="tablist" aria-label="${isEn ? 'Map filter' : '地图筛选'}">
            ${filters.map((f) => `<button type="button" class="dv-map-fbtn${f.id === activeFilter ? ' is-on' : ''}" role="tab" aria-selected="${f.id === activeFilter}" data-mf="${esc(f.id)}">${esc(f.label)}</button>`).join('')}
          </div>` : '<span></span>'}
          ${showFullscreen ? `<div class="dv-map-ctrl-wrap dv-map-ctrl-wrap--round">
            <button type="button" class="dv-map-cbtn" data-mact="fs" aria-label="${isEn ? 'Expand map' : '全屏查看地图'}">${ic('maximize', 'ic ic-16')}</button>
          </div>` : ''}
        </div>
        <div class="dv-map-scale num" aria-hidden="true">
          <span class="dv-map-scale-bar"></span>
          <span class="dv-map-scale-txt">20 km</span>
        </div>
        <div class="dv-map-br">
          <div class="dv-map-ctrl-wrap">
            <button type="button" class="dv-map-cbtn" data-mact="zin" aria-label="${isEn ? 'Zoom in' : '放大地图'}">${ic('plus', 'ic ic-16')}</button>
            <button type="button" class="dv-map-cbtn" data-mact="zout" aria-label="${isEn ? 'Zoom out' : '缩小地图'}">${ic('minus', 'ic ic-16')}</button>
            <button type="button" class="dv-map-cbtn" data-mact="fit" aria-label="${isEn ? 'Fit full route' : '回到全程视角'}">${ic('pin', 'ic ic-16')}</button>
          </div>
        </div>
        <div class="dv-map-callout" hidden></div>
      </div>`;

    const root = container.querySelector('.dv-map');
    const canvas = container.querySelector('.dv-map-canvas');
    const pinsLayer = container.querySelector('.dv-map-pins');
    const scaleBar = container.querySelector('.dv-map-scale-bar');
    const scaleTxt = container.querySelector('.dv-map-scale-txt');
    const scaleWrap = container.querySelector('.dv-map-scale');
    const callout = container.querySelector('.dv-map-callout');
    const ctx = canvas.getContext('2d');

    function getSize() {
      const r = root.getBoundingClientRect();
      return { w: Math.max(240, Math.round(r.width)), h: Math.max(180, Math.round(r.height)) };
    }

    function project(lat, lng) {
      const { w, h } = getSize();
      const cW = latLngToWorld(cam.lat, cam.lng, cam.zoom);
      const pW = latLngToWorld(lat, lng, cam.zoom);
      return { x: w / 2 + (pW.x - cW.x), y: h / 2 + (pW.y - cW.y) };
    }

    function visiblePoints() {
      if (activeFilter === 'all') return points;
      return points.filter((p) => !p.group || p.group === activeFilter || (Array.isArray(p.groups) && p.groups.includes(activeFilter)));
    }

    function fitPoints(list, immediate = false) {
      const pts = (list && list.length) ? list : points;
      if (!pts.length) return;
      if (pts.length === 1) {
        flyTo(pts[0].lat, pts[0].lng, Math.min(maxZoom - 1, cfg.singleZoom || 12.2), immediate ? 0 : 320);
        return;
      }
      const lats = pts.map((p) => p.lat);
      const lngs = pts.map((p) => p.lng);
      const minLat = Math.min(...lats), maxLat = Math.max(...lats);
      const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
      const cLat = (minLat + maxLat) / 2;
      const cLng = (minLng + maxLng) / 2;
      const { w, h } = getSize();
      // 给顶部筛选条、右侧缩放键、左下比例尺与水滴打点留足安全边距
      const padL = Math.max(86, Math.round(w * 0.18));
      const padR = Math.max(88, Math.round(w * 0.20));
      const padT = Math.max(84, Math.round(h * 0.34));
      const padB = Math.max(40, Math.round(h * 0.16));
      const availW = Math.max(80, w - padL - padR);
      const availH = Math.max(60, h - padT - padB);
      let bestZ = minZoom;
      for (let z = maxZoom; z >= minZoom; z -= 0.12) {
        const a = latLngToWorld(maxLat, minLng, z);
        const b = latLngToWorld(minLat, maxLng, z);
        if (Math.abs(b.x - a.x) <= availW && Math.abs(b.y - a.y) <= availH) {
          bestZ = z;
          break;
        }
      }
      bestZ = Math.max(minZoom, Math.min(cfg.maxFitZoom || 12.6, bestZ));
      // 略微向北偏移视角，补偿顶部筛选条高度，让所有城市打点稳稳落入中央视觉区
      const cW = latLngToWorld(cLat, cLng, bestZ);
      const adj = worldToLatLng(cW.x + (padR - padL) * 0.22, cW.y - (padT - padB) * 0.42, bestZ);
      flyTo(adj.lat, adj.lng, bestZ, immediate ? 0 : 340);
    }

    function flyTo(targetLat, targetLng, targetZoom, ms = 320) {
      if (animId) cancelAnimationFrame(animId);
      const z1 = Math.max(minZoom, Math.min(maxZoom, targetZoom));
      if (!ms || matchMedia('(prefers-reduced-motion: reduce)').matches) {
        cam.lat = targetLat; cam.lng = targetLng; cam.zoom = z1;
        render();
        return;
      }
      const sLat = cam.lat, sLng = cam.lng, sZ = cam.zoom;
      const t0 = performance.now();
      const step = (now) => {
        if (destroyed) return;
        const t = Math.min(1, (now - t0) / ms);
        const e = 1 - Math.pow(1 - t, 3);
        cam.lat = sLat + (targetLat - sLat) * e;
        cam.lng = sLng + (targetLng - sLng) * e;
        cam.zoom = sZ + (z1 - sZ) * e;
        render();
        if (t < 1) animId = requestAnimationFrame(step);
      };
      animId = requestAnimationFrame(step);
    }

    function updateScale() {
      const mpp = (156543.03392 * Math.cos((cam.lat * Math.PI) / 180)) / Math.pow(2, cam.zoom);
      const steps = [100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000];
      let chosen = 10000;
      for (const m of steps) {
        const px = m / mpp;
        if (px >= 40 && px <= 96) { chosen = m; break; }
      }
      const px = Math.max(36, Math.min(104, Math.round(chosen / mpp)));
      scaleBar.style.width = `${px}px`;
      scaleTxt.textContent = chosen >= 1000 ? `${chosen / 1000} km` : `${chosen} m`;
    }

    function drawPoly(coords, fill, stroke, width) {
      if (!coords.length) return;
      ctx.beginPath();
      coords.forEach(([la, ln], i) => {
        const p = project(la, ln);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); }
    }

    function drawVectorBasemap(w, h) {
      // 柔和自然地形底色（Apple Maps / Carto Voyager 清透浅米绿纸感，零冷硬方格纸）
      ctx.fillStyle = '#F2F5F1';
      ctx.fillRect(0, 0, w, h);

      // 局部微弱等高缓坡质感（任意城市缩放皆自然不空荡）
      ctx.save();
      ctx.fillStyle = '#EAEFE8';
      ctx.beginPath();
      ctx.ellipse(w * 0.22, h * 0.26, w * 0.34, h * 0.24, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(w * 0.82, h * 0.74, w * 0.36, h * 0.25, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 山体与国家公园森林绿地
      GEO_PARKS.forEach((poly) => drawPoly(poly, '#DCECE0', null, 0));

      // 水系（新安江 / 乐安江 / 昌江）
      const riverW = Math.max(2.5, Math.min(9, (cam.zoom - 7.5) * 1.6));
      GEO_RIVERS.forEach((line) => drawPoly(line, null, '#CBE1EE', riverW));

      // 省道与景区连接公路（白路 + 浅灰路缘）
      GEO_ROADS.forEach((line) => {
        drawPoly(line, null, '#DCE0DB', Math.max(2.5, (cam.zoom - 7) * 0.9));
        drawPoly(line, null, '#FFFFFF', Math.max(1.4, (cam.zoom - 7) * 0.55));
      });

      // 高速公路（暖黄高速色 + 描边 + 高速编号盾标）
      GEO_HIGHWAYS.forEach((hw) => {
        drawPoly(hw.pts, null, '#DFC48F', Math.max(3.6, (cam.zoom - 7) * 1.1));
        drawPoly(hw.pts, null, '#F9E6B8', Math.max(2.2, (cam.zoom - 7) * 0.72));
        const mid = hw.pts[Math.floor(hw.pts.length / 2)];
        const mp = project(mid[0], mid[1]);
        if (mp.x > 40 && mp.x < w - 40 && mp.y > 40 && mp.y < h - 40) {
          ctx.save();
          ctx.fillStyle = '#3B8A65';
          const bw = 28, bh = 15, rx = 4;
          const bx = mp.x - bw / 2, by = mp.y - bh / 2;
          ctx.beginPath();
          ctx.roundRect(bx, by, bw, bh, rx);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '600 9px Figtree,-apple-system,sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(hw.code, mp.x, mp.y + 0.5);
          ctx.restore();
        }
      });

      // 杭昌高铁轨道线（细灰白交替铁轨样式）
      GEO_RAIL.forEach((line) => {
        ctx.save();
        drawPoly(line, null, '#BDC7C2', 2.4);
        ctx.setLineDash([5, 5]);
        drawPoly(line, null, '#FFFFFF', 1.2);
        ctx.restore();
      });

      // 多级地名与水系注记（白描边高可读）
      GEO_PLACES.forEach((pl) => {
        if (cam.zoom < pl.minZ) return;
        const p = project(pl.lat, pl.lng);
        if (p.x < 18 || p.x > w - 18 || p.y < 18 || p.y > h - 18) return;
        ctx.save();
        ctx.font = pl.major
          ? '600 12px Figtree,-apple-system,"PingFang SC",sans-serif'
          : '400 11px Figtree,-apple-system,"PingFang SC",sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(248,250,248,0.92)';
        const lbl = isEn ? pl.en : pl.zh;
        ctx.strokeText(lbl, p.x, p.y);
        ctx.fillStyle = pl.water ? '#5A89A8' : (pl.major ? '#545B56' : '#737B75');
        ctx.fillText(lbl, p.x, p.y);
        ctx.restore();
      });
    }

    function drawLiveTiles(w, h) {
      if (cfg.enableTiles === false || tilesBlocked) return;
      const tz = Math.max(7, Math.min(15, Math.round(cam.zoom)));
      const scale = Math.pow(2, cam.zoom - tz);
      const tilePx = TILE * scale;
      const cW = latLngToWorld(cam.lat, cam.lng, tz);
      const halfW = (w / 2) / scale;
      const halfH = (h / 2) / scale;
      const x0 = Math.floor((cW.x - halfW) / TILE);
      const x1 = Math.floor((cW.x + halfW) / TILE);
      const y0 = Math.floor((cW.y - halfH) / TILE);
      const y1 = Math.floor((cW.y + halfH) / TILE);
      let drawn = 0;
      for (let tx = x0; tx <= x1; tx++) {
        for (let ty = y0; ty <= y1; ty++) {
          const dx = Math.floor(w / 2 + (tx * TILE - cW.x) * scale);
          const dy = Math.floor(h / 2 + (ty * TILE - cW.y) * scale);
          const dw = Math.ceil(tilePx) + 1;
          const img = requestTile(tz, tx, ty, isEn, () => { if (!destroyed) render(); });
          if (img) {
            ctx.drawImage(img, dx, dy, dw, dw);
            drawn++;
          } else {
            // 无缝缩放过渡：当前层级瓦片加载中时，自动用已缓存的上级父瓦片裁切补全，避免拼接断层
            for (let d = 1; d <= 3 && tz - d >= 6; d++) {
              const pImg = getCachedTile(tz - d, tx >> d, ty >> d, isEn);
              if (pImg) {
                const factor = 1 << d;
                const sw = pImg.naturalWidth / factor;
                const sh = pImg.naturalHeight / factor;
                const sx = (tx - ((tx >> d) << d)) * sw;
                const sy = (ty - ((ty >> d) << d)) * sh;
                ctx.drawImage(pImg, sx, sy, sw, sh, dx, dy, dw, dw);
                drawn++;
                break;
              }
            }
          }
        }
      }
      // 柔和降噪轻纱，让绿色路线与纯白水滴打点在真实底图上保持清晰主次
      if (drawn > 0) {
        ctx.fillStyle = isEn ? 'rgba(255,255,255,0.22)' : 'rgba(247,250,248,0.14)';
        ctx.fillRect(0, 0, w, h);
      }
    }

    function drawRoutes() {
      const legLabels = [];
      routes.forEach((rt) => {
        if (activeFilter !== 'all' && rt.group && rt.group !== activeFilter) return;
        const pts = (rt.coords || []).map(([la, ln]) => project(la, ln));
        if (pts.length < 2) return;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        // 白色护边让路线在任意真底图上都清晰锐利
        ctx.beginPath();
        pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = rt.style === 'rail' ? 5.5 : 6;
        ctx.stroke();

        ctx.beginPath();
        pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        if (rt.style === 'rail') {
          ctx.setLineDash([7, 5]);
          ctx.strokeStyle = '#1A6847';
          ctx.lineWidth = 2.6;
        } else if (rt.style === 'soft') {
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = '#73827B';
          ctx.lineWidth = 2.2;
        } else {
          ctx.strokeStyle = '#44B885';
          ctx.lineWidth = 3.2;
        }
        ctx.stroke();
        ctx.restore();

        if (rt.label) {
          const mid = pts[Math.floor(pts.length / 2)];
          const prev = pts[Math.max(0, Math.floor(pts.length / 2) - 1)];
          const mx = pts.length === 2 ? (pts[0].x + pts[1].x) / 2 : (mid.x + prev.x) / 2;
          const my = pts.length === 2 ? (pts[0].y + pts[1].y) / 2 : (mid.y + prev.y) / 2;
          legLabels.push({ x: mx, y: my - 16, text: rt.label, icon: rt.style === 'rail' ? 'train' : 'car' });
        }
      });
      return legLabels;
    }

    function renderCallout() {
      const p = points.find((x) => x.id === calloutId);
      if (!p) {
        callout.hidden = true;
        scaleWrap.hidden = false;
        return;
      }
      callout.hidden = false;
      scaleWrap.hidden = true;
      callout.classList.toggle('is-noimg', !p.img);
      callout.innerHTML = `
        ${p.img ? `<div class="dv-map-callout-ph"><img src="${esc(p.img)}" alt="${esc(p.title)}"></div>` : ''}
        <div class="dv-map-callout-body">
          ${p.eyebrow ? `<span class="dv-map-callout-eyebrow">${esc(p.eyebrow)}</span>` : ''}
          <strong>${esc(p.title)}</strong>
          ${p.sub ? `<span>${esc(p.sub)}</span>` : ''}
          ${p.actionLabel ? `<button type="button" class="dv-map-callout-act" data-mact="go">${esc(p.actionLabel)}</button>` : ''}
        </div>
        <button type="button" class="dv-map-callout-x" data-mact="close-tip" aria-label="${isEn ? 'Close' : '关闭'}">${ic('x', 'ic ic-14')}</button>`;

      const goBtn = callout.querySelector('[data-mact="go"]');
      if (goBtn) {
        goBtn.onclick = () => {
          if (typeof cfg.onAction === 'function') cfg.onAction(p);
        };
      }
      const cx = callout.querySelector('[data-mact="close-tip"]');
      if (cx) {
        cx.onclick = () => { calloutId = null; renderCallout(); };
      }
    }

    function renderPins(legLabels, w, h) {
      const list = visiblePoints();
      const showSubLabels = activeFilter !== 'all' || cam.zoom >= (cfg.detailZoom || 10.6);
      let html = '';

      if (activeFilter === 'all' || cam.zoom >= 9.2) {
        legLabels.forEach((ll) => {
          if (ll.x < 36 || ll.x > w - 36 || ll.y < 48 || ll.y > h - 36) return;
          html += `<span class="dv-map-leglbl" style="left:${Math.round(ll.x)}px;top:${Math.round(ll.y)}px">${ic(ll.icon, 'ic')}${esc(ll.text)}</span>`;
        });
      }

      list.forEach((p) => {
        const pos = project(p.lat, p.lng);
        if (pos.x < -80 || pos.x > w + 80 || pos.y < -40 || pos.y > h + 60) return;
        const isOn = p.id === activeId;
        // 远景概览自动隐藏次级途经圆点，避免挤压城市主胶囊；放大、筛选单城或全屏时渐进展开
        if (p.kind === 'poi' && !showSubLabels && !isOn && cam.zoom < 8.6) return;
        const isDot = (p.kind === 'poi' || p.kind === 'station') && !showSubLabels && !isOn;
        const cls = [
          'dv-map-pin',
          p.kind === 'city' ? 'is-city' : '',
          p.kind === 'poi' ? 'is-poi' : '',
          p.kind === 'station' ? 'is-station' : '',
          isDot ? 'is-dot' : '',
          isOn ? 'is-active' : '',
        ].filter(Boolean).join(' ');
        const badge = p.num != null
          ? `<span class="dv-map-pin-badge num">${esc(p.num)}</span>`
          : `<span class="dv-map-pin-badge">${ic(p.icon || 'pin', 'ic')}</span>`;
        html += `<div class="${cls}" role="button" tabindex="0" data-mpin-id="${esc(p.id)}" aria-label="${esc(p.title)}" style="left:${Math.round(pos.x)}px;top:${Math.round(pos.y)}px">${badge}<span class="dv-map-pin-lbl">${esc(p.shortLabel || p.title)}${p.priceTag ? `<span class="dv-map-pin-sub num"> · ${esc(p.priceTag)}</span>` : ''}</span></div>`;
      });

      pinsLayer.innerHTML = html;
      pinsLayer.querySelectorAll('[data-mpin-id]').forEach((el) => {
        const activate = (e) => {
          e.stopPropagation();
          const id = el.dataset.mpinId;
          const pt = points.find((x) => x.id === id);
          if (!pt) return;
          activeId = id;
          calloutId = id;
          const targetZ = pt.kind === 'poi' ? Math.max(cam.zoom, 11.4) : cam.zoom;
          flyTo(pt.lat, pt.lng, targetZ, 280);
          renderCallout();
          if (typeof cfg.onSelect === 'function') cfg.onSelect(pt);
        };
        el.onclick = activate;
        el.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(e); } };
      });
    }

    function render() {
      if (destroyed) return;
      const { w, h } = getSize();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawVectorBasemap(w, h);
      drawLiveTiles(w, h);
      const legLabels = drawRoutes();
      renderPins(legLabels, w, h);
      updateScale();
    }

    /* ───────── 拖拽平移 / 双击放大 / 滚轮缩放 ───────── */
    let dragging = false, moved = false, startX = 0, startY = 0, startWorld = null;
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (animId) cancelAnimationFrame(animId);
      dragging = true; moved = false;
      startX = e.clientX; startY = e.clientY;
      startWorld = latLngToWorld(cam.lat, cam.lng, cam.zoom);
      root.classList.add('is-dragging');
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!dragging || !startWorld) return;
      const dx = e.clientX - startX, dy = e.clientY - startY;
      if (Math.hypot(dx, dy) > 4) moved = true;
      const next = worldToLatLng(startWorld.x - dx, startWorld.y - dy, cam.zoom);
      cam.lat = Math.max(-80, Math.min(80, next.lat));
      cam.lng = next.lng;
      render();
    });
    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      root.classList.remove('is-dragging');
      if (!moved && calloutId) { calloutId = null; renderCallout(); }
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('dblclick', () => flyTo(cam.lat, cam.lng, Math.min(maxZoom, cam.zoom + 1), 240));
    canvas.addEventListener('wheel', (e) => {
      if (!enableWheelZoom && !e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const dz = e.deltaY < 0 ? 0.65 : -0.65;
      cam.zoom = Math.max(minZoom, Math.min(maxZoom, cam.zoom + dz));
      render();
    }, { passive: false });

    /* ───────── 筛选与工具栏交互 ───────── */
    root.querySelectorAll('[data-mf]').forEach((b) => {
      b.onclick = () => {
        activeFilter = b.dataset.mf;
        root.querySelectorAll('[data-mf]').forEach((x) => {
          const on = x.dataset.mf === activeFilter;
          x.classList.toggle('is-on', on);
          x.setAttribute('aria-selected', String(on));
        });
        calloutId = null;
        renderCallout();
        const vp = visiblePoints();
        fitPoints(vp);
        if (typeof cfg.onFilter === 'function') cfg.onFilter(activeFilter);
      };
    });

    const actBtn = (name) => root.querySelector(`[data-mact="${name}"]`);
    if (actBtn('zin')) actBtn('zin').onclick = () => flyTo(cam.lat, cam.lng, Math.min(maxZoom, cam.zoom + 0.9), 220);
    if (actBtn('zout')) actBtn('zout').onclick = () => flyTo(cam.lat, cam.lng, Math.max(minZoom, cam.zoom - 0.9), 220);
    if (actBtn('fit')) actBtn('fit').onclick = () => { activeFilter = 'all'; root.querySelectorAll('[data-mf]').forEach((x) => { const on = x.dataset.mf === 'all'; x.classList.toggle('is-on', on); x.setAttribute('aria-selected', String(on)); }); calloutId = null; renderCallout(); fitPoints(points); };
    if (actBtn('fs')) actBtn('fs').onclick = () => openFullscreen({ ...cfg, activeId, initialFilter: activeFilter });

    const ro = new ResizeObserver(() => render());
    ro.observe(root);

    if (cfg.autoFit !== false && !cfg.center) fitPoints(visiblePoints(), true);
    else render();
    if (calloutId) renderCallout();

    return {
      setActiveId(id) {
        activeId = id;
        render();
      },
      selectPoint(id, opts = {}) {
        const pt = points.find((x) => x.id === id);
        if (!pt) return;
        activeId = id;
        if (opts.openCallout !== false) calloutId = id;
        flyTo(pt.lat, pt.lng, opts.zoom || Math.max(cam.zoom, pt.kind === 'poi' ? 11.2 : cam.zoom), opts.instant ? 0 : 300);
        renderCallout();
      },
      setFilter(fid) {
        const btn = root.querySelector(`[data-mf="${fid}"]`);
        if (btn) btn.click();
      },
      fitAll() { fitPoints(points); },
      destroy() {
        destroyed = true;
        if (animId) cancelAnimationFrame(animId);
        ro.disconnect();
      },
    };
  }

  /* ───────── 全屏地图弹窗（复用官方 DV.openLayer modal + 左侧同步地点清单） ───────── */
  function openFullscreen(cfg) {
    if (!window.DV || !DV.openLayer) return;
    const lang = cfg.lang || ((window.DVLang && DVLang.lang) || 'zh');
    const isEn = /^en/i.test(lang);
    const pts = cfg.points || [];
    let fsInst = null;
    const el = DV.openLayer({
      kind: 'modal',
      cls: 'dv-map-fs-wrap',
      label: cfg.title || (isEn ? 'Route map' : '路线地图'),
      html: `
        ${DV.X || ''}
        <div class="dv-map-fs-head">
          <h2>${esc(cfg.title || (isEn ? 'Route map' : '路线地图'))}</h2>
          <span>${esc(cfg.subtitle || (isEn ? 'Drag to pan · click any pin to view stop details' : '拖动平移地图 · 点击任意打点查看站点详情'))}</span>
        </div>
        <div class="dv-map-fs-grid">
          <div class="dv-map-fs-list">
            ${pts.map((p) => `
              <button type="button" class="dv-map-fs-item${p.id === cfg.activeId ? ' is-on' : ''}" data-fs-id="${esc(p.id)}">
                <span class="dv-map-fs-num num">${p.num != null ? esc(p.num) : ic(p.icon || 'pin', 'ic')}</span>
                <span class="dv-map-fs-copy">
                  <strong>${esc(p.title)}</strong>
                  <span>${esc([p.eyebrow, p.sub].filter(Boolean).join(' · '))}</span>
                </span>
              </button>`).join('')}
          </div>
          <div class="dv-map-fs-stage" id="dv-map-fs-stage"></div>
        </div>`,
    });

    const stage = el.querySelector('#dv-map-fs-stage');
    const syncList = (id) => {
      el.querySelectorAll('[data-fs-id]').forEach((b) => b.classList.toggle('is-on', b.dataset.fsId === id));
      const cur = el.querySelector(`[data-fs-id="${id}"]`);
      if (cur) cur.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    fsInst = mount(stage, {
      ...cfg,
      showFullscreen: false,
      enableWheelZoom: true,
      detailZoom: 10.2,
      onSelect(pt) {
        syncList(pt.id);
        if (typeof cfg.onSelect === 'function') cfg.onSelect(pt);
      },
      onAction(pt) {
        DV.closeLayer();
        if (typeof cfg.onAction === 'function') cfg.onAction(pt);
      },
    });
    el.querySelectorAll('[data-fs-id]').forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.fsId;
        syncList(id);
        if (fsInst) fsInst.selectPoint(id, { zoom: 11.4, openCallout: true });
      };
    });
  }

  /* ───────── 预设数据构造器：6日徽州景德镇整程地图 & 婺源行程日历地图 ───────── */
  function huizhouRouteConfig(opts = {}) {
    const prefix = opts.imgPrefix || '';
    const isEn = /^en/i.test(opts.lang || ((window.DVLang && DVLang.lang) || 'zh'));
    return {
      lang: opts.lang,
      title: isEn ? 'Huizhou & Jingdezhen 6-day route map' : '徽州古村与景德镇 6 日路线地图',
      subtitle: isEn ? 'Huangshan → Hongcun (2N) → Wuyuan (2N) → Jingdezhen (1N)' : '黄山接站 → 宏村 2 晚 → 婺源 2 晚 → 景德镇 1 晚 · 3 城 0 回头路',
      enableTiles: opts.enableTiles,
      detailZoom: 10.6,
      filters: [
        { id: 'all', label: isEn ? 'All 6 days' : '全程 6 天' },
        { id: 'c1', label: isEn ? 'Hongcun' : '宏村' },
        { id: 'c2', label: isEn ? 'Wuyuan' : '婺源' },
        { id: 'c3', label: isEn ? 'Jingdezhen' : '景德镇' },
      ],
      routes: [
        { style: 'soft', group: 'c1', coords: [[29.8054, 118.2738], [29.88, 118.14], [30.0029, 117.9857]] },
        { style: 'car', label: isEn ? 'Car 1.5h' : '专车 1.5h', coords: [[30.0029, 117.9857], [29.74, 117.92], [29.5037, 117.7795], [29.2484, 117.8614]] },
        { style: 'soft', group: 'c2', coords: [[29.2484, 117.8614], [29.3321, 118.1264]] },
        { style: 'rail', label: isEn ? 'HSR 35m' : '高铁 35m', coords: [[29.2392, 117.8781], [29.28, 117.56], [29.2932, 117.2063]] },
      ],
      points: [
        { id: 'st-hs', kind: 'station', group: 'c1', icon: 'car', lat: 29.8054, lng: 118.2738, title: isEn ? 'Huangshan North Station' : '黄山北站接站', shortLabel: isEn ? 'Huangshan' : '黄山接站', eyebrow: isEn ? 'Day 1 · Pickup' : 'Day 1 · 专车接站', sub: isEn ? 'Name sign pickup · 1h to Hongcun' : '出口举英文名牌 · 约 1 小时直达宏村', actionLabel: isEn ? 'Jump to Day 1' : '定位到 Day 1', chapter: 1, day: 1 },
        { id: 'c1-hc', kind: 'city', group: 'c1', num: 1, lat: 30.0029, lng: 117.9857, title: isEn ? 'Hongcun · 2 nights' : '宏村 · 连住 2 晚', shortLabel: isEn ? 'Hongcun · 2N' : '宏村 · 2晚', eyebrow: 'Day 1–2 · 徽州古村', sub: isEn ? 'Moon Pond stay · Guided walk' : '宏村月沼四星精品酒店 · 含中西双早', img: `${prefix}img/pool-hongcun-buildings.jpg`, actionLabel: isEn ? 'View Chapter 1' : '定位到宏村章节', chapter: 1, day: 1 },
        { id: 'poi-ck', kind: 'poi', group: 'c1', icon: 'gate', lat: 29.9182, lng: 118.2825, title: isEn ? 'Chengkan Ancient Village' : '呈坎八卦古村', shortLabel: isEn ? 'Chengkan' : '呈坎古村', eyebrow: 'Day 2 · 景点', sub: isEn ? 'Ming & Qing architecture · 3h' : '英语导游深度讲解 · 约 3 小时', img: `${prefix}img/pool-stone-bridge.jpg`, actionLabel: isEn ? 'Jump to Day 2' : '定位到 Day 2', chapter: 1, day: 2 },
        { id: 'poi-xd', kind: 'poi', group: 'c1', icon: 'tea', lat: 29.9038, lng: 117.9896, title: isEn ? 'Xidi Archways & Teahouse' : '西递牌坊与老茶馆', shortLabel: isEn ? 'Xidi' : '西递古村', eyebrow: 'Day 2 · 漫步', sub: isEn ? 'Carved stone archways & local tea' : '石雕牌坊与毛峰茶歇', img: `${prefix}img/pool-tea-houses.jpg`, actionLabel: isEn ? 'Jump to Day 2' : '定位到 Day 2', chapter: 1, day: 2 },
        { id: 'c2-wy', kind: 'city', group: 'c2', num: 2, lat: 29.2484, lng: 117.8614, title: isEn ? 'Wuyuan · 2 nights' : '婺源 · 连住 2 晚', shortLabel: isEn ? 'Wuyuan · 2N' : '婺源 · 2晚', eyebrow: 'Day 3–4 · 篁岭与茶山', sub: isEn ? 'Lakeside Courtyard Hotel · Breakfast' : '婺源湖畔庭院酒店 · 连住不换房', img: `${prefix}img/pool-pond-house.jpg`, actionLabel: isEn ? 'View Chapter 2' : '定位到婺源章节', chapter: 2, day: 3 },
        { id: 'poi-hl', kind: 'poi', group: 'c2', icon: 'terrace', lat: 29.3321, lng: 118.1264, title: isEn ? 'Huangling Cliff Village' : '篁岭晒秋古村', shortLabel: isEn ? 'Huangling' : '篁岭古村', eyebrow: 'Day 3 · 含缆车', sub: isEn ? 'Return cable car & passport entry' : '含往返缆车 · 护照原件实名入园', img: `${prefix}img/huangling.jpg`, actionLabel: isEn ? 'Jump to Day 3' : '定位到 Day 3', chapter: 2, day: 3 },
        { id: 'poi-sc', kind: 'poi', group: 'c2', icon: 'walk', lat: 29.5037, lng: 117.7795, title: isEn ? 'Shicheng Morning Mist' : '石城古枫林廊桥', shortLabel: isEn ? 'Shicheng' : '石城晨雾', eyebrow: 'Day 4 · 晨步', sub: isEn ? 'Easy morning walk & tea making' : '清晨错峰入村 · 手作制茶体验', img: `${prefix}img/pool-village-reflect2.jpg`, actionLabel: isEn ? 'Jump to Day 4' : '定位到 Day 4', chapter: 2, day: 4 },
        { id: 'c3-jdz', kind: 'city', group: 'c3', num: 3, lat: 29.2932, lng: 117.2063, title: isEn ? 'Jingdezhen · 1 night' : '景德镇 · 1 晚', shortLabel: isEn ? 'Jingdezhen · 1N' : '景德镇 · 1晚', eyebrow: 'Day 5–6 · 千年瓷都', sub: isEn ? 'Imperial Kiln Museum & pottery class' : '御窑博物馆 · 拉坯手作与陶溪川', img: `${prefix}img/pool-tea-bowls.jpg`, actionLabel: isEn ? 'View Chapter 3' : '定位到景德镇章节', chapter: 3, day: 5 },
        { id: 'poi-txc', kind: 'poi', group: 'c3', icon: 'bed', lat: 29.2889, lng: 117.2408, title: isEn ? 'Taoxichuan Art Avenue' : '陶溪川文创街区', shortLabel: isEn ? 'Taoxichuan' : '陶溪川', eyebrow: 'Day 6 · 街区与住宿', sub: isEn ? 'Independent studios & boutique stay' : '四星精品酒店 · 独立陶瓷市集', img: `${prefix}img/pool-brick-roofs.jpg`, actionLabel: isEn ? 'Jump to Day 6' : '定位到 Day 6', chapter: 3, day: 6 },
        { id: 'st-jdz', kind: 'station', group: 'c3', icon: 'train', lat: 29.3189, lng: 117.2471, title: isEn ? 'Jingdezhen North Station' : '景德镇北站送站', shortLabel: isEn ? 'Drop-off' : '景德镇送站', eyebrow: isEn ? 'Day 6 · Drop-off' : 'Day 6 · 专车送站', sub: isEn ? 'Private car to HSR station or airport' : '按返程高铁/航班定制发车时间', actionLabel: isEn ? 'Jump to Day 6' : '定位到 Day 6', chapter: 3, day: 6 },
      ],
      onSelect: opts.onSelect,
      onAction: opts.onAction,
      onFilter: opts.onFilter,
    };
  }

  /* 婺源 3 日行程工作台地图（供 trip.html #map-view 替换旧灰块示意图） */
  const WUYUAN_COORDS = {
    trainOut: [29.2340, 117.8840, 'train', 'img/pool-village-reflect2.jpg'],
    pickup: [29.2392, 117.8781, 'car', 'img/pool-village-reflect2.jpg'],
    stayIn: [29.2475, 117.8580, 'bed', 'img/pool-pond-house.jpg'],
    street: [29.2595, 117.8415, 'walk', 'img/pool-doorway-tree.jpg'],
    river: [29.2640, 117.8760, 'fork', 'img/hero.jpg'],
    cook: [29.2640, 117.8760, 'fork', 'img/pool-tea-set.jpg'],
    walk: [29.3540, 118.1480, 'terrace', 'img/terraces.jpg'],
    huangling: [29.3321, 118.1264, 'ticket', 'img/huangling.jpg'],
    lunch: [29.3358, 118.1220, 'fork', 'img/pool-tea-houses.jpg'],
    terraces: [29.3650, 118.1550, 'terrace', 'img/pool-terrace-gold.jpg'],
    dinner: [29.2510, 117.8610, 'fork', 'img/hero.jpg'],
    pick: [29.3480, 118.0820, 'tea', 'img/pool-tea-path.jpg'],
    market: [29.2560, 117.8520, 'walk', 'img/pool-brick-roofs.jpg'],
    tea: [29.2630, 117.8360, 'tea', 'img/tea.jpg'],
    tea2: [29.2690, 117.8280, 'tea', 'img/pool-tea-pour.jpg'],
    stayOut: [29.2475, 117.8580, 'bed', 'img/pool-pond-house.jpg'],
    trainBack: [29.2340, 117.8840, 'train', 'img/pool-village-reflect2.jpg'],
  };

  function tripDayConfig(opts = {}) {
    const isEn = /^en/i.test(opts.lang || ((window.DVLang && DVLang.lang) || 'zh'));
    const dayPanels = [...document.querySelectorAll('#daypanels-stack .daypanel')].filter((p) => !p.hidden);
    const allPts = [];
    const routes = [];
    const filters = [{ id: 'all', label: isEn ? 'All days' : '全部天数' }];
    dayPanels.forEach((panel) => {
      const dNum = Number(panel.dataset.panel || 1);
      const gid = `d${dNum}`;
      filters.push({ id: gid, label: `Day ${dNum}` });
      const stops = [...panel.querySelectorAll('.stop[data-id]')];
      const dayCoords = [];
      stops.forEach((el, idx) => {
        const sid = el.dataset.id;
        const hit = WUYUAN_COORDS[sid];
        const lat = hit ? hit[0] : (29.248 + dNum * 0.022 + idx * 0.008);
        const lng = hit ? hit[1] : (117.855 + dNum * 0.032 + idx * 0.012);
        const icon = hit ? hit[2] : (el.classList.contains('stop--hotel') ? 'bed' : (el.classList.contains('stop--move') ? 'car' : 'pin'));
        const imgEl = el.querySelector('.ph img');
        const img = imgEl ? imgEl.getAttribute('src') : (hit ? hit[3] : '');
        const title = (el.querySelector('h4')?.textContent || `Stop ${idx + 1}`).trim();
        const timeTxt = (el.querySelector('.time-t')?.textContent || '').trim();
        const sub = (el.querySelector('.dc-place-sub, .sub, .dc-hotel-room')?.textContent || '').trim();
        dayCoords.push([lat, lng]);
        allPts.push({
          id: `${gid}-${sid}-${idx}`,
          stopId: sid,
          day: dNum,
          group: gid,
          num: idx + 1,
          kind: 'city',
          icon,
          lat,
          lng,
          title,
          shortLabel: title.length > 10 ? title.slice(0, 9) + '…' : title,
          eyebrow: `Day ${dNum}${timeTxt ? ` · ${timeTxt}` : ''}`,
          sub: sub || (isEn ? 'In your itinerary' : '已排入当日行程'),
          img,
          actionLabel: isEn ? 'Locate in itinerary' : '定位到行程节点',
        });
      });
      if (dayCoords.length > 1) {
        routes.push({ group: gid, style: dNum === 2 ? 'car' : 'soft', coords: dayCoords });
      }
    });

    return {
      lang: opts.lang,
      title: isEn ? 'Itinerary map' : '每日行程地图',
      subtitle: isEn ? 'Real stop locations · click any pin to locate in your plan' : '真实地理打点 · 点击打点定位对应日程卡片',
      initialFilter: opts.initialFilter || 'all',
      filters,
      points: allPts,
      routes,
      onSelect: opts.onSelect,
      onAction: opts.onAction,
    };
  }

  window.DVMap = {
    mount,
    openFullscreen,
    huizhouRouteConfig,
    tripDayConfig,
  };
})();
