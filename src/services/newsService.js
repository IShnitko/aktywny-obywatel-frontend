// newsService.js — PRAWDZIWE aktualności Wrocławia z oficjalnego kanału RSS
// miasta (https://www.wroclaw.pl/dla-mieszkanca/rss, komunikacja: /komunikacja/rss).
// Portal wroclaw.pl nie wysyła nagłówków CORS, więc odczyt idzie przez publiczne
// proxy RSS→JSON (rss2json) lub raw-proxy allOrigins + DOMParser. Gdy obie
// ścieżki zawiodą (brak sieci / limit proxy) — sekcja rendersuje fallback
// z prawdziwymi wiadomościami zapisanymi w src/data/wroclawNews.js.
import { WROCLAW_NEWS_FALLBACK } from '../data/wroclawNews';

const FEEDS = [
    'https://www.wroclaw.pl/dla-mieszkanca/rss',
    'https://www.wroclaw.pl/komunikacja/rss',
];

// Słowa kluczowe miejskie — podświetlamy tematy najbliższe portalo-wi
const INFRA_KEYWORDS = ['remont', 'drog', 'tramwaj', 'autobus', 'mpk', 'woda', 'mpwik',
    'zieleń', 'park', 'ekosystem', 'zgłosz', 'oświetlen', 'odpad', 'sprzątan',
    'inwestycj', 'budow', 'asfalt', 'chodnik', 'ulic', 'kolejk', 'wywóz', 'śmieci'];

const decode = (text) => {
    if (!text) return '';
    const el = document.createElement('textarea');
    el.innerHTML = String(text);
    return el.value.replace(/\s+/g, ' ').trim();
};

const stripHtml = (html) => decode(String(html ?? '').replace(/<[^>]+>/g, ''));

const fmtDate = (value) => {
    try {
        const d = new Date(value);
        if (Number.isNaN(d.getTime())) return '';
        return d.toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' });
    } catch {
        return '';
    }
};

/** Ścieżka 1: rss2json (JSON, bez klucza w warstwie darmowej). */
const fetchViaRss2Json = async (feedUrl) => {
    const res = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feedUrl)}&count=15`, {
        signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) throw new Error(`rss2json ${res.status}`);
    const data = await res.json();
    if (data.status !== 'ok' || !Array.isArray(data.items)) throw new Error('rss2json bad payload');
    return data.items.map((it) => ({
        title: decode(it.title),
        excerpt: stripHtml(it.description || it.content || '').slice(0, 240),
        url: it.link,
        source: new URL(feedUrl).hostname.replace('www.', ''),
        date: fmtDate(it.pubDate),
        dateIso: it.pubDate,
        tag: 'MIASTO',
        photoUrl: (it.thumbnail || (it.enclosure?.link) || ''),
        photoAttribution: '',
    }));
};

/** Ścieżka 2: allOrigins raw + DOMParser (w razie limitu rss2json). */
const fetchViaAllOrigins = async (feedUrl) => {
    const res = await fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(feedUrl)}`, {
        signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) throw new Error(`allorigins ${res.status}`);
    const xml = await res.text();
    const doc = new DOMParser().parseFromString(xml, 'text/xml');
    const items = [...doc.querySelectorAll('item')].slice(0, 15);
    if (items.length === 0) throw new Error('allorigins empty feed');
    return items.map((it) => ({
        title: decode(it.querySelector('title')?.textContent),
        excerpt: stripHtml(it.querySelector('description')?.textContent || '').slice(0, 240),
        url: it.querySelector('link')?.textContent?.trim(),
        source: 'wroclaw.pl',
        date: fmtDate(it.querySelector('pubDate')?.textContent),
        dateIso: it.querySelector('pubDate')?.textContent,
        tag: 'MIASTO',
        photoUrl: '',
        photoAttribution: '',
    }));
};

/** Priorytet tematów miejskich (sortowanie po dopasowaniu słów kluczowych). */
const infraScore = (item) => {
    const haystack = `${item.title} ${item.excerpt}`.toLowerCase();
    return INFRA_KEYWORDS.reduce((acc, kw) => (haystack.includes(kw) ? acc + 1 : acc), 0);
};

let cache = { at: 0, items: null };
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minut

/**
 * Główny dostęp do aktualności. Zwraca listę realnych wiadomości Wrocławia;
 * przy każdym błędzie sieci — zbudowany z feedu fallback (2026-11).
 * @param {number} limit
 */
export const getWroclawNews = async (limit = 9) => {
    if (cache.items && Date.now() - cache.at < CACHE_TTL_MS) {
        return cache.items.slice(0, limit);
    }
    const collected = [];
    for (const feed of FEEDS) {
        for (const loader of [fetchViaRss2Json, fetchViaAllOrigins]) {
            try {
                // eslint-disable-next-line no-await-in-loop
                const items = await loader(feed);
                if (items.length > 0) {
                    collected.push(...items);
                    break; // ten feed zadziałał — kolejny loader niepotrzebny
                }
            } catch { /* próbujemy kolejnej ścieżki */ }
        }
    }
    // deduplikacja po tytule + sort: najpierw tematy miejskie, potem data
    const seen = new Set();
    const unique = collected.filter((n) => {
        if (!n.title || seen.has(n.title)) return false;
        seen.add(n.title);
        return true;
    });
    unique.sort((a, b) => infraScore(b) - infraScore(a)
        || new Date(b.dateIso || 0) - new Date(a.dateIso || 0));

    const result = unique.length > 0 ? unique : WROCLAW_NEWS_FALLBACK;
    cache = { at: Date.now(), items: result };
    return result.slice(0, limit);
};

export default { getWroclawNews };
