  /* =====================================================================
     11.0: KURA KAHOOT — program (kurucu ekranı) + web sitesi (oyuncu / telefondan kurucu) ORTAK MOTOR.
     Veri: Firebase Realtime Database (REST + EventSource; SDK yok), anonim giriş. Ayar: window.__KK_CFG {apiKey, db, site}.
     Oda: kk/rooms/<6 haneli kod> = {hostUid, hostAd, ts, h:{faz,…}, players/<uid>:{ad,t}, skor/<uid>:{p,s,son}, cvp/<qi>/<uid>:{a,t}, mg/<id>:{…}}
     Puan: doğru = 500…1000 (hıza göre) + seri bonusu (2. doğrudan itibaren +50, en çok +250). Yanlış/boş = 0, seri sıfırlanır.
     Bekleme sırasında mini oyunlar: XOX ve satranç (oyuncular arası), XOX bilgisayara karşı.
     ===================================================================== */
  (function(){
    if(window.KuraKahoot)return;
    const CFG=()=>window.__KK_CFG||{};
    const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
    const T=(f,d,t,v,w)=>{try{if(window.tone)tone(f,d,t,v,w);else bip(f,d,t,v,w)}catch(e){}};
    let AC=null;function bip(f,d,t,v,w){AC=AC||new (window.AudioContext||window.webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain();o.type=t||'sine';o.frequency.value=f;g.gain.value=v||.05;o.connect(g);g.connect(AC.destination);const s=AC.currentTime+(w||0);o.start(s);g.gain.exponentialRampToValueAtTime(.0001,s+d);o.stop(s+d+.02)}
    const RENK=['#e21b3c','#1368ce','#d89e00','#26890c'],SEKIL=['<svg viewBox="0 0 32 32"><path d="M16 3 30 28H2z" fill="#fff"/></svg>','<svg viewBox="0 0 32 32"><path d="M16 2 30 16 16 30 2 16z" fill="#fff"/></svg>','<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="13" fill="#fff"/></svg>','<svg viewBox="0 0 32 32"><rect x="4" y="4" width="24" height="24" rx="2" fill="#fff"/></svg>'];
    const karistir=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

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

    /* ---------------- ortak parçalar ---------------- */
    function adSor(el,baslik,alt,cb,opts){
      let ad='';try{ad=localStorage.getItem('kkAd')||''}catch(e){}
      el.innerHTML=`<div class="kk-ad"><div class="kk-logo">Kura<b>Kahoot!</b></div><h2>${esc(baslik)}</h2>${alt?`<p>${alt}</p>`:''}<div class="kk-adr"><input id="kkAd" maxlength="18" placeholder="Kullanıcı Adı" value="${esc(ad)}" autocomplete="off" enterkeyhint="go"><button class="kk-b yesil" id="kkAdOk">Tamam</button></div><div class="kk-err" id="kkAdErr"></div><div class="kk-kb"></div></div>`;
      const inp=el.querySelector('#kkAd'),bitir=()=>{const v=inp.value.replace(/\s+/g,' ').trim();if(v.length<2){el.querySelector('#kkAdErr').textContent='En az 2 harf yaz.';return}try{localStorage.setItem('kkAd',v)}catch(e){}cb(v)};
      el.querySelector('#kkAdOk').onclick=bitir;inp.addEventListener('keydown',e=>{if(e.key==='Enter')bitir()});
      if(opts&&opts.klavye)opts.klavye(el.querySelector('.kk-kb'),inp,bitir);else setTimeout(()=>inp.focus(),100);
    }
    const qrHtml=async(opts,txt)=>{try{return await opts.qr(txt)}catch(e){return '<div class="kk-noqr">QR üretilemedi</div>'}};
    const sira=skor=>Object.entries(skor||{}).map(([u,s])=>({u,p:s.p||0,s:s.s||0})).sort((a,b)=>b.p-a.p);

    /* =================================================================== KURUCU (HOST) */
    function host(el,opts){
      opts=opts||{};let nabT=0,ad='',kod='',oda=null,kes=null,kat=null,sorular=[],ayar={n:10,sure:20,oto:true},qi=-1,faz='kat',tm=0,tm2=0,bas=0,sinirT=0;
      const site=CFG().site||'';
      el.classList.add('kk-host');
      const bekle=m=>{el.innerHTML=`<div class="kk-orta"><div class="kk-spin"></div><p>${esc(m)}</p></div>`};
      async function basla(){bekle('Bağlanıyor…');try{await FB.giris()}catch(e){cevrimdisi(String(e.message||e));return}adSor(el,'Kurucu','Ekranda görünecek adını yaz.',v=>{ad=v;kategoriler()},opts)}
      async function cevrimdisi(neden){const url=site+'?host=1';const qr=await qrHtml(opts,url);
        el.innerHTML=`<div class="kk-off"><div class="kk-logo">Kura<b>Kahoot!</b></div><h2>Bu cihaz internete bağlanamadı</h2><p>Oyunu yetkili bir kişi kendi telefonundan kursun: aşağıdaki karekodu okutsun. Kurucu ekranı telefonda açılır; öğrenciler de oradaki karekodla katılır.</p><div class="kk-qr">${qr}</div><code>${esc(url)}</code><small>${esc(neden||'')}</small><button class="kk-b" id="kkTekrar">Tekrar dene</button></div>`;
        el.querySelector('#kkTekrar').onclick=basla}
      function kategoriler(){faz='kat';const K=(opts.ekKat?opts.ekKat():[]).concat(window.__KAHOOT_KAT||[]);const G=[...new Set(K.map(k=>k.grup))];
        el.innerHTML=`<div class="kk-ust"><div class="kk-logo">Kura<b>Kahoot!</b></div><span class="kk-kim">Kurucu: <b>${esc(ad)}</b></span></div>
          <div class="kk-katw"><h2>Kategori seç</h2><div class="kk-ayar"><span>Soru sayısı</span>${[5,10,15,20].map(n=>`<button data-n="${n}" class="${ayar.n===n?'on':''}">${n}</button>`).join('')}<span>Süre</span>${[10,20,30].map(s=>`<button data-s="${s}" class="${ayar.sure===s?'on':''}">${s} sn</button>`).join('')}<button data-o="1" class="${ayar.oto?'on':''}">Otomatik ilerle: ${ayar.oto?'Açık':'Kapalı'}</button></div>
          <button class="kk-kat karisik" data-k="__karisik"><b>Karışık</b><span>Her kategoriden rastgele</span></button>
          ${G.map(g=>`<div class="kk-grup"><h3>${esc(g)}</h3><div class="kk-kats">${K.filter(k=>k.grup===g).map(k=>`<button class="kk-kat" data-k="${esc(k.id)}" style="--c:${k.renk}"><b>${esc(k.ad)}</b><span>${k.sayi||k.sorular().length} soru</span></button>`).join('')}</div></div>`).join('')}</div>`;
        el.querySelector('.kk-katw').onclick=e=>{const b=e.target.closest('button');if(!b)return;T(660,.05,'triangle',.05);
          if(b.dataset.n){ayar.n=+b.dataset.n;kategoriler();return}if(b.dataset.s){ayar.sure=+b.dataset.s;kategoriler();return}if(b.dataset.o){ayar.oto=!ayar.oto;kategoriler();return}
          const id=b.dataset.k;if(!id)return;let L;if(id==='__karisik'){kat={ad:'Karışık',renk:'#7c3aed'};L=[];K.forEach(k=>L.push(...karistir(k.sorular()).slice(0,3)))}else{kat=K.find(k=>k.id===id);L=kat.sorular()}
          sorular=karistir(L).slice(0,ayar.n).map(q=>{const o=karistir([0,1,2,3]);return{t:q[0],o:o.map(i=>q[1+i]),d:o.indexOf(0),img:q[5]||''}});odaKur()}}
      async function odaKur(){bekle('Oda kuruluyor…');for(let k=0;k<6;k++){kod=String(100000+Math.floor(Math.random()*900000));try{const v=await FB.get(ODA(kod)+'/hostUid');if(v==null)break}catch(e){}}
        try{await FB.set(ODA(kod),{hostUid:FB.uid,hostAd:ad,ts:FB.sv,kat:{ad:kat.ad,renk:kat.renk||'#7c3aed'},n:sorular.length,h:{faz:'lobi'}})}catch(e){cevrimdisi('Oda kurulamadı: '+(e.message||e));return}
        faz='lobi';if(kes)kes();kes=FB.dinle(ODA(kod),v=>{oda=v||{};ciz()});clearInterval(nabT);nabT=setInterval(()=>{if(kod)FB.upd(ODA(kod)+'/h',{nab:FB.sv}).catch(()=>{})},10000);lobi(true)}
      const kisiler=()=>Object.entries((oda&&oda.players)||{}).map(([u,p])=>({u,ad:p.ad,t:p.t||0})).sort((a,b)=>a.t-b.t);
      let qrSvg='';
      async function lobi(ilk){if(ilk)qrSvg=await qrHtml(opts,site+'?r='+kod);ciz()}
      function ciz(){if(!el.isConnected){if(kes)kes();return}
        if(faz==='lobi'){const P=kisiler();
          el.innerHTML=`<div class="kk-lobi"><div class="kk-lsol"><div class="kk-logo">Kura<b>Kahoot!</b></div><div class="kk-qr">${qrSvg}</div><div class="kk-kod"><span>Oyun kodu</span><b>${kod.slice(0,3)} ${kod.slice(3)}</b></div><small>Telefonunla karekodu okut, kullanıcı adını yaz, katıl!</small></div>
            <div class="kk-lsag"><div class="kk-lh"><div><h2>${esc(kat.ad)}</h2><span>${sorular.length} soru · ${ayar.sure} sn · Kurucu: ${esc(ad)}</span></div><div class="kk-say"><b>${P.length}</b><span>oyuncu</span></div></div>
            <div class="kk-oyuncular">${P.map(p=>`<span class="kk-oy" data-u="${esc(p.u)}">${esc(p.ad)}</span>`).join('')||'<em>Oyuncular bekleniyor…</em>'}</div>
            <div class="kk-lalt"><button class="kk-b" data-x="geri">← Kategori</button><button class="kk-b yesil buyuk" data-x="basla" ${P.length?'':'disabled'}>Maçı başlat ▶</button></div></div></div>`;
          el.querySelector('.kk-lobi').onclick=e=>{const b=e.target.closest('[data-x]');if(b){if(b.dataset.x==='basla')maca();else{kapat(true);kategoriler()}return}const o=e.target.closest('.kk-oy');if(o&&confirm(o.textContent+' oyundan çıkarılsın mı?'))FB.del(ODA(kod)+'/players/'+o.dataset.u).catch(()=>{})};return}
        if(faz==='soru'){const q=sorular[qi],n=Object.keys(((oda&&oda.cvp)||{})[qi]||{}).length,P=kisiler().length;const say=el.querySelector('#kkCs');if(say&&el.dataset.q==String(qi)){say.textContent=n;if(n>=P&&P>0)cevapla();return}
          el.dataset.q=String(qi);el.innerHTML=`<div class="kk-soru"><div class="kk-sh"><span>${qi+1} / ${sorular.length}</span><b>${esc(kat.ad)}</b><span>Kod ${kod}</span></div><h1>${esc(q.t)}</h1>
            <div class="kk-sm">${q.img?`<img src="${esc(q.img)}" alt="">`:''}<div class="kk-sure"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/><circle id="kkHalka" cx="50" cy="50" r="44" style="animation-duration:${ayar.sure}s"/></svg><b id="kkSn">${ayar.sure}</b></div><div class="kk-cs"><b id="kkCs">${n}</b><span>cevap</span></div></div>
            <div class="kk-sik4">${q.o.map((x,i)=>`<div class="kk-sik" style="--c:${RENK[i]}">${SEKIL[i]}<span>${esc(x)}</span></div>`).join('')}</div></div>`;return}
        if(faz==='cevap'){const q=sorular[qi],cv=((oda&&oda.cvp)||{})[qi]||{},say=[0,0,0,0];Object.values(cv).forEach(c=>{if(c.a>=0&&c.a<4)say[c.a]++});const m=Math.max(1,...say);
          el.innerHTML=`<div class="kk-soru"><div class="kk-sh"><span>${qi+1} / ${sorular.length}</span><b>${esc(kat.ad)}</b><span>Kod ${kod}</span></div><h1>${esc(q.t)}</h1>
            <div class="kk-graf">${say.map((s,i)=>`<div style="--c:${RENK[i]}" class="${i===q.d?'dog':'yan'}"><b>${s}</b><i style="height:${Math.round(s/m*100)}%"></i>${SEKIL[i]}</div>`).join('')}</div>
            <div class="kk-sik4">${q.o.map((x,i)=>`<div class="kk-sik ${i===q.d?'dogru':'soluk'}" style="--c:${RENK[i]}">${SEKIL[i]}<span>${esc(x)}</span>${i===q.d?'<em>✓</em>':''}</div>`).join('')}</div>
            <div class="kk-alt"><button class="kk-b yesil buyuk" data-x="tablo">Sıralama ▶</button></div></div>`;el.querySelector('[data-x=tablo]').onclick=tablo;return}
        if(faz==='tablo'){const S=sira(oda&&oda.skor),A=Object.fromEntries(kisiler().map(p=>[p.u,p.ad]));const son=qi>=sorular.length-1;
          el.innerHTML=`<div class="kk-tablo"><h1>Sıralama</h1><div class="kk-tl">${S.slice(0,5).map((s,i)=>{const sk=(oda.skor[s.u]||{});return `<div class="kk-tr" style="animation-delay:${i*.08}s"><span>${i+1}</span><b>${esc(A[s.u]||'?')}</b>${sk.s>1?`<em>${sk.s} seri</em>`:''}<u>${s.p}</u></div>`}).join('')||'<em>Henüz puan yok</em>'}</div>
            <div class="kk-alt"><button class="kk-b yesil buyuk" data-x="ileri">${son?'Sonuçları göster 🏆':'Sonraki soru ▶'}</button></div></div>`;el.querySelector('[data-x=ileri]').onclick=()=>son?bitir():soruAc(qi+1);return}
        if(faz==='son'){const S=sira(oda&&oda.skor),A=Object.fromEntries(kisiler().map(p=>[p.u,p.ad])),P3=[S[1],S[0],S[2]];
          el.innerHTML=`<div class="kk-son"><h1>Kazananlar</h1><div class="kk-podyum">${P3.map((s,i)=>s?`<div class="kk-pd p${[2,1,3][i]}"><b>${esc(A[s.u]||'?')}</b><span>${s.p} puan</span><i>${[2,1,3][i]}</i></div>`:'<div class="kk-pd bos"></div>').join('')}</div>
            <div class="kk-tl kucuk">${S.slice(3,12).map((s,i)=>`<div class="kk-tr"><span>${i+4}</span><b>${esc(A[s.u]||'?')}</b><u>${s.p}</u></div>`).join('')}</div>
            <div class="kk-alt"><button class="kk-b" data-x="yeni">Yeni oyun</button><button class="kk-b kirmizi" data-x="kapat">Odayı kapat</button></div></div>`;
          el.querySelector('[data-x=yeni]').onclick=()=>{kapat(true);kategoriler()};el.querySelector('[data-x=kapat]').onclick=()=>{kapat(true);basla()}}}
      async function maca(){T(523,.15,'triangle',.07);T(784,.25,'triangle',.07,.12);await FB.upd(ODA(kod),{skor:null,cvp:null}).catch(()=>{});soruAc(0)}
      async function soruAc(i){qi=i;faz='geri';el.innerHTML=`<div class="kk-geri"><span>${qi+1}. soru</span><b id="kkG">3</b></div>`;
        for(let k=3;k>=1;k--){const g=el.querySelector('#kkG');if(g)g.textContent=k;T(600+(3-k)*120,.12,'triangle',.06);await new Promise(r=>setTimeout(r,800))}
        const q=sorular[qi];faz='soru';bas=Date.now();await FB.upd(ODA(kod)+'/h',{faz:'soru',qi,n:sorular.length,sure:ayar.sure,q:{t:q.t,o:q.o,img:q.img||''},d:null,bas:FB.sv}).catch(()=>{});ciz();
        clearInterval(tm);tm=setInterval(()=>{const k=Math.max(0,ayar.sure-Math.floor((Date.now()-bas)/1000)),s=el.querySelector('#kkSn');if(s)s.textContent=k;if(k<=5&&k>0)T(880,.05,'square',.02);if(k<=0)cevapla()},1000)}
      async function cevapla(){if(faz!=='soru')return;clearInterval(tm);faz='cevap';T(392,.2,'triangle',.07);
        let h={},cv={};try{h=await FB.get(ODA(kod)+'/h');cv=(await FB.get(ODA(kod)+'/cvp/'+qi))||{}}catch(e){}
        const q=sorular[qi],sk=Object.assign({},(oda&&oda.skor)||{}),up={};
        kisiler().forEach(p=>{const c=cv[p.u],o=sk[p.u]||{p:0,s:0};let pts=0,s=0,ok=false;
          if(c&&c.a===q.d){ok=true;const ms=Math.max(0,(c.t||0)-(h.bas||0)),f=Math.min(1,ms/(ayar.sure*1000));s=(o.s||0)+1;pts=Math.round(1000-500*f)+Math.min(250,Math.max(0,s-1)*50)}
          up[p.u]={p:(o.p||0)+pts,s,son:{qi,ok,pts,a:c?c.a:-1}}});
        const S=Object.entries(up).map(([u,v])=>({u,p:v.p})).sort((a,b)=>b.p-a.p);S.forEach((x,i)=>{up[x.u].son.sira=i+1});
        await FB.upd(ODA(kod),{skor:up,'h/faz':'cevap','h/d':q.d}).catch(()=>{});if(oda)oda.skor=up;ciz();
        if(ayar.oto){clearTimeout(tm2);tm2=setTimeout(()=>{if(faz==='cevap')tablo()},5000)}}
      async function tablo(){clearTimeout(tm2);faz='tablo';await FB.upd(ODA(kod)+'/h',{faz:'tablo'}).catch(()=>{});ciz();
        if(ayar.oto&&qi<sorular.length-1){tm2=setTimeout(()=>{if(faz==='tablo'&&qi<sorular.length-1)soruAc(qi+1)},7000)}}
      async function bitir(){clearTimeout(tm2);faz='son';await FB.upd(ODA(kod)+'/h',{faz:'son'}).catch(()=>{});ciz();[0,.15,.3,.45].forEach((d,i)=>T([523,659,784,1047][i],.3,'triangle',.07,d));try{opts.konfeti&&opts.konfeti()}catch(e){}}
      function kapat(sil){clearInterval(tm);clearInterval(nabT);clearTimeout(tm2);if(kes){kes();kes=null}if(sil&&kod)FB.del(ODA(kod)).catch(()=>{});kod='';oda=null}
      el.__kkKapat=()=>kapat(true);
      /* sayfa/program kapanırken oda silinir (telefonlar "Oyun kapandı" görür) */
      addEventListener('pagehide',()=>{if(kod&&FB.tok){try{fetch(CFG().db+'/'+ODA(kod)+'.json?auth='+FB.tok,{method:'DELETE',keepalive:true})}catch(e){}}});
      basla();return{kapat:()=>kapat(true),get durum(){return{faz,kod,qi,oda}}};
    }

    /* =================================================================== OYUNCU */
    function oyuncu(el,kod,opts){
      opts=opts||{};let ad='',oda=null,kes=null,mg=null,ekran='',cevaplandi={},sonQi=-1,saat=0,sonNab=null,nabGor=Date.now();
      el.classList.add('kk-oyuncu');
      const me=()=>FB.uid;
      /* kurucu nabzı 35 sn gelmezse uyarı (tahtadaki program kapandıysa) */
      setInterval(()=>{if(!oda||el.querySelector('.kk-kop'))return;if(Date.now()-nabGor>35000){const d=document.createElement('div');d.className='kk-kop';d.textContent='Kurucuya ulaşılamıyor… Tahtadaki program kapanmış olabilir. Bekleniyor.';el.appendChild(d)}},5000);
      async function basla(){el.innerHTML=`<div class="kk-orta"><div class="kk-spin"></div><p>Bağlanıyor…</p></div>`;
        try{await FB.giris()}catch(e){el.innerHTML=`<div class="kk-orta"><h2>Bağlanılamadı</h2><p>${esc(e.message||e)}</p><button class="kk-b" onclick="location.reload()">Tekrar dene</button></div>`;return}
        let var_=null;try{var_=await FB.get(ODA(kod)+'/hostUid')}catch(e){}
        if(!var_){el.innerHTML=`<div class="kk-orta"><div class="kk-logo">Kura<b>Kahoot!</b></div><h2>Oyun bulunamadı</h2><p>Kod: ${esc(kod)} — Oyun kapanmış olabilir. Tahtadaki karekodu yeniden okut.</p></div>`;return}
        adSor(el,'Oyuna katıl','Oyun kodu <b>'+esc(kod)+'</b>',async v=>{ad=v;try{await FB.set(ODA(kod)+'/players/'+me(),{ad,t:FB.sv})}catch(e){alert('Katılamadın: '+(e.message||e));return}
          kes=FB.dinle(ODA(kod),(v2,hata)=>{oda=v2;if(!v2||hata){el.innerHTML=`<div class="kk-orta"><div class="kk-logo">Kura<b>Kahoot!</b></div><h2>Oyun kapandı</h2><p>Kurucu oyunu bitirdi. Katıldığın için teşekkürler!</p></div>`;if(kes)kes();return}
            const nb=v2.h&&v2.h.nab;if(nb!==sonNab){sonNab=nb;nabGor=Date.now();const u=el.querySelector('.kk-kop');if(u)u.remove()}
            if(!v2.players||!v2.players[me()]){el.innerHTML=`<div class="kk-orta"><h2>Oyundan çıkarıldın</h2></div>`;if(kes)kes();return}ciz()})},opts)}
      const kisiler=()=>Object.entries((oda&&oda.players)||{}).map(([u,p])=>({u,ad:p.ad,t:p.t||0})).sort((a,b)=>a.t-b.t);
      function ciz(){const h=(oda&&oda.h)||{faz:'lobi'},sk=((oda&&oda.skor)||{})[me()]||{p:0,s:0};
        const davet=Object.entries((oda&&oda.mg)||{}).find(([i,g])=>g.b===me()&&g.durum==='davet');
        if(h.faz==='soru'){mgKapat();if(ekran==='soru'+h.qi)return;ekran='soru'+h.qi;const q=h.q||{};const yapti=cevaplandi[h.qi]!=null;
          el.innerHTML=`<div class="kk-ps"><div class="kk-pu"><span>${h.qi+1}/${h.n}</span><b>${esc(ad)}</b><span>${sk.p} puan</span></div>${yapti?`<div class="kk-bek"><div class="kk-spin"></div><h2>Cevabın gönderildi!</h2><p>Diğerleri bekleniyor…</p></div>`:
            `<div class="kk-pq">${esc(q.t)}</div><div class="kk-sure2"><i id="kkPb" style="animation-duration:${h.sure||20}s"></i></div><div class="kk-btn4">${(q.o||[]).map((x,i)=>`<button data-a="${i}" style="--c:${RENK[i]}">${SEKIL[i]}<span>${esc(x)}</span></button>`).join('')}</div>`}</div>`;
          el.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const a=+b.dataset.a;if(cevaplandi[h.qi]!=null)return;cevaplandi[h.qi]=a;T(700,.06,'triangle',.05);FB.set(ODA(kod)+'/cvp/'+h.qi+'/'+me(),{a,t:FB.sv}).catch(()=>{});ekran='';ciz()});return}
        if(h.faz==='cevap'||h.faz==='tablo'){const son=sk.son&&sk.son.qi===h.qi?sk.son:null,ok=son&&son.ok,key=h.faz+h.qi+(son?son.pts:'x');if(ekran===key)return;ekran=key;mgKapat();
          if(h.faz==='cevap'&&sonQi!==h.qi){sonQi=h.qi;ok?T(784,.2,'triangle',.07):T(220,.25,'sawtooth',.05)}
          el.innerHTML=`<div class="kk-pc ${ok?'ok':'no'}"><div class="kk-pu"><span>${h.qi+1}/${h.n}</span><b>${esc(ad)}</b><span>${sk.p} puan</span></div><div class="kk-pcb"><div class="kk-ik">${ok?'✓':'✕'}</div><h1>${son?(ok?'Doğru!':(son.a<0?'Süre doldu':'Yanlış')):'Cevap bekleniyor'}</h1>${ok?`<div class="kk-puan">+${son.pts}</div>`:''}${sk.s>1?`<div class="kk-seri">${sk.s} doğru seri!</div>`:''}${son?`<p>Şu an <b>${son.sira}.</b> sıradasın</p>`:''}</div></div>`;return}
        if(h.faz==='son'){const S=sira(oda.skor),i=S.findIndex(x=>x.u===me());if(ekran!=='son'){ekran='son';el.innerHTML=`<div class="kk-pend"><div class="kk-logo">Kura<b>Kahoot!</b></div><h1>${i===0?'Birincisin! 🏆':i>=0?(i+1)+'. oldun!':'Oyun bitti'}</h1><p>${sk.p} puan</p><div class="kk-mgw"></div></div>`;mgAc(el.querySelector('.kk-mgw'))}else mgCiz();if(davet)davetGoster(davet);return}
        /* lobi */
        const P=kisiler();if(ekran!=='lobi'){ekran='lobi';el.innerHTML=`<div class="kk-plobi"><div class="kk-logo">Kura<b>Kahoot!</b></div><div class="kk-ben">${esc(ad)}</div><h2>Oyunun başlatılması bekleniyor…</h2><div class="kk-pl" id="kkPl"></div><div class="kk-mgw"></div></div>`;mgAc(el.querySelector('.kk-mgw'))}
        const pl=el.querySelector('#kkPl');if(pl)pl.innerHTML=`<small>Oyunda olanlar (${P.length})</small><div>${P.map(p=>`<span class="${p.u===me()?'ben':''}">${esc(p.ad)}</span>`).join('')}</div>`;mgCiz();if(davet)davetGoster(davet)}
      /* ---------- mini oyunlar ---------- */
      let mgEl=null,mgId=null,xBot=null,secili=null;
      function mgAc(h){mgEl=h;mgCiz()}
      function mgKapat(){mgEl=null}
      function davetGoster([id,g]){if(el.querySelector('.kk-davet'))return;const A=Object.fromEntries(kisiler().map(p=>[p.u,p.ad]));const d=document.createElement('div');d.className='kk-davet';
        d.innerHTML=`<div><b>${esc(A[g.a]||'Biri')}</b> seni <b>${g.tip==='satranc'?'satranç':'XOX'}</b> oynamaya çağırıyor!</div><div><button class="kk-b yesil" data-d="1">Kabul et</button><button class="kk-b" data-d="0">Hayır</button></div>`;el.appendChild(d);
        d.onclick=e=>{const b=e.target.closest('[data-d]');if(!b)return;d.remove();if(b.dataset.d==='1'){mgId=id;FB.upd(ODA(kod)+'/mg/'+id,{durum:'oyun'}).catch(()=>{})}else FB.upd(ODA(kod)+'/mg/'+id,{durum:'red'}).catch(()=>{})}}
      function mgCiz(){if(!mgEl||!mgEl.isConnected)return;const G=(oda&&oda.mg)||{},A=Object.fromEntries(kisiler().map(p=>[p.u,p.ad]));
        if(!mgId){const benim=Object.entries(G).find(([i,g])=>(g.a===me()||g.b===me())&&g.durum==='oyun');if(benim)mgId=benim[0]}
        const g=mgId&&G[mgId];
        if(xBot){mgEl.innerHTML=xoxHtml(xBot.b,true,xBot.son,'Bilgisayar');return}
        if(g&&(g.durum==='oyun'||g.durum==='bitti')){const rakip=A[g.a===me()?g.b:g.a]||'Rakip';mgEl.innerHTML=g.tip==='xox'?xoxHtml(g.st,g.sira===me(),g.son,rakip,g):satHtml(g,rakip);return}
        if(g&&g.durum==='davet'&&g.a===me()){mgEl.innerHTML=`<div class="kk-mg"><h3>Mini oyun</h3><p>${esc(A[g.b]||'')} bekleniyor…</p><button class="kk-b" data-m="iptal">Vazgeç</button></div>`;return}
        if(g&&g.durum==='red'){mgId=null}
        const P=kisiler().filter(p=>p.u!==me());
        mgEl.innerHTML=`<div class="kk-mg"><h3>Beklerken oyna!</h3><div class="kk-mgb"><button class="kk-b" data-m="bot">XOX · bilgisayara karşı</button></div>${P.length?`<small>Bir arkadaşını çağır:</small><div class="kk-mgl">${P.map(p=>`<div><b>${esc(p.ad)}</b><button class="kk-b mini" data-m="xox" data-u="${esc(p.u)}">XOX</button><button class="kk-b mini" data-m="satranc" data-u="${esc(p.u)}">Satranç</button></div>`).join('')}</div>`:'<small>Başka oyuncu gelince onunla da oynayabilirsin.</small>'}</div>`}
      el.addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b||!mgEl||!mgEl.contains(b))return;const m=b.dataset.m;T(660,.05,'triangle',.04);
        if(m==='bot'){xBot={b:'.........',son:null};mgCiz();return}
        if(m==='xox'||m==='satranc'){const id=me().slice(0,6)+Date.now().toString(36);mgId=id;FB.set(ODA(kod)+'/mg/'+id,{tip:m,a:me(),b:b.dataset.u,durum:'davet',sira:me(),st:m==='xox'?'.........':satKod(yeniSat()),son:null}).catch(()=>{});return}
        if(m==='iptal'||m==='cik'){if(mgId)FB.del(ODA(kod)+'/mg/'+mgId).catch(()=>{});mgId=null;xBot=null;secili=null;mgCiz();return}
        if(m==='xh'){const i=+b.dataset.i;if(xBot){if(xBot.son||xBot.b[i]!=='.')return;xBot.b=xBot.b.slice(0,i)+'X'+xBot.b.slice(i+1);xBot.son=xKaz(xBot.b);if(!xBot.son){const bos=[...xBot.b].map((c,j)=>c==='.'?j:-1).filter(j=>j>=0);const j=xEnIyi(xBot.b)??bos[0];xBot.b=xBot.b.slice(0,j)+'O'+xBot.b.slice(j+1);xBot.son=xKaz(xBot.b)}mgCiz();return}
          const g=oda.mg[mgId];if(!g||g.son||g.sira!==me()||g.st[i]!=='.')return;const ben=g.a===me()?'X':'O',st=g.st.slice(0,i)+ben+g.st.slice(i+1),son=xKaz(st);FB.upd(ODA(kod)+'/mg/'+mgId,{st,sira:g.a===me()?g.b:g.a,son:son||null,durum:son?'bitti':'oyun'}).catch(()=>{});return}
        if(m==='xyeni'){if(xBot){xBot={b:'.........',son:null};mgCiz()}return}
        if(m==='sq'){satTik(+b.dataset.r,+b.dataset.c)}});
      const XH=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
      function xKaz(b){for(const h of XH)if(b[h[0]]!=='.'&&b[h[0]]===b[h[1]]&&b[h[0]]===b[h[2]])return b[h[0]];return b.includes('.')?null:'B'}
      function xEnIyi(b){const bos=[...b].map((c,j)=>c==='.'?j:-1).filter(j=>j>=0);for(const t of ['O','X'])for(const j of bos){const n=b.slice(0,j)+t+b.slice(j+1);if(xKaz(n)===t)return j}if(b[4]==='.')return 4;return Math.random()<.5?bos[Math.floor(Math.random()*bos.length)]:null}
      function xoxHtml(b,sirada,son,rakip,g){const ben=g?(g.a===me()?'X':'O'):'X';return `<div class="kk-mg"><h3>XOX · ${esc(rakip)}</h3><p>${son?(son==='B'?'Berabere!':son===ben?'Kazandın! 🎉':'Kaybettin'):sirada?'Sıra sende ('+ben+')':'Rakip düşünüyor…'}</p><div class="kk-xox">${[...b].map((c,i)=>`<button data-m="xh" data-i="${i}" class="${c==='X'?'x':c==='O'?'o':''}">${c==='.'?'':c}</button>`).join('')}</div><div class="kk-mgb">${!g?'<button class="kk-b" data-m="xyeni">Yeniden</button>':''}<button class="kk-b" data-m="cik">Çık</button></div></div>`}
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
      const GLF={K:'♚',Q:'♛',R:'♜',B:'♝',N:'♞',P:'♟'};
      function satHtml(g,rakip){const G=satAc(g.st),renk=g.a===me()?'w':'b',sirada=g.sira===me()&&!g.son,flip=renk==='b';let moves=secili?legal(G,secili[0],secili[1]):[];let sq='';
        for(let vr=0;vr<8;vr++)for(let vc=0;vc<8;vc++){const r=flip?7-vr:vr,c=flip?7-vc:vc,p=G.board[r][c],mv=moves.find(m=>m.tr===r&&m.tc===c);sq+=`<button data-m="sq" data-r="${r}" data-c="${c}" class="${(r+c)%2?'d':'l'}${secili&&secili[0]===r&&secili[1]===c?' sel':''}${mv?(p?' yen':' hm'):''}">${p?`<span class="${p[0]}">${GLF[p[1]]}</span>`:''}</button>`}
        const chk=inCheck(G);return `<div class="kk-mg"><h3>Satranç · ${esc(rakip)}</h3><p>${g.son?esc(g.son):sirada?'Sıra sende ('+(renk==='w'?'beyaz':'siyah')+')'+(chk?' · ŞAH!':''):'Rakip düşünüyor…'+(chk?' · ŞAH!':'')}</p><div class="kk-sat">${sq}</div><div class="kk-mgb"><button class="kk-b" data-m="cik">Çık</button></div></div>`}
      function satTik(r,c){const g=oda&&oda.mg&&oda.mg[mgId];if(!g||g.son||g.sira!==me())return;const G=satAc(g.st),renk=g.a===me()?'w':'b';
        if(secili){const m=legal(G,secili[0],secili[1]).find(x=>x.tr===r&&x.tc===c);if(m){if(G.board[m.fr][m.fc][1]==='P'&&(m.tr===0||m.tr===7))m.promo='Q';const ns=apply(G,m);delete ns.captured;const any=allLegal(ns).length>0,chk=inCheck(ns);
            const son=!any?(chk?(renk==='w'?'Beyaz':'Siyah')+' kazandı — ŞAH MAT!':'Pat — berabere'):null;secili=null;T(520,.06,'triangle',.05);
            FB.upd(ODA(kod)+'/mg/'+mgId,{st:satKod(ns),sira:g.a===me()?g.b:g.a,son,durum:son?'bitti':'oyun'}).catch(()=>{});return}}
        const p=G.board[r][c];secili=p&&p[0]===renk?[r,c]:null;mgCiz()}
      basla();return{kapat(){if(kes)kes()}};
    }
    window.KuraKahoot={host,oyuncu,FB};
  })();
