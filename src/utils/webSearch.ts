export type SearchCategory = 'all' | 'web' | 'images' | 'code' | 'wiki';

export interface SearchResultItem {
  id: string;
  title: string;
  url: string;
  domain: string;
  snippet: string;
  source: '웹·뉴스' | '위키백과(KO)' | 'Wikipedia(EN)' | 'GitHub' | 'StackOverflow';
  embeddable: boolean;
  meta?: string;
}

export interface ImageSearchResult {
  id: string;
  title: string;
  thumbUrl: string;
  pageUrl: string;
  width?: number;
  height?: number;
}

export interface UnifiedSearchResponse {
  query: string;
  results: SearchResultItem[];
  images: ImageSearchResult[];
  failedSources: string[];
}

function safeDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function stripHtml(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 6000): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

async function searchWikipedia(query: string, lang: 'ko' | 'en'): Promise<SearchResultItem[]> {
  const endpoint = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
    query
  )}&srlimit=5&format=json&origin=*`;
  const data = await fetchJsonWithTimeout<{
    query?: { search?: Array<{ pageid: number; title: string; snippet: string }> };
  }>(endpoint);
  return (data.query?.search || []).map((item) => {
    const url = `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/ /g, '_'))}`;
    return {
      id: `wiki-${lang}-${item.pageid}`,
      title: item.title,
      url,
      domain: `${lang}.wikipedia.org`,
      snippet: stripHtml(item.snippet || ''),
      source: lang === 'ko' ? '위키백과(KO)' : 'Wikipedia(EN)',
      embeddable: true,
    };
  });
}

async function searchHackerNewsWeb(query: string): Promise<SearchResultItem[]> {
  const endpoint = `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(query)}&tags=story&hitsPerPage=8`;
  const data = await fetchJsonWithTimeout<{
    hits?: Array<{
      objectID: string;
      title?: string;
      url?: string;
      author?: string;
      points?: number;
      created_at?: string;
      story_text?: string;
    }>;
  }>(endpoint);
  return (data.hits || [])
    .filter((h) => h.title && h.url)
    .map((h) => {
      const url = h.url as string;
      const dateStr = h.created_at ? h.created_at.slice(0, 10) : '';
      return {
        id: `hn-${h.objectID}`,
        title: h.title as string,
        url,
        domain: safeDomain(url),
        snippet: stripHtml(h.story_text || `${safeDomain(url)} 웹 문서 · 추천 ${h.points ?? 0}`),
        source: '웹·뉴스',
        embeddable: false,
        meta: dateStr,
      };
    });
}

async function searchGitHubRepos(query: string): Promise<SearchResultItem[]> {
  const endpoint = `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&per_page=5`;
  const data = await fetchJsonWithTimeout<{
    items?: Array<{
      id: number;
      full_name: string;
      html_url: string;
      description?: string;
      stargazers_count?: number;
      language?: string;
    }>;
  }>(endpoint);
  return (data.items || []).map((repo) => ({
    id: `gh-${repo.id}`,
    title: repo.full_name,
    url: repo.html_url,
    domain: 'github.com',
    snippet: repo.description || '설명 없음',
    source: 'GitHub',
    embeddable: false,
    meta: [repo.language, repo.stargazers_count !== undefined ? `★ ${repo.stargazers_count.toLocaleString()}` : null]
      .filter(Boolean)
      .join(' · '),
  }));
}

async function searchStackOverflow(query: string): Promise<SearchResultItem[]> {
  const endpoint = `https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=relevance&q=${encodeURIComponent(
    query
  )}&pagesize=5&site=stackoverflow`;
  const data = await fetchJsonWithTimeout<{
    items?: Array<{
      question_id: number;
      title: string;
      link: string;
      score?: number;
      answer_count?: number;
      tags?: string[];
    }>;
  }>(endpoint);
  return (data.items || []).map((q) => ({
    id: `so-${q.question_id}`,
    title: stripHtml(q.title),
    url: q.link,
    domain: 'stackoverflow.com',
    snippet: `답변 ${q.answer_count ?? 0}개 · 추천 ${q.score ?? 0}${q.tags?.length ? ` · ${q.tags.slice(0, 3).join(', ')}` : ''}`,
    source: 'StackOverflow',
    embeddable: false,
  }));
}

async function searchWikimediaImages(query: string): Promise<ImageSearchResult[]> {
  const endpoint = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
    query
  )}&gsrlimit=12&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=400&format=json&origin=*`;
  const data = await fetchJsonWithTimeout<{
    query?: {
      pages?: Record<
        string,
        {
          pageid: number;
          title: string;
          imageinfo?: Array<{
            thumburl?: string;
            url?: string;
            width?: number;
            height?: number;
            mime?: string;
            descriptionurl?: string;
          }>;
        }
      >;
    };
  }>(endpoint);

  const pages = Object.values(data.query?.pages || {});
  const out: ImageSearchResult[] = [];
  for (const p of pages) {
    const info = p.imageinfo?.[0];
    if (!info) continue;
    const mime = info.mime || '';
    if (!mime.startsWith('image/')) continue;
    const thumbUrl = info.thumburl || info.url;
    if (!thumbUrl) continue;
    out.push({
      id: `img-${p.pageid}`,
      title: p.title.replace(/^File:/, ''),
      thumbUrl,
      pageUrl: info.descriptionurl || info.url || thumbUrl,
      width: info.width,
      height: info.height,
    });
  }
  return out;
}

