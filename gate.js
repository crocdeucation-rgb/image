/* 아라온 스태티즈 — 공통 로그인 게이트 (2026-09)
 * 사용법: <head>에 아래 3줄 추가
 *   <script src="https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js"></script>
 *   <script src="https://www.gstatic.com/firebasejs/10.12.0/firebase-auth-compat.js"></script>
 *   <script src="gate.js"></script>
 * 통과 못하면 페이지 전체를 로그인 벽으로 덮음. 33명 화이트리스트.
 * switcher.html 안 iframe으로 뜰 땐 이미 부모가 인증했으므로 자동 통과(로그인 세션 공유).
 */
(function(){
  // [2026-09] 콘텐츠 선노출 차단은 각 HTML <head> 인라인(__pregate)이 담당.
  //   gate.js는 인증 통과 시 그 스타일을 제거만 한다(아래 onAuthStateChanged).
  var CFG={apiKey:"AIzaSyCBDimk0MyGAHf762mvInS_H4K9HkW6Ol0",authDomain:"dashboard-88ba4.firebaseapp.com",projectId:"dashboard-88ba4",storageBucket:"dashboard-88ba4.firebasestorage.app",messagingSenderId:"857535538974",appId:"1:857535538974:web:999d190f28e14964eb4b0f"};
  var ALLOW=['032100jesus@gmail.com','christuhm@gmail.com','crocdeucation@gmail.com','kanghansara@gmail.com','thestudydesign@gmail.com','loityr123@gmail.com','kit27314320@gmail.com','ansuhee1123@gmail.com','ucastle29@gmail.com'];   // [2026-12-07] 신우성 주임 추가
  // [2026-10] 페이지별 추가 허용 — 특정 페이지 <head>에 window.GATE_EXTRA_ALLOW=['x@y'] 넣으면 그 페이지에서만 허용(그로스 리포트 열람권 등). 공유 대시보드엔 영향 없음.
  try{ if(window.GATE_EXTRA_ALLOW && window.GATE_EXTRA_ALLOW.length){ ALLOW=ALLOW.concat(window.GATE_EXTRA_ALLOW.map(function(e){return (e||'').toLowerCase();})); } }catch(e){}

  // [2026-09] firebase SDK가 gate.js보다 늦게 로드되는 경우(카톡·인스타 인앱 웹뷰에서 gstatic 지연)
  //   기존엔 여기서 즉시 return → onAuthStateChanged 미등록 → __pregate가 안 지워져 빈 화면이 됐다.
  //   SDK가 올 때까지 폴링하고, 끝내 안 오면(네트워크 차단) __pregate를 풀어 최소한 로그인벽이라도 보이게 한다.
  var _fbTries=0;
  (function waitFirebase(){
    if(window.firebase && firebase.auth){ initGate(); return; }
    if(_fbTries++ > 100){   // 약 10초(100×100ms) 대기해도 SDK 없으면 포기
      console.error('[gate] firebase SDK 로드 실패');
      try{ var _pg=document.getElementById('__pregate'); if(_pg) _pg.parentNode.removeChild(_pg); }catch(e){}
      return;
    }
    setTimeout(waitFirebase, 100);
  })();

  function initGate(){
  try{ firebase.app(); }catch(e){ firebase.initializeApp(CFG); }
  var auth=firebase.auth();

  var CSS='#agate{position:fixed;inset:0;z-index:2147483647;background:linear-gradient(160deg,#0F1626,#1E2C48);display:flex;align-items:center;justify-content:center;padding:24px;font-family:Pretendard,sans-serif}'
    +'#agate.hidden{display:none}'
    +'#agate .c{background:#fff;border-radius:22px;padding:38px 32px;max-width:380px;width:100%;text-align:center;box-shadow:0 24px 70px rgba(0,0,0,.4);opacity:0;transition:opacity .25s ease}'
    +'#agate.ready .c{opacity:1}'
    +'#agate .lg{font-size:34px;margin-bottom:6px}'
    +'#agate .t{font-size:20px;font-weight:900;color:#1B2436;letter-spacing:-.5px}'
    +'#agate .s{font-size:13px;color:#8A97AC;font-weight:600;margin-top:8px;line-height:1.5}'
    +'#agate .b{margin-top:24px;width:100%;height:48px;border:1px solid #DCE3EE;border-radius:12px;background:#fff;font-size:14px;font-weight:800;font-family:inherit;color:#3A4356;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:9px}'
    +'#agate .b:hover{background:#F7F9FC;box-shadow:0 3px 12px rgba(27,36,54,.1)}'
    +'#agate .b svg{width:19px;height:19px}'
    +'#agate .m{margin-top:16px;font-size:12.5px;font-weight:700;min-height:18px}'
    +'#agate .m.err{color:#E23A22}#agate .m.wait{color:#8A97AC}'
    +'#agate .f{margin-top:20px;font-size:11px;color:#B6C2DC;font-weight:600}';

  // [2026-09] 페이지별 문구 지정 — 페이지 head에 window.GATE_CFG={title,sub,foot} 넣으면 덮어씀. 없으면 기본(스태티즈).
  var _gc=(window.GATE_CFG||{});
  var _gTitle=_gc.title||'아라온 스태티즈';
  var _gSub=_gc.sub||'사내 임직원 전용 대시보드입니다.<br>등록된 계정으로 로그인해 주세요.';
  var _gFoot=_gc.foot||'문의: 신상준 이사 · crocedu@naver.com';
  var HTML='<div class="c"><div class="lg">🔒</div><div class="t">'+_gTitle+'</div>'
    +'<div class="s">'+_gSub+'</div>'
    +'<button class="b" id="agBtn"><svg viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1Z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"/><path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84Z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38Z"/></svg>Google로 로그인</button>'
    +'<div class="m" id="agMsg"></div><div class="f">'+_gFoot+'</div></div>';

  function mount(){
    if(document.getElementById('agate')) return;
    var st=document.createElement('style'); st.textContent=CSS; document.head.appendChild(st);
    var g=document.createElement('div'); g.id='agate'; g.innerHTML=HTML; document.body.appendChild(g);
    document.getElementById('agBtn').onclick=login;
    document.body.style.overflow='hidden';
  }
  function login(){
    var m=document.getElementById('agMsg');
    if(m){ m.className='m wait'; m.textContent='로그인 창을 여는 중...'; }
    var provider=new firebase.auth.GoogleAuthProvider();
    // 노션·인스타·카톡 등 인앱 웹뷰 감지 → 팝업 불가 → 바로 리다이렉트
    var ua=navigator.userAgent||'';
    var inApp=/Notion|FBAN|FBAV|Instagram|Line|KAKAOTALK|NAVER|DaumApps|wv\)/i.test(ua);
    var url=location.href;
    // 인앱 웹뷰(카톡 등)에서 구글 로그인이 '진짜로' 막혔을 때만 보여줄 브라우저 유도 UI
    function showBrowserFallback(reason){
      if(!m) return;
      m.className='m wait';
      m.innerHTML='앱(카톡)에서 구글 로그인이 막혀 있어요.<br>아래 <b>브라우저에서 열기</b>를 누르거나, 안 되면 <b>우측 ⋮ → "다른 브라우저로 열기"</b>로 크롬·삼성인터넷에서 여세요.'
        +(reason?('<div style="margin-top:4px;font-size:11px;color:#B6C2DC">('+reason+')</div>'):'')
        +'<div style="margin-top:10px;display:flex;gap:6px;justify-content:center;flex-wrap:wrap">'
        +'<button class="b" style="padding:8px 14px;font-size:13px" id="agOpenExt">브라우저에서 열기</button>'
        +'<button class="b" style="padding:8px 14px;font-size:13px;background:#eee;color:#333" id="agCopy">링크 복사</button>'
        +'</div>';
      var _ua=(navigator.userAgent||'');
      var openExt=function(){
        if(/android/i.test(_ua)){
          var noScheme=url.replace(/^https?:\/\//,'');
          var fallback=setTimeout(function(){ location.href='intent://'+noScheme+'#Intent;scheme=https;end'; },600);
          try{ location.href='intent://'+noScheme+'#Intent;scheme=https;package=com.android.chrome;end'; }
          catch(e){ clearTimeout(fallback); location.href='intent://'+noScheme+'#Intent;scheme=https;end'; }
          document.addEventListener('visibilitychange',function(){ if(document.hidden){ clearTimeout(fallback); } });
        } else { window.open(url,'_blank'); }
      };
      var btnE=document.getElementById('agOpenExt'); if(btnE) btnE.onclick=openExt;
      var btnC=document.getElementById('agCopy'); if(btnC) btnC.onclick=function(){
        try{ navigator.clipboard.writeText(url); if(m)m.innerHTML+='<div style="margin-top:6px;color:#2E9E5B">✔ 복사됨 — 브라우저에 붙여넣어 여세요</div>'; }
        catch(e){ prompt('아래 주소를 복사해 브라우저에서 여세요', url); }
      };
    }
    if(inApp){
      // 인앱에선 팝업은 막히지만 리다이렉트는 통과되는 경우가 많다(카톡 등) → 리다이렉트부터 시도
      auth.signInWithRedirect(provider).catch(function(e){
        // 리다이렉트조차 즉시 실패하면(구글 webview 차단 등) 그때 브라우저로 유도
        showBrowserFallback(e&&(e.code||e.message)||'');
      });
      return;
    }
    auth.signInWithPopup(provider).catch(function(e){
      if(e && (e.code==='auth/popup-closed-by-user'||e.code==='auth/popup-blocked'||e.code==='auth/cancelled-popup-request')){
        auth.signInWithRedirect(provider).catch(function(e2){
          if(m){ m.className='m err'; m.textContent='로그인 실패: '+(e2.message||e2.code); }
        });
      } else if(m){ m.className='m err'; m.textContent='로그인 실패: '+(e.message||e.code); }
    });
  }
  function ready(fn){ if(document.body) fn(); else document.addEventListener('DOMContentLoaded',fn); }

  ready(mount);
  auth.getRedirectResult().catch(function(e){
    var m=document.getElementById('agMsg');
    if(m && e && e.code!=='auth/no-auth-event'){ m.className='m err'; m.textContent='로그인 실패: '+(e.message||e.code); }
  });
  auth.onAuthStateChanged(function(u){
    ready(function(){
      var g=document.getElementById('agate'); if(!g){ mount(); g=document.getElementById('agate'); }
      var m=document.getElementById('agMsg');
      if(u && ALLOW.indexOf((u.email||'').toLowerCase())>=0){
        g.classList.add('hidden'); document.body.style.overflow='';
        var _pg=document.getElementById('__pregate'); if(_pg) _pg.parentNode.removeChild(_pg);  // [2026-09] 콘텐츠 표시
        try{ gateSecUI(u); }catch(e){}   // [2026-09] 보안 배지+인증 토스트 (단독 접속만)
      } else if(u){
        if(m){ m.className='m err'; m.textContent='접근 권한이 없는 계정입니다 ('+u.email+')'; }
        g.classList.remove('hidden'); g.classList.add('ready'); document.body.style.overflow='hidden';
        setTimeout(function(){ try{auth.signOut();}catch(e){} },2500);
      } else {
        if(m){ m.className='m'; m.textContent=''; }
        g.classList.remove('hidden'); g.classList.add('ready'); document.body.style.overflow='hidden';
      }
    });
  });
  // [2026-09] 보안 세션 UI — 단독 접속 시 상단 배지 + 로그인 직후 인증 토스트
  var GATE_NAME={'032100jesus@gmail.com':'오동근','christuhm@gmail.com':'엄현호','crocdeucation@gmail.com':'신상준','kanghansara@gmail.com':'김사라','thestudydesign@gmail.com':'김상현','loityr123@gmail.com':'이경훈','kit27314320@gmail.com':'김인태','jny1048@gmail.com':'정나영','careitjoy@gmail.com':'장영주','ansuhee1123@gmail.com':'안수희','ucastle29@gmail.com':'신우성'};
  var GATE_RANK={'032100jesus@gmail.com':'파운더님','christuhm@gmail.com':'대표이사','crocdeucation@gmail.com':'이사','kanghansara@gmail.com':'경영총괄','thestudydesign@gmail.com':'이사','loityr123@gmail.com':'이사','kit27314320@gmail.com':'이사','jny1048@gmail.com':'본부장','careitjoy@gmail.com':'팀장','ansuhee1123@gmail.com':'차장','ucastle29@gmail.com':'주임'};
  var _gateSecDone=false;
  function gateSecUI(u){
    if(window.self!==window.top) return;      // switcher iframe 안이면 스킵(부모가 이미 표시)
    if(_gateSecDone) return; _gateSecDone=true;
    var em=(u.email||'').toLowerCase();
    var nm=GATE_NAME[em]||(u.email||'').split('@')[0];
    var rk=GATE_RANK[em]||'';
    var nmrk=nm+(rk?' '+rk:'');
    var isFounder=(em==='032100jesus@gmail.com');   // 파운더 전용 연출
    // CSS
    var css=document.createElement('style');
    css.textContent='#gSessBar{position:fixed;top:0;left:0;right:0;z-index:99997;background:#0F1626;color:#dfe6f2;'
      +'font-family:Pretendard,sans-serif;font-size:12px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:12px;'
      +'padding:6px 14px;padding-top:calc(6px + env(safe-area-inset-top,0px));box-shadow:0 1px 6px rgba(0,0,0,.15)}'
      +'#gSessBar .gs-dot{width:6px;height:6px;border-radius:50%;background:#12b886;box-shadow:0 0 0 0 rgba(18,184,134,.5);animation:gsPulse 2s infinite}'
      +'@keyframes gsPulse{0%{box-shadow:0 0 0 0 rgba(18,184,134,.5)}70%{box-shadow:0 0 0 6px rgba(18,184,134,0)}100%{box-shadow:0 0 0 0 rgba(18,184,134,0)}}'
      +'#gSessBar b{color:#00e5c8;font-weight:700} #gSessBar .gs-out{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.2);'
      +'color:#fff;border-radius:6px;padding:3px 11px;font-size:11px;font-weight:600;cursor:pointer;font-family:inherit}'
      +'#gSessBar .gs-out:hover{background:rgba(255,255,255,.22)} body.gate-hasbar{padding-top:34px}'
      +'#gSecToast{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%) scale(.9);z-index:100000;background:#0F1626;color:#fff;'
      +'padding:18px 26px;border-radius:14px;font-size:14px;font-weight:700;display:flex;align-items:center;gap:10px;opacity:0;pointer-events:none;'
      +'box-shadow:0 12px 40px rgba(0,0,0,.3);transition:opacity .3s,transform .3s;font-family:Pretendard,sans-serif}'
      +'#gSecToast.show{opacity:1;transform:translate(-50%,-50%) scale(1)}'
      +'#gSecToast .gt-ic{width:26px;height:26px;border-radius:50%;background:#12b886;display:flex;align-items:center;justify-content:center;font-size:15px}'
      +'#gSessBar.founder{background:linear-gradient(90deg,#1a1408,#2e2410,#1a1408);border-bottom:1px solid #6b5416}'
      +'#gSessBar.founder .gs-dot{background:#f5c518;box-shadow:0 0 0 0 rgba(245,197,24,.6);animation:gsPulseGold 2s infinite}'
      +'@keyframes gsPulseGold{0%{box-shadow:0 0 0 0 rgba(245,197,24,.6)}70%{box-shadow:0 0 0 7px rgba(245,197,24,0)}100%{box-shadow:0 0 0 0 rgba(245,197,24,0)}}'
      +'#gSessBar.founder b{color:#f5c518} #gSessBar.founder{color:#f0e4c0}'
      +'#gSecToast.founder{background:linear-gradient(135deg,#241c08,#3a2e10);border:1px solid #6b5416}'
      +'#gSecToast.founder .gt-ic{background:#f5c518;color:#241c08}';
    document.head.appendChild(css);
    // 상단 배너
    var bar=document.createElement('div'); bar.id='gSessBar';
    if(isFounder){
      bar.className='founder';
      bar.innerHTML='<span class="gs-dot"></span><span>👑 <b>'+nmrk+'</b> · 최고 권한 접속</span>'
        +'<button class="gs-out" onclick="try{firebase.auth().signOut();location.reload();}catch(e){}">로그아웃</button>';
    } else {
      bar.innerHTML='<span class="gs-dot"></span><span>🔒 <b>'+nmrk+'</b> · 보안 세션 활성</span>'
        +'<button class="gs-out" onclick="try{firebase.auth().signOut();location.reload();}catch(e){}">로그아웃</button>';
    }
    document.body.appendChild(bar); document.body.classList.add('gate-hasbar');
    // 인증 토스트 — 세션당 1회만 (새로고침 시 반복 안 뜸)
    var _seen=false;
    try{ _seen = sessionStorage.getItem('gateSecToast')==='1'; }catch(e){}
    if(!_seen){
      try{ sessionStorage.setItem('gateSecToast','1'); }catch(e){}
      var t=document.createElement('div'); t.id='gSecToast';
      if(isFounder){
        t.className='founder';
        t.innerHTML='<span class="gt-ic">👑</span><span>'+nm+' 파운더님, 환영합니다 · 최고 권한</span>';
      } else {
        t.innerHTML='<span class="gt-ic">✓</span><span>경영진 인증 완료 · 보안 세션 시작</span>';
      }
      document.body.appendChild(t);
      requestAnimationFrame(function(){ t.classList.add('show'); });
      setTimeout(function(){ t.classList.remove('show'); },1800);
      setTimeout(function(){ if(t.parentNode)t.parentNode.removeChild(t); },2200);
    }
  }
  }
})();
