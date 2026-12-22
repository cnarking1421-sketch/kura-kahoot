  /* =====================================================================
     KURA KAHOOT — program (kurucu ekranı) + web sitesi (oyuncu / telefondan kurucu) ORTAK MOTOR.
     Veri: Firebase Realtime Database (REST + EventSource; SDK yok), anonim giriş. Ayar: window.__KK_CFG {apiKey, db, site}.
     Oda: kk/rooms/<6 haneli kod> = {hostUid, hostAd, ts, kat, n, mod, sure, Q?, h:{faz,no,nab,…}, players/<uid>:{ad,t}, skor/<uid>, cvp/<qi>/<uid>:{a,ms,t}, mg/<id>}
     11.1 — iki oyun türü:
       mod 'kendi'   : HERKES KENDİ HIZINDA. Sorular (doğru cevap olmadan) odaya yazılır (Q), telefonda çıkar; oyuncu cevabını cvp'ye yazar,
                       kurucu puanlar (skor/<uid> {p,s,dg,qn,ms,son:{qi,ok,pts,d,a},bit}). Tahtada canlı sıralama. Kimse kimseyi beklemez.
       mod 'birlikte': soru tahtada çıkar; herkes cevaplayınca / süre bitince sonraki soru (11.0 akışı). mod alanı yoksa (11.0 kurucusu) bu.
     Puan: doğru = 500…1000 (hıza göre) + seri bonusu (2. doğrudan itibaren +50, en çok +250). Yanlış/boş = 0, seri sıfırlanır.
     Aynı odada yeni oyun: h.no artar → telefonlar kendini sıfırlar. Bekleyenlere mini oyunlar: XOX ve satranç (oyuncular arası), XOX bilgisayara karşı.
     ===================================================================== */
  (function(){
    if(window.KuraKahoot)return;
    const CFG=()=>window.__KK_CFG||{};
    const SR=t=>window.KRES&&KRES.var(t)?KRES.html(t,esc):esc(t); /* 13.0: resimli sorular */
    const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
    const T=(f,d,t,v,w)=>{try{if(window.tone)tone(f,d,t,v,w);else bip(f,d,t,v,w)}catch(e){}};
    let AC=null;function bip(f,d,t,v,w){AC=AC||new (window.AudioContext||window.webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain();o.type=t||'sine';o.frequency.value=f;g.gain.value=v||.05;o.connect(g);g.connect(AC.destination);const s=AC.currentTime+(w||0);o.start(s);g.gain.exponentialRampToValueAtTime(.0001,s+d);o.stop(s+d+.02)}
    const titre=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
    const RENK=['#e11d48','#2563eb','#d97706','#16a34a'],SEKIL=['<svg viewBox="0 0 32 32"><path d="M16 3 30 28H2z" fill="#fff"/></svg>','<svg viewBox="0 0 32 32"><path d="M16 2 30 16 16 30 2 16z" fill="#fff"/></svg>','<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="13" fill="#fff"/></svg>','<svg viewBox="0 0 32 32"><rect x="4" y="4" width="24" height="24" rx="2" fill="#fff"/></svg>'];
    const S_='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
    const IC={tik:S_+'<path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',x:S_+'<path d="M6 6l12 12M18 6 6 18"/></svg>',
      kupa:S_+'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/></svg>',
      bayrak:S_+'<path d="M5 21V4"/><path d="M5 4h12l-2.5 4L17 12H5"/></svg>',saat:S_+'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/></svg>',
      kisi:S_+'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
      ates:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2s5.5 4.6 5.5 10.2A5.5 5.5 0 0 1 6.5 12.4c0-2.2 1-3.8 2.2-4.9 0 2.1 1 3.3 2.2 3.3C11 7.6 10.2 5.2 12 2z"/></svg>',
      oyun:S_+'<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 11v3M5.5 12.5h3"/><circle cx="16" cy="11.5" r=".6" fill="currentColor"/><circle cx="18" cy="13.5" r=".6" fill="currentColor"/></svg>',
      geri:S_+'<path d="M15 5l-7 7 7 7"/></svg>',ok:S_+'<path d="M9 5l7 7-7 7"/></svg>',
      sim:S_+'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>'};
    const ZAR='<svg class="kk-zar" viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="kkZg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b5cf6"/><stop offset="1" stop-color="#ec4899"/></linearGradient></defs><rect x="3" y="3" width="42" height="42" rx="12" fill="url(#kkZg)"/><rect x="3" y="3" width="42" height="21" rx="12" fill="#fff" opacity=".13"/><circle cx="15" cy="15" r="3.8" fill="#fff"/><circle cx="33" cy="15" r="3.8" fill="#fff"/><circle cx="24" cy="24" r="3.8" fill="#fff"/><circle cx="15" cy="33" r="3.8" fill="#fff"/><circle cx="33" cy="33" r="3.8" fill="#fff"/></svg>';
    const LOGO=()=>`<div class="kk-logo">${ZAR}<span>Kura<b>Kahoot!</b></span></div>`;
    const karistir=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
    const dakika=ms=>{const s=Math.max(0,Math.floor(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
    const MODAD={kendi:'Herkes kendi hızında',birlikte:'Hep birlikte'};
    /* ekran açık kalsın (telefonda kurucu ya da oyuncu) */
    let kilit=null;const uyanik=()=>{try{if(navigator.wakeLock&&document.visibilityState==='visible'&&!kilit)navigator.wakeLock.request('screen').then(k=>{kilit=k;k.addEventListener('release',()=>{kilit=null})}).catch(()=>{})}catch(e){}};
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&uyanik.ist)uyanik()});

    /* ---------------- Firebase REST istemcisi ---------------- */
    const FB={tok:null,uid:null,ref:null,exp:0,
      async giris(){const c=CFG();if(!c.apiKey||!c.db)throw new Error('Firebase ayarı yok');
        try{const s=JSON.parse(localStorage.getItem('kkAuth')||'null');if(s&&s.ref){this.ref=s.ref;this.uid=s.uid;return await this.yenile(true)}}catch(e){}
        const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='+c.apiKey,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({returnSecureToken:true})});
        const j=await r.json();if(!j.idToken)throw new Error((j.error&&j.error.message)||'giriş yapılamadı');this.tok=j.idToken;this.uid=j.localId;this.ref=j.refreshToken;this.exp=Date.now()+(+j.expiresIn-120)*1000;this.kaydet()},
      async yenile(ilk){const r=await fetch('https://securetoken.googleapis.com/v1/token?key='+CFG().apiKey,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(this.ref)});
        const j=await r.json();if(!j.id_token){try{localStorage.removeItem('kkAuth')}catch(e){}this.ref=null;if(ilk)return this.giris();throw new Error('oturum yenilenemedi')}
        this.tok=j.id_token;this.uid=j.user_id;this.ref=j.refresh_token;this.exp=Date.now()+(+j.expires_in-120)*1000;this.kaydet()},
      kaydet(){try{localStorage.setItem('kkAuth',JSON.stringify({ref:this.ref,uid:this.uid}))}catch(e){}},
      async t(){if(!this.tok||Date.now()>this.exp)await(this.ref?this.yenile(true):this.giris());return this.tok},
      async req(m,p,b){const tk=await this.t();const r=await fetch(CFG().db+'/'+p+'.json?auth='+tk,{method:m,body:b===undefined?undefined:JSON.stringify(b)});if(!r.ok)throw new Error('Firebase '+r.status);return r.json()},
      get(p){return this.req('GET',p)},set(p,v){return this.req('PUT',p,v)},upd(p,v){return this.req('PATCH',p,v)},del(p){return this.req('DELETE',p)},
      dinle(p,cb){let es=null,kapali=false,veri=null;
        const koy=(yol,val)=>{if(!yol.length){veri=val;return}if(!veri||typeof veri!=='object')veri={};let o=veri;for(let i=0;i<yol.length-1;i++){if(!o[yol[i]]||typeof o[yol[i]]!=='object')o[yol[i]]={};o=o[yol[i]]}if(val===null)delete o[yol[yol.length-1]];else o[yol[yol.length-1]]=val};
        const ac=async()=>{if(kapali)return;let tk;try{tk=await this.t()}catch(e){setTimeout(ac,3000);return}es=new EventSource(CFG().db+'/'+p+'.json?auth='+tk);
          es.addEventListener('put',e=>{const d=JSON.parse(e.data);if(!d)return;koy(d.path.split('/').filter(Boolean),d.data);cb(veri)});
          es.addEventListener('patch',e=>{const d=JSON.parse(e.data);if(!d)return;const b=d.path.split('/').filter(Boolean);for(const k in d.data)koy(b.concat(k.split('/').filter(Boolean)),d.data[k]);cb(veri)});
          es.addEventListener('auth_revoked',()=>{es.close();this.tok=null;setTimeout(ac,300)});
          es.addEventListener('cancel',()=>{es.close();cb(null,'iptal')});
          es.onerror=()=>{if(Date.now()>this.exp){es.close();this.tok=null;setTimeout(ac,800)}}};
        ac();return()=>{kapali=true;if(es)es.close()}},
      sv:{'.sv':'timestamp'}};
    const ODA=k=>'kk/rooms/'+k;
    /* 11.5: oda ömrü + arşiv (kk/gecmis/<gid>; yalnız yönetici okur). Boş oda 3 dk sonra kapanır;
       kurucusu 3 dk sessiz oda (program aniden kapandıysa) herhangi bir oyuncu tarafından kapatılabilir (kural: h.nab < now-180000). */
    const BOS_MS=+(typeof window!=='undefined'&&window.__kkBosMs)||180000;/* test: window.__kkBosMs */
    const ozet=o=>{const P=(o&&o.players)||{},S=(o&&o.skor)||{},r={};for(const u in P){const x=S[u]||{};r[u]={ad:String(P[u].ad||'?').slice(0,18),p:x.p||0,dg:x.dg||0,qn:x.qn||0,bit:x.bit?1:0}}return r};
    async function eskiOdayiKapat(kod,o,sebep){try{const gid=o.gid||(kod+'_'+(typeof o.ts==='number'?o.ts:Date.now()));
        const kayit={kod,hostAd:String(o.hostAd||'?'),kat:(o.kat&&o.kat.ad)||'',n:o.n||0,mod:o.mod||'birlikte',kuruldu:typeof o.ts==='number'?o.ts:0,son:(o.h&&o.h.nab)||0,oyun:(o.h&&o.h.no)||1,oyuncular:ozet(o),kapandi:FB.sv,sebep};
        try{await FB.set('kk/gecmis/'+gid,kayit)}catch(e){await FB.set('kk/gecmis/'+gid+'/kapandi',FB.sv).catch(()=>{});await FB.set('kk/gecmis/'+gid+'/sebep',sebep).catch(()=>{})}
        await FB.del(ODA(kod)).catch(()=>{})}catch(e){}}
    const dizi=v=>Array.isArray(v)?v:v&&typeof v==='object'?Object.keys(v).sort((a,b)=>a-b).map(k=>v[k]):[];

    /* ---------------- ortak parçalar ---------------- */
    function adSor(el,baslik,alt,cb,opts){
      let ad='';try{ad=localStorage.getItem('kkAd')||''}catch(e){}
      el.innerHTML=`<div class="kk-ad"><div class="kk-kart kk-adk">${LOGO()}<h2>${esc(baslik)}</h2>${alt?`<p>${alt}</p>`:''}
        <input id="kkAd" class="kk-inp" maxlength="18" placeholder="Adını yaz" value="${esc(ad)}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="go">
        <div class="kk-err" id="kkAdErr"></div><button class="kk-b ana buyuk genis" id="kkAdOk">${esc((opts&&opts.adTus)||'Tamam')}</button>${opts&&opts.geri?`<button class="kk-b ince" id="kkAdGeri">${IC.geri}<span>Geri</span></button>`:''}</div><div class="kk-kb"></div></div>`;
      const inp=el.querySelector('#kkAd'),bitir=()=>{const v=inp.value.replace(/\s+/g,' ').trim();if(v.length<2){el.querySelector('#kkAdErr').textContent='En az 2 harf yaz.';inp.focus();return}try{localStorage.setItem('kkAd',v)}catch(e){}try{inp.blur()}catch(e){}cb(v)};
      el.querySelector('#kkAdOk').onclick=bitir;inp.addEventListener('keydown',e=>{if(e.key==='Enter')bitir()});
      const g=el.querySelector('#kkAdGeri');if(g)g.onclick=opts.geri;
      if(opts&&opts.klavye)opts.klavye(el.querySelector('.kk-kb'),inp,bitir);else setTimeout(()=>{try{inp.focus()}catch(e){}},150);
    }
    const qrHtml=async(opts,txt)=>{try{return await opts.qr(txt)}catch(e){return '<div class="kk-noqr">Karekod üretilemedi</div>'}};
    const sira=skor=>Object.entries(skor||{}).map(([u,s])=>({u,p:s.p||0,s:s.s||0,dg:s.dg||0,qn:s.qn||0,ms:s.ms||0,bit:s.bit||0,eniyi:s.eniyi||0})).sort((a,b)=>b.p-a.p||b.dg-a.dg||a.ms-b.ms);
    function toast(el,html,cls){const t=document.createElement('div');t.className='kk-toast '+(cls||'');t.innerHTML=html;el.appendChild(t);setTimeout(()=>t.classList.add('git'),2600);setTimeout(()=>t.remove(),3200)}

    /* =================================================================== KURUCU (HOST) */
    function host(el,opts){
      opts=opts||{};let nabT=0,ad='',kod='',oda=null,kes=null,kat=null,sorular=[],qi=-1,faz='kat',tm=0,tm2=0,bas=0,no=0,grupSec='Tümü',tik=0,basT=0,bitT=0;
      const ayar={n:30,sure:20,oto:true,mod:'kendi'};
      let SK={},islendi=new Set(),sonAt={},rows={},lider=null,canliRO=null,gid='',sonHareket=Date.now(),sonGor={},imza='',bosT=0;
      const site=CFG().site||'';
      el.classList.add('kk-host');if(opts.telefon){el.classList.add('kk-tel');uyanik.ist=1;uyanik()}
      const bekle=m=>{el.innerHTML=`<div class="kk-orta">${LOGO()}<div class="kk-spin"></div><p>${esc(m)}</p></div>`};
      const UST=()=>`<div class="kk-ust">${LOGO()}<span class="kk-kim">${IC.kisi}<span>Kurucu: <b>${esc(ad)}</b></span></span></div>`;
      async function basla(){bekle('Bağlanıyor…');try{await FB.giris()}catch(e){cevrimdisi(String(e.message||e));return}adSor(el,'Kurucu','Ekranda görünecek adını yaz.',v=>{ad=v;kategoriler()},opts.anaSayfa?Object.assign({},opts,{geri:opts.anaSayfa}):opts)}
      async function cevrimdisi(neden){const url=site;const qr=await qrHtml(opts,url);
        el.innerHTML=`<div class="kk-off">${LOGO()}<h2>Bu cihaz internete bağlanamadı</h2><div class="kk-offg"><div class="kk-qr">${qr}</div><ol><li><b>Yetkili kişi</b> karekodu telefonuyla okutsun ve <b>“Oda Kur”</b>a bassın.</li><li>Telefonda çıkan oyun kodunu ya da karekodu öğrencilere göstersin.</li><li><b>Öğrenciler</b> aynı siteye girip <b>“Odaya Katıl”</b>a basar.</li></ol></div><code>${esc(url)}</code><small>${esc(neden||'')}</small><button class="kk-b" id="kkTekrar">Tekrar dene</button></div>`;
        el.querySelector('#kkTekrar').onclick=basla}
      const KATL=()=>(opts.ekKat?opts.ekKat():[]).concat(window.__KAHOOT_KAT||[]);
      const say=k=>k.sayi||(k.sayi=k.sorular().length);
      /* ---------- kategori seçimi ---------- */
      function kategoriler(){faz='kat';const K=KATL(),G=['Tümü',...new Set(K.map(k=>k.grup))];if(!G.includes(grupSec))grupSec='Tümü';const top=K.reduce((a,k)=>a+say(k),0);
        el.innerHTML=`<div class="kk-sayfa">${UST()}<div class="kk-katw"><div class="kk-kbas"><h2>Kategori seç</h2><span>${K.length} kategori · ${top.toLocaleString('tr-TR')} soru</span></div>
          <div class="kk-sekme">${G.map(g=>`<button data-g="${esc(g)}" class="${g===grupSec?'on':''}">${esc(g)}</button>`).join('')}</div><div class="kk-kats" id="kkKats"></div></div></div>`;
        const liste=()=>{const L=K.filter(k=>grupSec==='Tümü'||k.grup===grupSec);el.querySelector('#kkKats').innerHTML=(grupSec==='Tümü'?`<button class="kk-kat karisik" data-k="__karisik"><small>Her kategoriden</small><b>Karışık</b><span>${top.toLocaleString('tr-TR')} soru</span></button>`:'')+
          L.map(k=>`<button class="kk-kat" data-k="${esc(k.id)}" style="--c:${k.renk}"><small>${esc(k.grup)}</small><b>${esc(k.ad)}</b><span>${say(k)} soru</span></button>`).join('')};liste();
        el.querySelector('.kk-katw').onclick=e=>{const b=e.target.closest('button');if(!b)return;T(660,.05,'triangle',.05);
          if(b.dataset.g){grupSec=b.dataset.g;el.querySelectorAll('.kk-sekme button').forEach(x=>x.classList.toggle('on',x===b));liste();return}
          const id=b.dataset.k;if(!id)return;if(id==='__karisik')kat={id,ad:'Karışık',renk:'#7c3aed',grup:'Her kategoriden',sayi:top,karisik:K};else kat=K.find(k=>k.id===id);if(!kat)return;
          ayar.n=Math.min(30,say(kat));ayarlar()}}
      /* ---------- oyun ayarları ---------- */
      function ayarlar(){faz='ayar';const M=say(kat);ayar.n=Math.max(1,Math.min(ayar.n,M));
        const chips=[...[10,20,30,40,50,75,100].filter(x=>x<M),M];
        el.innerHTML=`<div class="kk-sayfa">${UST()}<div class="kk-ayarw"><div class="kk-kart kk-ayk" style="--c:${kat.renk||'#7c3aed'}">
          <div class="kk-ayb"><small>${esc(kat.grup||'')}</small><h2>${esc(kat.ad)}</h2><span>Bu kategoride <b>${M}</b> soru var</span></div>
          <div class="kk-ays"><h3>Soru sayısı</h3><div class="kk-step"><button data-a="-" aria-label="azalt">−</button><b id="kkN">${ayar.n}</b><button data-a="+" aria-label="artır">+</button></div>
            <div class="kk-chips">${chips.map(c=>`<button data-n="${c}" class="${ayar.n===c?'on':''}">${c===M?'Hepsi ('+M+')':c}</button>`).join('')}</div></div>
          <div class="kk-ays"><h3>Soru başına süre</h3><div class="kk-chips">${[10,15,20,30].map(s=>`<button data-s="${s}" class="${ayar.sure===s?'on':''}">${s} sn</button>`).join('')}</div></div>
          <div class="kk-ays"><h3>Oyun türü</h3><div class="kk-mod">
            <button data-mod="kendi" class="${ayar.mod==='kendi'?'on':''}">${IC.sim}<b>Herkes kendi hızında</b><span>Sorular telefonlarda çıkar, kimse kimseyi beklemez. Tahtada canlı sıralama.</span></button>
            <button data-mod="birlikte" class="${ayar.mod==='birlikte'?'on':''}">${IC.kisi}<b>Hep birlikte</b><span>Soru tahtada çıkar; herkes cevaplayınca ya da süre bitince sonraki soruya geçilir.</span></button></div>
            ${ayar.mod==='birlikte'?`<div class="kk-chips"><button data-o="1" class="${ayar.oto?'on':''}">Otomatik ilerle: ${ayar.oto?'Açık':'Kapalı'}</button></div>`:''}</div>
          <div class="kk-ayalt"><button class="kk-b" data-x="geri">${IC.geri}<span>Kategoriler</span></button><button class="kk-b yesil buyuk" data-x="kur"><span>${kod?'Oyunu hazırla':'Oda kur'}</span>${IC.ok}</button></div></div></div></div>`;
        const yaz=()=>{el.querySelector('#kkN').textContent=ayar.n;el.querySelectorAll('[data-n]').forEach(b=>b.classList.toggle('on',+b.dataset.n===ayar.n))};
        el.querySelector('.kk-ayk').onclick=e=>{const b=e.target.closest('button');if(!b)return;T(660,.05,'triangle',.05);
          if(b.dataset.a){const d=b.dataset.a==='+'?5:-5;let n=ayar.n+d;if(d>0&&ayar.n%5)n=ayar.n+(5-ayar.n%5);if(d<0&&ayar.n%5)n=ayar.n-ayar.n%5;ayar.n=Math.max(Math.min(5,M),Math.min(M,n));yaz();return}
          if(b.dataset.n){ayar.n=+b.dataset.n;yaz();return}
          if(b.dataset.s){ayar.sure=+b.dataset.s;ayarlar();return}if(b.dataset.mod){ayar.mod=b.dataset.mod;ayarlar();return}if(b.dataset.o){ayar.oto=!ayar.oto;ayarlar();return}
          if(b.dataset.x==='geri'){kategoriler();return}
          if(b.dataset.x==='kur'){sorulariHazirla();if(kod)odaYenile();else odaKur()}}}
      function sorulariHazirla(){let L;
        if(kat.karisik){const H=kat.karisik.map(k=>karistir(k.sorular()));L=[];let i=0;while(L.length<ayar.n){let ekl=false;for(const h of H){if(i<h.length){L.push(h[i]);ekl=true}}if(!ekl)break;i++}L=karistir(L)}
        else L=karistir(kat.sorular());
        const gor=new Set();sorular=L.filter(q=>{const ky=q[0]+'|'+(q[5]||'');if(gor.has(ky))return false;gor.add(ky);return true}).slice(0,ayar.n).map(q=>{const o=karistir([0,1,2,3]);return{t:q[0],o:o.map(i=>String(q[1+i])),d:o.indexOf(0),img:q[5]||''}})}
      const odaVeri=()=>{const v={kat:{ad:kat.ad,renk:kat.renk||'#7c3aed'},n:sorular.length,mod:ayar.mod,sure:ayar.sure};v.Q=ayar.mod==='kendi'?sorular.map(q=>({t:q.t,o:q.o,img:q.img||''})):null;return v};
      async function odaKur(){bekle('Oda kuruluyor…');for(let k=0;k<6;k++){kod=String(100000+Math.floor(Math.random()*900000));try{const v=await FB.get(ODA(kod)+'/hostUid');if(v==null)break}catch(e){}}
        no=1;gid=kod+'_'+Date.now();const v=Object.assign({hostUid:FB.uid,hostAd:ad,ts:FB.sv,gid,h:{faz:'lobi',no,nab:FB.sv}},odaVeri());if(!v.Q)delete v.Q;
        try{await FB.set(ODA(kod),v)}catch(e){const k=kod;kod='';cevrimdisi('Oda kurulamadı ('+k+'): '+(e.message||e));return}
        FB.set('kk/gecmis/'+gid,{kod,hostUid:FB.uid,hostAd:ad,kat:kat.ad,n:sorular.length,mod:ayar.mod,sure:ayar.sure,kuruldu:FB.sv,son:FB.sv,oyun:1,durum:'acik'}).catch(()=>{});
        sonHareket=Date.now();sonGor={};imza='';clearInterval(bosT);bosT=setInterval(bosDenetle,5000);
        faz='lobi';if(kes)kes();kes=FB.dinle(ODA(kod),v2=>{oda=v2||{};hareketBak();if(faz==='oyun'&&ayar.mod==='kendi')isle();ciz()});clearInterval(nabT);nabT=setInterval(()=>{if(kod)FB.upd(ODA(kod)+'/h',{nab:FB.sv}).catch(()=>{})},10000);lobi(true)}
      /* aynı odada yeni oyun: oyuncular kalır */
      async function odaYenile(){bekle('Yeni oyun hazırlanıyor…');no++;const v=odaVeri();
        try{await FB.upd(ODA(kod),Object.assign(v,{skor:null,cvp:null,h:{faz:'lobi',no,nab:FB.sv}}))}catch(e){kapat(true);odaKur();return}
        SK={};islendi=new Set();sonAt={};rows={};faz='lobi';sonHareket=Date.now();arsivle({oyun:no,kat:kat.ad,n:sorular.length,mod:ayar.mod});lobi(false)}
      /* ---------- 11.5: arşiv + boş oda denetimi ---------- */
      function arsivle(ek){if(!gid)return Promise.resolve();return FB.upd('kk/gecmis/'+gid,Object.assign({hostAd:ad,oyun:no,oyuncular:ozet(oda),son:FB.sv},ek||{})).catch(()=>{})}
      function hareketBak(){if(!oda)return;const P=oda.players||{},t=Date.now();
        for(const u in P){const g=P[u].g||P[u].t||0;if(!sonGor[u]||sonGor[u].g!==g)sonGor[u]={g,t}}
        for(const u in sonGor)if(!P[u])delete sonGor[u];
        const im=Object.keys(P).sort().join(',')+'|'+Object.keys(oda.cvp||{}).map(k=>k+':'+Object.keys(oda.cvp[k]).length).join(',')+'|'+JSON.stringify(oda.mg||{}).length;
        if(im!==imza){imza=im;sonHareket=t}}
      const varOlan=()=>Object.values(sonGor).filter(x=>Date.now()-x.t<75000).length;
      el.addEventListener('pointerdown',()=>{sonHareket=Date.now();const b=el.querySelector('.kk-bos');if(b)b.remove()},true);
      function bosDenetle(){if(!kod||!el.isConnected){clearInterval(bosT);return}if(faz==='geri')return;
        const bos=varOlan()===0,gec=Date.now()-sonHareket;let b=el.querySelector('.kk-bos');
        if(!bos||gec<BOS_MS-30000){if(b)b.remove();return}
        if(gec>=BOS_MS){const k=kod;kapat(true,'3 dakika boş kaldı');el.innerHTML=`<div class="kk-orta">${LOGO()}<h2>Oda kapandı</h2><p>${k} kodlu oda 3 dakikadır boş olduğu için kapatıldı.</p><button class="kk-b yesil buyuk" id="kkYeniOda">Yeni oda kur</button></div>`;el.querySelector('#kkYeniOda').onclick=()=>kategoriler();return}
        if(!b){b=document.createElement('div');b.className='kk-bos';el.appendChild(b)}
        b.innerHTML=`<span>Odada kimse yok. <b>${Math.ceil((BOS_MS-gec)/1000)} sn</b> sonra oda kapanacak.</span><button class="kk-b mini" data-x="aciktut">Açık tut</button>`;
        b.querySelector('[data-x=aciktut]').onclick=()=>{sonHareket=Date.now();b.remove()}}
      const kisiler=()=>Object.entries((oda&&oda.players)||{}).map(([u,p])=>({u,ad:p.ad,t:p.t||0})).sort((a,b)=>a.t-b.t);
      let qrSvg='';
      async function lobi(ilk){if(ilk||!qrSvg)qrSvg=await qrHtml(opts,site+'?r='+kod);ciz()}
      function ciz(){if(!el.isConnected){if(kes)kes();return}
        if(faz==='lobi'){const P=kisiler(),L=el.querySelector('#kkOyl');
          if(L&&el.dataset.lno==String(no)){const oh=oyuncuHtml(P);if(L.__h!==oh){L.innerHTML=oh;L.__h=oh}el.querySelector('#kkSay').textContent=P.length;el.querySelector('[data-x=basla]').disabled=!P.length;return}
          el.dataset.lno=String(no);
          el.innerHTML=`<div class="kk-lobi"><div class="kk-lsol"><div class="kk-qrk"><div class="kk-qr">${qrSvg}</div><div class="kk-kod"><span>Oyun kodu</span><b>${kod.slice(0,3)} ${kod.slice(3)}</b></div></div><small>Karekodu okut ya da <b>${esc(site.replace(/^https?:\/\//,'').replace(/\/$/,''))}</b> sitesine girip kodu yaz.</small></div>
            <div class="kk-lsag"><div class="kk-lh">${LOGO()}<div class="kk-say"><b id="kkSay">${P.length}</b><span>oyuncu</span></div></div>
            <div class="kk-lbil" style="--c:${kat.renk||'#7c3aed'}"><b>${esc(kat.ad)}</b><span>${sorular.length} soru · ${ayar.sure} sn · ${MODAD[ayar.mod]}</span></div>
            <div class="kk-oyuncular" id="kkOyl">${oyuncuHtml(P)}</div>
            <div class="kk-lalt"><button class="kk-b" data-x="geri">${IC.geri}<span>Ayarlar</span></button><button class="kk-b yesil buyuk" data-x="basla" ${P.length?'':'disabled'}><span>Maçı başlat</span>${IC.ok}</button></div></div></div>`;
          el.querySelector('.kk-lobi').onclick=e=>{const b=e.target.closest('[data-x]');if(b){if(b.dataset.x==='basla')maca();else ayarlar();return}const o=e.target.closest('.kk-oy');if(o&&confirm(o.textContent+' oyundan çıkarılsın mı?'))FB.del(ODA(kod)+'/players/'+o.dataset.u).catch(()=>{})};return}
        if(faz==='oyun'){canliCiz();return}
        if(faz==='soru'){const q=sorular[qi],n=Object.keys(((oda&&oda.cvp)||{})[qi]||{}).length,P=kisiler().length;const sy=el.querySelector('#kkCs');if(sy&&el.dataset.q==String(qi)){sy.textContent=n;if(n>=P&&P>0)cevapla();return}
          el.dataset.q=String(qi);el.innerHTML=`<div class="kk-soru"><div class="kk-sh"><span class="kk-pill">${qi+1} / ${sorular.length}</span><b>${esc(kat.ad)}</b><span class="kk-pill">Kod ${kod}</span></div><h1>${SR(q.t)}</h1>
            <div class="kk-sm">${q.img?`<img src="${esc(q.img)}" alt="">`:''}<div class="kk-sure"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/><circle id="kkHalka" cx="50" cy="50" r="44" style="animation-duration:${ayar.sure}s"/></svg><b id="kkSn">${ayar.sure}</b></div><div class="kk-cs"><b id="kkCs">${n}</b><span>cevap</span></div></div>
            <div class="kk-sik4">${q.o.map((x,i)=>`<div class="kk-sik" style="--c:${RENK[i]}">${SEKIL[i]}<span>${esc(x)}</span></div>`).join('')}</div></div>`;return}
        if(faz==='cevap'){const q=sorular[qi],cv=((oda&&oda.cvp)||{})[qi]||{},sy=[0,0,0,0];Object.values(cv).forEach(c=>{if(c.a>=0&&c.a<4)sy[c.a]++});const m=Math.max(1,...sy);
          el.innerHTML=`<div class="kk-soru"><div class="kk-sh"><span class="kk-pill">${qi+1} / ${sorular.length}</span><b>${esc(kat.ad)}</b><span class="kk-pill">Kod ${kod}</span></div><h1>${SR(q.t)}</h1>
            <div class="kk-graf">${sy.map((s,i)=>`<div style="--c:${RENK[i]}" class="${i===q.d?'dog':'yan'}"><b>${s}</b><i style="height:${Math.round(s/m*100)}%"></i>${SEKIL[i]}</div>`).join('')}</div>
            <div class="kk-sik4">${q.o.map((x,i)=>`<div class="kk-sik ${i===q.d?'dogru':'soluk'}" style="--c:${RENK[i]}">${SEKIL[i]}<span>${esc(x)}</span>${i===q.d?`<em>${IC.tik}</em>`:''}</div>`).join('')}</div>
            <div class="kk-alt"><button class="kk-b yesil buyuk" data-x="tablo"><span>Sıralama</span>${IC.ok}</button></div></div>`;el.querySelector('[data-x=tablo]').onclick=tablo;return}
        if(faz==='tablo'){const S=sira(oda&&oda.skor),A=Object.fromEntries(kisiler().map(p=>[p.u,p.ad]));const son=qi>=sorular.length-1;
          el.innerHTML=`<div class="kk-tablo"><h1>Sıralama</h1><div class="kk-tl">${S.slice(0,5).map((s,i)=>`<div class="kk-tr m${i+1}" style="animation-delay:${i*.08}s"><span>${i+1}</span><b>${esc(A[s.u]||'?')}</b>${s.s>1?`<em>${IC.ates}${s.s} seri</em>`:''}<u>${s.p}</u></div>`).join('')||'<em class="kk-bosy">Henüz puan yok</em>'}</div>
            <div class="kk-alt"><button class="kk-b yesil buyuk" data-x="ileri"><span>${son?'Sonuçları göster':'Sonraki soru'}</span>${IC.ok}</button></div></div>`;el.querySelector('[data-x=ileri]').onclick=()=>son?bitir():soruAc(qi+1);return}
        if(faz==='son'){sonCiz()}}
      const oyuncuHtml=P=>P.map(p=>`<span class="kk-oy" data-u="${esc(p.u)}">${esc(p.ad)}</span>`).join('')||'<em>Oyuncular bekleniyor…</em>';
      async function maca(){T(523,.15,'triangle',.07);T(784,.25,'triangle',.07,.12);
        if(ayar.mod==='kendi'){SK={};islendi=new Set();sonAt={};rows={};lider=null;await FB.upd(ODA(kod),{skor:null,cvp:null,mg:null,'h/faz':'hazir'}).catch(()=>{});faz='geri';
          el.innerHTML=`<div class="kk-geri"><span>${esc(kat.ad)} · ${sorular.length} soru</span><b id="kkG">3</b><small>Sorular telefonlarınızda!</small></div>`;
          for(let k=3;k>=1;k--){const g=el.querySelector('#kkG');if(g){g.textContent=k;g.style.animation='none';void g.offsetWidth;g.style.animation=''}T(600+(3-k)*120,.12,'triangle',.06);await new Promise(r=>setTimeout(r,900))}
          T(988,.3,'triangle',.07);await FB.upd(ODA(kod)+'/h',{faz:'oyun',bas:FB.sv}).catch(()=>{});faz='oyun';basT=Date.now();bitT=0;el.innerHTML='';
          clearInterval(tik);tik=setInterval(canliTik,1000);isle();ciz();return}
        await FB.upd(ODA(kod),{skor:null,cvp:null}).catch(()=>{});soruAc(0)}
      /* ---------- KENDİ HIZINDA: puanlama + canlı sıralama ---------- */
      function isle(){const cv=(oda&&oda.cvp)||{},up={},yeniBit=[];
        Object.keys(cv).map(Number).sort((a,b)=>a-b).forEach(i=>{const q=sorular[i],C=cv[i]||{};if(!q)return;
          for(const u in C){const key=i+'/'+u;if(islendi.has(key))continue;islendi.add(key);const c=C[u]||{};
            const o=SK[u]||(SK[u]={p:0,s:0,dg:0,qn:0,ms:0,eniyi:0});const a=typeof c.a==='number'?c.a:-1,ok=a===q.d,ms=Math.max(0,Math.min(ayar.sure*1000,+c.ms||0));let pts=0;
            if(ok){o.s++;o.dg++;pts=Math.round(1000-500*ms/(ayar.sure*1000))+Math.min(250,Math.max(0,o.s-1)*50);o.eniyi=Math.max(o.eniyi,o.s)}else o.s=0;
            o.p+=pts;o.qn++;o.ms+=ms;o.son={qi:i,ok,pts,d:q.d,a};sonAt[u]=Date.now();
            if(o.qn>=sorular.length&&!o.bit){o.bit=Date.now();yeniBit.push(u)}
            up['skor/'+u]=JSON.parse(JSON.stringify(o))}});
        if(Object.keys(up).length)FB.upd(ODA(kod),up).catch(()=>{});
        if(faz==='oyun'){const A=Object.fromEntries(kisiler().map(p=>[p.u,p.ad]));
          yeniBit.forEach(u=>{toast(el,`${IC.bayrak}<span><b>${esc(A[u]||'Biri')}</b> bitirdi!</span>`,'yesil');T(784,.12,'triangle',.05);T(1047,.18,'triangle',.05,.1)});
          const S=sira(SK);if(S[0]&&S[0].p>0&&S[0].u!==lider){if(lider)toast(el,`${IC.kupa}<span><b>${esc(A[S[0].u]||'?')}</b> liderliği aldı!</span>`,'sari');lider=S[0].u}}}
      function canliTik(){if(faz!=='oyun')return;const s=el.querySelector('#kkSaat');if(s)s.textContent=dakika(Date.now()-basT);
        const P=kisiler();if(!P.length)return;P.forEach(p=>{if(!sonAt[p.u])sonAt[p.u]=Date.now()});
        const bitler=P.filter(p=>SK[p.u]&&SK[p.u].bit).length;
        if(bitler===P.length){if(!bitT)bitT=setTimeout(()=>{if(faz==='oyun')bitir()},2500);return}
        if(bitler>0&&P.every(p=>(SK[p.u]&&SK[p.u].bit)||Date.now()-sonAt[p.u]>(ayar.sure+40)*1000))bitir()}
      function canliCiz(){let w=el.querySelector('.kk-canli');
        if(!w){rows={};el.innerHTML=`<div class="kk-canli"><div class="kk-cust">${LOGO()}<div class="kk-cbil" style="--c:${kat.renk||'#7c3aed'}"><b>${esc(kat.ad)}</b><span>${sorular.length} soru · ${ayar.sure} sn · kendi hızında</span></div>
            <div class="kk-cist"><div>${IC.saat}<b id="kkSaat">0:00</b></div><div>${IC.bayrak}<b id="kkBit">0/0</b><span>bitirdi</span></div><div><span>Kod</span><b>${kod}</b></div></div>
            <button class="kk-b kirmizi" data-x="bitir">Oyunu bitir</button></div><div class="kk-cl" id="kkCl"><div class="kk-clic"></div></div></div>`;
          w=el.querySelector('.kk-canli');w.querySelector('[data-x=bitir]').onclick=()=>{if(confirm('Oyun şimdi bitirilsin mi? Bitirmeyenler o anki puanlarıyla sıralanır.'))bitir()};
          try{canliRO&&canliRO.disconnect();canliRO=new ResizeObserver(()=>canliYerles());canliRO.observe(el.querySelector('#kkCl'))}catch(e){}}
        canliYerles()}
      function canliYerles(){const cl=el.querySelector('#kkCl');if(!cl)return;const ic=cl.firstChild,n=sorular.length;
        const P=kisiler(),S=P.map(p=>Object.assign({u:p.u,ad:p.ad},{p:0,s:0,dg:0,qn:0,ms:0},SK[p.u]||{})).sort((a,b)=>b.p-a.p||b.dg-a.dg||a.ms-b.ms);
        const bitler=S.filter(s=>s.bit).length,bb=el.querySelector('#kkBit');if(bb)bb.textContent=bitler+'/'+S.length;
        const W=cl.clientWidth,H=cl.clientHeight,cols=S.length>10&&W>760?2:1,per=Math.max(1,Math.ceil(S.length/cols)),rh=Math.max(48,Math.min(86,Math.floor((H-6)/per))),cw=W/cols;
        ic.style.height=(per*rh)+'px';cl.style.setProperty('--rh',rh+'px');const gor=new Set();
        if(!S.length)ic.innerHTML='<em class="kk-bosy">Oyuncu yok</em>';else{const e=ic.querySelector('.kk-bosy');if(e)e.remove()}
        S.forEach((s,i)=>{gor.add(s.u);let r=rows[s.u];
          if(!r||!r.isConnected){r=document.createElement('div');r.className='kk-cr';r.innerHTML=`<span class="kk-crs"></span><b class="kk-cra"></b><div class="kk-crp"><i></i><em></em></div><span class="kk-crd">${IC.tik}<b></b></span><span class="kk-cri">${IC.ates}<b></b></span><u class="kk-crpu"></u>`;ic.appendChild(r);rows[s.u]=r;r.style.transform=`translate(${Math.floor(i/per)*cw}px,${(i%per)*rh+30}px)`;r.style.opacity='0';void r.offsetWidth;r.style.opacity=''}
          r.className='kk-cr'+(i<3&&s.p>0?' m'+(i+1):'')+(s.bit?' bit':'');r.style.width=(cw-(cols>1?8:0))+'px';r.style.height=(rh-6)+'px';
          r.style.transform=`translate(${Math.floor(i/per)*cw}px,${(i%per)*rh}px)`;
          r.children[0].textContent=i+1;r.children[1].textContent=s.ad;r.children[2].firstChild.style.width=Math.round(s.qn/n*100)+'%';r.children[2].lastChild.innerHTML=s.bit?IC.bayrak:(s.qn+'/'+n);
          r.children[3].lastChild.textContent=s.dg;r.children[4].style.visibility=s.s>1?'visible':'hidden';r.children[4].lastChild.textContent=s.s;
          const pu=r.children[5];if(pu.textContent!==String(s.p)){pu.textContent=s.p;pu.classList.remove('vur');void pu.offsetWidth;pu.classList.add('vur')}});
        for(const u in rows)if(!gor.has(u)){rows[u].remove();delete rows[u]}}
      /* ---------- HEP BİRLİKTE (11.0 akışı) ---------- */
      async function soruAc(i){qi=i;faz='geri';el.innerHTML=`<div class="kk-geri"><span>${qi+1}. soru</span><b id="kkG">3</b></div>`;
        for(let k=3;k>=1;k--){const g=el.querySelector('#kkG');if(g){g.textContent=k;g.style.animation='none';void g.offsetWidth;g.style.animation=''}T(600+(3-k)*120,.12,'triangle',.06);await new Promise(r=>setTimeout(r,800))}
        const q=sorular[qi];faz='soru';bas=Date.now();await FB.upd(ODA(kod)+'/h',{faz:'soru',qi,n:sorular.length,sure:ayar.sure,q:{t:q.t,o:q.o,img:q.img||''},d:null,bas:FB.sv}).catch(()=>{});ciz();
        clearInterval(tm);tm=setInterval(()=>{const k=Math.max(0,ayar.sure-Math.floor((Date.now()-bas)/1000)),s=el.querySelector('#kkSn');if(s)s.textContent=k;if(k<=5&&k>0)T(880,.05,'square',.02);if(k<=0)cevapla()},1000)}
      async function cevapla(){if(faz!=='soru')return;clearInterval(tm);faz='cevap';T(392,.2,'triangle',.07);
        let h={},cv={};try{h=await FB.get(ODA(kod)+'/h');cv=(await FB.get(ODA(kod)+'/cvp/'+qi))||{}}catch(e){}
        const q=sorular[qi],sk=Object.assign({},(oda&&oda.skor)||{}),up={};
        kisiler().forEach(p=>{const c=cv[p.u],o=sk[p.u]||{p:0,s:0,dg:0};let pts=0,s=0,ok=false;
          if(c&&c.a===q.d){ok=true;const ms=Math.max(0,(c.t||0)-(h.bas||0)),f=Math.min(1,ms/(ayar.sure*1000));s=(o.s||0)+1;pts=Math.round(1000-500*f)+Math.min(250,Math.max(0,s-1)*50)}
          up[p.u]={p:(o.p||0)+pts,s,dg:(o.dg||0)+(ok?1:0),son:{qi,ok,pts,a:c?c.a:-1}}});
        const S=Object.entries(up).map(([u,v])=>({u,p:v.p})).sort((a,b)=>b.p-a.p);S.forEach((x,i)=>{up[x.u].son.sira=i+1});
        await FB.upd(ODA(kod),{skor:up,'h/faz':'cevap','h/d':q.d}).catch(()=>{});if(oda)oda.skor=up;ciz();
        if(ayar.oto){clearTimeout(tm2);tm2=setTimeout(()=>{if(faz==='cevap')tablo()},5000)}}
      async function tablo(){clearTimeout(tm2);faz='tablo';await FB.upd(ODA(kod)+'/h',{faz:'tablo'}).catch(()=>{});ciz();
        if(ayar.oto&&qi<sorular.length-1){tm2=setTimeout(()=>{if(faz==='tablo'&&qi<sorular.length-1)soruAc(qi+1)},7000)}}
      /* ---------- son ---------- */
      async function bitir(){if(faz==='son')return;clearTimeout(tm2);clearTimeout(bitT);clearInterval(tik);faz='son';
        if(ayar.mod==='kendi'){isle();const up={};for(const u in SK)up['skor/'+u]=JSON.parse(JSON.stringify(SK[u]));up['h/faz']='son';await FB.upd(ODA(kod),up).catch(()=>{});if(oda)oda.skor=JSON.parse(JSON.stringify(SK))}
        else await FB.upd(ODA(kod)+'/h',{faz:'son'}).catch(()=>{});
        try{canliRO&&canliRO.disconnect()}catch(e){}ciz();[0,.15,.3,.45].forEach((d,i)=>T([523,659,784,1047][i],.3,'triangle',.07,d));try{opts.konfeti&&opts.konfeti()}catch(e){}
        sonHareket=Date.now();try{const S=sira(ayar.mod==='kendi'?SK:(oda&&oda.skor)),A=Object.fromEntries(kisiler().map(p=>[p.u,p.ad]));
          FB.upd('kk/gecmis/'+gid+'/oyunlar/'+no,{kat:kat.ad,n:sorular.length,mod:ayar.mod,bitis:FB.sv,oyuncu:S.length,sonuc:S.slice(0,40).map(s=>({ad:String(A[s.u]||'?'),p:s.p,dg:s.dg}))}).catch(()=>{});arsivle()}catch(e){}}
      function sonCiz(){const S=sira(ayar.mod==='kendi'?SK:(oda&&oda.skor)),A=Object.fromEntries(kisiler().map(p=>[p.u,p.ad])),P3=[S[1],S[0],S[2]],n=sorular.length;
        const seri=S.slice().sort((a,b)=>b.eniyi-a.eniyi)[0],topDg=S.reduce((a,s)=>a+s.dg,0),topQn=S.reduce((a,s)=>a+(ayar.mod==='kendi'?s.qn:n),0);
        el.innerHTML=`<div class="kk-son"><h1>${IC.kupa}<span>Kazananlar</span></h1><div class="kk-podyum">${P3.map((s,i)=>s?`<div class="kk-pd p${[2,1,3][i]}"><b>${esc(A[s.u]||'?')}</b><span>${s.p} puan · ${s.dg}/${n} doğru</span><i>${[2,1,3][i]}</i></div>`:'<div class="kk-pd bos"></div>').join('')}</div>
          <div class="kk-ist">${topQn?`<div><b>%${Math.round(topDg/topQn*100)}</b><span>sınıfın doğruluk oranı</span></div>`:''}${seri&&seri.eniyi>1?`<div><b>${IC.ates}${seri.eniyi}</b><span>en uzun seri · ${esc(A[seri.u]||'?')}</span></div>`:''}<div><b>${S.length}</b><span>oyuncu</span></div></div>
          <div class="kk-tl kucuk">${S.slice(3,30).map((s,i)=>`<div class="kk-tr"><span>${i+4}</span><b>${esc(A[s.u]||'?')}</b><small>${s.dg}/${n}</small><u>${s.p}</u></div>`).join('')}</div>
          <div class="kk-alt orta"><button class="kk-b yesil buyuk" data-x="tekrar"><span>Aynı oyuncularla yeni oyun</span>${IC.ok}</button><button class="kk-b" data-x="yeni">Yeni oda</button><button class="kk-b kirmizi" data-x="kapat">Odayı kapat</button></div></div>`;
        el.querySelector('[data-x=tekrar]').onclick=()=>kategoriler();
        el.querySelector('[data-x=yeni]').onclick=()=>{kapat(true);kategoriler()};el.querySelector('[data-x=kapat]').onclick=()=>{kapat(true);basla()}}
      function kapat(sil,sebep){clearInterval(tm);clearInterval(nabT);clearTimeout(tm2);clearInterval(tik);clearTimeout(bitT);clearInterval(bosT);try{canliRO&&canliRO.disconnect()}catch(e){}if(kes){kes();kes=null}
        if(sil&&kod){const k=kod;arsivle({kapandi:FB.sv,sebep:sebep||'kurucu kapattı',durum:'kapandi'}).then(()=>FB.del(ODA(k)).catch(()=>{}))}
        const b=el.querySelector('.kk-bos');if(b)b.remove();kod='';oda=null;qrSvg='';gid=''}
      el.__kkKapat=()=>kapat(true);
      /* sayfa/program kapanırken oda silinir (telefonlar "Oyun kapandı" görür) */
      addEventListener('pagehide',()=>{if(kod&&FB.tok){try{if(gid)fetch(CFG().db+'/kk/gecmis/'+gid+'.json?auth='+FB.tok,{method:'PATCH',keepalive:true,body:JSON.stringify({kapandi:{'.sv':'timestamp'},sebep:'program kapandı',durum:'kapandi',oyuncular:ozet(oda)})});fetch(CFG().db+'/'+ODA(kod)+'.json?auth='+FB.tok,{method:'DELETE',keepalive:true})}catch(e){}}});
      basla();return{kapat:()=>kapat(true),get durum(){return{faz,kod,qi,oda,ayar,SK,sorular}}};
    }

    /* =================================================================== OYUNCU */
    function oyuncu(el,kod,opts){
      opts=opts||{};let ad='',oda=null,kes=null,ekran='',cevaplandi={},sonQi=-1,sonNab=null,nabGor=Date.now(),oyunNo=null,ps=null,hazirT=0;
      el.classList.add('kk-oyuncu');uyanik.ist=1;uyanik();
      const me=()=>FB.uid;
      const kapanis=(baslik,metin)=>{temizle();el.innerHTML=`<div class="kk-orta">${LOGO()}<h2>${baslik}</h2><p>${metin}</p>${opts.anaSayfa?`<button class="kk-b ana buyuk" id="kkAna">Ana sayfa</button>`:''}</div>`;const b=el.querySelector('#kkAna');if(b)b.onclick=opts.anaSayfa};
      /* kurucu nabzı 35 sn gelmezse uyarı (tahtadaki program kapandıysa) */
      let kapandi=false;
      setInterval(()=>{if(!oda||kapandi)return;if(Date.now()-nabGor>BOS_MS+5000){kapandi=true;const o=oda;if(kes)kes();eskiOdayiKapat(kod,o,'kurucu ayrıldı');kapanis('Oyun kapandı','Kurucu 3 dakikadır yok; oda kapatıldı. Katıldığın için teşekkürler!');return}
        if(el.querySelector('.kk-kop'))return;if(Date.now()-nabGor>35000){const d=document.createElement('div');d.className='kk-kop';d.textContent='Kurucuya ulaşılamıyor… Tahtadaki program kapanmış olabilir. Bekleniyor.';el.appendChild(d)}},5000);
      async function basla(){el.innerHTML=`<div class="kk-orta">${LOGO()}<div class="kk-spin"></div><p>Bağlanıyor…</p></div>`;
        try{await FB.giris()}catch(e){el.innerHTML=`<div class="kk-orta">${LOGO()}<h2>Bağlanılamadı</h2><p>${esc(e.message||e)}</p><button class="kk-b ana buyuk" onclick="location.reload()">Tekrar dene</button></div>`;return}
        let var_=null,ben=null,hh=null;try{var_=await FB.get(ODA(kod)+'/hostUid');if(var_){ben=await FB.get(ODA(kod)+'/players/'+me());hh=await FB.get(ODA(kod)+'/h')}}catch(e){}
        if(var_&&hh&&hh.nab&&Date.now()-hh.nab>BOS_MS+60000){try{const o=await FB.get(ODA(kod));if(o)await eskiOdayiKapat(kod,o,'kurucu ayrıldı')}catch(e){}var_=null}
        if(!var_){kapanis('Oyun bulunamadı',`Kod: <b>${esc(kod)}</b> — Oyun kapanmış ya da kod yanlış olabilir. Tahtadaki kodu kontrol et.`);return}
        if(ben&&ben.ad){ad=ben.ad;katil(true);return}
        adSor(el,'Oyuna katıl','Oyun kodu <b>'+esc(kod)+'</b>',v=>{ad=v;katil(false)},Object.assign({adTus:'Katıl'},opts.anaSayfa?{geri:opts.anaSayfa}:{}))}
      async function katil(geri){if(!geri){try{await FB.set(ODA(kod)+'/players/'+me(),{ad,t:FB.sv})}catch(e){alert('Katılamadın: '+(e.message||e));return}}
        el.innerHTML=`<div class="kk-orta">${LOGO()}<div class="kk-spin"></div><p>Odaya giriliyor…</p></div>`;
        clearInterval(varT);varT=setInterval(()=>{if(oda&&!kapandi)FB.upd(ODA(kod)+'/players/'+me(),{g:FB.sv}).catch(()=>{})},30000);FB.upd(ODA(kod)+'/players/'+me(),{g:FB.sv}).catch(()=>{});
        kes=FB.dinle(ODA(kod),(v2,hata)=>{oda=v2;if(!v2||hata){kapanis('Oyun kapandı','Kurucu oyunu bitirdi. Katıldığın için teşekkürler!');if(kes)kes();return}
          const nb=v2.h&&v2.h.nab;if(nb!==sonNab){sonNab=nb;nabGor=Date.now();const u=el.querySelector('.kk-kop');if(u)u.remove()}
          if(!v2.players||!v2.players[me()]){kapanis('Oyundan çıkarıldın','Kurucu seni oyundan çıkardı.');if(kes)kes();return}
          const h=v2.h||{};if(h.no!==oyunNo){if(oyunNo!==null)temizle();oyunNo=h.no}ciz()})}
      let varT=0;
      addEventListener('pagehide',()=>{const h=(oda&&oda.h)||{};if(!oda||!FB.tok||kapandi)return;if(h.faz==='lobi'||h.faz==='son'){try{fetch(CFG().db+'/'+ODA(kod)+'/players/'+me()+'.json?auth='+FB.tok,{method:'DELETE',keepalive:true})}catch(e){}}});
      function temizle(){if(ps){clearInterval(ps.tm);clearTimeout(ps.gt);clearTimeout(ps.nt)}ps=null;cevaplandi={};ekran='';sonQi=-1;clearInterval(hazirT);hazirT=0}
      const kisiler=()=>Object.entries((oda&&oda.players)||{}).map(([u,p])=>({u,ad:p.ad,t:p.t||0})).sort((a,b)=>a.t-b.t);
      const skorum=()=>((oda&&oda.skor)||{})[me()]||{p:0,s:0,dg:0,qn:0};
      const siram=()=>{const S=sira(oda&&oda.skor),i=S.findIndex(x=>x.u===me());return{i,n:Math.max(S.length,kisiler().length)}};
      const UST=(sol,sag)=>`<div class="kk-pu"><span class="kk-pill">${sol}</span><b>${esc(ad)}</b><span class="kk-pill sari" id="kkPuan">${sag}</span></div>`;
      function ciz(){const h=(oda&&oda.h)||{faz:'lobi'},sk=skorum(),mod=oda.mod||'birlikte';
        const davet=Object.entries((oda&&oda.mg)||{}).find(([i,g])=>g.b===me()&&g.durum==='davet');
        if(h.faz==='hazir'){if(ekran==='hazir')return;ekran='hazir';mgKapat();let k=3;
          el.innerHTML=`<div class="kk-geri tel"><span>${esc((oda.kat&&oda.kat.ad)||'')} · ${oda.n||''} soru</span><b id="kkG">3</b><small>Hazır ol!</small></div>`;T(600,.12,'triangle',.06);
          clearInterval(hazirT);hazirT=setInterval(()=>{k--;const g=el.querySelector('#kkG');if(!g||k<1){clearInterval(hazirT);return}g.textContent=k;g.style.animation='none';void g.offsetWidth;g.style.animation='';T(600+(3-k)*120,.12,'triangle',.06)},900);return}
        if(h.faz==='oyun'&&mod==='kendi'){kendiCiz(davet);return}
        if(h.faz==='soru'){mgKapat();if(ekran==='soru'+h.qi)return;ekran='soru'+h.qi;const q=h.q||{};const yapti=cevaplandi[h.qi]!=null;
          el.innerHTML=`<div class="kk-ps">${UST((h.qi+1)+'/'+h.n,sk.p+' puan')}${yapti?`<div class="kk-bek"><div class="kk-spin"></div><h2>Cevabın gönderildi!</h2><p>Diğerleri bekleniyor…</p></div>`:
            `<div class="kk-pq">${SR(q.t)}</div><div class="kk-sure2"><i style="animation-duration:${h.sure||20}s"></i></div><div class="kk-btn4 ${dizi(q.o).some(x=>String(x).length>15)?'tek':''}">${dizi(q.o).map((x,i)=>`<button data-a="${i}" style="--c:${RENK[i]}">${SEKIL[i]}<span>${esc(x)}</span></button>`).join('')}</div>`}</div>`;
          el.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const a=+b.dataset.a;if(cevaplandi[h.qi]!=null)return;cevaplandi[h.qi]=a;T(700,.06,'triangle',.05);titre(25);FB.set(ODA(kod)+'/cvp/'+h.qi+'/'+me(),{a,t:FB.sv}).catch(()=>{});ekran='';ciz()});return}
        if(h.faz==='cevap'||h.faz==='tablo'){const son=sk.son&&sk.son.qi===h.qi?sk.son:null,ok=son&&son.ok,key=h.faz+h.qi+(son?son.pts:'x');if(ekran===key)return;ekran=key;mgKapat();
          if(h.faz==='cevap'&&sonQi!==h.qi){sonQi=h.qi;if(ok){T(784,.2,'triangle',.07);titre(40)}else{T(220,.25,'sawtooth',.05);titre([60,40,60])}}
          el.innerHTML=`<div class="kk-pc ${ok?'ok':'no'}">${UST((h.qi+1)+'/'+h.n,sk.p+' puan')}<div class="kk-pcb"><div class="kk-ik">${ok?IC.tik:IC.x}</div><h1>${son?(ok?'Doğru!':(son.a<0?'Süre doldu':'Yanlış')):'Cevap bekleniyor'}</h1>${ok?`<div class="kk-puan">+${son.pts}</div>`:''}${sk.s>1?`<div class="kk-seri">${IC.ates}${sk.s} doğru seri!</div>`:''}${son&&son.sira?`<p>Şu an <b>${son.sira}.</b> sıradasın</p>`:''}</div></div>`;return}
        if(h.faz==='son'){const r=siram(),n=oda.n||0;if(ekran!=='son'){temizle();ekran='son';
            const S=sira(oda.skor),A=Object.fromEntries(kisiler().map(p=>[p.u,p.ad]));
            el.innerHTML=`<div class="kk-pend"><div class="kk-pu"><span class="kk-pill">Bitti</span><b>${esc(ad)}</b><span class="kk-pill sari">${sk.p} puan</span></div><div class="kk-pendi">
              <div class="kk-madalya ${r.i>=0&&r.i<3?'m'+(r.i+1):''}">${r.i>=0&&r.i<3?IC.kupa:''}<b>${r.i>=0?r.i+1:'-'}</b></div><h1>${r.i===0?'Birincisin!':r.i>=0?(r.i+1)+'. oldun!':'Oyun bitti'}</h1>
              <p><b>${sk.p}</b> puan${n?` · <b>${sk.dg||0}/${n}</b> doğru`:''}</p>
              <div class="kk-ilk3">${S.slice(0,3).map((s,i)=>`<div class="m${i+1} ${s.u===me()?'ben':''}"><span>${i+1}</span><b>${esc(A[s.u]||'?')}</b><u>${s.p}</u></div>`).join('')}</div>
              <small class="kk-not">Kurucu aynı odada yeni oyun başlatırsa buradan devam edeceksin.</small><div class="kk-mgw"></div></div></div>`;mgAc(el.querySelector('.kk-mgw'))}else mgCiz();if(davet)davetGoster(davet);return}
        /* lobi */
        const P=kisiler();if(ekran!=='lobi'){temizle();ekran='lobi';const k=oda.kat||{};
          el.innerHTML=`<div class="kk-plobi">${LOGO()}<div class="kk-ben">${esc(ad)}</div><div class="kk-pkat" style="--c:${k.renk||'#7c3aed'}"><b>${esc(k.ad||'')}</b><span>${oda.n||''} soru · ${MODAD[oda.mod||'birlikte']}</span></div><h2><i class="kk-nokta"></i>Oyunun başlatılması bekleniyor</h2><div class="kk-pl" id="kkPl"></div><div class="kk-mgw"></div></div>`;mgAc(el.querySelector('.kk-mgw'))}
        const pl=el.querySelector('#kkPl');if(pl){const ph=`<small>Oyunda olanlar (${P.length})</small><div>${P.map(p=>`<span class="${p.u===me()?'ben':''}">${esc(p.ad)}</span>`).join('')}</div>`;if(pl.__h!==ph){pl.innerHTML=ph;pl.__h=ph}}mgCiz();if(davet)davetGoster(davet)}
      /* ---------- KENDİ HIZINDA (telefon) ---------- */
      function kendiCiz(davet){const Q=dizi(oda.Q),n=oda.n||Q.length;
        if(!ps){const cv=oda.cvp||{};let i=0;while(i<n&&cv[i]&&cv[i][me()])i++;ps={qi:i,durum:'yeni'}}
        if(ps.qi>=n){bittiCiz(n,davet);return}
        if(ps.durum==='yeni'){soruGoster(Q,n);return}
        if(ps.durum==='gonderildi'){const son=skorum().son;if(son&&son.qi===ps.qi){sonucGoster(son);return}}
        const pu=el.querySelector('#kkPuan');if(pu&&ps.durum!=='sonuc')pu.textContent=skorum().p+' puan'}
      function soruGoster(Q,n){mgKapat();const q=Q[ps.qi]||{t:'?',o:[]},o=dizi(q.o),sure=oda.sure||20,sk=skorum();ps.durum='soru';ps.t0=performance.now();ekran='k'+ps.qi;
        const uzun=o.some(x=>String(x).length>15)||o.join('').length>48;
        el.innerHTML=`<div class="kk-pk">${UST((ps.qi+1)+' / '+n,sk.p+' puan')}<div class="kk-ilerle"><i style="width:${ps.qi/n*100}%"></i></div>
          <div class="kk-pqw ${q.img?'resimli':''}"><div class="kk-pq">${SR(q.t)}</div>${q.img?`<img class="kk-pimg" src="${esc(q.img)}" alt="">`:''}</div>
          <div class="kk-sure3"><div><i id="kkPb" style="animation-duration:${sure}s"></i></div><b id="kkPs">${sure}</b></div>
          <div class="kk-btn4 ${uzun?'tek':''}">${o.map((x,i)=>`<button data-a="${i}" style="--c:${RENK[i]}">${SEKIL[i]}<span>${esc(x)}</span></button>`).join('')}</div><div class="kk-psonuc" id="kkSon"></div></div>`;
        const sonraki=Q[ps.qi+1];if(sonraki&&sonraki.img){const im=new Image();im.src=sonraki.img}
        el.querySelectorAll('.kk-btn4 [data-a]').forEach(b=>b.onclick=()=>gonder(+b.dataset.a));
        clearInterval(ps.tm);ps.tm=setInterval(()=>{if(!ps||ps.durum!=='soru')return;const k=Math.ceil(sure-(performance.now()-ps.t0)/1000),s=el.querySelector('#kkPs');if(s&&s.textContent!==String(Math.max(0,k))){s.textContent=Math.max(0,k);if(k<=3&&k>0){s.parentNode.classList.add('az');T(880,.05,'square',.02)}}if(k<=0)gonder(-1)},200)}
      function gonder(a){if(!ps||ps.durum!=='soru')return;clearInterval(ps.tm);ps.durum='gonderildi';ps.a=a;const ms=Math.round(performance.now()-ps.t0),qi=ps.qi;
        el.querySelectorAll('.kk-btn4 [data-a]').forEach(b=>{b.disabled=true;b.classList.add(+b.dataset.a===a?'sec':'soluk')});const pb=el.querySelector('#kkPb');if(pb)pb.style.animationPlayState='paused';
        const sn=el.querySelector('#kkSon');if(sn){sn.className='kk-psonuc bek';sn.innerHTML=a<0?`${IC.saat}<b>Süre doldu</b>`:'<div class="kk-spin kucuk"></div><b>Kontrol ediliyor…</b>'}
        if(a>=0){T(700,.06,'triangle',.05);titre(25)}
        FB.set(ODA(kod)+'/cvp/'+qi+'/'+me(),{a,ms,t:FB.sv}).catch(()=>{});
        ps.gt=setTimeout(()=>{if(ps&&ps.durum==='gonderildi'&&ps.qi===qi){ps={qi:qi+1,durum:'yeni'};kendiCiz()}},8000);
        const son=skorum().son;if(son&&son.qi===qi)sonucGoster(son)}
      function sonucGoster(son){if(!ps||ps.durum!=='gonderildi')return;clearTimeout(ps.gt);ps.durum='sonuc';const ok=son.ok,sk=skorum(),qi=ps.qi;
        el.querySelectorAll('.kk-btn4 [data-a]').forEach(b=>{const i=+b.dataset.a;b.classList.remove('sec','soluk');b.classList.add(i===son.d?'dogru':(i===son.a?'yanlis':'soluk'));if(i===son.d)b.insertAdjacentHTML('beforeend',`<em>${IC.tik}</em>`);else if(i===son.a)b.insertAdjacentHTML('beforeend',`<em>${IC.x}</em>`)});
        const sn=el.querySelector('#kkSon');if(sn){sn.className='kk-psonuc '+(ok?'ok':'no');sn.innerHTML=ok?`${IC.tik}<b>Doğru!</b><span class="kk-arti">+${son.pts}</span>${sk.s>1?`<span class="kk-seri2">${IC.ates}${sk.s}</span>`:''}`:`${son.a<0?IC.saat:IC.x}<b>${son.a<0?'Süre doldu':'Yanlış'}</b>`}
        const pu=el.querySelector('#kkPuan');if(pu)pu.textContent=sk.p+' puan';
        if(ok){T(784,.15,'triangle',.07);T(1047,.2,'triangle',.06,.1);titre(40)}else{T(220,.25,'sawtooth',.05);titre([60,40,60])}
        ps.nt=setTimeout(()=>{if(ps&&ps.qi===qi){ps={qi:qi+1,durum:'yeni'};kendiCiz()}},ok?1300:2000)}
      function bittiCiz(n,davet){const sk=skorum(),r=siram(),S=sira(oda.skor),bit=S.filter(s=>s.bit).length,P=kisiler().length;
        if(ekran!=='bitti'){ekran='bitti';el.innerHTML=`<div class="kk-pend"><div class="kk-pu"><span class="kk-pill">${n} / ${n}</span><b>${esc(ad)}</b><span class="kk-pill sari" id="kkPuan">${sk.p} puan</span></div><div class="kk-pendi">
            <div class="kk-madalya bayrak">${IC.bayrak}</div><h1>Bitirdin!</h1><p id="kkBtSk"></p><div class="kk-sirak" id="kkBtSr"></div><small class="kk-not" id="kkBtBk"></small><div class="kk-mgw"></div></div></div>`;
          T(523,.15,'triangle',.06);T(659,.15,'triangle',.06,.12);T(784,.25,'triangle',.06,.24);mgAc(el.querySelector('.kk-mgw'))}
        const a=el.querySelector('#kkBtSk');if(a)a.innerHTML=`<b>${sk.p}</b> puan · <b>${sk.dg||0}/${n}</b> doğru`;
        const b=el.querySelector('#kkBtSr');if(b)b.innerHTML=`<span>Şu an</span><b>${r.i>=0?r.i+1:'-'}.</b><span>sıradasın (${r.n} kişi)</span>`;
        const c=el.querySelector('#kkBtBk');if(c)c.textContent=bit<P?`${bit}/${P} kişi bitirdi — herkes bitirince sonuçlar tahtada. Beklerken oyna!`:'Herkes bitirdi! Sonuçlar geliyor…';
        const pu=el.querySelector('#kkPuan');if(pu)pu.textContent=sk.p+' puan';
        mgCiz();if(davet)davetGoster(davet)}
      /* ---------- mini oyunlar ---------- */
      let mgEl=null,mgId=null,xBot=null,secili=null;
      function mgAc(h){mgEl=h;mgCiz()}
      function mgKapat(){mgEl=null;const d=el.querySelector('.kk-davet');if(d)d.remove()}
      const bosta=u=>{const h=(oda&&oda.h)||{};if(h.faz!=='oyun'||(oda.mod||'birlikte')!=='kendi')return h.faz!=='soru';const s=((oda.skor||{})[u])||{};return !!s.bit};
      function davetGoster([id,g]){if(!mgEl||el.querySelector('.kk-davet'))return;const A=Object.fromEntries(kisiler().map(p=>[p.u,p.ad]));const d=document.createElement('div');d.className='kk-davet';
        d.innerHTML=`<div>${IC.oyun}<span><b>${esc(A[g.a]||'Biri')}</b> seni <b>${g.tip==='satranc'?'satranç':'XOX'}</b> oynamaya çağırıyor!</span></div><div><button class="kk-b" data-d="0">Hayır</button><button class="kk-b yesil" data-d="1">Kabul et</button></div>`;el.appendChild(d);T(880,.08,'triangle',.05);T(1175,.1,'triangle',.05,.1);titre(30);
        d.onclick=e=>{const b=e.target.closest('[data-d]');if(!b)return;d.remove();if(b.dataset.d==='1'){mgId=id;xBot=null;FB.upd(ODA(kod)+'/mg/'+id,{durum:'oyun'}).catch(()=>{})}else FB.upd(ODA(kod)+'/mg/'+id,{durum:'red'}).catch(()=>{})}}
      function mgCiz(){if(!mgEl||!mgEl.isConnected)return;const G=(oda&&oda.mg)||{},A=Object.fromEntries(kisiler().map(p=>[p.u,p.ad]));
        if(!mgId){const benim=Object.entries(G).find(([i,g])=>(g.a===me()||g.b===me())&&g.durum==='oyun');if(benim){mgId=benim[0];xBot=null}}
        const g=mgId&&G[mgId];
        const Y=h=>{if(mgEl.__h!==h){mgEl.innerHTML=h;mgEl.__h=h}};
        if(xBot){Y(xoxHtml(xBot.b,!xBot.son,xBot.son,'Bilgisayar'));return}
        if(g&&(g.durum==='oyun'||g.durum==='bitti')){const rakip=A[g.a===me()?g.b:g.a]||'Rakip';Y(g.tip==='xox'?xoxHtml(g.st,g.sira===me(),g.son,rakip,g):satHtml(g,rakip));return}
        if(g&&g.durum==='davet'&&g.a===me()){Y(`<div class="kk-mg"><h3>${IC.oyun}<span>Mini oyun</span></h3><p class="kk-bekl"><i class="kk-nokta"></i>${esc(A[g.b]||'')} bekleniyor…</p><button class="kk-b" data-m="iptal">Vazgeç</button></div>`);return}
        if(g&&g.durum==='red'){mgId=null}
        if(mgId&&!g)mgId=null;
        const P=kisiler().filter(p=>p.u!==me()&&bosta(p.u));
        Y(`<div class="kk-mg"><h3>${IC.oyun}<span>Beklerken oyna!</span></h3><button class="kk-b ana genis" data-m="bot">XOX · bilgisayara karşı</button>${P.length?`<small>Bir arkadaşını çağır:</small><div class="kk-mgl">${P.map(p=>`<div><b>${esc(p.ad)}</b><button class="kk-b mini" data-m="xox" data-u="${esc(p.u)}">XOX</button><button class="kk-b mini" data-m="satranc" data-u="${esc(p.u)}">Satranç</button></div>`).join('')}</div>`:'<small>Başka oyuncu boşta olunca onunla da oynayabilirsin.</small>'}</div>`)}
      el.addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b||!mgEl||!mgEl.contains(b))return;const m=b.dataset.m;T(660,.05,'triangle',.04);
        if(m==='bot'){xBot={b:'.........',son:null};mgCiz();return}
        if(m==='xox'||m==='satranc'){const id=me().slice(0,6)+Date.now().toString(36);mgId=id;FB.set(ODA(kod)+'/mg/'+id,{tip:m,a:me(),b:b.dataset.u,durum:'davet',sira:me(),st:m==='xox'?'.........':satKod(yeniSat()),son:null}).catch(()=>{});return}
        if(m==='iptal'||m==='cik'){if(mgId)FB.del(ODA(kod)+'/mg/'+mgId).catch(()=>{});mgId=null;xBot=null;secili=null;mgCiz();return}
        if(m==='xh'){const i=+b.dataset.i;if(xBot){if(xBot.son||xBot.b[i]!=='.')return;xBot.b=xBot.b.slice(0,i)+'X'+xBot.b.slice(i+1);xBot.son=xKaz(xBot.b);if(!xBot.son){const bos=[...xBot.b].map((c,j)=>c==='.'?j:-1).filter(j=>j>=0);const j=xEnIyi(xBot.b)??bos[Math.floor(Math.random()*bos.length)];xBot.b=xBot.b.slice(0,j)+'O'+xBot.b.slice(j+1);xBot.son=xKaz(xBot.b)}mgCiz();return}
          const g=oda.mg&&oda.mg[mgId];if(!g||g.son||g.sira!==me()||g.st[i]!=='.')return;const ben=g.a===me()?'X':'O',st=g.st.slice(0,i)+ben+g.st.slice(i+1),son=xKaz(st);FB.upd(ODA(kod)+'/mg/'+mgId,{st,sira:g.a===me()?g.b:g.a,son:son||null,durum:son?'bitti':'oyun'}).catch(()=>{});return}
        if(m==='xyeni'){if(xBot){xBot={b:'.........',son:null};mgCiz()}return}
        if(m==='sq'){satTik(+b.dataset.r,+b.dataset.c)}});
      const XH=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
      function xKaz(b){for(const h of XH)if(b[h[0]]!=='.'&&b[h[0]]===b[h[1]]&&b[h[0]]===b[h[2]])return b[h[0]];return b.includes('.')?null:'B'}
      function xEnIyi(b){const bos=[...b].map((c,j)=>c==='.'?j:-1).filter(j=>j>=0);for(const t of ['O','X'])for(const j of bos){const n=b.slice(0,j)+t+b.slice(j+1);if(xKaz(n)===t)return j}if(b[4]==='.'&&Math.random()<.8)return 4;return Math.random()<.5?bos[Math.floor(Math.random()*bos.length)]:null}
      const xHat=b=>{for(const h of XH)if(b[h[0]]!=='.'&&b[h[0]]===b[h[1]]&&b[h[0]]===b[h[2]])return h;return null};
      function xoxHtml(b,sirada,son,rakip,g){const ben=g?(g.a===me()?'X':'O'):'X',hat=xHat(b)||[];return `<div class="kk-mg"><h3>XOX <small>· ${esc(rakip)}</small></h3><p class="kk-mgd ${son?(son==='B'?'':son===ben?'kaz':'kay'):''}">${son?(son==='B'?'Berabere!':son===ben?'Kazandın!':'Kaybettin'):sirada?'Sıra sende ('+ben+')':'Rakip düşünüyor…'}</p><div class="kk-xox">${[...b].map((c,i)=>`<button data-m="xh" data-i="${i}" class="${c==='X'?'x':c==='O'?'o':''}${hat.includes(i)?' hat':''}" aria-label="kare ${i+1}">${c==='X'?'<svg viewBox="0 0 40 40"><path d="M9 9l22 22M31 9 9 31"/></svg>':c==='O'?'<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="12"/></svg>':''}</button>`).join('')}</div><div class="kk-mgb">${!g?'<button class="kk-b" data-m="xyeni">Yeniden</button>':''}<button class="kk-b" data-m="cik">Çık</button></div></div>`}
      /* satranç (programın kurallarıyla aynı) */
          const KD=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
    const ND=[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
    const RD=[[-1,0],[1,0],[0,-1],[0,1]],BD=[[-1,-1],[-1,1],[1,-1],[1,1]];
    const VAL={Q:9,R:5,B:3,N:3,P:1};
    const inb=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
    const sqn=(r,c)=>'abcdefgh'[c]+(8-r);
    const initBoard=()=>{const b=Array.from({length:8},()=>Array(8).fill(null)),bk='RNBQKBNR';for(let c=0;c<8;c++){b[0][c]='b'+bk[c];b[1][c]='bP';b[6][c]='wP';b[7][c]='w'+bk[c]}return b};
    function attacked(b,r,c,by){
      const d=by==='w'?1:-1;
      for(const dc of[-1,1]){const rr=r+d,cc=c+dc;if(inb(rr,cc)&&b[rr][cc]===by+'P')return true}
      for(const[dr,dc]of ND){const rr=r+dr,cc=c+dc;if(inb(rr,cc)&&b[rr][cc]===by+'N')return true}
      for(const[dr,dc]of KD){const rr=r+dr,cc=c+dc;if(inb(rr,cc)&&b[rr][cc]===by+'K')return true}
      for(const[dr,dc]of RD){let rr=r+dr,cc=c+dc;while(inb(rr,cc)){const q=b[rr][cc];if(q){if(q===by+'R'||q===by+'Q')return true;break}rr+=dr;cc+=dc}}
      for(const[dr,dc]of BD){let rr=r+dr,cc=c+dc;while(inb(rr,cc)){const q=b[rr][cc];if(q){if(q===by+'B'||q===by+'Q')return true;break}rr+=dr;cc+=dc}}
      return false;
    }
    function findKing(b,clr){for(let r=0;r<8;r++)for(let c=0;c<8;c++)if(b[r][c]===clr+'K')return[r,c];return null}
    function pseudo(G,r,c){
      const b=G.board,p=b[r][c];if(!p)return[];
      const me=p[0],t=p[1],en=me==='w'?'b':'w',out=[];
      const add=(tr,tc,x)=>out.push(Object.assign({fr:r,fc:c,tr,tc},x||{}));
      if(t==='P'){
        const d=me==='w'?-1:1,start=me==='w'?6:1,last=me==='w'?0:7;
        const push=(tr,tc)=>{if(tr===last){for(const q of 'QRBN')add(tr,tc,{promo:q})}else add(tr,tc)};
        if(inb(r+d,c)&&!b[r+d][c]){push(r+d,c);if(r===start&&!b[r+2*d][c])add(r+2*d,c,{dbl:1})}
        for(const dc of[-1,1]){
          const tr=r+d,tc=c+dc;if(!inb(tr,tc))continue;
          if(b[tr][tc]&&b[tr][tc][0]===en)push(tr,tc);
          else if(!b[tr][tc]&&G.ep&&G.ep[0]===tr&&G.ep[1]===tc)add(tr,tc,{ep:1});
        }
      }else if(t==='N'){
        for(const[dr,dc]of ND){const tr=r+dr,tc=c+dc;if(inb(tr,tc)&&(!b[tr][tc]||b[tr][tc][0]===en))add(tr,tc)}
      }else if(t==='K'){
        for(const[dr,dc]of KD){const tr=r+dr,tc=c+dc;if(inb(tr,tc)&&(!b[tr][tc]||b[tr][tc][0]===en))add(tr,tc)}
        const row=me==='w'?7:0;
        if(r===row&&c===4&&!attacked(b,row,4,en)){
          if(G.cast[me+'K']&&!b[row][5]&&!b[row][6]&&b[row][7]===me+'R'&&!attacked(b,row,5,en)&&!attacked(b,row,6,en))add(row,6,{cs:'K'});
          if(G.cast[me+'Q']&&!b[row][3]&&!b[row][2]&&!b[row][1]&&b[row][0]===me+'R'&&!attacked(b,row,3,en)&&!attacked(b,row,2,en))add(row,2,{cs:'Q'});
        }
      }else{
        const dirs=t==='R'?RD:t==='B'?BD:RD.concat(BD);
        for(const[dr,dc]of dirs){let tr=r+dr,tc=c+dc;while(inb(tr,tc)){const q=b[tr][tc];if(!q)add(tr,tc);else{if(q[0]===en)add(tr,tc);break}tr+=dr;tc+=dc}}
      }
      return out;
    }
    function apply(G,m){
      const b=G.board.map(r=>r.slice()),p=b[m.fr][m.fc],me=p[0],cap=b[m.tr][m.tc];
      let captured=cap;
      b[m.tr][m.tc]=m.promo?me+m.promo:p;b[m.fr][m.fc]=null;
      if(m.ep){captured=b[m.fr][m.tc];b[m.fr][m.tc]=null}
      if(m.cs){const row=m.tr;if(m.cs==='K'){b[row][5]=b[row][7];b[row][7]=null}else{b[row][3]=b[row][0];b[row][0]=null}}
      const cast=Object.assign({},G.cast);
      if(p[1]==='K'){cast[me+'K']=0;cast[me+'Q']=0}
      if(p[1]==='R'&&m.fr===(me==='w'?7:0)){if(m.fc===0)cast[me+'Q']=0;if(m.fc===7)cast[me+'K']=0}
      if(cap&&cap[1]==='R'){const e=cap[0],row=e==='w'?7:0;if(m.tr===row){if(m.tc===0)cast[e+'Q']=0;if(m.tc===7)cast[e+'K']=0}}
      return{board:b,turn:me==='w'?'b':'w',cast,ep:m.dbl?[(m.fr+m.tr)/2,m.fc]:null,half:(p[1]==='P'||captured)?0:G.half+1,full:G.full+(me==='b'?1:0),captured};
    }
    function legal(G,r,c){
      const p=G.board[r][c];if(!p)return[];
      const me=p[0],en=me==='w'?'b':'w';
      return pseudo(G,r,c).filter(m=>{const ns=apply(G,m),k=findKing(ns.board,me);return k&&!attacked(ns.board,k[0],k[1],en)});
    }
    function allLegal(G){const o=[];for(let r=0;r<8;r++)for(let c=0;c<8;c++){const p=G.board[r][c];if(p&&p[0]===G.turn)o.push(...legal(G,r,c))}return o}
    function inCheck(G){const k=findKing(G.board,G.turn);return !!k&&attacked(G.board,k[0],k[1],G.turn==='w'?'b':'w')}

      const yeniSat=()=>({board:initBoard(),turn:'w',cast:{wK:1,wQ:1,bK:1,bQ:1},ep:null,half:0,full:1});
      const satKod=G=>JSON.stringify({b:G.board.map(r=>r.map(p=>p||'--').join('')).join('/'),t:G.turn,c:G.cast,e:G.ep});
      const satAc=s=>{const j=JSON.parse(s);return{board:j.b.split('/').map(r=>r.match(/../g).map(p=>p==='--'?null:p)),turn:j.t,cast:j.c,ep:j.e,half:0,full:1}};
      /* 11.5: Kura stili satranç — taşlar kendi SVG'miz (her telefonda aynı görünür), tahta Kura renklerinde */
      const PZ={P:'<circle cx="22.5" cy="13" r="5.2"/><path d="M17 33.5c0-6 2.3-10.4 5.5-13.2 3.2 2.8 5.5 7.2 5.5 13.2z"/><path d="M11.5 39.5c0-3.6 4.6-6 11-6s11 2.4 11 6z"/>',
        R:'<path d="M11.5 39.5h22v-3.5h-22z"/><path d="M14 36l1.6-14.5h13.8L31 36z"/><path d="M12 12.5h4.2v3.2h3.4v-3.2h5.8v3.2h3.4v-3.2H33v6.3c0 1.2-1 2.2-2.2 2.2H14.2c-1.2 0-2.2-1-2.2-2.2z"/>',
        N:'<path d="M13 39.5C12.6 32 17.6 28.6 20 24.4c-3 1.2-5.6 2.8-7.6 4.2-2 1.4-4.4-.6-3.4-2.8l3.8-8c2-4.2 5.2-6.6 8.4-7.4l2.4-3.6 2.4 3.6C31 11.4 33.6 18 33.6 25.6v13.9z"/><circle cx="18.4" cy="16.2" r="1.5" class="g"/>',
        B:'<circle cx="22.5" cy="7.6" r="2.8"/><path d="M15 30.5c0-8 3.2-14 7.5-19 4.3 5 7.5 11 7.5 19z"/><path d="M14 34.5h17v-3.6H14z"/><path d="M11.5 39.5c0-2.6 4.6-4.4 11-4.4s11 1.8 11 4.4z"/><path d="M22.5 16v8M18.6 20h7.8" class="c"/>',
        Q:'<circle cx="8.6" cy="13.6" r="2.4"/><circle cx="17.2" cy="10.4" r="2.4"/><circle cx="27.8" cy="10.4" r="2.4"/><circle cx="36.4" cy="13.6" r="2.4"/><circle cx="22.5" cy="8.4" r="2.4"/><path d="M12 35.5 8.8 15.6l7 10.4 1.6-14.2 5.1 13.4 5.1-13.4 1.6 14.2 7-10.4L33 35.5z"/><path d="M11 39.5c0-2.6 5-4.2 11.5-4.2S34 36.9 34 39.5z"/>',
        K:'<path d="M21 4.5h3v3.6h3.4v3h-3.4V17h-3v-5.9h-3.4v-3H21z"/><path d="M12 35.5c-2.4-5.2-3.4-11 .6-14 4.3-3.2 8.4.4 9.9 4.6 1.5-4.2 5.6-7.8 9.9-4.6 4 3 3 8.8.6 14z"/><path d="M11 39.5c0-2.6 5-4.2 11.5-4.2S34 36.9 34 39.5z"/>'};
      const taş=p=>`<svg viewBox="0 0 45 45" class="kk-tas ${p[0]}" aria-hidden="true">${PZ[p[1]]}</svg>`;
      function satHtml(g,rakip){const G=satAc(g.st),renk=g.a===me()?'w':'b',sirada=g.sira===me()&&!g.son,flip=renk==='b';let moves=secili?legal(G,secili[0],secili[1]):[];let sq='';
        const chk=inCheck(G),kz=chk?findKing(G.board,G.turn):null,sh=Array.isArray(g.sh)?g.sh:null;
        for(let vr=0;vr<8;vr++)for(let vc=0;vc<8;vc++){const r=flip?7-vr:vr,c=flip?7-vc:vc,p=G.board[r][c],mv=moves.find(m=>m.tr===r&&m.tc===c),son=sh&&((sh[0]===r&&sh[1]===c)||(sh[2]===r&&sh[3]===c)),sah=kz&&kz[0]===r&&kz[1]===c;
          sq+=`<button data-m="sq" data-r="${r}" data-c="${c}" class="${(r+c)%2?'d':'l'}${secili&&secili[0]===r&&secili[1]===c?' sel':''}${mv?(p?' yen':' hm'):''}${son?' son':''}${sah?' sah':''}">${vc===0?`<i class="kk-rk">${8-r}</i>`:''}${vr===7?`<i class="kk-fl">${'abcdefgh'[c]}</i>`:''}${p?taş(p):''}</button>`}
        const durum=g.son?`<p class="kk-mgd kaz">${esc(g.son)}</p>`:`<p class="kk-mgd ${sirada?'':'bek'}">${sirada?'Sıra sende ('+(renk==='w'?'beyaz':'siyah')+')':'Rakip düşünüyor…'}${chk?' <b class="kk-sah">ŞAH!</b>':''}</p>`;
        return `<div class="kk-mg kk-satw"><h3>${IC.oyun}<span>Satranç</span><small>· ${esc(rakip)}</small></h3>${durum}<div class="kk-sat${flip?' flip':''}">${sq}</div><div class="kk-mgb"><button class="kk-b" data-m="cik">Çık</button></div></div>`}
      function satTik(r,c){const g=oda&&oda.mg&&oda.mg[mgId];if(!g||g.son||g.sira!==me())return;const G=satAc(g.st),renk=g.a===me()?'w':'b';
        if(secili){const m=legal(G,secili[0],secili[1]).find(x=>x.tr===r&&x.tc===c);if(m){if(G.board[m.fr][m.fc][1]==='P'&&(m.tr===0||m.tr===7))m.promo='Q';const ns=apply(G,m);delete ns.captured;const any=allLegal(ns).length>0,chk=inCheck(ns);
            const son=!any?(chk?(renk==='w'?'Beyaz':'Siyah')+' kazandı — ŞAH MAT!':'Pat — berabere'):null;secili=null;T(520,.06,'triangle',.05);
            FB.upd(ODA(kod)+'/mg/'+mgId,{st:satKod(ns),sh:[m.fr,m.fc,m.tr,m.tc],sira:g.a===me()?g.b:g.a,son,durum:son?'bitti':'oyun'}).catch(()=>{});return}}
        const p=G.board[r][c];secili=p&&p[0]===renk?[r,c]:null;mgCiz()}
      basla();return{kapat(){temizle();if(kes)kes()}};
    }
    window.KuraKahoot={host,oyuncu,FB,surum:2};
  })();