export async function runUnifiedWebSearch(query: string): Promise<UnifiedSearchResponse> {
  const trimmed = query.trim();
  if (!trimmed) {
    return { query: '', results: [], images: [], failedSources: [] };
  }

  const jobs = [
    { name: '웹·뉴스', promise: searchHackerNewsWeb(trimmed) },
    { name: '위키백과(KO)', promise: searchWikipedia(trimmed, 'ko') },
    { name: 'Wikipedia(EN)', promise: searchWikipedia(trimmed, 'en') },
    { name: 'GitHub', promise: searchGitHubRepos(trimmed) },
    { name: 'StackOverflow', promise: searchStackOverflow(trimmed) },
  ];

  const [settledResults, settledImages] = await Promise.all([
    Promise.allSettled(jobs.map((j) => j.promise)),
    searchWikimediaImages(trimmed).catch(() => [] as ImageSearchResult[]),
  ]);

  const results: SearchResultItem[] = [];
  const failedSources: string[] = [];

  settledResults.forEach((res, i) => {
    if (res.status === 'fulfilled') {
      results.push(...res.value);
    } else {
      failedSources.push(jobs[i].name);
    }
  });

  // Sort interleave: KO wiki first, then Web articles, GitHub, StackOverflow, EN wiki
  const priority: Record<SearchResultItem['source'], number> = {
    '웹·뉴스': 1,
    '위키백과(KO)': 2,
    GitHub: 3,
    StackOverflow: 4,
    'Wikipedia(EN)': 5,
  };
  results.sort((a, b) => priority[a.source] - priority[b.source]);

  return {
    query: trimmed,
    results,
    images: settledImages,
    failedSources,
  };
}

export const EXTERNAL_SEARCH_ENGINES = [
  {
    id: 'google',
    label: 'Google',
    buildUrl: (q: string) => `https://www.google.com/search?q=${encodeURIComponent(q)}`,
  },
  {
    id: 'naver',
    label: 'Naver',
    buildUrl: (q: string) => `https://search.naver.com/search.naver?query=${encodeURIComponent(q)}`,
  },
  {
    id: 'youtube',
    label: 'YouTube',
    buildUrl: (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`,
  },
  {
    id: 'bing',
    label: 'Bing',
    buildUrl: (q: string) => `https://www.bing.com/search?q=${encodeURIComponent(q)}`,
  },
  {
    id: 'duckduckgo',
    label: 'DuckDuckGo',
    buildUrl: (q: string) => `https://duckduckgo.com/?q=${encodeURIComponent(q)}`,
  },
] as const;
