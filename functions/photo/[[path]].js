// 照片快取：網址 /photo/... 第一次向資料庫的公開照片區拿，之後由 Cloudflare 供應，省下資料庫的流量。
// 只允許公開照片區裡的圖片檔名，其他一律 404。
const UP = 'https://anpmgrnbrrjxvvizpnon.supabase.co/storage/v1/object/public/listing-photos/';
const OK = /^[0-9a-f-]{32,36}\/(t_)?[0-9A-Za-z_-]{1,60}\.(jpe?g|png|webp)$/i;
const KEEP = 2592000;   // 30 天：檔名含時間，換照片就是新檔名；刪掉的照片最久 30 天後從快取消失
const none = (s) => new Response(s === 405 ? 'Method Not Allowed' : 'Not Found', { status: s, headers: { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8' } });

export async function onRequest({ request, params, waitUntil }) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return none(405);
  const p = [].concat(params.path || []).join('/');
  if (!OK.test(p)) return none(404);
  const key = new Request(new URL('/photo/' + p, request.url).href);
  const hit = await caches.default.match(key);
  if (hit) return request.method === 'HEAD' ? new Response(null, hit) : hit;
  const r = await fetch(UP + p, { cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': KEEP, '400-599': 0 } } });
  const type = r.headers.get('Content-Type') || '';
  if (!r.ok || !/^image\/(jpeg|png|webp)/.test(type)) return none(r.status >= 500 || r.status === 402 ? 502 : 404);
  const h = new Headers({ 'Content-Type': type, 'Cache-Control': 'public, max-age=' + KEEP + ', immutable', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'" });
  const len = r.headers.get('Content-Length'); if (len) h.set('Content-Length', len);
  const out = new Response(r.body, { status: 200, headers: h });
  waitUntil(caches.default.put(key, out.clone()));
  return request.method === 'HEAD' ? new Response(null, out) : out;
}
