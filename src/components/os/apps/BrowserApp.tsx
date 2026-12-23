import React, { useEffect, useMemo, useState } from 'react';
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
  Search,
  Loader2,
} from 'lucide-react';
import { AppId } from '../../../types/nextdoor';
import {
  EXTERNAL_SEARCH_ENGINES,
  SearchCategory,
  UnifiedSearchResponse,
  runUnifiedWebSearch,
} from '../../../utils/webSearch';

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
}

interface BrowserAppProps {
  dark: boolean;
  storageMode: 'ram-only' | 'container-fixed';
  onSaveInternalDownload: (name: string, content: string) => void;
  onLaunchApp: (appId: AppId) => void;
}

const DEFAULT_BOOKMARKS: BookmarkItem[] = [
  { title: 'NextDoor 홈', url: 'nextdoor://home', category: '홈' },
  { title: 'AI 뉴스 검색', url: 'nextdoor://search?q=AI', category: '실시간' },
  { title: '오픈소스 검색', url: 'nextdoor://search?q=react', category: '코드' },
  { title: '우주 이미지', url: 'nextdoor://search?q=galaxy&tab=images', category: '이미지' },
  { title: 'Wikipedia', url: 'https://ko.wikipedia.org', category: '백과' },
  { title: 'OpenStreetMap', url: 'https://www.openstreetmap.org/export/embed.html', category: '지도' },
  { title: 'MDN Web Docs', url: 'https://developer.mozilla.org/ko/', category: '개발' },
  { title: '만능 파일 뷰어', url: 'nextdoor://viewer', category: '내장' },
];

const BLOCKED_IFRAME_HOSTS = ['google.com', 'youtube.com', 'github.com', 'naver.com', 'daum.net', 'stackoverflow.com'];

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return 'nextdoor://home';
  if (trimmed.startsWith('nextdoor://') || trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  if (/^[a-zA-Z0-9-]+\.[a-zA-Z]{2,}(\/\S*)?$/.test(trimmed) && !trimmed.includes(' ')) {
    return `https://${trimmed}`;
  }
  return `nextdoor://search?q=${encodeURIComponent(trimmed)}`;
}

function parseSearchUrl(url: string): { query: string; tab: SearchCategory } | null {
  if (!url.startsWith('nextdoor://search')) return null;
  try {
    const u = new URL(url.replace('nextdoor://', 'https://nd.local/'));
    const query = u.searchParams.get('q') || '';
    const rawTab = (u.searchParams.get('tab') || 'all') as SearchCategory;
    const validTab: SearchCategory = ['all', 'web', 'images', 'code', 'wiki'].includes(rawTab)
      ? rawTab
      : 'all';
    return { query, tab: validTab };
  } catch {
    return null;
  }
}

