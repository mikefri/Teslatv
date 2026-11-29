// api/live.js — résout zonalive vers le flux HLS (avec le Referer exigé par le fournisseur)
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';
const HEADERS = { 'User-Agent': UA, 'Accept': '*/*', 'Referer': 'https://zonalive.click/' };
const cache = new Map();

const get = async (url, ms = 7000) => {
    const r = await fetch(url, { headers: HEADERS, redirect: 'follow', signal: AbortSignal.timeout(ms) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.text();
};

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'no-store');
    try {
        const src = String(req.query.src || '');
        if (!/^[\w-]+\/[\w-]+$/.test(src)) return res.status(400).json({ error: 'src invalide' });

        const hit = cache.get(src);
        let m3u8;
        if (hit && hit.exp > Date.now() && !req.query.fresh) {
            m3u8 = hit.url;
        } else {
            const page = await get('https://zonalive.click/player/' + src);
            let inner = (page.match(/<iframe[^>]+src="([^"]+)"/i) || [])[1];
            if (!inner) throw new Error('lecteur introuvable');
            if (inner.startsWith('//')) inner = 'https:' + inner;
            const html = await get(inner);
            const urls = [...html.matchAll(/["'](https?:\/\/[^"']+?\.m3u8[^"']*)["']/g)]
                .map(m => m[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/'));
            if (!urls.length) throw new Error('flux introuvable');
            m3u8 = urls.find(u => u.includes('edge.')) || urls[0];
            cache.set(src, { url: m3u8, exp: Date.now() + 60e3 });
        }
        return res.redirect(302, '/api/proxy?url=' + encodeURIComponent(m3u8));
    } catch (e) {
        return res.status(502).json({ error: e.message });
    }
}
