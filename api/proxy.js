// api/proxy.js — TeslaTV : aiguillage vers le Worker Cloudflare
// Toute la logique (m3u8, MPD, segments) vit dans le Worker, plus aucun octet vidéo chez Vercel.
const WORKER = 'https://fancy-cloud-4049.mikefri-app.workers.dev';

export default function handler(req, res) {
    if (req.method === 'OPTIONS') {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', '*');
        return res.status(200).end();
    }

    const { url } = req.query;
    if (!url) return res.status(400).json({ error: 'Missing url' });

    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'no-store');
    return res.redirect(302, WORKER + '/?url=' + encodeURIComponent(url));
}
