/* 📡 TeslaTV — Scan par host pour generateur.html.
   Détecte les URLs m3u8 et les hosts présents dans la page, propose les edges
   Redge (r, n-2-1, n-2-2, n-5-1, n-5-2) et les hosts SFR, puis teste chaque
   chaîne sur chaque host coché via /api/proxy. Export JSON des flux trouvés. */
(function(){
  'use strict';
  if(window.__shLoaded)return;window.__shLoaded=1;

  var EDGES=['r','n-2-1','n-2-2','n-5-1','n-5-2'];
  var seeds=[],patterns=[],hosts=[],manual=[],results=[];
  var running=false,stopFlag=false,queue=[],active=0,done=0,total=0,ctrls=[];
  var CONC=4,TIMEOUT=10000,expand=true,onlyOk=false;
  var proxyBase=location.origin+'/api/proxy?url=';
  if(location.hostname.endsWith('github.io'))proxyBase='https://teslatv01.vercel.app/api/proxy?url=';
  var hlsInst=null;

  if(!document.getElementById('sh-fonts')){
    var f=document.createElement('link');f.id='sh-fonts';f.rel='stylesheet';
    f.href='https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=Inter:wght@400;600;700&display=swap';
    document.head.appendChild(f);
  }

  var CSS=`
#sh-fab{position:fixed;right:18px;bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:99990;display:flex;align-items:center;gap:9px;padding:13px 18px;border-radius:999px;border:1px solid rgba(0,217,255,.5);background:linear-gradient(135deg,rgba(0,217,255,.18),rgba(21,27,43,.95));color:#33e3ff;font-family:'Inter',sans-serif;font-weight:700;font-size:.9rem;cursor:pointer;box-shadow:0 10px 30px rgba(0,0,0,.5),0 0 24px rgba(0,217,255,.25);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);transition:transform .15s ease,box-shadow .15s ease;}
#sh-fab:hover{transform:translateY(-2px);box-shadow:0 14px 36px rgba(0,0,0,.55),0 0 34px rgba(0,217,255,.4);}
#sh-fab:active{transform:scale(.96);}
#sh-fab .sh-radar{width:10px;height:10px;border-radius:50%;background:#00d9ff;box-shadow:0 0 0 0 rgba(0,217,255,.6);animation:sh-ping 1.8s ease-out infinite;}
@keyframes sh-ping{0%{box-shadow:0 0 0 0 rgba(0,217,255,.55);}100%{box-shadow:0 0 0 12px rgba(0,217,255,0);}}
#sh-overlay{position:fixed;inset:0;z-index:99991;display:none;flex-direction:column;background:rgba(4,7,14,.72);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);}
#sh-overlay.open{display:flex;}
.sh-panel{display:flex;flex-direction:column;width:min(1180px,100%);height:100%;margin:0 auto;background:linear-gradient(180deg,#101625,#0a0e17);border-left:1px solid rgba(255,255,255,.07);border-right:1px solid rgba(255,255,255,.07);}
.sh-head{display:flex;align-items:center;gap:14px;padding:16px 20px;border-bottom:1px solid rgba(255,255,255,.08);background:linear-gradient(180deg,#1a2234,#141b2c);}
.sh-title{font-family:'Syne',sans-serif;font-weight:800;font-size:1.3rem;background:linear-gradient(90deg,#fff,#00d9ff);-webkit-background-clip:text;-webkit-text-fill-color:transparent;}
.sh-sub{font-size:.75rem;color:#8b93a7;}
.sh-x{margin-left:auto;width:38px;height:38px;border-radius:10px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#c6cbd9;font-size:15px;cursor:pointer;}
.sh-x:hover{background:rgba(255,59,59,.15);border-color:rgba(255,59,59,.5);color:#ff5c5c;}
.sh-tools{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:12px 20px;border-bottom:1px solid rgba(255,255,255,.07);}
.sh-chip{padding:6px 12px;border-radius:999px;border:1px solid rgba(0,217,255,.3);background:rgba(0,217,255,.07);color:#33e3ff;font-size:.75rem;font-weight:700;font-variant-numeric:tabular-nums;}
.sh-btn{min-height:40px;padding:0 16px;border-radius:11px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#c6cbd9;font-family:'Inter',sans-serif;font-weight:700;font-size:.84rem;cursor:pointer;transition:all .15s ease;display:inline-flex;align-items:center;gap:7px;}
.sh-btn:hover{background:rgba(255,255,255,.1);color:#fff;}
.sh-btn:active{transform:scale(.96);}
.sh-btn:disabled{opacity:.45;cursor:default;}
.sh-btn.primary{background:linear-gradient(135deg,#00d9ff,#0090c8);border-color:rgba(120,230,255,.55);color:#04121a;box-shadow:0 6px 20px rgba(0,217,255,.3);}
.sh-btn.primary:hover{box-shadow:0 8px 26px rgba(0,217,255,.45);}
.sh-btn.danger{border-color:rgba(255,59,59,.45);color:#ff5c5c;background:rgba(255,59,59,.08);}
.sh-btn.ok{border-color:rgba(47,230,167,.45);color:#2fe6a7;background:rgba(47,230,167,.08);}
.sh-prog{flex:1 1 160px;min-width:140px;height:8px;border-radius:4px;background:rgba(255,255,255,.08);overflow:hidden;}
.sh-prog i{display:block;height:100%;width:0;background:linear-gradient(90deg,#00d9ff,#2fe6a7);box-shadow:0 0 10px rgba(0,217,255,.5);transition:width .25s ease;}
.sh-ptxt{font-size:.74rem;color:#8b93a7;font-variant-numeric:tabular-nums;min-width:110px;}
.sh-body{flex:1;display:flex;min-height:0;}
.sh-left{width:320px;flex:none;overflow-y:auto;padding:14px;border-right:1px solid rgba(255,255,255,.07);}
.sh-right{flex:1;overflow-y:auto;padding:14px;}
.sh-left::-webkit-scrollbar,.sh-right::-webkit-scrollbar,.sh-paste::-webkit-scrollbar{width:8px;}
.sh-left::-webkit-scrollbar-thumb,.sh-right::-webkit-scrollbar-thumb,.sh-paste::-webkit-scrollbar-thumb{background:rgba(0,217,255,.3);border-radius:4px;}
.sh-left::-webkit-scrollbar-track,.sh-right::-webkit-scrollbar-track{background:rgba(255,255,255,.03);}
.sh-h{font-family:'Syne',sans-serif;font-weight:700;font-size:.82rem;color:#8b93a7;text-transform:uppercase;letter-spacing:.08em;margin:14px 4px 8px;}
.sh-h:first-child{margin-top:0;}
.sh-host{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.09);background:rgba(255,255,255,.03);margin-bottom:7px;cursor:pointer;transition:all .15s ease;}
.sh-host:hover{border-color:rgba(0,217,255,.4);background:rgba(0,217,255,.06);}
.sh-host input{accent-color:#00d9ff;width:17px;height:17px;flex:none;cursor:pointer;}
.sh-host-n{font-size:.8rem;font-weight:600;color:#e7ebf5;word-break:break-all;line-height:1.3;}
.sh-host-g{font-size:.64rem;color:#33e3ff;background:rgba(0,217,255,.1);border:1px solid rgba(0,217,255,.25);padding:2px 7px;border-radius:999px;margin-left:auto;flex:none;}
.sh-row{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.03);margin-bottom:7px;}
.sh-row.ok{border-color:rgba(47,230,167,.35);background:rgba(47,230,167,.05);}
.sh-row.ko{opacity:.6;}
.sh-dot{width:9px;height:9px;border-radius:50%;flex:none;}
.sh-row.ok .sh-dot{background:#2fe6a7;box-shadow:0 0 10px rgba(47,230,167,.6);}
.sh-row.ko .sh-dot{background:#ff3b3b;}
.sh-row.wait .sh-dot{background:#ffb700;animation:sh-ping 1.2s ease-out infinite;}
.sh-info{flex:1;min-width:0;}
.sh-name{font-size:.85rem;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.sh-url{font-size:.68rem;color:#8b93a7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;}
.sh-ms{flex:none;font-size:.7rem;font-weight:700;color:#2fe6a7;background:rgba(47,230,167,.1);border:1px solid rgba(47,230,167,.3);padding:3px 8px;border-radius:999px;font-variant-numeric:tabular-nums;}
.sh-row.ko .sh-ms{color:#ff5c5c;background:rgba(255,59,59,.08);border-color:rgba(255,59,59,.3);}
.sh-mini{flex:none;width:32px;height:32px;border-radius:9px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:#c6cbd9;cursor:pointer;font-size:13px;}
.sh-mini:hover{background:rgba(0,217,255,.15);border-color:rgba(0,217,255,.4);color:#33e3ff;}
.sh-group{margin-bottom:16px;}
.sh-group-h{display:flex;align-items:center;gap:10px;font-family:'Syne',sans-serif;font-weight:700;font-size:.95rem;color:#fff;margin-bottom:9px;padding-bottom:7px;border-bottom:1px solid rgba(255,255,255,.08);}
.sh-group-c{font-size:.72rem;color:#2fe6a7;font-weight:700;}
.sh-group-t{font-size:.72rem;color:#8b93a7;font-weight:400;}
#sh-results.sh-only-ok .sh-row.ko,#sh-results.sh-only-ok .sh-row.wait{display:none;}
.sh-empty{padding:34px 20px;text-align:center;color:#8b93a7;font-size:.85rem;line-height:1.6;}
.sh-paste{width:100%;min-height:84px;resize:vertical;background:rgba(5,9,17,.7);border:1px solid rgba(0,217,255,.25);border-radius:12px;color:#fff;font-family:'Inter',sans-serif;font-size:.8rem;padding:11px 12px;}
.sh-paste:focus{outline:none;border-color:#00d9ff;box-shadow:0 0 0 3px rgba(0,217,255,.14);}
.sh-add{display:flex;gap:8px;margin-top:8px;}
.sh-add input{flex:1;min-width:0;background:rgba(5,9,17,.7);border:1px solid rgba(255,255,255,.14);border-radius:11px;color:#fff;font-size:.8rem;padding:10px 12px;font-family:'Inter',sans-serif;}
.sh-add input:focus{outline:none;border-color:#00d9ff;}
.sh-set{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 20px;border-top:1px solid rgba(255,255,255,.07);font-size:.72rem;color:#8b93a7;}
.sh-set input{background:rgba(5,9,17,.7);border:1px solid rgba(255,255,255,.12);border-radius:8px;color:#c6cbd9;font-size:.72rem;padding:6px 8px;font-family:'Inter',sans-serif;}
.sh-set input:focus{outline:none;border-color:#00d9ff;}
.sh-set .sh-p{flex:1;min-width:200px;}
.sh-set .sh-n{width:64px;}
.sh-note{color:#ffb700;}
#sh-toasts{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(24px + env(safe-area-inset-bottom,0px));z-index:99995;display:flex;flex-direction:column;align-items:center;gap:10px;width:min(440px,calc(100vw - 28px));pointer-events:none;}
.sh-toast{pointer-events:auto;display:flex;align-items:center;gap:10px;width:100%;padding:12px 14px;border-radius:14px;background:linear-gradient(160deg,rgba(30,39,56,.97),rgba(13,17,28,.98));border:1px solid rgba(0,217,255,.35);box-shadow:0 14px 44px rgba(0,0,0,.55);color:#fff;font-size:.85rem;font-weight:600;opacity:0;transform:translateY(14px);transition:all .28s cubic-bezier(.2,.9,.3,1.2);}
.sh-toast.in{opacity:1;transform:none;}
.sh-toast.out{opacity:0;transform:translateY(10px);}
.sh-toast.ok{border-color:rgba(47,230,167,.45);}
.sh-toast.err{border-color:rgba(255,59,59,.5);}
#sh-player{position:fixed;inset:0;z-index:99993;display:none;align-items:center;justify-content:center;background:rgba(4,7,14,.8);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);padding:20px;}
#sh-player.open{display:flex;}
.sh-pcard{width:min(860px,100%);background:#0d1117;border:1px solid rgba(0,217,255,.3);border-radius:16px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.6);}
.sh-phead{display:flex;align-items:center;gap:10px;padding:10px 14px;background:#141b2c;border-bottom:1px solid rgba(255,255,255,.08);}
.sh-ptitle{flex:1;min-width:0;font-weight:700;font-size:.88rem;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
#sh-video{width:100%;max-height:70vh;background:#000;display:block;}
@media (max-width:820px){.sh-body{flex-direction:column;}.sh-left{width:100%;max-height:38%;border-right:none;border-bottom:1px solid rgba(255,255,255,.07);}}
@media (prefers-reduced-motion:reduce){#sh-fab .sh-radar,.sh-row.wait .sh-dot{animation:none;}.sh-toast,.sh-prog i{transition:none;}}
`;
  var st=document.createElement('style');st.id='sh-style';st.textContent=CSS;document.head.appendChild(st);

  function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function toast(msg,type){
    var box=document.getElementById('sh-toasts');
    if(!box){box=document.createElement('div');box.id='sh-toasts';document.body.appendChild(box);}
    while(box.children.length>=3)box.removeChild(box.firstChild);
    var t=document.createElement('div');t.className='sh-toast'+(type?' '+type:'');t.textContent=msg;box.appendChild(t);
    requestAnimationFrame(function(){requestAnimationFrame(function(){t.classList.add('in');});});
    setTimeout(function(){t.classList.remove('in');t.classList.add('out');setTimeout(function(){if(t.parentNode)t.parentNode.removeChild(t);},280);},3200);
  }

  /* ---------- détection ---------- */
  function nameFromUrl(u){
    try{
      var p=new URL(u).pathname,seg=p.split('/').filter(Boolean);
      var s=(seg[seg.length-1]||'').replace(/index\.m3u8$/i,'');
      if(!s&&seg.length>1)s=seg[seg.length-2];
      s=s.replace(/^LIVE\$/i,'').replace(/\.m3u8$/i,'').replace(/[_\-]+/g,' ').trim();
      return s||new URL(u).hostname;
    }catch(e){return u;}
  }
  function harvest(){
    var names={};
    document.querySelectorAll('textarea').forEach(function(el){
      if(el.closest('#sh-overlay'))return;
      try{var j=JSON.parse(el.value);var arr=Array.isArray(j)?j:(j&&j.channels)||[];
        arr.forEach(function(c){if(c&&c.url&&c.name)names[c.url]=c.name;});}catch(e){}
    });
    var parts=[];
    document.querySelectorAll('textarea,input,pre,code,[contenteditable]').forEach(function(el){
      if(el.closest('#sh-overlay'))return;
      parts.push(el.value||el.textContent||'');
    });
    Array.prototype.forEach.call(document.body.childNodes,function(n){
      if(n.id==='sh-overlay'||n.id==='sh-fab'||n.id==='sh-toasts'||n.id==='sh-player')return;
      parts.push(n.innerText||n.textContent||'');
    });
    var txt=parts.join('\n').replace(/\\\//g,'/');
    var re=/https?:\/\/[^\s"'<>]+?\.m3u8(?:\?[^\s"'<>]*)?/gi,m,seen={},out=[];
    while((m=re.exec(txt))){
      var u=m[0].replace(/[)\],;]+$/,'');
      if(seen[u])continue;seen[u]=1;
      try{
        var uu=new URL(u);
        out.push({url:u,host:uu.hostname,path:uu.pathname+uu.search,name:names[u]||nameFromUrl(u)});
      }catch(e){}
    }
    seeds=out;
    var pseen={};patterns=[];
    seeds.forEach(function(s){if(!pseen[s.path]){pseen[s.path]=1;patterns.push({path:s.path,name:s.name});}});
    buildHosts();renderHosts();stats();
  }
  function buildHosts(){
    var map={},originSeeds=seeds.length>0;
    seeds.forEach(function(s){map[s.host]={id:s.host,group:s.host.indexOf('sfr.net')>=0?'SFR':'Détecté',expanded:false};});
    if(expand){
      seeds.forEach(function(s){
        var m=s.host.match(/^(r|n-\d+-\d+)\.(.+)$/);
        if(!m)return;
        var base=m[2],label=base.indexOf('redge')>=0?'Redge':base;
        EDGES.forEach(function(e){var h=e+'.'+base;if(!map[h])map[h]={id:h,group:label,expanded:true};});
      });
    }
    manual.forEach(function(h){if(!map[h])map[h]={id:h,group:'Perso',expanded:false};});
    var prev={};hosts.forEach(function(h){prev[h.id]=h.checked;});
    hosts=[];
    if(originSeeds)hosts.push({id:'__origin__',group:'Origine',expanded:false,checked:prev['__origin__']!==false});
    Object.keys(map).sort().forEach(function(k){
      hosts.push({id:map[k].id,group:map[k].group,expanded:map[k].expanded,checked:prev[k]!==undefined?prev[k]:true});
    });
  }
  function renderHosts(){
    var box=document.getElementById('sh-hosts');if(!box)return;
    box.innerHTML='';
    var groups={};hosts.forEach(function(h){(groups[h.group]=groups[h.group]||[]).push(h);});
    Object.keys(groups).forEach(function(g){
      var h=document.createElement('div');h.className='sh-h';h.textContent=g;box.appendChild(h);
      groups[g].forEach(function(ho){
        var lab=document.createElement('label');lab.className='sh-host';
        var cb=document.createElement('input');cb.type='checkbox';cb.checked=ho.checked;
        cb.onchange=function(){ho.checked=cb.checked;stats();};
        var n=document.createElement('span');n.className='sh-host-n';n.textContent=ho.id==='__origin__'?'Auto (origine)':ho.id;
        var tag=document.createElement('span');tag.className='sh-host-g';tag.textContent=ho.id==='__origin__'?'URLs telles quelles':(ho.expanded?'edge':'host');
        lab.appendChild(cb);lab.appendChild(n);lab.appendChild(tag);box.appendChild(lab);
      });
    });
    if(!hosts.length){var e=document.createElement('div');e.className='sh-empty';e.textContent='Aucun host détecté. Colle des URLs m3u8 ci-dessous ou ajoute un host à la main.';box.appendChild(e);}
  }
  function stats(){
    var sel=hosts.filter(function(h){return h.checked;}).length;
    var est=seeds.length+(sel-(hosts.some(function(h){return h.checked&&h.id==='__origin__';})?1:0))*patterns.length;
    document.getElementById('sh-stats').textContent=seeds.length+' URLs · '+patterns.length+' chaînes · '+hosts.length+' hosts · '+sel+' cochés · ~'+Math.max(0,est)+' tests';
  }

  /* ---------- scan ---------- */
  function probe(url){
    var ctrl=new AbortController();ctrls.push(ctrl);
    var to=setTimeout(function(){ctrl.abort();},TIMEOUT);
    var t0=performance.now();
    return fetch(proxyBase+encodeURIComponent(url),{signal:ctrl.signal,cache:'no-store'})
      .then(function(r){return r.text().then(function(txt){
        clearTimeout(to);
        return {ok:r.ok&&txt.indexOf('#EXTM3U')>=0,status:r.status,ms:Math.round(performance.now()-t0)};
      });})
      .catch(function(e){
        clearTimeout(to);
        return {ok:false,status:0,ms:Math.round(performance.now()-t0),err:(e&&e.name==='AbortError')?(stopFlag?'arrêté':'timeout'):'réseau'};
      });
  }
  function startScan(){
    if(running)return;
    var sel=hosts.filter(function(h){return h.checked;});
    if(!sel.length){toast('Coche au moins un host.','err');return;}
    if(!patterns.length&&!seeds.length){toast('Aucune URL à tester — importe une liste.','err');return;}
    queue=[];var seen={};
    sel.forEach(function(h){
      if(h.id==='__origin__'){
        seeds.forEach(function(s){if(!seen[s.url]){seen[s.url]=1;queue.push({url:s.url,name:s.name,host:s.host});}});
      }else{
        patterns.slice(0,250).forEach(function(p){
          var u='https://'+h.id+p.path;
          if(!seen[u]){seen[u]=1;queue.push({url:u,name:p.name,host:h.id});}
        });
      }
    });
    if(!queue.length){toast('Rien à tester.','err');return;}
    total=queue.length;done=0;active=0;results=[];stopFlag=false;running=true;ctrls=[];
    document.getElementById('sh-results').innerHTML='';
    document.getElementById('sh-go').disabled=true;
    document.getElementById('sh-stop').disabled=false;
    document.getElementById('sh-export').disabled=true;
    document.getElementById('sh-copy').disabled=true;
    pump();
  }
  function pump(){
    while(active<CONC&&queue.length&&!stopFlag){
      var job=queue.shift();active++;
      (function(job){
        probe(job.url).then(function(res){
          active--;done++;
          addResult(job,res);
          document.getElementById('sh-bar').style.width=Math.round(done/total*100)+'%';
          document.getElementById('sh-ptxt').textContent=done+' / '+total+' · '+job.host;
          pump();
        });
      })(job);
    }
    if(!queue.length&&active===0)finish();
  }
  function finish(){
    running=false;
    document.getElementById('sh-go').disabled=false;
    document.getElementById('sh-stop').disabled=true;
    var ok=results.filter(function(r){return r.ok;}).length;
    document.getElementById('sh-export').disabled=!ok;
    document.getElementById('sh-copy').disabled=!ok;
    document.getElementById('sh-ptxt').textContent=done+' / '+total+' · terminé';
    toast(ok+' flux trouvés sur '+total+' tests.',ok?'ok':'err');
  }
  function stopScan(){
    stopFlag=true;queue=[];
    ctrls.forEach(function(c){try{c.abort();}catch(e){}});
  }
  function addResult(job,res){
    results.push({url:job.url,name:job.name,host:job.host,ok:res.ok,ms:res.ms,status:res.status,err:res.err});
    var box=document.getElementById('sh-results');
    var gid='sh-g-'+job.host.replace(/[^a-z0-9]/gi,'_');
    var g=document.getElementById(gid);
    if(!g){
      g=document.createElement('div');g.className='sh-group';g.id=gid;
      g.innerHTML='<div class="sh-group-h"><span>'+esc(job.host)+'</span><span class="sh-group-c">0 ✅</span><span class="sh-group-t">0 testés</span></div>';
      box.appendChild(g);
    }
    var okc=g.querySelectorAll('.sh-row.ok').length+(res.ok?1:0);
    var tc=g.querySelectorAll('.sh-row').length+1;
    g.querySelector('.sh-group-c').textContent=okc+' ✅';
    g.querySelector('.sh-group-t').textContent=tc+' testés';
    var row=document.createElement('div');row.className='sh-row '+(res.ok?'ok':'ko');
    var badge=res.ok?res.ms+' ms':(res.err||(res.status||'✕'));
    row.innerHTML='<span class="sh-dot"></span><div class="sh-info"><div class="sh-name">'+esc(job.name)+'</div><div class="sh-url">'+esc(job.url)+'</div></div><span class="sh-ms">'+esc(badge)+'</span>';
    var cp=document.createElement('button');cp.className='sh-mini';cp.title='Copier l\'URL';cp.textContent='⧉';
    cp.onclick=function(){copyText(job.url);};
    var pl=document.createElement('button');pl.className='sh-mini';pl.title='Tester la lecture';pl.textContent='▶';
    pl.onclick=function(){preview(job.url,job.name);};
    row.appendChild(cp);row.appendChild(pl);
    g.appendChild(row);
  }

  /* ---------- export ---------- */
  function foundChannels(){
    var ok=results.filter(function(r){return r.ok;});
    var seen={},out=[];
    ok.forEach(function(r){
      if(seen[r.url])return;seen[r.url]=1;
      out.push({id:9000+out.length,name:r.name,logo:'',category:'Scan',url:r.url});
    });
    return out;
  }
  function copyText(txt){
    function fb(){var ta=document.createElement('textarea');ta.value=txt;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');toast('Copié ✔','ok');}catch(e){toast('Copie impossible.','err');}document.body.removeChild(ta);}
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(function(){toast('Copié ✔','ok');},fb);}else fb();
  }
  function exportJson(){
    var ch=foundChannels();
    if(!ch.length){toast('Aucun flux trouvé à exporter.','err');return;}
    var txt=JSON.stringify({channels:ch},null,2);
    var blob=new Blob([txt],{type:'application/json'});
    var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='scan-hosts.json';a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
    toast(ch.length+' chaînes exportées ✔','ok');
  }

  /* ---------- lecture test ---------- */
  function preview(url,name){
    var ov=document.getElementById('sh-player');
    document.getElementById('sh-ptitle').textContent=name;
    ov.classList.add('open');
    var v=document.getElementById('sh-video');
    function play(src){
      if(hlsInst){try{hlsInst.destroy();}catch(e){}hlsInst=null;}
      if(window.Hls&&Hls.isSupported()){
        hlsInst=new Hls({});
        hlsInst.loadSource(src);hlsInst.attachMedia(v);
        hlsInst.on(Hls.Events.MANIFEST_PARSED,function(){v.play().catch(function(){});});
        hlsInst.on(Hls.Events.ERROR,function(e,d){
          if(d.fatal&&src.indexOf('/api/proxy')===0){play(url);}
          else if(d.fatal){toast('Lecture impossible ici (playlist valide quand même).','err');}
        });
      }else if(v.canPlayType('application/vnd.apple.mpegurl')){v.src=src;v.play().catch(function(){});}
      else toast('HLS non supporté.','err');
    }
    function go(){play(proxyBase+encodeURIComponent(url));}
    if(window.Hls)go();
    else{var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/hls.js@latest';s.onload=go;s.onerror=function(){toast('hls.js introuvable.','err');};document.head.appendChild(s);}
  }
  function closePlayer(){
    document.getElementById('sh-player').classList.remove('open');
    var v=document.getElementById('sh-video');try{v.pause();}catch(e){}
    if(hlsInst){try{hlsInst.destroy();}catch(e){}hlsInst=null;}
  }

  /* ---------- interface ---------- */
  var fab=document.createElement('button');fab.id='sh-fab';
  fab.innerHTML='<span class="sh-radar"></span>Scan par host';
  document.body.appendChild(fab);

  var ov=document.createElement('div');ov.id='sh-overlay';
  ov.innerHTML='<div class="sh-panel">'
    +'<div class="sh-head"><div><div class="sh-title">📡 Scan par host</div><div class="sh-sub">Teste chaque chaîne sur chaque host coché, via ton proxy</div></div><button class="sh-x" id="sh-close" title="Fermer">✕</button></div>'
    +'<div class="sh-tools"><span class="sh-chip" id="sh-stats">—</span><button class="sh-btn" id="sh-re">↻ Re-détecter</button><button class="sh-btn primary" id="sh-go">▶ Scanner</button><button class="sh-btn danger" id="sh-stop" disabled>■ Stop</button><div class="sh-prog"><i id="sh-bar"></i></div><span class="sh-ptxt" id="sh-ptxt">prêt</span><label class="sh-btn" style="cursor:pointer"><input type="checkbox" id="sh-only" style="accent-color:#00d9ff"> ✅ trouvés</label><button class="sh-btn ok" id="sh-copy" disabled>⧉ Copier JSON</button><button class="sh-btn ok" id="sh-export" disabled>⬇ Exporter</button></div>'
    +'<div class="sh-body"><div class="sh-left"><div class="sh-h">Hosts à scanner</div><div id="sh-hosts"></div><div class="sh-h">Options</div><label class="sh-host"><input type="checkbox" id="sh-expand" checked><span class="sh-host-n">Étendre les edges Redge (r, n-2-1, n-2-2, n-5-1, n-5-2)</span></label><div class="sh-h">Ajouter un host</div><div class="sh-add"><input id="sh-newhost" placeholder="ex : n-2-1.dcs.redge.media"><button class="sh-btn" id="sh-addbtn">+</button></div><div class="sh-h">Importer des URLs</div><textarea class="sh-paste" id="sh-paste" placeholder="Colle ici des URLs m3u8 (une par ligne)…"></textarea><div class="sh-add"><button class="sh-btn" id="sh-import">Importer</button></div></div>'
    +'<div class="sh-right" id="sh-results"><div class="sh-empty">Coche des hosts à gauche puis lance <b>▶ Scanner</b>.<br>Chaque chaîne détectée sera testée sur chaque host : ✅ = flux vivant, avec son temps de réponse.</div></div></div>'
    +'<div class="sh-set"><span>Proxy</span><input class="sh-p" id="sh-proxy"><span>Timeout</span><input class="sh-n" id="sh-timeout" type="number" min="2000" step="1000"><span>ms</span><span>Parallèle</span><input class="sh-n" id="sh-conc" type="number" min="1" max="10"><span id="sh-note"></span></div>'
    +'</div>';
  document.body.appendChild(ov);

  var pl=document.createElement('div');pl.id='sh-player';
  pl.innerHTML='<div class="sh-pcard"><div class="sh-phead"><span class="sh-ptitle" id="sh-ptitle"></span><button class="sh-x" id="sh-pclose">✕</button></div><video id="sh-video" controls playsinline></video></div>';
  document.body.appendChild(pl);

  document.getElementById('sh-proxy').value=proxyBase;
  document.getElementById('sh-timeout').value=TIMEOUT;
  document.getElementById('sh-conc').value=CONC;
  if(location.hostname.endsWith('github.io'))document.getElementById('sh-note').innerHTML='<span class="sh-note">⚠ Ouvre generateur.html via teslatv01.vercel.app pour que le proxy fonctionne.</span>';

  fab.onclick=function(){ov.classList.add('open');harvest();};
  document.getElementById('sh-close').onclick=function(){if(running)stopScan();ov.classList.remove('open');};
  document.getElementById('sh-re').onclick=function(){harvest();toast('Détection relancée.','ok');};
  document.getElementById('sh-go').onclick=startScan;
  document.getElementById('sh-stop').onclick=stopScan;
  document.getElementById('sh-only').onchange=function(e){onlyOk=e.target.checked;document.getElementById('sh-results').classList.toggle('sh-only-ok',onlyOk);};
  document.getElementById('sh-expand').onchange=function(e){expand=e.target.checked;buildHosts();renderHosts();stats();};
  document.getElementById('sh-copy').onclick=function(){copyText(JSON.stringify({channels:foundChannels()},null,2));};
  document.getElementById('sh-export').onclick=exportJson;
  document.getElementById('sh-addbtn').onclick=function(){
    var v=document.getElementById('sh-newhost').value.trim().replace(/^https?:\/\//,'').replace(/\/.*$/,'');
    if(!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(v)){toast('Host invalide.','err');return;}
    if(manual.indexOf(v)<0)manual.push(v);
    document.getElementById('sh-newhost').value='';
    buildHosts();renderHosts();stats();toast('Host ajouté ✔','ok');
  };
  document.getElementById('sh-import').onclick=function(){
    var txt=document.getElementById('sh-paste').value;
    var ta=document.createElement('textarea');ta.value=txt;ta.style.display='none';document.body.appendChild(ta);
    harvest();document.body.removeChild(ta);
    toast('Liste importée.','ok');
  };
  document.getElementById('sh-proxy').onchange=function(e){proxyBase=e.target.value;};
  document.getElementById('sh-timeout').onchange=function(e){TIMEOUT=Math.max(2000,parseInt(e.target.value,10)||10000);};
  document.getElementById('sh-conc').onchange=function(e){CONC=Math.min(10,Math.max(1,parseInt(e.target.value,10)||4));};
  document.getElementById('sh-pclose').onclick=closePlayer;
  pl.addEventListener('click',function(e){if(e.target===pl)closePlayer();});
  document.addEventListener('keydown',function(e){
    if(e.key!=='Escape')return;
    if(pl.classList.contains('open')){e.stopPropagation();closePlayer();}
    else if(ov.classList.contains('open')){e.stopPropagation();if(running)stopScan();ov.classList.remove('open');}
  },true);
})();
