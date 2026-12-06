/* 🗑 TeslaTV — ajoute un bouton ✕ à chaque fichier « Publié » de la bibliothèque cloud.
   Autonome : aucun autre code à modifier. La suppression passe par /api/schedule (Vercel). */
(function(){
  var map={},lastFetch=0,fetching=false,obsTimer=null;

  function showToast(msg){
    var t=document.getElementById('toast');
    if(!t)return;
    t.textContent=msg;t.classList.add('show');
    clearTimeout(t._cdTimer);
    t._cdTimer=setTimeout(function(){t.classList.remove('show');},2600);
  }

  function refreshMap(){
    var now=Date.now();
    if(fetching||now-lastFetch<15000)return;
    fetching=true;lastFetch=now;
    fetch('https://api.github.com/repos/mikefri/Teslatv/releases?per_page=50')
      .then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json();})
      .then(function(list){
        map={};
        (Array.isArray(list)?list:[]).forEach(function(r){
          (r.assets||[]).forEach(function(a){
            if(/\.mp4$/i.test(a.name||''))map[a.browser_download_url]={aid:a.id,rid:r.id,name:r.name||a.name,url:a.browser_download_url};
          });
        });
        fetching=false;decorate();
      })
      .catch(function(){fetching=false;});
  }

  function del(info){
    if(!confirm('Supprimer définitivement « '+info.name+' » du cloud ?'))return;
    showToast('🗑 Suppression en cours…');
    fetch('/api/schedule?asset='+encodeURIComponent(info.aid)+'&release='+encodeURIComponent(info.rid),{method:'DELETE'})
      .then(function(r){return r.json().then(function(j){return{ok:r.ok&&j.ok,err:j.error};});})
      .then(function(x){
        if(!x.ok)throw new Error(x.err||'échec inconnu');
        delete map[info.url];
        showToast('🗑 Fichier supprimé du cloud.');
        var rb=document.querySelector('[data-rels-refresh]');
        if(rb)rb.click();else decorate();
      })
      .catch(function(e){showToast('⚠️ Suppression impossible : '+e.message);});
  }

  function decorate(){
    var body=document.getElementById('epgBody');
    if(!body)return;
    var rows=body.querySelectorAll('.rec-row'),needFetch=false;
    for(var i=0;i<rows.length;i++){
      var row=rows[i];
      var st=row.querySelector('.rec-st');
      if(!st||st.textContent.trim()!=='Publié')continue;
      var acts=row.querySelector('.rec-acts');
      if(!acts||acts.querySelector('.cd-del'))continue;
      var a=acts.querySelector('a[download]');
      if(!a)continue;
      var info=map[a.getAttribute('href')];
      if(!info){needFetch=true;continue;}
      (function(acts,info){
        var b=document.createElement('button');
        b.className='rec-act danger cd-del';
        b.textContent='✕';
        b.title='Supprimer ce fichier du cloud';
        b.onclick=function(e){e.stopPropagation();del(info);};
        acts.appendChild(b);
      })(acts,info);
    }
    if(needFetch)refreshMap();
  }

  var mo=new MutationObserver(function(){
    clearTimeout(obsTimer);
    obsTimer=setTimeout(decorate,150);
  });
  function start(){mo.observe(document.body,{childList:true,subtree:true});decorate();}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
