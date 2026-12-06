export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  const REPO = process.env.GH_REPO || 'mikefri/Teslatv';
  const PAT = process.env.GH_PAT;
  const H = { Authorization: 'Bearer ' + PAT, Accept: 'application/vnd.github+json', 'User-Agent': 'teslatv' };
  if (!PAT) return res.status(500).json({ error: 'Secret GH_PAT manquant sur Vercel' });

  if (req.method === 'GET') {
    const id = req.query.status;
    if (!id) return res.status(400).json({ error: 'status requis' });
    const r = await fetch(`https://api.github.com/repos/${REPO}/actions/runs/${id}`, { headers: H });
    const j = await r.json();
    return res.status(200).json({ status: j.status, conclusion: j.conclusion, url: j.html_url });
  }

  if (req.method === 'DELETE') {
    // 🗑 NOUVEAU : supprimer un fichier publié (mp4 dans une Release GitHub)
    if (req.query.asset) {
      const del = await fetch(`https://api.github.com/repos/${REPO}/releases/assets/${req.query.asset}`, { method: 'DELETE', headers: H });
      if (del.status !== 204) return res.status(502).json({ error: 'Suppression GitHub refusée (' + del.status + ')' });
      // Si la Release est vide après ça, on la supprime aussi (avec son étiquette/tag)
      const rel = req.query.release;
      if (rel) {
        const rr = await fetch(`https://api.github.com/repos/${REPO}/releases/${rel}`, { headers: H });
        if (rr.ok) {
          const rj = await rr.json();
          if (!(rj.assets || []).length) {
            await fetch(`https://api.github.com/repos/${REPO}/releases/${rel}`, { method: 'DELETE', headers: H });
            if (rj.tag_name) await fetch(`https://api.github.com/repos/${REPO}/git/refs/tags/${encodeURIComponent(rj.tag_name)}`, { method: 'DELETE', headers: H });
          }
        }
      }
      return res.status(200).json({ ok: true });
    }
    // (existant) annuler un enregistrement en cours
    const id = req.query.run;
    if (!id) return res.status(400).json({ error: 'run requis' });
    const r = await fetch(`https://api.github.com/repos/${REPO}/actions/runs/${id}/cancel`, { method: 'POST', headers: H });
    return res.status(200).json({ ok: r.status === 202 || r.status === 409 });
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'POST requis' });
  let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  const { url, title, channel, start, stop } = b || {};
  if (!url || !start || !stop) return res.status(400).json({ error: 'url/start/stop requis' });
  const now = Date.now(), wait = start - now, dur = stop - start;
  if (dur < 30000) return res.status(400).json({ error: 'Programme trop court' });
  if (dur > 4 * 3600e3) return res.status(400).json({ error: 'Durée > 4 h non supportée' });
  if (wait + dur > 5.5 * 3600e3) return res.status(400).json({ error: 'Trop loin dans le futur (> 5 h 30). Programme-le plus tard.' });

  const d = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/record.yml/dispatches`, {
    method: 'POST', headers: { ...H, 'Content-Type': 'application/json' },
    body: JSON.stringify({ ref: 'main', inputs: { url, title: title || 'Sans titre', channel: channel || 'TV', start: String(start), stop: String(stop) } })
  });
  if (d.status !== 204) return res.status(502).json({ error: 'Dispatch GitHub refusé (' + d.status + ')' });
  await new Promise(r => setTimeout(r, 2500));
  const runs = await fetch(`https://api.github.com/repos/${REPO}/actions/runs?event=workflow_dispatch&per_page=5`, { headers: H });
  const rj = await runs.json();
  const run = (rj.workflow_runs || [])[0];
  return res.status(200).json({ ok: true, run_id: run ? run.id : null, run_url: run ? run.html_url : `https://github.com/${REPO}/actions` });
}
