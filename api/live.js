// api/live.js — résout un lien zonalive vers le flux HLS (via le proxy) ou vers la page lecteur (repli iframe)
const UA = 'Mozilla/5.0'; // IDENTIQUE à api/proxy.js : le jeton doit être généré et consommé avec la même signature
const HEADERS = { 'User-Agent': UA, 'Accept': '*/*' };
const cache = new Map();

const get = async (url, ms = 7000) => {
    const r = await fetch(url, { headers: HEADERS, redirect: 'follow', signal: AbortSignal.timeout(ms) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.text();
};

async function resolvePage(src) {
    const hit = cache.get('page:' + src);
    if (hit && hit.exp > Date.now()) return hit.url;
    const page = await get('https://zonalive.click/player/' + src);
    let inner = (page.match(/<iframe[^>]+src="([^"]+)"/i) || [])[1];
    if (!inner) throw new Error('lecteur introuvable');
    if (inner.startsWith('//')) inner = 'https:' + inner;
    cache.set('page:' + src, { url: inner, exp: Date.now() + 3600e3 });
    return inner;
}

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'no-store');
    try {
        // Mode repli : renvoie l'URL du lecteur interne (chargé par le navigateur de l'utilisateur)
        if (req.query.page) {
            const src = String(req.query.page);
            if (!/^[\w-]+\/[\w-]+$/.test(src)) return res.status(400).json({ error: 'src invalide' });
            return res.status(200).json({ page: await resolvePage(src) });
        }
        // Mode direct : jeton frais généré côté serveur, puis flux entièrement servi via /api/proxy
        const src = String(req.query.src || '');
        if (!/^[\w-]+\/[\w-]+$/.test(src)) return res.status(400).json({ error: 'src invalide' });
        const hit = cache.get('m3u8:' + src);
        let m3u8;
        if (hit && hit.exp > Date.now() && !req.query.fresh) {
            m3u8 = hit.url;
        } else {
            const html = await get(await resolvePage(src));
            const urls = [...html.matchAll(/["'](https?:\/\/[^"']+?\.m3u8[^"']*)["']/g)]
                .map(m => m[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/'));
            if (!urls.length) throw new Error('flux introuvable');
            m3u8 = urls.find(u => u.includes('edge.')) || urls[0];
            cache.set('m3u8:' + src, { url: m3u8, exp: Date.now() + 60e3 });
        }
        return res.redirect(302, '/api/proxy?url=' + encodeURIComponent(m3u8));
    } catch (e) {
        return res.status(502).json({ error: e.message });
    }
}
