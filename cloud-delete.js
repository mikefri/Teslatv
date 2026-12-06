/* 🗑 TeslaTV — Suppression cloud v2 : confirmation stylée + toasts animés.
   Fichier autonome (remplace l'ancienne version de cloud-delete.js).
   ✕ sur chaque fichier « Publié » → carte de confirmation assortie à l'app
   (fini le popup blanc du navigateur) → toast chargement → succès / erreur,
   ligne qui s'efface en douceur, liste rafraîchie automatiquement. */
(function(){
  'use strict';
  if(window.__cdLoaded)return;window.__cdLoaded=1;
  var map={},lastFetch=0,fetching=false,obsTimer=null,deleted={},modalOpen=false;

  var ICONS={
    trash:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>',
    check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>',
    alert:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>'
  };

  var CSS=`
#cd-toasts{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(22px + env(safe-area-inset-bottom,0px));z-index:10006;display:flex;flex-direction:column;align-items:center;gap:10px;width:min(440px,calc(100vw - 28px));pointer-events:none;}
.cd-toast{pointer-events:auto;position:relative;overflow:hidden;display:flex;align-items:center;gap:12px;width:100%;padding:13px 14px;border-radius:14px;background:linear-gradient(160deg,rgba(30,39,56,.96),rgba(13,17,28,.97));border:1px solid rgba(255,255,255,.1);box-shadow:0 14px 44px rgba(0,0,0,.55);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);opacity:0;transform:translateY(16px) scale(.97);transition:opacity .28s cubic-bezier(.2,.9,.3,1.2),transform .28s cubic-bezier(.2,.9,.3,1.2),border-color .3s ease;}
.cd-toast.cd-in{opacity:1;transform:none;}
.cd-toast.cd-out{opacity:0;transform:translateY(10px) scale(.96);}
.cd-ic{flex:none;width:38px;height:38px;border-radius:11px;display:flex;align-items:center;justify-content:center;}
.cd-ic svg{width:20px;height:20px;}
.cd-tx{flex:1;min-width:0;}
.cd-tt{font-weight:700;font-size:.92rem;color:#fff;}
.cd-sb{font-size:.76rem;color:#8b93a7;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.cd-x{flex:none;width:26px;height:26px;border-radius:8px;border:none;background:rgba(255,255,255,.06);color:#8b93a7;cursor:pointer;font-size:12px;line-height:1;}
.cd-x:hover{background:rgba(255,255,255,.14);color:#fff;}
.cd-bar{position:absolute;left:0;bottom:0;height:3px;width:100%;transform-origin:left;}
.cd-toast[data-t=loading]{border-color:rgba(0,217,255,.35);}
.cd-toast[data-t=loading] .cd-ic{background:rgba(0,217,255,.12);color:#00d9ff;box-shadow:0 0 18px rgba(0,217,255,.25);}
.cd-toast[data-t=loading] .cd-bar{width:40%;background:linear-gradient(90deg,transparent,#00d9ff,transparent);animation:cd-scan 1.1s ease-in-out infinite;}
.cd-toast[data-t=success]{border-color:rgba(47,230,167,.4);}
.cd-toast[data-t=success] .cd-ic{background:rgba(47,230,167,.12);color:#2fe6a7;box-shadow:0 0 18px rgba(47,230,167,.3);}
.cd-toast[data-t=error]{border-color:rgba(255,59,59,.45);}
.cd-toast[data-t=error] .cd-ic{background:rgba(255,59,59,.12);color:#ff5c5c;box-shadow:0 0 18px rgba(255,59,59,.3);}
.cd-toast[data-t=error] .cd-sb{white-space:normal;}
.cd-toast[data-t=success] .cd-ic svg,.cd-toast[data-t=error] .cd-ic svg{animation:cd-pop .35s cubic-bezier(.2,.9,.3,1.4);}
.cd-spin{display:block;width:18px;height:18px;border-radius:50%;border:2.5px solid rgba(0,217,255,.2);border-top-color:#00d9ff;animation:cd-rot .7s linear infinite;}
@keyframes cd-rot{to{transform:rotate(360deg);}}
@keyframes cd-scan{0%{left:-40%;}100%{left:100%;}}
@keyframes cd-bar{from{transform:scaleX(1);}to{transform:scaleX(0);}}
@keyframes cd-pop{0%{transform:scale(.5);}60%{transform:scale(1.15);}100%{transform:scale(1);}}
#cd-scrim{position:fixed;inset:0;z-index:10005;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(4,7,14,.66);backdrop-filter:blur(8px) saturate(1.2);-webkit-backdrop-filter:blur(8px) saturate(1.2);opacity:0;transition:opacity .22s ease;}
#cd-scrim.cd-in{opacity:1;}
.cd-card{position:relative;overflow:auto;width:min(430px,100%);max-height:85vh;max-height:calc(100dvh - 40px);border-radius:20px;background:radial-gradient(120% 110px at 50% 0%,rgba(255,59,59,.16),transparent 70%),linear-gradient(165deg,#1a2234 0%,#101625 55%,#0b101d 100%);border:1px solid rgba(255,59,59,.28);box-shadow:0 30px 80px rgba(0,0,0,.6),0 0 60px rgba(255,59,59,.08),inset 0 1px 0 rgba(255,255,255,.06);padding:26px 24px 22px;text-align:center;transform:translateY(14px) scale(.94);opacity:0;transition:transform .26s cubic-bezier(.2,.9,.25,1.25),opacity .2s ease;}
#cd-scrim.cd-in .cd-card{transform:none;opacity:1;}
.cd-card::-webkit-scrollbar{width:8px;}
.cd-card::-webkit-scrollbar-track{background:rgba(255,255,255,.04);}
.cd-card::-webkit-scrollbar-thumb{background:rgba(255,59,59,.35);border-radius:4px;}
.cd-badge{width:64px;height:64px;margin:0 auto 14px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 35% 30%,rgba(255,90,90,.28),rgba(255,59,59,.12));border:1px solid rgba(255,59,59,.45);color:#ff5c5c;box-shadow:0 0 30px rgba(255,59,59,.3),inset 0 0 18px rgba(255,59,59,.12);position:relative;}
.cd-badge::after{content:'';position:absolute;inset:-7px;border-radius:50%;border:1px solid rgba(255,59,59,.25);animation:cd-pulse 1.8s ease-out infinite;}
@keyframes cd-pulse{0%{transform:scale(.9);opacity:.9;}100%{transform:scale(1.25);opacity:0;}}
.cd-badge svg{width:28px;height:28px;}
.cd-h{font-family:'Syne',sans-serif;font-weight:800;font-size:1.28rem;color:#fff;margin-bottom:6px;}
.cd-p{font-size:.85rem;color:#8b93a7;margin-bottom:16px;}
.cd-file{display:flex;align-items:center;gap:11px;text-align:left;background:rgba(5,9,17,.6);border:1px solid rgba(255,255,255,.08);border-radius:13px;padding:12px 14px;margin-bottom:14px;}
.cd-file-ic{flex:none;width:38px;height:38px;border-radius:10px;background:rgba(0,217,255,.1);border:1px solid rgba(0,217,255,.25);display:flex;align-items:center;justify-content:center;font-size:17px;}
.cd-file-n{font-weight:700;font-size:.9rem;color:#fff;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}
.cd-file-m{font-size:.74rem;color:#8b93a7;margin-top:3px;}
.cd-warn{display:flex;align-items:center;justify-content:center;gap:7px;font-size:.76rem;color:#ffb700;background:rgba(255,183,0,.07);border:1px solid rgba(255,183,0,.22);border-radius:9px;padding:8px 10px;margin-bottom:18px;}
.cd-warn svg{width:14px;height:14px;flex:none;}
.cd-btns{display:flex;gap:10px;}
.cd-btn{flex:1;min-height:46px;border-radius:12px;font-family:'Inter',sans-serif;font-weight:700;font-size:.92rem;cursor:pointer;transition:transform .15s ease,box-shadow .15s ease,background .15s ease;display:flex;align-items:center;justify-content:center;gap:8px;touch-action:manipulation;}
.cd-btn:active{transform:scale(.97);}
.cd-cancel{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.14);color:#c6cbd9;}
.cd-cancel:hover{background:rgba(255,255,255,.1);color:#fff;}
.cd-danger{background:linear-gradient(135deg,#ff4d4d,#d92626);border:1px solid rgba(255,120,120,.55);color:#fff;box-shadow:0 8px 24px rgba(255,59,59,.35);}
.cd-danger:hover{box-shadow:0 10px 30px rgba(255,59,59,.5);transform:translateY(-1px);}
.cd-danger svg{width:16px;height:16px;}
.cd-del:hover{box-shadow:0 0 14px rgba(255,59,59,.45);}
.cd-del .cd-spin{width:13px;height:13px;border-width:2px;border-color:rgba(255,59,59,.25);border-top-color:#ff5c5c;}
.cd-row-busy{opacity:.55;}
.cd-row-busy .rec-act{pointer-events:none;}
@media (prefers-reduced-motion:reduce){.cd-toast,.cd-card,#cd-scrim{transition:none!important;}.cd-badge::after,.cd-spin,.cd-bar,.cd-ic svg{animation:none!important;}}
`;
  var style=document.createElement('style');style.id='cd-style';style.textContent=CSS;document.head.appendChild(style);

  function fmtSize(b){if(!b)return '';if(b>=1073741824)return (b/1073741824).toFixed(2)+' Go';return (b/1048576).toFixed(1)+' Mo';}
  function fileMeta(info){
    var p=[];if(info.size)p.push(fmtSize(info.size));
    if(info.date){try{p.push(new Date(info.date).toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'}));}catch(e){}}
    return p.join(' · ')||'Fichier publié sur GitHub';
  }

  /* ---------- toasts ---------- */
  function toastBox(){
    var box=document.getElementById('cd-toasts');
    if(!box){box=document.createElement('div');box.id='cd-toasts';document.body.appendChild(box);}
    return box;
  }
  function makeToast(type,title,sub,duration){
    var box=toastBox();
    while(box.children.length>=3)box.removeChild(box.firstChild);
    var t=document.createElement('div');t.className='cd-toast';
    t.innerHTML='<div class="cd-ic"></div><div class="cd-tx"><div class="cd-tt"></div><div class="cd-sb"></div></div><button class="cd-x" title="Fermer">✕</button>';
    var timer=null;
    function close(){
      if(timer){clearTimeout(timer);timer=null;}
      if(!t.parentNode)return;
      t.classList.remove('cd-in');t.classList.add('cd-out');
      setTimeout(function(){if(t.parentNode)t.parentNode.removeChild(t);},260);
    }
    function set(ty,ti,su,du){
      if(timer){clearTimeout(timer);timer=null;}
      t.setAttribute('data-t',ty);
      t.querySelector('.cd-ic').innerHTML=ty==='loading'?'<span class="cd-spin"></span>':(ty==='success'?ICONS.check:ICONS.alert);
      t.querySelector('.cd-tt').textContent=ti;
      var sb=t.querySelector('.cd-sb');sb.textContent=su||'';sb.style.display=su?'':'none';
      var old=t.querySelector('.cd-bar');if(old)old.parentNode.removeChild(old);
      var bar=document.createElement('i');bar.className='cd-bar';t.appendChild(bar);
      if(du>0){
        bar.style.background=ty==='success'?'linear-gradient(90deg,#2fe6a7,#00d9ff)':'linear-gradient(90deg,#ff3b3b,#ff7a45)';
        bar.style.animation='cd-bar '+du+'ms linear forwards';
        timer=setTimeout(close,du);
      }
    }
    t.querySelector('.cd-x').onclick=close;
    box.appendChild(t);
    set(type,title,sub,duration);
    requestAnimationFrame(function(){requestAnimationFrame(function(){t.classList.add('cd-in');});});
    return {set:set,close:close};
  }

  /* ---------- carte de confirmation ---------- */
  function askDelete(info,onYes){
    if(modalOpen)return;modalOpen=true;
    var scrim=document.createElement('div');scrim.id='cd-scrim';
    scrim.innerHTML='<div class="cd-card" role="dialog" aria-modal="true" aria-labelledby="cd-h">'
      +'<div class="cd-badge">'+ICONS.trash+'</div>'
      +'<div class="cd-h" id="cd-h">Supprimer du cloud ?</div>'
      +'<div class="cd-p">Ce fichier sera retiré de GitHub et de la bibliothèque.</div>'
      +'<div class="cd-file"><div class="cd-file-ic">📼</div><div style="min-width:0"><div class="cd-file-n"></div><div class="cd-file-m"></div></div></div>'
      +'<div class="cd-warn">'+ICONS.alert+'<span>Action définitive — pas de corbeille.</span></div>'
      +'<div class="cd-btns"><button class="cd-btn cd-cancel">Annuler</button><button class="cd-btn cd-danger">'+ICONS.trash+'Supprimer</button></div>'
      +'</div>';
    scrim.querySelector('.cd-file-n').textContent=info.name;
    scrim.querySelector('.cd-file-m').textContent=fileMeta(info);
    document.body.appendChild(scrim);
    requestAnimationFrame(function(){requestAnimationFrame(function(){scrim.classList.add('cd-in');});});
    var closing=false;
    function onKey(e){if(e.key==='Escape'){e.stopPropagation();close(false);}}
    function close(yes){
      if(closing)return;closing=true;
      document.removeEventListener('keydown',onKey,true);
      scrim.classList.remove('cd-in');
      setTimeout(function(){if(scrim.parentNode)scrim.parentNode.removeChild(scrim);modalOpen=false;if(yes)onYes();},200);
    }
    document.addEventListener('keydown',onKey,true);
    scrim.addEventListener('click',function(e){if(e.target===scrim)close(false);});
    scrim.querySelector('.cd-cancel').onclick=function(){close(false);};
    scrim.querySelector('.cd-danger').onclick=function(){close(true);};
    setTimeout(function(){var c=scrim.querySelector('.cd-cancel');if(c)c.focus();},80);
  }

  /* ---------- suppression ---------- */
  function collapseRow(row,done){
    if(!row||!row.parentNode){done();return;}
    row.style.height=row.offsetHeight+'px';row.style.overflow='hidden';
    void row.offsetHeight;
    row.style.transition='height .34s cubic-bezier(.4,0,.2,1),opacity .3s ease,transform .34s ease,margin .34s ease,padding .34s ease';
    row.style.height='0px';row.style.opacity='0';row.style.transform='translateX(22px)';
    row.style.marginTop='0';row.style.marginBottom='0';row.style.paddingTop='0';row.style.paddingBottom='0';row.style.borderWidth='0';
    setTimeout(done,360);
  }
  function startDelete(info,row,btn){
    btn.innerHTML='<span class="cd-spin"></span>';
    if(row)row.classList.add('cd-row-busy');
    var t=makeToast('loading','Suppression en cours…',info.name,0);
    fetch('/api/schedule?asset='+encodeURIComponent(info.aid)+'&release='+encodeURIComponent(info.rid),{method:'DELETE'})
      .then(function(r){return r.json().then(function(j){return{ok:r.ok&&j.ok,err:j.error};});})
      .then(function(x){
        if(!x.ok)throw new Error(x.err||'échec inconnu');
        deleted[info.url]=1;delete map[info.url];
        t.set('success','Fichier supprimé du cloud',info.name,4200);
        collapseRow(row,function(){
          var rb=document.querySelector('[data-rels-refresh]');
          if(rb)rb.click();
          decorate();
        });
      })
      .catch(function(e){
        btn.textContent='✕';
        if(row)row.classList.remove('cd-row-busy');
        t.set('error','Suppression impossible',String(e.message||e),6500);
      });
  }

  /* ---------- bibliothèque : bouton ✕ ---------- */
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
            if(/\.mp4$/i.test(a.name||''))map[a.browser_download_url]={aid:a.id,rid:r.id,name:r.name||a.name,url:a.browser_download_url,size:a.size||0,date:a.created_at||r.published_at||r.created_at};
          });
        });
        fetching=false;decorate();
      })
      .catch(function(){fetching=false;});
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
      if(!acts)continue;
      var a=acts.querySelector('a[download]');
      var url=a&&a.getAttribute('href');
      if(url&&deleted[url]){row.style.display='none';continue;}
      if(acts.querySelector('.cd-del'))continue;
      if(!url)continue;
      var info=map[url];
      if(!info){needFetch=true;continue;}
      (function(row,acts,info){
        var b=document.createElement('button');
        b.className='rec-act danger cd-del';
        b.textContent='✕';
        b.title='Supprimer ce fichier du cloud';
        b.onclick=function(e){e.stopPropagation();askDelete(info,function(){startDelete(info,row,b);});};
        acts.appendChild(b);
      })(row,acts,info);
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
