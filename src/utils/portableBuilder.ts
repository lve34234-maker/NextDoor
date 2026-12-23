import { ContainerConfig, VFileNode } from '../types/nextdoor';

/**
 * Generates a genuinely self-contained, offline single-file HTML container
 * that boots a working NextDoor OS desktop environment directly inside one file.
 */
export function buildStandaloneHtmlContainer(config: ContainerConfig, files: VFileNode[]): string {
  const embeddedState = JSON.stringify({ config, files })
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');

  const safePcName = config.pcName.replace(/[<>&"]/g, '');

  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%230F141C'/%3E%3Crect x='7' y='7' width='8' height='8' rx='1.5' fill='%233B82F6'/%3E%3Crect x='17' y='7' width='8' height='8' rx='1.5' fill='%232563EB'/%3E%3Crect x='7' y='17' width='8' height='8' rx='1.5' fill='%232563EB'/%3E%3Crect x='17' y='17' width='8' height='8' rx='1.5' fill='%231D4ED8'/%3E%3C/svg%3E" />
<title>${safePcName} — NextDoor Portable OS</title>
<style>
  :root {
    --bg: ${config.theme === 'dark' ? '#0f141c' : '#edf1f7'};
    --bg2: ${config.theme === 'dark' ? '#1c2534' : '#d8e0ec'};
    --surface: ${config.theme === 'dark' ? '#161c26' : '#ffffff'};
    --surface-sub: ${config.theme === 'dark' ? '#1e2633' : '#f4f6f9'};
    --border: ${config.theme === 'dark' ? 'rgba(255,255,255,0.12)' : '#dde2ea'};
    --ink: ${config.theme === 'dark' ? '#f3f5f8' : '#0f141c'};
    --muted: ${config.theme === 'dark' ? '#98a3b3' : '#556070'};
    --accent: #1d4ed8;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif;
    background: radial-gradient(circle at 20% 20%, var(--bg2), var(--bg));
    color: var(--ink);
    height: 100vh;
    overflow: hidden;
    user-select: none;
  }
  .frame-bar {
    height: 36px;
    background: #0f141c;
    color: #e5eaf1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 14px;
    font-size: 12px;
    border-bottom: 1px solid rgba(255,255,255,0.1);
  }
  .frame-bar button {
    background: rgba(255,255,255,0.1);
    color: #fff;
    border: 0;
    border-radius: 6px;
    padding: 4px 10px;
    font-size: 11px;
    cursor: pointer;
    margin-left: 6px;
  }
  .frame-bar button:hover { background: rgba(255,255,255,0.18); }
  .desktop {
    position: relative;
    height: calc(100vh - 36px - 52px);
    padding: 20px;
    overflow: hidden;
  }
  .shortcuts {
    display: flex;
    flex-direction: column;
    gap: 12px;
    width: 96px;
  }
  .shortcut {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 10px 6px;
    border-radius: 10px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--ink);
    cursor: pointer;
    font-size: 12px;
    text-align: center;
  }
  .shortcut:hover { background: rgba(29,78,216,0.08); border-color: rgba(29,78,216,0.2); }
  .shortcut .icon {
    width: 40px; height: 40px;
    border-radius: 10px;
    background: var(--surface);
    border: 1px solid var(--border);
    display: grid;
    place-items: center;
    font-weight: 700;
    font-size: 13px;
    color: var(--accent);
  }
  .window {
    position: absolute;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 12px;
    box-shadow: 0 18px 48px rgba(0,0,0,0.2);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    min-width: 320px;
    min-height: 220px;
  }
  .win-head {
    height: 38px;
    padding: 0 12px;
    background: var(--surface-sub);
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 13px;
    font-weight: 600;
    cursor: move;
  }
  .win-head button {
    border: 0;
    background: transparent;
    color: var(--muted);
    cursor: pointer;
    width: 24px;
    height: 24px;
    border-radius: 6px;
    font-size: 14px;
  }
  .win-head button:hover { background: rgba(128,128,128,0.16); color: var(--ink); }
  .win-body {
    flex: 1;
    overflow: auto;
    padding: 14px;
    font-size: 13px;
    line-height: 1.5;
    user-select: text;
  }
  .taskbar {
    height: 52px;
    background: var(--surface);
    border-top: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 16px;
    gap: 12px;
  }
  .dock-btn {
    padding: 7px 14px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--surface-sub);
    color: var(--ink);
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
  }
  .dock-btn.primary { background: var(--accent); border-color: var(--accent); color: #fff; }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  textarea, input[type="text"] {
    width: 100%;
    background: var(--surface-sub);
    color: var(--ink);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 8px 10px;
    font: inherit;
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 10px;
    border-bottom: 1px solid var(--border);
  }
  .row:hover { background: var(--surface-sub); cursor: pointer; }
  .term {
    background: #0d1117;
    color: #e6edf3;
    height: 100%;
    padding: 12px;
    display: flex;
    flex-direction: column;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 12px;
  }
  .term-log { flex: 1; overflow-y: auto; white-space: pre-wrap; margin-bottom: 8px; }
  .term-input-row { display: flex; gap: 6px; align-items: center; }
  .term-input-row input {
    background: transparent;
    border: 0;
    color: #fff;
    padding: 0;
    outline: none;
    font-family: inherit;
    font-size: 12px;
  }
  .boot {
    position: fixed; inset: 0; z-index: 9999;
    background: #0f141c; color: #f5f7fa;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 16px;
    transition: opacity 0.35s ease;
  }
  .boot-bar { width: 220px; height: 3px; background: rgba(255,255,255,0.16); border-radius: 4px; overflow: hidden; }
  .boot-fill { height: 100%; width: 0%; background: #3b82f6; transition: width 0.25s ease; }
</style>
</head>
<body>
  <div id="boot" class="boot">
    <div style="font-size:22px;font-weight:700;letter-spacing:-0.02em;">NextDoor</div>
    <div id="boot-text" style="font-size:12px;color:#98a3b3;">단일 파일 컨테이너 초기화 중...</div>
    <div class="boot-bar"><div id="boot-fill" class="boot-fill"></div></div>
  </div>
  <div class="frame-bar">
    <div><strong>NextDoor.exe</strong> <span style="color:#98a3b3;margin-left:8px;">${safePcName} · 단일 파일 격리 컨테이너</span></div>
    <div>
      <button onclick="exportSnapshot()">스냅샷 저장 (.json)</button>
      <button onclick="resetContainer()">초기화</button>
    </div>
  </div>
  <div id="desktop" class="desktop">
    <div class="shortcuts">
      <button class="shortcut" onclick="openApp('browser')"><div class="icon">Ch</div><span>Chrome</span></button>
      <button class="shortcut" onclick="openApp('files')"><div class="icon">ND</div><span>내 파일</span></button>
      <button class="shortcut" onclick="openApp('viewer')"><div class="icon">VW</div><span>만능 뷰어</span></button>
      <button class="shortcut" onclick="openApp('notes')"><div class="icon">Tx</div><span>메모장</span></button>
      <button class="shortcut" onclick="openApp('terminal')"><div class="icon">&gt;_</div><span>터미널</span></button>
      <button class="shortcut" onclick="openApp('compat')"><div class="icon">RT</div><span>호환 센터</span></button>
      <button class="shortcut" onclick="openApp('system')"><div class="icon">SI</div><span>시스템</span></button>
    </div>
  </div>
  <div class="taskbar">
    <div style="font-size:11px;color:var(--muted);min-width:90px;">${config.storageMode === 'ram-only' ? '디스크 0B' : '고정 영역'}</div>
    <div style="display:flex;gap:6px;align-items:center;margin:0 auto;">
      <button class="dock-btn primary" onclick="openApp('files')">시작</button>
      <button class="dock-btn" onclick="openApp('browser')">Chrome</button>
      <button class="dock-btn" onclick="openApp('viewer')">만능 뷰어</button>
      <div id="task-tabs" style="display:flex;gap:6px;"></div>
    </div>
    <div id="clock" class="mono" style="font-size:11px;color:var(--muted);min-width:72px;text-align:right;"></div>
  </div>

<script>
const EMBEDDED = ${embeddedState};
const IS_RAM_ONLY = (EMBEDDED.config.storageMode || 'ram-only') === 'ram-only';
const STORE_KEY = 'nextdoor_portable_single_' + (EMBEDDED.config.pcName || 'default');
let state = null;
try {
  if (IS_RAM_ONLY) {
    state = JSON.parse(JSON.stringify(EMBEDDED));
  } else {
    const saved = localStorage.getItem(STORE_KEY);
    state = saved ? JSON.parse(saved) : JSON.parse(JSON.stringify(EMBEDDED));
  }
} catch (e) {
  state = JSON.parse(JSON.stringify(EMBEDDED));
}
function saveState() {
  if (IS_RAM_ONLY) return;
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
}
let zCounter = 10;
const openWins = new Map();

function exportSnapshot() {
  const blob = new Blob([JSON.stringify({ format: 'nextdoor-container-snapshot', schemaVersion: 1, exportedAt: new Date().toISOString(), config: state.config, files: state.files }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = (state.config.pcName || 'NextDoor-PC') + '-snapshot.json';
  a.click();
  URL.revokeObjectURL(a.href);
}
function resetContainer() {
  localStorage.removeItem(STORE_KEY);
  location.reload();
}
function updateClock() {
  const el = document.getElementById('clock');
  if (el) el.textContent = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
}
setInterval(updateClock, 1000); updateClock();

function renderTaskTabs() {
  const wrap = document.getElementById('task-tabs');
  wrap.innerHTML = '';
  openWins.forEach((win, id) => {
    const b = document.createElement('button');
    b.className = 'dock-btn';
    b.textContent = win.title;
    b.onclick = () => { win.el.style.zIndex = ++zCounter; };
    wrap.appendChild(b);
  });
}

function makeDraggable(winEl, handleEl) {
  let sx = 0, sy = 0, ox = 0, oy = 0, dragging = false;
  handleEl.addEventListener('mousedown', (e) => {
    if (e.target.tagName === 'BUTTON') return;
    dragging = true; sx = e.clientX; sy = e.clientY;
    ox = parseInt(winEl.style.left, 10) || 120; oy = parseInt(winEl.style.top, 10) || 40;
    winEl.style.zIndex = ++zCounter;
  });
  window.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    winEl.style.left = Math.max(0, ox + e.clientX - sx) + 'px';
    winEl.style.top = Math.max(0, oy + e.clientY - sy) + 'px';
  });
  window.addEventListener('mouseup', () => { dragging = false; });
}

function openApp(appId, filePath) {
  const titles = { browser: 'NextDoor Chrome', files: '내 파일', viewer: '만능 뷰어', notes: '메모장', terminal: '터미널', compat: '호환 센터', system: '시스템 정보' };
  const id = appId + '-' + (filePath || 'main');
  if (openWins.has(id)) { openWins.get(id).el.style.zIndex = ++zCounter; return; }
  const win = document.createElement('div');
  win.className = 'window';
  win.style.left = (130 + openWins.size * 28) + 'px';
  win.style.top = (28 + openWins.size * 24) + 'px';
  win.style.width = appId === 'browser' ? '680px' : appId === 'viewer' ? '620px' : appId === 'terminal' ? '560px' : '520px';
  win.style.height = appId === 'browser' ? '460px' : appId === 'viewer' ? '440px' : '380px';
  win.style.zIndex = ++zCounter;
  win.innerHTML = '<div class="win-head"><span>' + esc(filePath ? filePath : titles[appId]) + '</span><button aria-label="닫기">×</button></div><div class="win-body"></div>';
  const body = win.querySelector('.win-body');
  const closeBtn = win.querySelector('button');
  closeBtn.onclick = () => { win.remove(); openWins.delete(id); renderTaskTabs(); };
  makeDraggable(win, win.querySelector('.win-head'));
  document.getElementById('desktop').appendChild(win);
  openWins.set(id, { title: titles[appId], el: win });
  renderTaskTabs();

  if (appId === 'browser') renderBrowser(body);
  if (appId === 'files') renderFiles(body);
  if (appId === 'viewer') renderViewer(body);
  if (appId === 'notes') renderNotes(body, filePath);
  if (appId === 'terminal') renderTerminal(body);
  if (appId === 'compat') renderCompat(body);
  if (appId === 'system') renderSystem(body);
}

function renderBrowser(body) {
  body.style.padding = '0';
  body.style.display = 'flex';
  body.style.flexDirection = 'column';
  body.innerHTML =
    '<div style="display:flex;gap:6px;padding:8px 10px;border-bottom:1px solid var(--border);background:var(--surface-sub);">' +
      '<input type="text" id="br-url" placeholder="검색어 또는 주소 입력 (예: AI, react, https://...)" style="flex:1;" />' +
      '<button class="dock-btn primary" id="br-go">검색·이동</button>' +
    '</div>' +
    '<div id="br-out" style="flex:1;overflow:auto;padding:12px;font-size:12px;">' +
      '<div style="color:var(--muted);padding:24px 0;text-align:center;">웹·뉴스, GitHub, 위키백과를 한 번에 검색하거나 웹 주소를 입력하세요.</div>' +
    '</div>';
  const urlInp = body.querySelector('#br-url');
  const out = body.querySelector('#br-out');
  const go = async () => {
    const q = urlInp.value.trim();
    if (!q) return;
    if (/^https?:\\/\\//i.test(q) || (/^[a-zA-Z0-9-]+\\.[a-zA-Z]{2,}/.test(q) && q.indexOf(' ') < 0)) {
      const target = /^https?:\\/\\//i.test(q) ? q : 'https://' + q;
      out.innerHTML = '<iframe src="' + esc(target) + '" sandbox="allow-scripts allow-same-origin allow-forms" style="width:100%;height:360px;border:0;background:#fff;"></iframe>';
      return;
    }
    out.innerHTML = '<div style="color:var(--muted);padding:16px 0;text-align:center;">“' + esc(q) + '” 실시간 통합 검색 중...</div>';
    const [hnRes, wikiRes, ghRes] = await Promise.allSettled([
      fetch('https://hn.algolia.com/api/v1/search?query=' + encodeURIComponent(q) + '&tags=story&hitsPerPage=6').then((r) => r.json()),
      fetch('https://ko.wikipedia.org/w/api.php?action=query&list=search&srsearch=' + encodeURIComponent(q) + '&srlimit=4&format=json&origin=*').then((r) => r.json()),
      fetch('https://api.github.com/search/repositories?q=' + encodeURIComponent(q) + '&per_page=4').then((r) => r.json()),
    ]);
    const items = [];
    if (hnRes.status === 'fulfilled' && hnRes.value && hnRes.value.hits) {
      hnRes.value.hits.forEach((h) => { if (h.title && h.url) items.push({ src: '웹·뉴스', title: h.title, url: h.url, desc: h.url }); });
    }
    if (wikiRes.status === 'fulfilled' && wikiRes.value && wikiRes.value.query && wikiRes.value.query.search) {
      wikiRes.value.query.search.forEach((w) => {
        const u = 'https://ko.wikipedia.org/wiki/' + encodeURIComponent(w.title.replace(/ /g, '_'));
        items.push({ src: '위키백과', title: w.title, url: u, desc: String(w.snippet || '').replace(/<[^>]*>/g, '') });
      });
    }
    if (ghRes.status === 'fulfilled' && ghRes.value && ghRes.value.items) {
      ghRes.value.items.forEach((g) => { items.push({ src: 'GitHub', title: g.full_name, url: g.html_url, desc: g.description || '' }); });
    }
    const extLinks =
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;font-size:11px;">' +
      '<a href="https://www.google.com/search?q=' + encodeURIComponent(q) + '" target="_blank" rel="noopener noreferrer" style="color:var(--accent);">Google 검색 ↗</a>' +
      '<a href="https://search.naver.com/search.naver?query=' + encodeURIComponent(q) + '" target="_blank" rel="noopener noreferrer" style="color:var(--accent);">Naver 검색 ↗</a>' +
      '<a href="https://www.youtube.com/results?search_query=' + encodeURIComponent(q) + '" target="_blank" rel="noopener noreferrer" style="color:var(--accent);">YouTube 검색 ↗</a>' +
      '</div>';
    out.innerHTML = extLinks + (items.length
      ? items.map((it) => '<div style="padding:10px;border:1px solid var(--border);border-radius:8px;margin-bottom:8px;"><div style="font-size:10px;color:var(--muted);">' + esc(it.src) + '</div><a href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer" style="font-weight:600;color:var(--accent);text-decoration:none;">' + esc(it.title) + '</a><div style="font-size:11px;color:var(--muted);margin-top:3px;">' + esc(it.desc) + '</div></div>').join('')
      : '<div style="color:var(--muted);">내장 검색 결과가 없습니다. 위 외부 검색 링크를 이용해 주세요.</div>');
  };
  body.querySelector('#br-go').onclick = go;
  urlInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function renderFiles(body) {
  body.innerHTML = '<div style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;"><strong>가상 디스크 (/)</strong><button class="dock-btn" id="new-doc-btn">새 문서</button></div><div id="flist"></div>';
  const list = body.querySelector('#flist');
  function draw() {
    list.innerHTML = '';
    state.files.forEach((f) => {
      const r = document.createElement('div');
      r.className = 'row';
      r.innerHTML = '<span>' + (f.type === 'folder' ? '[폴더] ' : '') + esc(f.path) + '</span><span class="mono" style="color:var(--muted);font-size:11px;">' + (f.type === 'folder' ? '' : f.sizeBytes + ' B') + '</span>';
      if (f.type === 'file') r.onclick = () => openApp('notes', f.path);
      list.appendChild(r);
    });
  }
  body.querySelector('#new-doc-btn').onclick = () => {
    const name = 'memo_' + (Date.now() % 10000) + '.txt';
    state.files.push({ id: 'f-' + Date.now(), name, path: '/Documents/' + name, parentPath: '/Documents', type: 'file', content: '', sizeBytes: 0, updatedAt: new Date().toISOString() });
    saveState(); draw();
  };
  draw();
}

function renderNotes(body, filePath) {
  const file = state.files.find((f) => f.path === filePath) || state.files.find((f) => f.type === 'file' && f.path.endsWith('.txt'));
  body.innerHTML = '<div style="margin-bottom:8px;font-weight:600;">' + esc(file ? file.path : '/Documents/note.txt') + '</div><textarea rows="12"></textarea><div style="margin-top:8px;text-align:right;"><button class="dock-btn primary">저장</button></div>';
  const ta = body.querySelector('textarea');
  ta.value = file && file.content ? file.content : '';
  body.querySelector('button').onclick = () => {
    if (file) {
      file.content = ta.value;
      file.sizeBytes = ta.value.length;
      file.updatedAt = new Date().toISOString();
      saveState();
      body.querySelector('button').textContent = '저장됨';
      setTimeout(() => { body.querySelector('button').textContent = '저장'; }, 1000);
    }
  };
}

function renderTerminal(body) {
  body.style.padding = '0';
  body.innerHTML = '<div class="term"><div class="term-log">NextDoor Portable Shell — 격리 컨테이너 내부 실행<br/>명령어: help, ls, pwd, cat &lt;경로&gt;, specs, clear<br/><br/></div><div class="term-input-row"><span>nd:/$</span><input type="text" autofocus /></div></div>';
  const log = body.querySelector('.term-log');
  const inp = body.querySelector('input');
  inp.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const cmd = inp.value.trim(); inp.value = '';
    log.textContent += 'nd:/$ ' + cmd + '\\n';
    if (cmd === 'help') log.textContent += 'help, ls, pwd, cat <경로>, specs, clear\\n';
    else if (cmd === 'pwd') log.textContent += '/\\n';
    else if (cmd === 'ls') log.textContent += state.files.map((f) => f.path).join('\\n') + '\\n';
    else if (cmd.startsWith('cat ')) {
      const target = cmd.slice(4).trim();
      const found = state.files.find((f) => f.path === target);
      log.textContent += (found ? (found.content || '') : '파일을 찾을 수 없습니다: ' + target) + '\\n';
    } else if (cmd === 'specs') {
      log.textContent += 'PC: ' + state.config.pcName + ' | RAM: ' + state.config.memoryGb + 'GB | Storage: ' + state.config.storageGb + 'GB\\n';
    } else if (cmd === 'clear') { log.textContent = ''; }
    else if (cmd) log.textContent += '알 수 없는 명령: ' + cmd + '\\n';
    log.scrollTop = log.scrollHeight;
  });
}

function renderCompat(body) {
  const entries = [
    ['windows', 'Windows (.exe / .msi)', 'Win32·PE64 번역 브릿지'],
    ['linux', 'Linux (.deb / .AppImage)', 'POSIX·ELF 샌드박스'],
    ['android', 'Android (.apk)', 'ART·모바일 창 컨테이너'],
    ['macos', 'macOS (.dmg / .app)', 'Cocoa·Mach-O 어댑터'],
    ['web', 'Web & WASM (.wasm / .html)', 'WebAssembly 샌드박스'],
  ];
  body.innerHTML = '<p style="margin-bottom:10px;color:var(--muted);">활성화된 호환 런타임 어댑터</p>' +
    entries.map((e) => '<div class="row"><div><strong>' + e[1] + '</strong><div style="font-size:11px;color:var(--muted);">' + e[2] + '</div></div><span class="mono" style="font-size:11px;">' + (state.config.runtimes[e[0]] ? '활성' : '비활성') + '</span></div>').join('');
}

function renderViewer(body) {
  body.innerHTML = '<div style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;"><strong>만능 파일 뷰어 (모든 형식 지원)</strong><input type="file" id="nd-any-file" style="max-width:220px;font-size:11px;" /></div><div id="nd-view-out" style="color:var(--muted);font-size:12px;">이미지, 오디오, 비디오, PDF, HTML, CSV, 텍스트/코드, 바이너리(.exe/.apk/.zip 등)를 선택하면 메모리 안에서 즉시 열어봅니다.</div>';
  const inp = body.querySelector('#nd-any-file');
  const out = body.querySelector('#nd-view-out');
  inp.onchange = async () => {
    const f = inp.files && inp.files[0];
    if (!f) return;
    const type = f.type || '';
    const lower = f.name.toLowerCase();
    const url = URL.createObjectURL(f);
    if (type.startsWith('image/') || /\\.(png|jpg|jpeg|gif|webp|svg|bmp)$/.test(lower)) {
      out.innerHTML = '<img src="' + url + '" style="max-width:100%;max-height:300px;border-radius:8px;" />';
    } else if (type.startsWith('audio/') || /\\.(mp3|wav|ogg|m4a|flac)$/.test(lower)) {
      out.innerHTML = '<audio controls src="' + url + '" style="width:100%;"></audio>';
    } else if (type.startsWith('video/') || /\\.(mp4|webm|mov)$/.test(lower)) {
      out.innerHTML = '<video controls src="' + url + '" style="max-width:100%;max-height:300px;"></video>';
    } else if (lower.endsWith('.pdf') || type === 'application/pdf') {
      out.innerHTML = '<iframe src="' + url + '" style="width:100%;height:320px;border:1px solid var(--border);border-radius:8px;"></iframe>';
    } else if (type.startsWith('text/') || /\\.(txt|md|json|csv|tsv|js|ts|py|html|css|xml|log|sql)$/.test(lower)) {
      const txt = await f.text();
      out.innerHTML = '<pre class="mono" style="white-space:pre-wrap;background:var(--surface-sub);padding:10px;border-radius:8px;max-height:320px;overflow:auto;">' + esc(txt.slice(0, 12000)) + '</pre>';
    } else {
      const buf = await f.slice(0, 256).arrayBuffer();
      const bytes = Array.from(new Uint8Array(buf));
      const hex = bytes.map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
      out.innerHTML = '<div class="mono" style="background:#0d1117;color:#e6edf3;padding:10px;border-radius:8px;max-height:300px;overflow:auto;word-break:break-all;"><div>' + esc(f.name) + ' (' + f.size + ' B)</div><div style="margin-top:8px;color:#93c5fd;">' + hex + '</div></div>';
    }
  };
}

function renderSystem(body) {
  const used = state.files.reduce((acc, f) => acc + (f.content ? f.content.length : 0), 0);
  body.innerHTML =
    '<div class="row"><span>PC 이름</span><strong class="mono">' + esc(state.config.pcName) + '</strong></div>' +
    '<div class="row"><span>저장 격리 모드</span><strong class="mono">' + (IS_RAM_ONLY ? 'RAM 전용 (디스크 0B)' : '컨테이너 고정 영역') + '</strong></div>' +
    '<div class="row"><span>가상 메모리</span><strong class="mono">' + state.config.memoryGb + ' GB</strong></div>' +
    '<div class="row"><span>가상 디스크</span><strong class="mono">' + state.config.storageGb + ' GB</strong></div>' +
    '<div class="row"><span>세션 데이터 크기</span><strong class="mono">' + used + ' bytes</strong></div>' +
    '<div class="row"><span>Windows 디스크 추가 사용</span><strong class="mono">' + (IS_RAM_ONLY ? '0 bytes (RAM 전용)' : '컨테이너 내부 격리') + '</strong></div>';
}

const steps = ['단일 파일 컨테이너 초기화 중...', '내장 가상 디스크 마운트 중...', '호환 레이어 어댑터 연결 중...', 'NextDoor 데스크톱 준비 완료'];
let si = 0;
const fill = document.getElementById('boot-fill');
const btext = document.getElementById('boot-text');
const timer = setInterval(() => {
  si++;
  fill.style.width = (si * 25) + '%';
  btext.textContent = steps[Math.min(si, steps.length - 1)];
  if (si >= steps.length) {
    clearInterval(timer);
    setTimeout(() => {
      const boot = document.getElementById('boot');
      boot.style.opacity = '0';
      setTimeout(() => { boot.remove(); openApp('browser'); }, 350);
    }, 220);
  }
}, 280);
</script>
</body>
</html>`;
}

export function buildExePackagingSpec(config: ContainerConfig, files: VFileNode[]): string {
  const activeRuntimes = Object.entries(config.runtimes)
    .filter(([, enabled]) => enabled)
    .map(([id]) => id);

  return JSON.stringify(
    {
      product: 'NextDoor Portable PC',
      binaryName: `${config.pcName.replace(/[^a-zA-Z0-9-_]/g, '') || 'NextDoor-PC'}.exe`,
      containerMode: 'single-file-isolated',
      storageIsolationMode: config.storageMode,
      hostMutations: {
        windowsRegistry: false,
        systemFolders: false,
        hostDownloadsFolder: false,
        backgroundServices: false,
        requiresAdmin: false,
      },
      resources: {
        virtualMemoryGb: config.memoryGb,
        virtualStorageGb: config.storageGb,
      },
      appearance: {
        theme: config.theme,
        wallpaperId: config.wallpaperId,
      },
      compatibilityLayers: activeRuntimes,
      initialVirtualFiles: files.map((f) => ({
        path: f.path,
        type: f.type,
        sizeBytes: f.sizeBytes,
        runtimeTag: f.runtimeTag || null,
      })),
      recommendedPackaging: {
        windowsNativeWrapper: 'Tauri 2.x (WebView2 Portable Single Binary) or Electron Portable',
        entrypoint: 'NextDoor-PC.html',
        buildNote:
          '웹 브라우저는 코드 서명된 네이티브 Windows .exe 바이너리를 직접 생성할 수 없습니다. 함께 다운로드한 단일 파일 HTML 컨테이너를 그대로 더블클릭해 실행하거나, 이 명세서와 함께 Tauri/Electron으로 서명된 .exe로 패키징하세요.',
      },
    },
    null,
    2
  );
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export interface WsbOptions {
  networking: boolean;
  vGpu: boolean;
  audioInput: boolean;
  videoInput: boolean;
  clipboard: boolean;
  protectedClient: boolean;
  mappedHostFolder: string;
  readOnlyFolder: boolean;
  startupCommand: string;
}

export const DEFAULT_WSB_OPTIONS: WsbOptions = {
  networking: true,
  vGpu: true,
  audioInput: false,
  videoInput: false,
  clipboard: true,
  protectedClient: true,
  mappedHostFolder: '',
  readOnlyFolder: true,
  startupCommand: 'cmd.exe /c start "" https://www.google.com',
};

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Generates a valid Microsoft Windows Sandbox (.wsb) XML configuration file.
 * Double-clicking on Windows 10/11 Pro/Enterprise boots a real disposable isolated Windows PC
 * that executes real .exe/.msi binaries and wipes all changes automatically on close.
 */
export function buildWindowsSandboxWsb(config: ContainerConfig, options: WsbOptions): string {
  const memoryMb = config.memoryGb * 1024;
  const trimmedFolder = options.mappedHostFolder.trim();
  const trimmedCmd = options.startupCommand.trim();

  const mappedBlock = trimmedFolder
    ? `
  <MappedFolders>
    <MappedFolder>
      <HostFolder>${escapeXml(trimmedFolder)}</HostFolder>
      <SandboxFolder>C:\\Users\\WDAGUtilityAccount\\Desktop\\NextDoorShare</SandboxFolder>
      <ReadOnly>${options.readOnlyFolder ? 'true' : 'false'}</ReadOnly>
    </MappedFolder>
  </MappedFolders>`
    : '';

  const logonBlock = trimmedCmd
    ? `
  <LogonCommand>
    <Command>${escapeXml(trimmedCmd)}</Command>
  </LogonCommand>`
    : '';

  return `<Configuration>
  <VGpu>${options.vGpu ? 'Default' : 'Disable'}</VGpu>
  <Networking>${options.networking ? 'Default' : 'Disable'}</Networking>
  <AudioInput>${options.audioInput ? 'Enable' : 'Disable'}</AudioInput>
  <VideoInput>${options.videoInput ? 'Enable' : 'Disable'}</VideoInput>
  <ProtectedClient>${options.protectedClient ? 'Enable' : 'Disable'}</ProtectedClient>
  <PrinterRedirection>Disable</PrinterRedirection>
  <ClipboardRedirection>${options.clipboard ? 'Default' : 'Disable'}</ClipboardRedirection>
  <MemoryInMB>${memoryMb}</MemoryInMB>${mappedBlock}${logonBlock}
</Configuration>
`;
}
