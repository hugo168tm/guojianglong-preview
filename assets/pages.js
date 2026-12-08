/* 過江龍 — 內頁 motion（唔依賴 app.js：內頁冇 .hero／#stage／#hero 影片）
   只做兩件事：section 進場揭幕 + 「活著嘅一點」脈衝。app.js 唔可以喺內頁載入，
   因為 heroProgress() 會對 null 嘅 .hero 呼叫 getBoundingClientRect() 而拋錯。 */
(function () {
  'use strict';

  /* 入場 */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.add('in');
      if (en.target.classList.contains('stagger')) {
        setTimeout(function () { en.target.classList.add('done'); }, 1500);
      }
      io.unobserve(en.target);
    });
  }, { threshold: 0.15 });
  Array.prototype.forEach.call(document.querySelectorAll('.sec-enter, .stagger'), function (el) { io.observe(el); });

  /* .section.on 開脈衝點 */
  var secIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { en.target.classList.toggle('on', en.isIntersecting); });
  }, { threshold: 0.06 });
  Array.prototype.forEach.call(document.querySelectorAll('.section'), function (s) { secIO.observe(s); });

  /* 分頁隱藏時停動畫 */
  document.addEventListener('visibilitychange', function () {
    document.body.classList.toggle('paused', document.hidden);
  });

  /* FAQ 手風琴：只開一個（鍵盤／滑鼠都合用） */
  var faq = document.getElementById('faq');
  if (faq) {
    var items = faq.querySelectorAll('details');
    Array.prototype.forEach.call(items, function (d) {
      d.addEventListener('toggle', function () {
        if (!d.open) return;
        Array.prototype.forEach.call(items, function (o) { if (o !== d) o.open = false; });
      });
    });
  }
})();

/* ---- content protection (plan A, 2026-12-05) ---- */
(function () {
  'use strict';
  var NOTE = '\n\n—— 來源：過江龍的士搭電救車 https://taxi-jumpstart.com ｜ 版權所有，轉載請註明出處 ——';

  document.addEventListener('copy', function (e) {
    try {
      var sel = window.getSelection ? String(window.getSelection()) : '';
      if (!sel || sel.length < 24) return;      /* 短句（電話／地址／價錢）照抄，唔打擾客人 */
      if (e.clipboardData && e.clipboardData.setData) {
        e.clipboardData.setData('text/plain', sel + NOTE);
        e.preventDefault();
      }
    } catch (err) {}
  }, true);

  function tip(msg) {
    var d = document.createElement('div');
    d.textContent = msg;
    d.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:9999;' +
      'background:rgba(12,17,32,.92);color:#FFA94C;font:14px/1.6 system-ui,sans-serif;padding:10px 16px;' +
      'border-radius:10px;pointer-events:none;max-width:86vw;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,.35)';
    document.body.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 2200);
  }

  document.addEventListener('contextmenu', function (e) {
    var t = e.target;
    if (t && t.tagName === 'IMG') { e.preventDefault(); tip('圖片版權所有 · 轉載請先聯絡我哋'); }
  }, false);
  document.addEventListener('dragstart', function (e) {
    if (e.target && e.target.tagName === 'IMG') e.preventDefault();
  }, false);
})();

