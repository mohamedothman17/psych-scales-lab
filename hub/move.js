/* Moving day: the hub now lives at https://osom.site/. On the old address, people with no saved data are sent
   straight there; people with saved data are offered a one-click move that hands their hub-* storage to the new
   address through postMessage (both sides check each other's exact origin). */
(function () {
  'use strict';
  var NEW_ORIGIN = 'https://osom.site', OLD_ORIGIN = 'https://mohamedothman17.github.io';
  var host = location.hostname;
  function hubKeys() {
    var out = {};
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('hub-') === 0 && k !== 'hub-moved') out[k] = localStorage.getItem(k); } } catch (e) {}
    return out;
  }
  if (/\.github\.io$/.test(host) || host === 'scales.osom.site') {
    var keys = hubKeys(), raw = keys['hub-v1'] || '', moved = false;
    try { moved = localStorage.getItem('hub-moved') === '1'; } catch (e) {}
    var target = NEW_ORIGIN + '/' + (location.hash || '');
    if (moved || raw.length < 40) { location.replace(target); return; }
    document.addEventListener('DOMContentLoaded', function () {
      var bar = document.createElement('div');
      bar.className = 'move-bar'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'العنوان الجديد');
      bar.innerHTML = '<p><strong>المنصة اتنقلت لعنوانها الجديد: osom.site</strong><br>بياناتك محفوظة على الجهاز ده في العنوان القديم. انقلها بضغطة واحدة.</p>' +
        '<div class="move-acts"><button type="button" class="btn primary" id="moveGo">انقل بياناتي وافتح OSOM</button><button type="button" class="btn" id="moveSkip">افتح العنوان الجديد من غير نقل</button></div><p class="move-msg" id="moveMsg" role="status"></p>';
      document.body.insertBefore(bar, document.body.firstChild);
      var msg = document.getElementById('moveMsg'), win = null;
      document.getElementById('moveSkip').addEventListener('click', function () { location.href = target; });
      document.getElementById('moveGo').addEventListener('click', function () {
        win = window.open(NEW_ORIGIN + '/#move-in', '_blank');
        if (!win) { msg.textContent = 'المتصفح منع فتح الصفحة الجديدة. اسمح بالنوافذ المنبثقة للموقع ده وجرّب تاني.'; return; }
        msg.textContent = 'بننقل بياناتك…';
      });
      window.addEventListener('message', function (e) {
        if (e.origin !== NEW_ORIGIN || !e.data || !win || e.source !== win) return;
        if (e.data.t === 'osom-ready') win.postMessage({ t: 'osom-move', v: 1, data: hubKeys() }, NEW_ORIGIN);
        if (e.data.t === 'osom-moved') {
          if (e.data.skipped) { msg.textContent = 'سيبنا البيانات اللي على العنوان الجديد زي ما هي.'; return; }
          try { localStorage.setItem('hub-moved', '1'); } catch (err) {}
          msg.textContent = 'اتنقلت. كمّل شغلك على osom.site.';
        }
      });
    });
    return;
  }
  if (/(^|\.)osom\.site$/.test(host) && location.hash === '#move-in' && window.opener) {
    window.addEventListener('message', function (e) {
      if (e.origin !== OLD_ORIGIN || !e.data || e.data.t !== 'osom-move' || e.source !== window.opener) return;
      var data = e.data.data || {}, here = '';
      try { here = localStorage.getItem('hub-v1') || ''; } catch (err) {}
      if (here.length >= 40 && !window.confirm('فيه بيانات محفوظة على OSOM بالفعل على الجهاز ده. تستبدلها بالبيانات اللي جاية من العنوان القديم؟')) {
        e.source.postMessage({ t: 'osom-moved', skipped: true }, OLD_ORIGIN); location.replace('/#home'); return;
      }
      try { Object.keys(data).forEach(function (k) { if (k.indexOf('hub-') === 0 && typeof data[k] === 'string') localStorage.setItem(k, data[k]); }); } catch (err) {}
      e.source.postMessage({ t: 'osom-moved' }, OLD_ORIGIN);
      location.replace('/#home');
    });
    window.opener.postMessage({ t: 'osom-ready' }, OLD_ORIGIN);
  }
})();
