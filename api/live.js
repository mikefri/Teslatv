// api/live.js — résout zonalive / cartelive vers le flux HLS (avec le Referer exigé par le fournisseur)
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';

const SITES = {
    zonalive:  { base: 'https://zonalive.click', referer: 'https://zonalive.click/' },
    cartelive: { base: 'https://cartelive.club', referer: 'https://cartelive.club/' }
};
const cache = new Map();

const get = async (url, referer, ms = 7000) => {
    const r = await fetch(url, {
        headers: { 'User-Agent': UA, 'Accept': '*/*', 'Referer': referer },
        redirect: 'follow',
        signal: AbortSignal.timeout(ms)
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.text();
};

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'no-store');
    try {
        const src = String(req.query.src || '');
        if (!/^[\w-]+\/[\w-]+$/.test(src)) return res.status(400).json({ error: 'src invalide' });

        const siteName = SITES[req.query.site] ? req.query.site : 'zonalive';
        const site = SITES[siteName];
        const key = siteName + '/' + src;

        const hit = cache.get(key);
        let m3u8;
        if (hit && hit.exp > Date.now() && !req.query.fresh) {
            m3u8 = hit.url;
        } else {
            const page = await get(site.base + '/player/' + src, site.referer);
            let inner = (page.match(/<iframe[^>]+src="([^"]+)"/i) || [])[1];
            if (!inner) throw new Error('lecteur introuvable');
            if (inner.startsWith('//')) inner = 'https:' + inner;
            const html = await get(inner, site.referer);
            const urls = [...html.matchAll(/["'](https?:[^"']+?\.m3u8[^"']*)["']/g)]
                .map(m => m[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/'));
            if (!urls.length) throw new Error('flux introuvable');
            m3u8 = urls.find(u => u.includes('edge.')) || urls[0];
            cache.set(key, { url: m3u8, exp: Date.now() + 60e3 });
        }
        return res.redirect(302, '/api/proxy?url=' + encodeURIComponent(m3u8));
    } catch (e) {
        return res.status(502).json({ error: e.message });
    }
}