function getTabTitle(url: string): string {
  if (url === 'nextdoor://home') return '새 탭';
  if (url === 'nextdoor://viewer') return '만능 뷰어';
  const parsed = parseSearchUrl(url);
  if (parsed) {
    return parsed.query ? `${parsed.query} - 검색` : '통합 검색';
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
  const [homeQuery, setHomeQuery] = useState('');
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(DEFAULT_BOOKMARKS);
  const [reloadKey, setReloadKey] = useState(0);
  const [dlToast, setDlToast] = useState<string | null>(null);

  const [searchLoading, setSearchLoading] = useState(false);
  const [searchData, setSearchData] = useState<UnifiedSearchResponse | null>(null);
  const [searchTab, setSearchTab] = useState<SearchCategory>('all');
  const [searchCache, setSearchCache] = useState<Record<string, UnifiedSearchResponse>>({});

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) || tabs[0],
    [tabs, activeTabId]
  );

  const activeSearch = useMemo(() => parseSearchUrl(activeTab.url), [activeTab.url]);

  useEffect(() => {
    if (!activeSearch?.query) return;
    setSearchTab(activeSearch.tab);
    const key = activeSearch.query.toLowerCase();
    if (searchCache[key] && reloadKey === 0) {
      setSearchData(searchCache[key]);
      setSearchLoading(false);
      return;
    }
    let cancelled = false;
    setSearchLoading(true);
    runUnifiedWebSearch(activeSearch.query)
      .then((res) => {
        if (cancelled) return;
        setSearchData(res);
        setSearchCache((prev) => ({ ...prev, [key]: res }));
      })
      .finally(() => {
        if (!cancelled) setSearchLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSearch?.query, reloadKey]);

  const navigate = (rawUrl: string, tabId = activeTab.id) => {
    const nextUrl = normalizeUrl(rawUrl);
    if (nextUrl === 'nextdoor://viewer') {
      onLaunchApp('viewer');
      return;
    }
    setAddressInput(nextUrl);
    setReloadKey(0);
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
    setTabs((prev) => [
      ...prev,
      { id, title: '새 탭', url: 'nextdoor://home', history: ['nextdoor://home'], historyIdx: 0 },
    ]);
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
    const bodyText = searchData && activeSearch?.query
      ? searchData.results.map((r) => `<li><a href="${r.url}">${r.title}</a> — ${r.snippet}</li>`).join('\n')
      : `<p>원본 주소: ${activeTab.url}</p>`;
    const content = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${activeTab.title}</title></head><body><h1>${activeTab.title}</h1><ul>${bodyText}</ul><p>저장 모드: ${storageMode} (Windows 디스크 0B)</p></body></html>`;
    onSaveInternalDownload(safeName, content);
    setDlToast(`내부 /Downloads/${safeName} 저장됨 (Windows 용량 0B)`);
    setTimeout(() => setDlToast(null), 2600);
  };

  const filteredResults = useMemo(() => {
    if (!searchData) return [];
    if (searchTab === 'all') return searchData.results;
    if (searchTab === 'web') return searchData.results.filter((r) => r.source === '웹·뉴스');
    if (searchTab === 'code') return searchData.results.filter((r) => r.source === 'GitHub' || r.source === 'StackOverflow');
    if (searchTab === 'wiki') return searchData.results.filter((r) => r.source === '위키백과(KO)' || r.source === 'Wikipedia(EN)');
    return [];
  }, [searchData, searchTab]);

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
      {/* Tab Strip */}
      <div className={`flex items-end gap-1 overflow-x-auto border-b px-2 pt-1.5 ${tabBarBg} ${borderCls}`}>
        {tabs.map((tab) => {
          const active = tab.id === activeTabId;
          return (
            <div
              key={tab.id}
              onClick={() => selectTab(tab.id)}
              className={`group flex h-8 max-w-[190px] min-w-[100px] flex-1 cursor-pointer items-center justify-between gap-2 rounded-t-lg px-2.5 text-xs transition ${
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

      {/* Address Bar Toolbar */}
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
              placeholder="검색어 또는 주소 입력..."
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

      {/* Content Area */}
      <div className={`relative flex-1 overflow-auto ${dark ? 'bg-[#121824]' : 'bg-[#F8FAFC]'}`}>
        {/* New Tab Page */}
        {activeTab.url === 'nextdoor://home' && (
          <div className="mx-auto flex max-w-xl flex-col items-center px-6 py-10 text-center">
            <div className="font-display text-3xl font-bold tracking-tight">
              NextDoor <span className="text-[#1D4ED8]">Chrome</span>
            </div>
            <p className={`mt-2 text-xs ${mutedCls}`}>
              웹·뉴스 · 이미지 · GitHub · StackOverflow · 위키백과 실시간 통합 검색
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (homeQuery.trim()) navigate(homeQuery);
              }}
              className="mt-6 flex w-full items-center gap-2"
            >
              <div
                className={`flex h-11 flex-1 items-center gap-2.5 rounded-full border px-4 ${
                  dark
                    ? 'border-white/15 bg-[#1A2230] text-white'
                    : 'border-[#D4DAE4] bg-white text-[#0F141C] shadow-xs'
                }`}
              >
                <Search className="h-4 w-4 shrink-0 text-[#1D4ED8]" />
                <input
                  type="text"
                  value={homeQuery}
                  onChange={(e) => setHomeQuery(e.target.value)}
                  placeholder="무엇이든 검색하거나 웹 주소를 입력하세요"
                  className="w-full bg-transparent text-sm outline-none"
                />
              </div>
              <button
                type="submit"
                className="h-11 shrink-0 rounded-full bg-[#1D4ED8] px-5 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#1E40AF]"
              >
                검색
              </button>
            </form>

            {/* Quick External Engines */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px]">
              <span className={mutedCls}>외부 엔진 바로가기:</span>
              {EXTERNAL_SEARCH_ENGINES.map((eng) => (
                <a
                  key={eng.id}
                  href={eng.buildUrl(homeQuery.trim() || 'NextDoor')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 font-medium text-[#1D4ED8] hover:underline"
                >
                  {eng.label}
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              ))}
            </div>

            <div className="mt-7 grid w-full grid-cols-2 gap-2.5 sm:grid-cols-4">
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
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1D4ED8]/10 font-semibold text-[#1D4ED8]">
                    {bm.title.slice(0, 1)}
                  </div>
                  <span className="w-full truncate font-medium">{bm.title}</span>
                  <span className={`text-[10px] ${mutedCls}`}>{bm.category}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Unified Multi-Source Live Search Results */}
        {activeSearch && (
          <div className="mx-auto max-w-3xl px-5 py-4 text-xs">
            {/* Search tabs + external engine bar */}
            <div className={`flex flex-wrap items-center justify-between gap-2 border-b pb-2.5 ${borderCls}`}>
              <div className="flex items-center gap-1 overflow-x-auto">
                {(
                  [
                    ['all', '전체'],
                    ['web', '웹·뉴스'],
                    ['images', '이미지'],
                    ['code', '개발·코드'],
                    ['wiki', '백과'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSearchTab(id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition ${
                      searchTab === id
                        ? 'bg-[#1D4ED8] text-white'
                        : dark
                        ? 'text-slate-300 hover:bg-white/10'
                        : 'text-[#525D6D] hover:bg-[#E9EEF5]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 text-[11px]">
                {EXTERNAL_SEARCH_ENGINES.slice(0, 3).map((eng) => (
                  <a
                    key={eng.id}
                    href={eng.buildUrl(activeSearch.query)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 font-medium text-[#1D4ED8] whitespace-nowrap hover:underline"
                  >
                    {eng.label}
                    <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                ))}
              </div>
            </div>

            {searchLoading ? (
              <div className={`flex items-center justify-center gap-2 py-16 text-sm ${mutedCls}`}>
                <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8]" />
                “{activeSearch.query}” 실시간 통합 검색 중...
              </div>
            ) : searchTab === 'images' ? (
              <div className="mt-4">
                {!searchData?.images.length ? (
                  <div className={`py-10 text-center ${mutedCls}`}>
                    이미지 결과가 없습니다. 다른 검색어를 입력하거나 Google·Naver로 이동하세요.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {searchData.images.map((img) => (
                      <a
                        key={img.id}
                        href={img.pageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`overflow-hidden rounded-xl border transition hover:border-[#1D4ED8] ${borderCls} ${
                          dark ? 'bg-[#1A2230]' : 'bg-white'
                        }`}
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden bg-slate-200 dark:bg-slate-800">
                          <img
                            src={img.thumbUrl}
                            alt={img.title}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="truncate px-2.5 py-2 text-[11px] font-medium">
                          {img.title}
                        </div>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                <div className={`flex items-center justify-between text-[11px] ${mutedCls}`}>
                  <span className="tabular-nums">
                    “{activeSearch.query}” 검색 결과 {filteredResults.length}건
                  </span>
                  {searchData?.failedSources.length ? (
                    <span>일부 소스 응답 지연: {searchData.failedSources.join(', ')}</span>
                  ) : null}
                </div>

                {filteredResults.length === 0 ? (
                  <div className={`rounded-xl border p-6 text-center ${borderCls} ${dark ? 'bg-[#1A2230]' : 'bg-white'}`}>
                    <p className="font-medium">내장 검색 소스에 일치하는 결과가 없습니다.</p>
                    <div className="mt-3 flex flex-wrap justify-center gap-2">
                      {EXTERNAL_SEARCH_ENGINES.map((eng) => (
                        <a
                          key={eng.id}
                          href={eng.buildUrl(activeSearch.query)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-[11px] font-medium text-white hover:bg-[#1E40AF]"
                        >
                          {eng.label}에서 검색
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ))}
                    </div>
                  </div>
                ) : (
                  filteredResults.map((res) => (
                    <article
                      key={res.id}
                      className={`rounded-xl border p-3.5 transition ${borderCls} ${
                        dark ? 'bg-[#1A2230] hover:border-white/25' : 'bg-white hover:border-[#CBD5E1]'
                      }`}
                    >
                      <div className={`flex items-center gap-2 text-[11px] ${mutedCls}`}>
                        <span>{res.source}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate font-mono">{res.domain}</span>
                        {res.meta && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{res.meta}</span>
                          </>
                        )}
                      </div>
                      <div className="mt-1 flex items-start justify-between gap-3">
                        <a
                          href={res.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-semibold text-[#1D4ED8] hover:underline dark:text-[#60A5FA]"
                        >
                          {res.title}
                        </a>
                        <div className="flex shrink-0 items-center gap-1">
                          {res.embeddable && (
                            <button
                              type="button"
                              onClick={() => navigate(res.url)}
                              className={`rounded border px-2 py-0.5 text-[10px] font-medium whitespace-nowrap ${borderCls} hover:bg-slate-500/10`}
                            >
                              창 안에서 열기
                            </button>
                          )}
                          <a
                            href={res.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="새 탭에서 열기"
                            className={`inline-flex h-6 w-6 items-center justify-center rounded border ${borderCls} hover:bg-slate-500/10`}
                          >
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                      <p className={`mt-1.5 text-xs leading-relaxed ${mutedCls}`}>{res.snippet}</p>
                    </article>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* Direct External Website Iframe */}
        {isExternal && !activeSearch && (
          <div className="flex h-full flex-col">
            {isLikelyBlocked ? (
              <div className="mx-auto my-auto flex max-w-md flex-col items-center gap-3 p-6 text-center text-xs">
                <Globe className="h-8 w-8 text-[#1D4ED8]" />
                <h3 className="text-base font-bold">{activeTab.title} 보안 정책 안내</h3>
                <p className={`leading-relaxed ${mutedCls}`}>
                  이 사이트는 보안 헤더로 창 내부 iframe 표시를 차단합니다. 위 주소창에 검색어를 입력하면 실시간 통합 검색(웹·뉴스·이미지·GitHub·StackOverflow·백과) 결과를 바로 볼 수 있고, 아래 버튼으로 원본 사이트도 즉시 열 수 있습니다.
                </p>
                <div className="mt-2 flex flex-wrap justify-center gap-2">
                  <a
                    href={activeTab.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E40AF]"
                  >
                    새 탭에서 열기
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => navigate('nextdoor://home')}
                    className={`rounded-lg border px-4 py-2 text-xs font-medium ${borderCls}`}
                  >
                    통합 검색 홈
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