/* ---- screenshot black-out (2026-12-05) ---- */
(function () {
  'use strict';
  var ov = null, hideT = null, ok = false;
  /* 未有人手互動前唔出黑幕（防 Googlebot／渲染服務見全屏遮罩） */
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (v) {
    window.addEventListener(v, function () { ok = true; }, { once: true, passive: true, capture: true });
  });

  var lock = null;

  function stopScroll(e) { e.preventDefault(); }

  function show(persist) {
    if (!ok || ov) return;
    ov = document.createElement('div');
    ov.setAttribute('data-guard', 'blackout');
    /* 唔用 inset 簡寫（舊機唔認）；明確四邊 + 100vh/100dvh，再加 touch-action:none */
    ov.style.cssText = 'position:fixed;top:0;right:0;bottom:0;left:0;width:100%;height:100%;' +
      'min-height:100vh;min-height:100dvh;margin:0;z-index:2147483647;background:#000;overflow:hidden;' +
      'display:flex;align-items:center;justify-content:center;text-align:center;padding:24px;' +
      'touch-action:none;overscroll-behavior:none;-webkit-user-select:none;user-select:none;' +
      'font:600 16px/1.7 system-ui,-apple-system,"Noto Sans TC",sans-serif;color:#FFA94C';
    ov.innerHTML = '<div>過江龍的士搭電救車<br>' +
      '<span style="font-weight:400;color:#8b93a7;font-size:13px">內容受版權保護｜轉載請註明來源<br>' +
      'taxi-jumpstart.com</span></div>';
    document.documentElement.appendChild(ov);
    /* 只用事件封鎖手勢捲動（唔碰 html/body overflow：一改就會把 scroll 位置番到 0） */
    lock = { touch: stopScroll, wheel: stopScroll };
    document.addEventListener('touchmove', stopScroll, { passive: false });
    document.addEventListener('wheel', stopScroll, { passive: false });
    clearTimeout(hideT);
    hideT = setTimeout(hide, 10000);   /* 10 秒後自動復原：黑幕消失、解鎖、捲動位置回復 */
  }
  function hide() {
    if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
    ov = null;
    if (lock) {
      document.removeEventListener('touchmove', stopScroll, { passive: false });
      document.removeEventListener('wheel', stopScroll, { passive: false });
      lock = null;   /* 全程冇改過 layout／scroll，所以位置本來就冇郁，唔需要回復 */
    }
  }

  /* 1) PrintScreen（Windows）→ 黑屏 + 清剪貼簿 */
  document.addEventListener('keyup', function (e) {
    if (e.key === 'PrintScreen' || e.keyCode === 44) {
      show();
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(' ').catch(function () {});
        }
      } catch (err) {}
    }
  }, false);

  /* 1b) 截圖組合鍵（Win+Shift+S／Cmd+Shift+3/4/5）：只 show()，唔 preventDefault */
  document.addEventListener('keydown', function (e) {
    var t = e.target, c = e.code || '';
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (c === 'PrintScreen' || e.keyCode === 44 || (e.shiftKey && e.metaKey && c === 'KeyS') ||
        (e.metaKey && e.shiftKey && (c === 'Digit3' || c === 'Digit4' || c === 'Digit5'))) {
      show();
    }
  }, false);

  /* 2) 視窗失焦（Win+Shift+S／截圖工具／Alt+Tab）→ 即刻黑屏；返嚟即刻復原 */
  /* 失焦唔可以盲觸發：焦點移去頁內 iframe（客服 widget）時 hasFocus 仍然 true */
  window.addEventListener('blur', function () {
    setTimeout(function () {
      if (document.hasFocus && document.hasFocus()) return;
      show(true);
    }, 400);
  }, false);
  /* 一律由 10 秒計時器收尾：返到頁面都唔會提早消失（Hugo 指定固定 10 秒） */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) show(true);
  }, false);

  /* 3) 長按 ≥2s → 黑幕。
     手機長按約 0.5s 就會彈選字選單／callout，瀏覽器會 fire pointercancel；舊版喺
     pointercancel／contextmenu 都 cancel，所以永遠等唔到 2 秒 —— 呢個就係「冇反應」原因。
     依家只喺「真係放手」或「移動超過 16px（捲動）」才 cancel。 */
  (function () {
    var lp = null, sx = 0, sy = 0;
    function startLp(e) {
      if (!e || e.clientX == null) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      sx = e.clientX; sy = e.clientY;
      if (lp) clearTimeout(lp);
      lp = setTimeout(function () { lp = null; show(); }, 2000);
    }
    function cancel() { if (lp) { clearTimeout(lp); lp = null; } }
    document.addEventListener('pointerdown', startLp, { passive: true });
    document.addEventListener('touchstart', function (e) {
      if (e.touches && e.touches[0]) startLp(e.touches[0]);
    }, { passive: true });
    document.addEventListener('pointermove', function (e) {
      if (lp && (Math.abs(e.clientX - sx) > 16 || Math.abs(e.clientY - sy) > 16)) cancel();
    }, { passive: true });
    document.addEventListener('pointerup', cancel, { passive: true });
    document.addEventListener('touchend', cancel, { passive: true });
  })();

})();
