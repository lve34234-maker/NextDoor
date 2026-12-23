import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  RotateCw,
  Plus,
  X,
  Home,
  Star,
  Download,
  Globe,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import { AppId } from '../../../types/nextdoor';

interface BrowserTab {
  id: string;
  title: string;
  url: string;
  history: string[];
  historyIdx: number;
}

interface BookmarkItem {
  title: string;
  url: string;
  category: string;
  internal?: boolean;
}

interface BrowserAppProps {
  dark: boolean;
  storageMode: 'ram-only' | 'container-fixed';
  onSaveInternalDownload: (name: string, content: string) => void;
  onLaunchApp: (appId: AppId) => void;
}

const DEFAULT_BOOKMARKS: BookmarkItem[] = [
  { title: 'NextDoor 홈', url: 'nextdoor://home', category: '내장', internal: true },
  { title: 'Wikipedia', url: 'https://ko.wikipedia.org', category: '백과', internal: false },
  { title: 'OpenStreetMap', url: 'https://www.openstreetmap.org/export/embed.html', category: '지도', internal: false },
  { title: 'MDN Web Docs', url: 'https://developer.mozilla.org/ko/', category: '개발', internal: false },
  { title: 'Google', url: 'https://www.google.com', category: '검색', internal: false },
  { title: 'YouTube', url: 'https://www.youtube.com', category: '영상', internal: false },
  { title: 'GitHub', url: 'https://github.com', category: '코드', internal: false },
  { title: '만능 파일 뷰어', url: 'nextdoor://viewer', category: '내장', internal: true },
];

const BLOCKED_IFRAME_HOSTS = ['google.com', 'youtube.com', 'github.com', 'naver.com', 'daum.net'];

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return 'nextdoor://home';
  if (trimmed.startsWith('nextdoor://') || trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  if (/^[a-zA-Z0-9-]+\.[a-zA-Z]{2,}/.test(trimmed) && !trimmed.includes(' ')) {
    return `https://${trimmed}`;
  }
  return `nextdoor://search?q=${encodeURIComponent(trimmed)}`;
}

