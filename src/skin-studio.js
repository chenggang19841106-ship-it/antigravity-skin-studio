(() => {
  if (window.__AG_SKIN_STUDIO_MOUNTED__) return;
  window.__AG_SKIN_STUDIO_MOUNTED__ = true;

  const BRIDGE = window.__AG_SKIN_STUDIO_BRIDGE__ || null;
  const STYLE_ID = 'ag-skin-studio-core-style';
  const THEME_STYLE_ID = 'ag-skin-studio-theme-style';
  const BTN_ID = 'ag-skin-studio-btn';
  const POP_ID = 'ag-skin-studio-popover';
  const BACKDROP_ID = 'ag-skin-studio-backdrop';

  const DOLL_COLORS = ['#2563EB', '#059669', '#D97706', '#7C3AED', '#DC2626', '#0891B2', '#DB2777', '#4F46E5'];

  const WALLPAPER_THEMES = {
    'wp-snow-gold': { file: 'snow-gold', name: '日照金山', desc: '雪山暮色金光 · 高级沉浸', dark: true, accent: '#F59E0B', defaultOpacity: 64 },
    'wp-aurora-coast': { file: 'aurora-coast', name: '极光海岸', desc: '深邃星空极光 · 冷静护眼', dark: true, accent: '#34D399', defaultOpacity: 62 },
    'wp-mist-forest': { file: 'mist-forest', name: '晨雾竹海', desc: '清晨绿意森林 · 久看舒目', dark: false, accent: '#0F766E', defaultOpacity: 70 },
    'wp-meadow-healing': { file: 'meadow-healing', name: '治愈草地', desc: '手绘晴空草地 · 轻松明快', dark: false, accent: '#16A34A', defaultOpacity: 72 },
    'wp-coastal-gt': { file: 'coastal-gt', name: '暮色海岸赛道', desc: '英伦墨绿海岸 · 经典暗调', dark: true, accent: '#EAB308', defaultOpacity: 64 },
    'wp-ink-landscape': { file: 'ink-landscape', name: '水墨国风', desc: '宣纸云山青松 · 东方留白', dark: false, accent: '#334155', defaultOpacity: 64 },
    'wp-cyber-neon': { file: 'cyber-neon', name: '赛博科幻', desc: '未来霓虹都市 · 炫酷暗黑', dark: true, accent: '#38BDF8', defaultOpacity: 64 },
    'wp-custom': { file: 'custom', name: '自定义壁纸', desc: '本地上传的专属图片皮肤', dark: false, accent: '#2563EB', defaultOpacity: 68 }
  };

  const CLASSIC_THEMES = {
    'default': { name: '官方原版', desc: '恢复原生默认外观', preview: ['#FAFAFA', '#FFFFFF', '#2F75C3'], dark: false, vars: null },
    'warm-paper': {
      name: '暖纸护眼', desc: '温润奶油米白 · 久看护眼', preview: ['#EFECE6', '#FAF8F3', '#C26D1F'], dark: false,
      vars: { '--background': '#FAF8F3', '--shell': '#EFECE6', '--sidebar': '#EFECE6', '--card': '#FFFFFF', '--foreground': '#1F1D1A', '--primary': '#C26D1F' }
    },
    'mist-blue': {
      name: '雾蓝卡片', desc: '清爽雾蓝灰 · 层次分明', preview: ['#E8EFF7', '#F6F9FD', '#2563EB'], dark: false,
      vars: { '--background': '#F6F9FD', '--shell': '#E8EFF7', '--sidebar': '#E8EFF7', '--card': '#FFFFFF', '--foreground': '#0F172A', '--primary': '#2563EB' }
    },
    'sage-garden': {
      name: '浅雾青竹', desc: '低饱和护眼浅青绿', preview: ['#E8F0EB', '#F5FAF7', '#0F766E'], dark: false,
      vars: { '--background': '#F5FAF7', '--shell': '#E8F0EB', '--sidebar': '#E8F0EB', '--card': '#FFFFFF', '--foreground': '#12261F', '--primary': '#0F766E' }
    },
    'midnight-aurora': {
      name: '深空极光', desc: '午夜蓝灰 · 彩色球体更出彩', preview: ['#0F131C', '#161C29', '#60A5FA'], dark: true,
      vars: { '--background': '#161C29', '--shell': '#0F131C', '--sidebar': '#0F131C', '--card': '#1C2436', '--foreground': '#E9EFFA', '--primary': '#60A5FA' }
    }
  };

  let state = { theme: 'wp-snow-gold', wpBlur: 2, wpOpacity: 66, wpTextMode: 'auto' };
  const wpDataCache = new Map();
  let wpThumbsCache = null;
  const wasWorkingIds = new Set();
  const completedUnreadIds = new Set();

  async function apiPost(route, payload = {}) {
    if (!BRIDGE?.url) return null;
    try {
      const res = await fetch(`${BRIDGE.url}${route}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Skin-Studio-Token': BRIDGE.token },
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch {
      return null;
    }
  }

  function pickOrbColor(seed) {
    let h = 0;
    const s = String(seed || '0');
    for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
    return DOLL_COLORS[Math.abs(h) % DOLL_COLORS.length];
  }

  function ensureSharedDefs() {
    if (document.getElementById('ag-ss-shared-defs') || !document.body) return;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.id = 'ag-ss-shared-defs';
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:fixed;width:0;height:0;overflow:hidden;pointer-events:none;';
    svg.innerHTML = `
      <defs>
        <clipPath id="ag-ss-sphere-clip" clipPathUnits="userSpaceOnUse"><circle cx="12" cy="12" r="10.2"/></clipPath>
        <radialGradient id="ag-ss-sphere-shade" cx="34%" cy="28%" r="70%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.46"/>
          <stop offset="42%" stop-color="#ffffff" stop-opacity="0.06"/>
          <stop offset="76%" stop-color="#000000" stop-opacity="0.10"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="0.34"/>
        </radialGradient>
      </defs>`;
    document.body.appendChild(svg);
  }

  function orbMarkup() {
    ensureSharedDefs();
    return `<svg class="ag-ss-orb-svg" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><g class="ag-ss-orb-head"><circle cx="12" cy="12" r="10.2" fill="currentColor"/><circle cx="12" cy="12" r="10.2" fill="url(#ag-ss-sphere-shade)"/><g clip-path="url(#ag-ss-sphere-clip)"><ellipse class="ag-ss-orb-sheen" cx="12" cy="12" rx="2.6" ry="9.4" fill="#ffffff" opacity="0"/><g class="ag-ss-orb-eyes"><ellipse class="ag-ss-orb-eye ag-ss-orb-eye-l" cx="8.7" cy="11.5" rx="1.65" ry="2.05" fill="#ffffff"/><ellipse class="ag-ss-orb-eye ag-ss-orb-eye-r" cx="15.3" cy="11.5" rx="1.65" ry="2.05" fill="#ffffff"/></g></g></g></svg>`;
  }

  function injectCoreStyles() {
    let st = document.getElementById(STYLE_ID);
    if (!st) {
      st = document.createElement('style');
      st.id = STYLE_ID;
      document.head.appendChild(st);
    }
    st.textContent = `
      .ag-ss-orig-hidden { display: none !important; }
      .ag-ss-orb-badge { display: inline-flex; align-items: center; justify-content: center; width: 16px; height: 16px; border-radius: 999px; flex-shrink: 0; }
      .ag-ss-orb-svg { display: block; overflow: visible; }
      .ag-ss-orb-head { transform-box: fill-box; transform-origin: center 65%; }
      .ag-ss-orb-eye { transform-box: fill-box; transform-origin: center center; }
      @keyframes agSsHalo { 0% { box-shadow: 0 0 0 0 currentColor; } 70% { box-shadow: 0 0 0 5px transparent; } 100% { box-shadow: 0 0 0 0 transparent; } }
      @keyframes agSsSway { 0%,100%{transform:translate(0,0) rotate(0deg) scale(1)} 25%{transform:translate(-1.8px,-1.2px) rotate(-26deg) scale(1.07)} 50%{transform:translate(0,.5px) rotate(0deg) scale(1)} 75%{transform:translate(1.8px,-1.2px) rotate(26deg) scale(1.07)} }
      @keyframes agSsLook { 0%,100%{transform:translate(0,0)} 25%{transform:translate(-2.8px,-.5px)} 75%{transform:translate(2.8px,-.5px)} }
      @keyframes agSsBlink { 0%,34%,52%,100%{transform:scaleY(1)} 40%,46%{transform:scaleY(.06)} 56%{transform:scaleY(1.12)} }
      @keyframes agSsHop { 0%,100%{transform:translateY(0) scale(1,1)} 14%{transform:translateY(1.2px) scale(1.08,.90)} 38%{transform:translateY(-6.2px) scale(.96,1.06)} 60%{transform:translateY(.8px) scale(1.06,.93)} 78%{transform:translateY(-3.4px) scale(.98,1.03)} }
      @keyframes agSsOrbitL { 0%{transform:translateX(0) scaleX(.94);opacity:1} 12%{transform:translateX(6.9px) scaleX(.92);opacity:1} 22%{transform:translateX(11px) scaleX(.46);opacity:.95} 30%,31%{transform:translateX(12.4px) scaleX(.05);opacity:0} 78%{transform:translateX(-6px) scaleX(.05);opacity:0} 82%{transform:translateX(-5.7px) scaleX(.24);opacity:.9} 91%{transform:translateX(-3.6px) scaleX(.68);opacity:1} 100%{transform:translateX(0) scaleX(.94);opacity:1} }
      @keyframes agSsOrbitR { 0%{transform:translateX(0) scaleX(.94);opacity:1} 11%{transform:translateX(4.4px) scaleX(.50);opacity:.95} 19%,20%{transform:translateX(5.9px) scaleX(.05);opacity:0} 67%{transform:translateX(-12.5px) scaleX(.05);opacity:0} 71%{transform:translateX(-12.2px) scaleX(.24);opacity:.9} 82%{transform:translateX(-9.2px) scaleX(.76);opacity:1} 92%{transform:translateX(-4.4px) scaleX(.99);opacity:1} 100%{transform:translateX(0) scaleX(.94);opacity:1} }
      @keyframes agSsSheen { 0%,24%{transform:translateX(-12px) scaleX(.4);opacity:0} 40%{transform:translateX(-5px) scaleX(.9);opacity:.22} 52%{transform:translateX(2px) scaleX(1.1);opacity:.28} 68%{transform:translateX(10px) scaleX(.5);opacity:.10} 76%,100%{transform:translateX(13px) scaleX(.3);opacity:0} }
      .ag-ss-working { animation: agSsHalo 1.35s ease-out infinite; }
      .ag-ss-working .ag-ss-orb-head { animation: agSsSway 1.05s ease-in-out infinite; }
      .ag-ss-working .ag-ss-orb-eyes { animation: agSsLook 1.05s ease-in-out infinite; }
      .ag-ss-working .ag-ss-orb-eye { animation: agSsBlink 1.4s ease-in-out infinite; }
      .ag-ss-done .ag-ss-orb-head { animation: agSsHop 1.05s ease-in-out infinite; }
      .ag-ss-attention { animation: agSsHalo 1.8s ease-out infinite; }
      .ag-ss-attention .ag-ss-orb-eye-l { animation: agSsOrbitL 1.8s linear infinite; }
      .ag-ss-attention .ag-ss-orb-eye-r { animation: agSsOrbitR 1.8s linear infinite; }
      .ag-ss-attention .ag-ss-orb-sheen { transform-box: fill-box; transform-origin: center center; animation: agSsSheen 1.8s linear infinite; }
      #${POP_ID} { position:fixed; z-index:2147483641; width:392px; max-height:78vh; display:flex; flex-direction:column; border-radius:16px; padding:13px; box-shadow:0 18px 46px rgba(0,0,0,.30), 0 0 0 1px rgba(128,128,128,.22); font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC",sans-serif; font-size:12px; backdrop-filter:blur(20px); -webkit-backdrop-filter:blur(20px); }
      #${POP_ID}[data-mode="light"] { background:rgba(255,255,255,.94); color:#1f2937; }
      #${POP_ID}[data-mode="dark"] { background:rgba(18,23,35,.94); color:#f3f4f6; }
      #${POP_ID} .ss-head { display:flex; align-items:center; justify-content:space-between; margin-bottom:8px; font-weight:600; font-size:13px; }
      #${POP_ID} .ss-close { border:none; background:transparent; color:inherit; opacity:.65; cursor:pointer; font-size:16px; padding:2px 6px; border-radius:6px; }
      #${POP_ID} .ss-tabs { display:flex; gap:6px; padding:3px; border-radius:10px; background:rgba(128,128,128,.12); margin-bottom:10px; }
      #${POP_ID} .ss-tab { flex:1; border:none; background:transparent; color:inherit; font-size:12px; font-weight:600; padding:6px; border-radius:7px; cursor:pointer; opacity:.72; }
      #${POP_ID} .ss-tab.active { opacity:1; background:rgba(128,128,128,.22); }
      #${POP_ID} .ss-body { overflow-y:auto; }
      #${POP_ID} .ss-grid { display:grid; grid-template-columns:repeat(2,1fr); gap:6px; }
      #${POP_ID} .ss-card { border:1.5px solid rgba(128,128,128,.20); border-radius:10px; overflow:hidden; padding:0; background:rgba(128,128,128,.08); color:inherit; text-align:left; cursor:pointer; }
      #${POP_ID} .ss-card.active { border-color:var(--primary,#2563EB); box-shadow:0 0 0 2px rgba(37,99,235,.28); }
      #${POP_ID} .ss-thumb { height:62px; background-size:cover; background-position:center; position:relative; }
      #${POP_ID} .ss-badge { position:absolute; top:5px; right:5px; font-size:10px; font-weight:600; padding:2px 6px; border-radius:999px; background:rgba(0,0,0,.56); color:#fff; }
      #${POP_ID} .ss-card.active .ss-badge { background:var(--primary,#2563EB); }
      #${POP_ID} .ss-cap { padding:6px 8px; }
      #${POP_ID} .ss-name { font-weight:600; font-size:12px; }
      #${POP_ID} .ss-desc { font-size:10px; opacity:.68; margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
      #${POP_ID} .ss-upload { width:100%; margin-top:9px; padding:8px; border-radius:9px; border:1.5px dashed rgba(128,128,128,.40); background:rgba(128,128,128,.08); color:inherit; font-weight:600; cursor:pointer; }
      #${POP_ID} .ss-ctrls { margin-top:9px; padding:9px 10px; border-radius:10px; background:rgba(128,128,128,.09); display:flex; flex-direction:column; gap:7px; }
      #${POP_ID} .ss-row { display:flex; align-items:center; gap:8px; }
      #${POP_ID} .ss-lbl { width:74px; flex-shrink:0; font-size:11px; opacity:.82; }
      #${POP_ID} .ss-val { width:34px; text-align:right; font-size:11px; opacity:.78; }
      #${POP_ID} .ss-pills { flex:1; display:flex; gap:4px; }
      #${POP_ID} .ss-pills button { flex:1; border:1px solid rgba(128,128,128,.25); background:transparent; color:inherit; border-radius:6px; padding:4px; font-size:11px; cursor:pointer; }
      #${POP_ID} .ss-pills button.active { border-color:var(--primary,#2563EB); background:rgba(37,99,235,.18); font-weight:600; }
      #${POP_ID} .ss-list { display:flex; flex-direction:column; gap:5px; }
      #${POP_ID} .ss-item { display:flex; align-items:center; gap:9px; padding:8px 9px; border-radius:9px; border:1px solid transparent; background:rgba(128,128,128,.08); color:inherit; cursor:pointer; text-align:left; }
      #${POP_ID} .ss-item.active { border-color:var(--primary,#2563EB); }
      #${POP_ID} .ss-dots { display:flex; gap:3px; }
      #${POP_ID} .ss-dot { width:11px; height:11px; border-radius:999px; border:1px solid rgba(128,128,128,.35); }
    `;
  }

  function resolveDark(wp) {
    if (state.wpTextMode === 'dark') return true;
    if (state.wpTextMode === 'light') return false;
    return Boolean(wp?.dark);
  }

  function applyTheme() {
    let st = document.getElementById(THEME_STYLE_ID);
    if (!st) {
      st = document.createElement('style');
      st.id = THEME_STYLE_ID;
      document.head.appendChild(st);
    }
    const wp = WALLPAPER_THEMES[state.theme];
    if (wp) {
      let bd = document.getElementById(BACKDROP_ID);
      if (!bd && document.body) {
        bd = document.createElement('div');
        bd.id = BACKDROP_ID;
        document.body.insertBefore(bd, document.body.firstChild);
      }
      const isDark = resolveDark(wp);
      const blurPx = Math.max(0, Math.min(20, Number(state.wpBlur) || 0));
      const op = Math.max(25, Math.min(92, Number(state.wpOpacity) || wp.defaultOpacity || 66));
      const panelA = (op / 100).toFixed(2);
      const sideA = Math.max(0.22, Math.min(0.86, (op - 10) / 100)).toFixed(2);
      const cardA = Math.min(0.92, (op + 12) / 100).toFixed(2);
      const cached = wpDataCache.get(wp.file);
      if (bd && cached) {
        bd.style.backgroundImage = `url("${cached}")`;
        bd.style.filter = `blur(${blurPx}px)`;
      } else if (!cached) {
        void apiPost('/wallpaper-get', { id: wp.file }).then((r) => {
          if (r?.ok && r.dataUrl) {
            wpDataCache.set(wp.file, r.dataUrl);
            if (state.theme === Object.keys(WALLPAPER_THEMES).find(k => WALLPAPER_THEMES[k] === wp)) applyTheme();
          }
        });
      }
      document.documentElement.setAttribute('data-ag-ss-wp', '1');
      document.documentElement.setAttribute('data-ag-ss-dark', isDark ? '1' : '0');
      st.textContent = `
        html[data-ag-ss-wp="1"], html[data-ag-ss-wp="1"] body {
          --background: ${isDark ? `rgba(13,18,30,${panelA})` : `rgba(255,255,255,${panelA})`} !important;
          --shell: transparent !important;
          --sidebar: ${isDark ? `rgba(11,15,25,${sideA})` : `rgba(250,252,255,${sideA})`} !important;
          --card: ${isDark ? `rgba(19,26,42,${cardA})` : `rgba(255,255,255,${cardA})`} !important;
          --foreground: ${isDark ? '#F1F5F9' : '#111827'} !important;
          --muted-foreground: ${isDark ? '#CBD5E1' : '#4B5563'} !important;
          --primary: ${wp.accent} !important;
        }
        html[data-ag-ss-wp="1"] { color-scheme: ${isDark ? 'dark' : 'light'} !important; background: ${isDark ? '#0B101C' : '#E5EBF3'} !important; }
        #${BACKDROP_ID} { position:fixed; inset:-28px; z-index:-1; pointer-events:none; background-size:cover; background-position:center; transform:scale(1.05); transition:filter .16s ease; }
        html[data-ag-ss-wp="1"] body, html[data-ag-ss-wp="1"] .agy-shell, html[data-ag-ss-wp="1"] .agy-inset-shell { background:transparent !important; position:relative; z-index:0; }
        html[data-ag-ss-wp="1"] [data-testid="conversation-view"] { background:var(--background) !important; backdrop-filter:blur(12px) saturate(130%) !important; -webkit-backdrop-filter:blur(12px) saturate(130%) !important; }
        html[data-ag-ss-wp="1"] .surface-composer-card { background:${isDark ? `rgba(18,25,42,${cardA})` : `rgba(255,255,255,${cardA})`} !important; backdrop-filter:blur(14px) !important; -webkit-backdrop-filter:blur(14px) !important; }
      `;
      return;
    }
    const oldBd = document.getElementById(BACKDROP_ID);
    if (oldBd) oldBd.remove();
    document.documentElement.removeAttribute('data-ag-ss-wp');
    document.documentElement.removeAttribute('data-ag-ss-dark');
    const c = CLASSIC_THEMES[state.theme] || CLASSIC_THEMES.default;
    if (!c.vars) { st.textContent = ''; return; }
    const lines = Object.entries(c.vars).map(([k, v]) => `${k}: ${v} !important;`).join('\n');
    st.textContent = `html, :root, body { ${lines} } ${c.dark ? 'html { color-scheme: dark !important; }' : ''}`;
  }

  function applyOrbs() {
    document.querySelectorAll('[data-testid="conversation-row-sidebar"]').forEach((row) => {
      const cid = row.getAttribute('data-cascade-id') || '';
      if (!cid) return;
      const needsAttention = Boolean(row.querySelector('[data-testid="attention-dot"]'));
      const isWorking = !needsAttention && Boolean(row.querySelector('[data-agent-state-dot], [data-testid="status-task-running"], [data-testid="status-loading-spinner"]'));
      const isSelected = row.getAttribute('data-selected') === 'true';
      const hasUnread = Boolean(row.querySelector('[data-testid="status-unread-dot"]'));
      if (needsAttention || isWorking) { wasWorkingIds.add(cid); completedUnreadIds.delete(cid); }
      else {
        if (wasWorkingIds.has(cid)) { wasWorkingIds.delete(cid); if (!isSelected) completedUnreadIds.add(cid); }
        if (isSelected) completedUnreadIds.delete(cid);
      }
      const mode = needsAttention ? 'attention' : (isWorking ? 'working' : ((completedUnreadIds.has(cid) || (!isSelected && hasUnread)) ? 'done' : 'idle'));
      const slot = row.querySelector('[data-testid="conversation-row-chat-icon"]');
      if (!slot) return;
      slot.querySelectorAll('svg:not(.ag-ss-orb-svg)').forEach(s => s.classList.add('ag-ss-orig-hidden'));
      let badge = slot.querySelector(':scope > .ag-ss-orb-badge');
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'ag-ss-orb-badge';
        badge.style.color = pickOrbColor(cid);
        badge.innerHTML = orbMarkup();
        slot.appendChild(badge);
      }
      badge.classList.toggle('ag-ss-working', mode === 'working');
      badge.classList.toggle('ag-ss-done', mode === 'done');
      badge.classList.toggle('ag-ss-attention', mode === 'attention');
    });
  }

  function compressImage(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onerror = reject;
      r.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const s = img.width > 2200 ? 2200 / img.width : 1;
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          const tc = document.createElement('canvas');
          tc.width = 320; tc.height = Math.max(1, Math.round((img.height / img.width) * 320));
          tc.getContext('2d').drawImage(img, 0, 0, tc.width, tc.height);
          resolve({ dataUrl: c.toDataURL('image/jpeg', 0.88), thumbDataUrl: tc.toDataURL('image/jpeg', 0.78) });
        };
        img.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }

  function openPopover(anchor) {
    const old = document.getElementById(POP_ID);
    if (old) { old.remove(); return; }
    const pop = document.createElement('div');
    pop.id = POP_ID;
    const dark = WALLPAPER_THEMES[state.theme] ? resolveDark(WALLPAPER_THEMES[state.theme]) : Boolean(CLASSIC_THEMES[state.theme]?.dark);
    pop.setAttribute('data-mode', dark ? 'dark' : 'light');
    const rect = anchor.getBoundingClientRect();
    pop.style.left = `${Math.max(10, rect.left)}px`;
    pop.style.bottom = `${Math.max(12, window.innerHeight - rect.top + 8)}px`;
    pop.innerHTML = `<div class="ss-head"><span>🎨 Skin Studio</span><button class="ss-close" type="button">×</button></div>
      <div class="ss-tabs"><button class="ss-tab active" data-t="wp" type="button">🖼 全面屏壁纸</button><button class="ss-tab" data-t="cl" type="button">🎨 经典纯色</button></div>
      <div class="ss-body"></div>`;
    pop.querySelector('.ss-close').onclick = () => pop.remove();
    const body = pop.querySelector('.ss-body');

    const renderWp = async () => {
      if (!wpThumbsCache) wpThumbsCache = (await apiPost('/wallpaper-list')) || { available: [], thumbs: {} };
      const avail = new Set(wpThumbsCache.available || []);
      const thumbs = wpThumbsCache.thumbs || {};
      body.innerHTML = '';
      const grid = document.createElement('div');
      grid.className = 'ss-grid';
      Object.entries(WALLPAPER_THEMES).forEach(([id, wp]) => {
        if (id === 'wp-custom' && !avail.has('custom')) return;
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'ss-card' + (state.theme === id ? ' active' : '');
        card.innerHTML = `<div class="ss-thumb" style="${thumbs[wp.file] ? `background-image:url('${thumbs[wp.file]}')` : `background:${wp.accent}`}"><span class="ss-badge">${state.theme === id ? '✓ 使用中' : (wp.dark ? '深色' : '浅色')}</span></div><div class="ss-cap"><div class="ss-name">${wp.name}</div><div class="ss-desc">${wp.desc}</div></div>`;
        card.onclick = () => { state.theme = id; applyTheme(); void apiPost('/config-save', { config: state }); pop.setAttribute('data-mode', resolveDark(wp) ? 'dark' : 'light'); void renderWp(); };
        grid.appendChild(card);
      });
      body.appendChild(grid);

      const input = document.createElement('input');
      input.type = 'file'; input.accept = 'image/jpeg,image/png,image/webp'; input.style.display = 'none';
      const upBtn = document.createElement('button');
      upBtn.type = 'button'; upBtn.className = 'ss-upload'; upBtn.textContent = '📁 选择本地图片设为自定义壁纸';
      upBtn.onclick = () => input.click();
      input.onchange = async () => {
        const f = input.files?.[0]; if (!f) return;
        const { dataUrl, thumbDataUrl } = await compressImage(f);
        const res = await apiPost('/wallpaper-upload', { dataUrl, thumbDataUrl });
        if (res?.ok) { wpDataCache.set('custom', dataUrl); wpThumbsCache = null; state.theme = 'wp-custom'; applyTheme(); void apiPost('/config-save', { config: state }); void renderWp(); }
      };
      body.appendChild(input); body.appendChild(upBtn);

      const ctrls = document.createElement('div');
      ctrls.className = 'ss-ctrls';
      ctrls.innerHTML = `
        <div class="ss-row"><span class="ss-lbl">背景模糊度</span><input type="range" min="0" max="18" value="${state.wpBlur}" style="flex:1" id="ss-b"><span class="ss-val" id="ss-bv">${state.wpBlur}px</span></div>
        <div class="ss-row"><span class="ss-lbl">面板遮罩浓度</span><input type="range" min="25" max="90" value="${state.wpOpacity}" style="flex:1" id="ss-o"><span class="ss-val" id="ss-ov">${state.wpOpacity}%</span></div>
        <div class="ss-row"><span class="ss-lbl">文字配色</span><div class="ss-pills"><button type="button" data-m="auto" class="${state.wpTextMode === 'auto' ? 'active' : ''}">自动</button><button type="button" data-m="light" class="${state.wpTextMode === 'light' ? 'active' : ''}">浅色黑字</button><button type="button" data-m="dark" class="${state.wpTextMode === 'dark' ? 'active' : ''}">深色白字</button></div></div>`;
      body.appendChild(ctrls);
      const bIn = ctrls.querySelector('#ss-b'), bV = ctrls.querySelector('#ss-bv');
      bIn.oninput = () => { state.wpBlur = Number(bIn.value); bV.textContent = `${state.wpBlur}px`; applyTheme(); };
      bIn.onchange = () => void apiPost('/config-save', { config: state });
      const oIn = ctrls.querySelector('#ss-o'), oV = ctrls.querySelector('#ss-ov');
      oIn.oninput = () => { state.wpOpacity = Number(oIn.value); oV.textContent = `${state.wpOpacity}%`; applyTheme(); };
      oIn.onchange = () => void apiPost('/config-save', { config: state });
      ctrls.querySelectorAll('.ss-pills button').forEach((btn) => {
        btn.onclick = () => {
          state.wpTextMode = btn.dataset.m;
          ctrls.querySelectorAll('.ss-pills button').forEach(x => x.classList.remove('active'));
          btn.classList.add('active');
          applyTheme();
          void apiPost('/config-save', { config: state });
        };
      });
    };

    const renderClassic = () => {
      body.innerHTML = '';
      const list = document.createElement('div');
      list.className = 'ss-list';
      Object.entries(CLASSIC_THEMES).forEach(([id, t]) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'ss-item' + (state.theme === id ? ' active' : '');
        item.innerHTML = `<div class="ss-dots">${t.preview.map(c => `<span class="ss-dot" style="background:${c}"></span>`).join('')}</div><div style="flex:1"><div class="ss-name">${t.name}</div><div class="ss-desc">${t.desc}</div></div>`;
        item.onclick = () => { state.theme = id; applyTheme(); void apiPost('/config-save', { config: state }); pop.remove(); };
        list.appendChild(item);
      });
      body.appendChild(list);
    };

    pop.querySelectorAll('.ss-tab').forEach((tb) => {
      tb.onclick = () => {
        pop.querySelectorAll('.ss-tab').forEach(x => x.classList.remove('active'));
        tb.classList.add('active');
        if (tb.dataset.t === 'wp') void renderWp(); else renderClassic();
      };
    });
    void renderWp();
    document.body.appendChild(pop);
  }

  function ensureButton() {
    if (document.getElementById(BTN_ID)) return;
    const settingsBtn = document.querySelector('[data-testid="settings-button"]');
    if (!settingsBtn?.parentElement) return;
    const btn = document.createElement('button');
    btn.id = BTN_ID;
    btn.type = 'button';
    btn.className = settingsBtn.className;
    btn.innerHTML = `<span style="width:16px;text-align:center">🎨</span><span class="truncate">Skin Studio</span>`;
    btn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); openPopover(btn); };
    settingsBtn.parentElement.insertBefore(btn, settingsBtn);
  }

  injectCoreStyles();
  void apiPost('/config-get').then((res) => {
    if (res?.ok && res.config) state = { ...state, ...res.config };
    applyTheme();
    ensureButton();
    applyOrbs();
  });
  setInterval(() => { ensureButton(); applyOrbs(); }, 900);
})();