function getTabTitle(url: string): string {
  if (url === 'nextdoor://home') return '새 탭';
  if (url === 'nextdoor://viewer') return '만능 뷰어 안내';
  if (url === 'nextdoor://privacy') return 'RAM 격리 보호';
  if (url.startsWith('nextdoor://search?q=')) {
    const q = decodeURIComponent(url.replace('nextdoor://search?q=', ''));
    return `검색: ${q}`;
  }
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export const BrowserApp: React.FC<BrowserAppProps> = ({
  dark,
  storageMode,
  onSaveInternalDownload,
  onLaunchApp,
}) => {
  const [tabs, setTabs] = useState<BrowserTab[]>([
    {
      id: 'tab-1',
      title: '새 탭',
      url: 'nextdoor://home',
      history: ['nextdoor://home'],
      historyIdx: 0,
    },
  ]);
  const [activeTabId, setActiveTabId] = useState('tab-1');
  const [addressInput, setAddressInput] = useState('nextdoor://home');
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(DEFAULT_BOOKMARKS);
  const [reloadKey, setReloadKey] = useState(0);
  const [dlToast, setDlToast] = useState<string | null>(null);

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) || tabs[0],
    [tabs, activeTabId]
  );

  const navigate = (rawUrl: string, tabId = activeTab.id) => {
    const nextUrl = normalizeUrl(rawUrl);
    if (nextUrl === 'nextdoor://viewer') {
      onLaunchApp('viewer');
      return;
    }
    setAddressInput(nextUrl);
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== tabId) return t;
        const sliced = t.history.slice(0, t.historyIdx + 1);
        return {
          ...t,
          url: nextUrl,
          title: getTabTitle(nextUrl),
          history: [...sliced, nextUrl],
          historyIdx: sliced.length,
        };
      })
    );
  };

  const selectTab = (tabId: string) => {
    const target = tabs.find((t) => t.id === tabId);
    if (!target) return;
    setActiveTabId(tabId);
    setAddressInput(target.url);
  };

  const addTab = () => {
    const id = `tab-${Date.now()}`;
    const newTab: BrowserTab = {
      id,
      title: '새 탭',
      url: 'nextdoor://home',
      history: ['nextdoor://home'],
      historyIdx: 0,
    };
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(id);
    setAddressInput('nextdoor://home');
  };

  const closeTab = (id: string) => {
    if (tabs.length === 1) {
      navigate('nextdoor://home', id);
      return;
    }
    const idx = tabs.findIndex((t) => t.id === id);
    const remaining = tabs.filter((t) => t.id !== id);
    setTabs(remaining);
    if (activeTabId === id) {
      const nextActive = remaining[Math.max(0, idx - 1)];
      setActiveTabId(nextActive.id);
      setAddressInput(nextActive.url);
    }
  };

  const goBack = () => {
    if (activeTab.historyIdx <= 0) return;
    const nextIdx = activeTab.historyIdx - 1;
    const nextUrl = activeTab.history[nextIdx];
    setAddressInput(nextUrl);
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id
          ? { ...t, url: nextUrl, title: getTabTitle(nextUrl), historyIdx: nextIdx }
          : t
      )
    );
  };

  const goForward = () => {
    if (activeTab.historyIdx >= activeTab.history.length - 1) return;
    const nextIdx = activeTab.historyIdx + 1;
    const nextUrl = activeTab.history[nextIdx];
    setAddressInput(nextUrl);
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id
          ? { ...t, url: nextUrl, title: getTabTitle(nextUrl), historyIdx: nextIdx }
          : t
      )
    );
  };

  const toggleBookmark = () => {
    const exists = bookmarks.some((b) => b.url === activeTab.url);
    if (exists) {
      setBookmarks((prev) => prev.filter((b) => b.url !== activeTab.url));
    } else {
      setBookmarks((prev) => [
        ...prev,
        { title: activeTab.title, url: activeTab.url, category: '저장됨' },
      ]);
    }
  };

  const handleSavePageInternal = () => {
    const safeName = `${activeTab.title.replace(/[^a-zA-Z0-9가-힣-_]/g, '_') || 'page'}.html`;
    const content = `<!-- NextDoor Chrome 내부 RAM 저장본 -->\n<!-- URL: ${activeTab.url} -->\n<!-- 저장 모드: ${storageMode} -->\n<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${activeTab.title}</title></head><body><h1>${activeTab.title}</h1><p>원본 주소: ${activeTab.url}</p><p>저장 시각: ${new Date().toLocaleString('ko-KR')}</p></body></html>`;
    onSaveInternalDownload(safeName, content);
    setDlToast(`내부 /Downloads/${safeName} 저장됨 (Windows 용량 0B)`);
    setTimeout(() => setDlToast(null), 2600);
  };

  const isBookmarked = bookmarks.some((b) => b.url === activeTab.url);
  const isExternal = activeTab.url.startsWith('http://') || activeTab.url.startsWith('https://');
  const isLikelyBlocked =
    isExternal && BLOCKED_IFRAME_HOSTS.some((h) => activeTab.url.toLowerCase().includes(h));

  const borderCls = dark ? 'border-white/10' : 'border-[#E2E6EC]';
  const mutedCls = dark ? 'text-slate-400' : 'text-[#525D6D]';
  const tabBarBg = dark ? 'bg-[#101620]' : 'bg-[#E9EEF5]';
  const toolbarBg = dark ? 'bg-[#1A2230]' : 'bg-white';

  return (
    <div className="flex h-full flex-col">
      {/* Chrome-style Tab Strip */}
      <div className={`flex items-end gap-1 overflow-x-auto border-b px-2 pt-1.5 ${tabBarBg} ${borderCls}`}>
        {tabs.map((tab) => {
          const active = tab.id === activeTabId;
          return (
            <div
              key={tab.id}
              onClick={() => selectTab(tab.id)}
              className={`group flex h-8 max-w-[180px] min-w-[100px] flex-1 cursor-pointer items-center justify-between gap-2 rounded-t-lg px-2.5 text-xs transition ${
                active
                  ? dark
                    ? 'bg-[#1A2230] text-white'
                    : 'bg-white text-[#0F141C]'
                  : dark
                  ? 'text-slate-400 hover:bg-white/5'
                  : 'text-[#525D6D] hover:bg-white/50'
              }`}
            >
              <div className="flex min-w-0 items-center gap-1.5">
                <Globe className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8]" />
                <span className="truncate">{tab.title}</span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(tab.id);
                }}
                className="rounded p-0.5 opacity-60 hover:bg-slate-400/20 hover:opacity-100"
                aria-label="탭 닫기"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          );
        })}
        <button
          type="button"
          onClick={addTab}
          className={`mb-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition ${
            dark ? 'text-slate-300 hover:bg-white/10' : 'text-[#525D6D] hover:bg-white/70'
          }`}
          aria-label="새 탭"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Omnibox Toolbar */}
      <div className={`flex items-center gap-1.5 border-b px-2.5 py-2 ${toolbarBg} ${borderCls}`}>
        <button
          type="button"
          onClick={goBack}
          disabled={activeTab.historyIdx <= 0}
          className="inline-flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-slate-500/15 disabled:opacity-35"
          aria-label="뒤로"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={goForward}
          disabled={activeTab.historyIdx >= activeTab.history.length - 1}
          className="inline-flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-slate-500/15 disabled:opacity-35"
          aria-label="앞으로"
        >
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setReloadKey((k) => k + 1)}
          className="inline-flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-slate-500/15"
          aria-label="새로고침"
        >
          <RotateCw className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => navigate('nextdoor://home')}
          className="inline-flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-slate-500/15"
          aria-label="홈"
        >
          <Home className="h-3.5 w-3.5" />
        </button>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate(addressInput);
          }}
          className="flex flex-1 items-center"
        >
          <div
            className={`flex h-8 w-full items-center gap-2 rounded-full border px-3 text-xs ${
              dark
                ? 'border-white/10 bg-[#101620] text-slate-100'
                : 'border-[#DCE2EB] bg-[#F1F4F9] text-[#0F141C]'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8]" />
            <input
              type="text"
              value={addressInput}
              onChange={(e) => setAddressInput(e.target.value)}
              placeholder="주소 입력 또는 검색..."
              className="w-full bg-transparent outline-none"
            />
            <button
              type="button"
              onClick={toggleBookmark}
              className="shrink-0 text-slate-400 hover:text-[#1D4ED8]"
              aria-label="북마크"
            >
              <Star className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-[#1D4ED8] text-[#1D4ED8]' : ''}`} />
            </button>
          </div>
        </form>

        <button
          type="button"
          onClick={handleSavePageInternal}
          title="Windows 용량 영향 없이 내부 /Downloads(RAM)에 저장"
          className={`inline-flex h-7 shrink-0 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium whitespace-nowrap transition ${
            dark
              ? 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
              : 'border-[#DCE2EB] bg-[#F8FAFC] text-[#0F141C] hover:bg-[#EFF4FC]'
          }`}
        >
          <Download className="h-3 w-3 text-[#1D4ED8]" />
          <span className="hidden sm:inline">내부 저장</span>
        </button>
      </div>

      {/* Bookmarks Bar */}
      <div className={`flex items-center gap-1 overflow-x-auto border-b px-2.5 py-1 text-[11px] ${toolbarBg} ${borderCls}`}>
        {bookmarks.slice(0, 8).map((bm) => (
          <button
            key={bm.url}
            type="button"
            onClick={() => navigate(bm.url)}
            className={`rounded px-2 py-1 whitespace-nowrap transition ${
              dark ? 'text-slate-300 hover:bg-white/10' : 'text-[#525D6D] hover:bg-[#F1F5F9] hover:text-[#0F141C]'
            }`}
          >
            {bm.title}
          </button>
        ))}
      </div>

      {dlToast && (
        <div className="bg-[#1D4ED8] px-3 py-1.5 text-center text-[11px] font-medium text-white">
          {dlToast}
        </div>
      )}

      {/* Viewport */}
      <div className={`relative flex-1 overflow-auto ${dark ? 'bg-[#121824]' : 'bg-[#F8FAFC]'}`}>
        {activeTab.url === 'nextdoor://home' && (
          <div className="mx-auto flex max-w-xl flex-col items-center px-6 py-12 text-center">
            <div className="font-display text-3xl font-bold tracking-tight">
              NextDoor <span className="text-[#1D4ED8]">Chrome</span>
            </div>
            <p className={`mt-2 text-xs ${mutedCls}`}>
              컨테이너 내부 격리 브라우저 ·{' '}
              {storageMode === 'ram-only'
                ? '모든 다운로드가 RAM(/Downloads)에만 머물러 Windows 용량을 쓰지 않습니다.'
                : '고정 컨테이너 내부에만 기록됩니다.'}
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                navigate(addressInput === 'nextdoor://home' ? '' : addressInput);
              }}
              className="mt-6 w-full"
            >
              <input
                type="text"
                placeholder="웹사이트 주소(예: ko.wikipedia.org) 또는 검색어 입력"
                onChange={(e) => setAddressInput(e.target.value)}
                className={`h-11 w-full rounded-full border px-5 text-sm outline-none transition focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 ${
                  dark
                    ? 'border-white/15 bg-[#1A2230] text-white placeholder:text-slate-500'
                    : 'border-[#D4DAE4] bg-white text-[#0F141C] placeholder:text-slate-400 shadow-xs'
                }`}
              />
            </form>

            <div className="mt-8 grid w-full grid-cols-2 gap-2.5 sm:grid-cols-4">
              {bookmarks.slice(0, 8).map((bm) => (
                <button
                  key={bm.url}
                  type="button"
                  onClick={() => navigate(bm.url)}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs transition ${
                    dark
                      ? 'border-white/10 bg-white/[0.04] hover:bg-white/10'
                      : 'border-[#E2E6EC] bg-white hover:border-[#1D4ED8]/40'
                  }`}
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1D4ED8]/10 font-semibold text-[#1D4ED8]">
                    {bm.title.slice(0, 1)}
                  </div>
                  <span className="truncate w-full font-medium">{bm.title}</span>
                  <span className={`text-[10px] ${mutedCls}`}>{bm.category}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTab.url.startsWith('nextdoor://search?q=') && (
          <div className="mx-auto max-w-xl p-6 text-xs">
            <h3 className="text-base font-bold">
              “{decodeURIComponent(activeTab.url.replace('nextdoor://search?q=', ''))}” 빠른 이동
            </h3>
            <p className={`mt-1 ${mutedCls}`}>
              컨테이너 내장 브라우저에서는 외부 검색 엔진이 iframe 삽입을 제한하는 경우가 있어, 즉시 열 수 있는 경로를 제공합니다.
            </p>
            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={() =>
                  navigate(
                    `https://ko.wikipedia.org/wiki/${encodeURIComponent(
                      decodeURIComponent(activeTab.url.replace('nextdoor://search?q=', ''))
                    )}`
                  )
                }
                className={`flex w-full items-center justify-between rounded-lg border p-3 text-left transition ${borderCls} ${
                  dark ? 'bg-white/[0.04] hover:bg-white/10' : 'bg-white hover:bg-[#F1F5F9]'
                }`}
              >
                <div>
                  <div className="font-semibold">한국어 위키백과에서 바로 보기</div>
                  <div className={`text-[11px] ${mutedCls}`}>ko.wikipedia.org</div>
                </div>
                <ExternalLink className="h-4 w-4 text-[#1D4ED8]" />
              </button>
              <button
                type="button"
                onClick={() => onLaunchApp('store')}
                className={`flex w-full items-center justify-between rounded-lg border p-3 text-left transition ${borderCls} ${
                  dark ? 'bg-white/[0.04] hover:bg-white/10' : 'bg-white hover:bg-[#F1F5F9]'
                }`}
              >
                <div>
                  <div className="font-semibold">NextDoor 앱 스토어에서 도구 찾기</div>
                  <div className={`text-[11px] ${mutedCls}`}>컨테이너 내부 RAM 설치 (0B 디스크)</div>
                </div>
                <ArrowRight className="h-4 w-4 text-[#1D4ED8]" />
              </button>
            </div>
          </div>
        )}

        {isExternal && (
          <div className="flex h-full flex-col">
            {isLikelyBlocked ? (
              <div className="mx-auto my-auto flex max-w-md flex-col items-center gap-3 p-6 text-center text-xs">
                <Globe className="h-8 w-8 text-[#1D4ED8]" />
                <h3 className="text-base font-bold">{activeTab.title} 보안 정책 안내</h3>
                <p className={`leading-relaxed ${mutedCls}`}>
                  이 사이트는 보안 헤더(X-Frame-Options)로 인해 OS 창 내부 iframe 삽입을 차단합니다. 대신 위키백과·MDN·OpenStreetMap 같은 임베드 허용 사이트를 브라우저 안에서 바로 탐색하거나, 현재 항목을 내부 `/Downloads`(RAM)에 저장할 수 있습니다.
                </p>
                <div className="mt-2 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('https://ko.wikipedia.org')}
                    className="rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E40AF]"
                  >
                    위키백과 열기
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('https://www.openstreetmap.org/export/embed.html')}
                    className={`rounded-lg border px-4 py-2 text-xs font-medium ${borderCls}`}
                  >
                    지도 열기
                  </button>
                </div>
              </div>
            ) : (
              <iframe
                key={`${activeTab.url}-${reloadKey}`}
                src={activeTab.url}
                title={activeTab.title}
                sandbox="allow-scripts allow-same-origin allow-forms"
                className="h-full w-full flex-1 bg-white"
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
};
