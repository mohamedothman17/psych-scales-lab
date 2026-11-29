/* «أوسوم للمدارس والجامعات»: backup and restore (an encrypted file), printing helpers and the principal's weekly
   report. The backup is AES-GCM 256 with a key from the passphrase (PBKDF2-SHA-256, 310,000 iterations); losing the
   passphrase loses the backup, and the screen says so plainly. Restoring never deletes silently: "replace" is the
   user's explicit choice, "merge" keeps the newest record per id and lists every conflict. */
(function () {
  'use strict';
  var X = window.HubSchools, H = X.H, esc = H.esc, $ = H.$, $$ = H.$$, ic = H.ic, t = X.t, tt = X.tt, n = X.n, ST = window.HubSchoolsStore;
  var S = {
    'bk.h': ['النسخ الاحتياطي', '', 'Backup'], 'bk.lead': ['ملف واحد فيه كل بيانات المدرسة، مشفّر بكلمة سر. احفظه خارج هذا الجهاز (فلاشة، بريدك، Drive).', 'ملف واحد فيه كل بيانات المدرسة، متشفّر بكلمة سر. احفظه بره الجهاز ده (فلاشة، إيميلك، Drive).', 'One file with all the school’s data, encrypted with a passphrase. Keep it off this device (a USB stick, your email, Drive).'],
    'bk.save': ['احفظ نسخة احتياطية الآن', 'اعمل نسخة احتياطية دلوقتي', 'Save a backup now'], 'bk.pass': ['كلمة السر', '', 'Passphrase'],
    'bk.pass.h': ['لو نسيتها لن يفتح الملف أحد، ولا نحن.', 'لو نسيتها محدش هيفتح الملف، ولا إحنا.', 'If you forget it, nobody can open the file, not even us.'],
    'bk.working': ['جارٍ التشفير…', 'بنشفّر…', 'Encrypting…'], 'bk.done': ['حُفظت النسخة على هذا الجهاز في مجلد التنزيلات. انقلها إلى مكان آمن.', 'النسخة اتحفظت في التنزيلات على الجهاز ده. انقلها لمكان أمان.', 'The backup was saved to this device’s downloads. Move it somewhere safe.'],
    'bk.size': ['حجم البيانات: {k} كيلوبايت · آخر نسخة: {d}', '', 'Data size: {k} KB · last backup: {d}'], 'bk.never': ['لم تُحفظ نسخة بعد', 'لسه متعملتش نسخة', 'never'],
    'bk.remind': ['مرّ أكثر من 7 أيام: احفظ نسخة الآن.', 'عدّى أكتر من ٧ أيام: اعمل نسخة دلوقتي.', 'More than 7 days: save a backup now.'],
    'bk.plain': ['تصدير غير مشفّر (للاستعمال في Excel أو الطباعة)', 'تصدير من غير تشفير (لـ Excel أو الطباعة)', 'Unencrypted export (for Excel or printing)'],
    'bk.plain.warn': ['أي شخص يحصل على هذا الملف يقرأ كل الأسماء. استعمل الملفات المشفّرة للنسخ الاحتياطي.', 'أي حد يوصله الملف ده يقرا كل الأسامي. استخدم الملف المتشفّر للنسخ الاحتياطي.', 'Anyone who gets this file can read every name. Use the encrypted file for backups.'],
    'bk.plain.go': ['نزّل ملفًا غير مشفّر', 'نزّل ملف من غير تشفير', 'Download an unencrypted file'],
    'rs.h': ['استعادة نسخة احتياطية', 'رجّع نسخة احتياطية', 'Restore a backup'], 'rs.file': ['ملف النسخة (.osom-school)', '', 'Backup file (.osom-school)'], 'rs.how': ['طريقة الاستعادة', 'إزاي نرجّعها', 'How to restore'],
    'rs.replace': ['استبدل بيانات هذا الجهاز بالملف', 'بدّل بيانات الجهاز ده بالملف', 'Replace this device’s data with the file'], 'rs.merge': ['ادمج: الأحدث لكل سجل يبقى، وتظهر التعارضات', 'ادمج: الأحدث لكل سجل يفضل، وتظهر التعارضات', 'Merge: the newest of each record stays, and conflicts are listed'],
    'rs.go': ['استعد', 'رجّع', 'Restore'], 'rs.ok': ['استُعيدت البيانات: {n} سجلًا', 'البيانات رجعت: {n} سجل', 'Data restored: {n} records'],
    'rs.conf': ['تعارضات ({n}): سجلات موجودة في الجهاز والملف بمحتوى مختلف. بقي الأحدث.', 'تعارضات ({n}): سجلات موجودة في الجهاز والملف بمحتوى مختلف. فضل الأحدث.', 'Conflicts ({n}): records on the device and in the file with different content. The newest was kept.'],
    'rs.kept.file': ['بقي ما في الملف', 'فضل اللي في الملف', 'the file’s version kept'], 'rs.kept.device': ['بقي ما في الجهاز', 'فضل اللي على الجهاز', 'this device’s version kept'],
    'rs.err.pass': ['كلمة السر غير صحيحة، أو الملف تالف.', 'كلمة السر غلط، أو الملف بايظ.', 'Wrong passphrase, or the file is damaged.'], 'rs.err.format': ['هذا ليس ملف نسخة احتياطية من أوسوم.', 'ده مش ملف نسخة احتياطية من أوسوم.', 'This is not an OSOM backup file.'],
    'rs.err.checksum': ['بصمة الملف لا تطابق محتواه: ربما تغيّر أو تلف. لم يُستورد شيء.', 'بصمة الملف مش مطابقة لمحتواه: يمكن اتغيّر أو باظ. مفيش حاجة اتستوردت.', 'The file’s checksum does not match its content: it may have changed or be damaged. Nothing was imported.'],
    'rs.err.newer': ['هذا الملف من نسخة أحدث من أوسوم. حدّث الصفحة ثم حاول.', 'الملف ده من نسخة أحدث من أوسوم. حدّث الصفحة وجرب تاني.', 'This file is from a newer version of OSOM. Reload the page and try again.'],
    'rs.err.needpass': ['الملف مشفّر: اكتب كلمة السر.', 'الملف متشفّر: اكتب كلمة السر.', 'The file is encrypted: type the passphrase.'], 'rs.err.version': ['إصدار الملف غير معروف.', 'إصدار الملف مش معروف.', 'Unknown file version.'], 'rs.err.notjson': ['تعذّرت قراءة الملف.', 'مقدرناش نقرا الملف.', 'The file could not be read.'],
    'rs.replace.warn': ['الاستبدال يمسح بيانات هذا الجهاز الحالية ويضع الملف مكانها.', 'الاستبدال بيمسح بيانات الجهاز الحالية ويحط الملف مكانها.', 'Replacing deletes this device’s current data and puts the file in its place.'],
    'rs.counts': ['في الملف', '', 'In the file']
  };
  (function () { var T2 = {}; for (var k in S) T2['sc.' + k] = S[k]; H.i18n.add(T2); })();

  /* save an encrypted backup now (also used by the setup wizard's last step) */
  function backupNow(pass) {
    return ST.pack(X.D, {}).then(function (pkg) { return ST.encrypt(pkg, pass); }).then(function (txt) {
      X.download(X.fileName('backup', 'osom-school'), 'application/octet-stream', txt);
      return X.setMeta('lastBackup', Date.now());
    });
  }
  X.backupNow = backupNow;
  function backupView(a) {
    if (a === 'restore' || !X.inst()) return restoreView();
    var lb = X.meta('lastBackup'), old = !lb || Date.now() - lb > 7 * 86400000;
    var body = '<div class="msch-split"><form class="msch-card" id="sc-bk" novalidate><h2>' + tt('bk.save') + '</h2>' + (old ? '<p class="msch-note warn">' + ic('clock') + '<span>' + tt('bk.remind') + '</span></p>' : '') +
      '<p class="muted" id="sc-bsize"></p>' + X.fld('sc-bp', t('bk.pass'), '<input type="password" id="sc-bp" autocomplete="current-password" minlength="10">', t('bk.pass.h')) +
      '<p class="msch-err" id="sc-berr" role="alert"></p><p class="msch-end"><button class="btn primary" type="submit">' + ic('download') + tt('bk.save') + '</button></p></form>' +
      '<section class="msch-card"><h2>' + tt('rs.h') + '</h2><p class="muted">' + tt('rs.replace.warn') + '</p><p><a class="btn" href="#schools/backup/restore">' + tt('rs.h') + '</a></p>' +
      '<h3>' + tt('bk.plain') + '</h3><p class="msch-note warn">' + tt('bk.plain.warn') + '</p><p><button class="btn ghost" type="button" id="sc-plain">' + tt('bk.plain.go') + '</button></p></section></div>';
    var m = X.page('backup', t('bk.h'), tt('bk.lead'), body);
    $('#sc-bsize', m).innerHTML = esc(t('bk.size', { k: n(Math.round(ST.sizeOf(X.D) / 1024)), d: '' })) + (lb ? X.fmtDate(new Date(lb).toISOString().slice(0, 10)) : tt('bk.never'));
    $('#sc-bk', m).addEventListener('submit', function (e) {
      e.preventDefault(); var p = $('#sc-bp', m).value, err = $('#sc-berr', m);
      if (p.length < 10) { err.textContent = t('f.pass.short'); return; }
      err.textContent = t('bk.working'); var b = $('button[type=submit]', m); b.disabled = true;
      backupNow(p).then(function () { err.textContent = ''; H.toast(t('bk.done')); X.render(); }, function () { err.textContent = t('nosave'); b.disabled = false; });
    });
    $('#sc-plain', m).addEventListener('click', function () { ST.pack(X.D, {}).then(function (pkg) { X.download(X.fileName('plain', 'osom-school.json'), 'application/json', JSON.stringify(pkg, null, 1)); }); });
  }
  function restoreView() {
    var body = '<form class="msch-card" id="sc-rs" novalidate><h2>' + tt('rs.h') + '</h2>' + X.fld('sc-rf', t('rs.file'), '<input type="file" id="sc-rf" accept=".osom-school,.json,application/json">') +
      X.fld('sc-rp', t('bk.pass'), '<input type="password" id="sc-rp" autocomplete="current-password">') +
      (X.inst() ? '<fieldset class="msch-radios"><legend>' + tt('rs.how') + '</legend><label><input type="radio" name="how" value="merge" checked> ' + tt('rs.merge') + '</label><label><input type="radio" name="how" value="replace"> ' + tt('rs.replace') + '</label></fieldset><p class="hint">' + tt('rs.replace.warn') + '</p>' : '') +
      '<p class="msch-err" id="sc-rerr" role="alert"></p><div id="sc-rres"></div><p class="msch-end"><button class="btn primary" type="submit">' + tt('rs.go') + '</button>' + (X.inst() ? '<a class="btn" href="#schools/backup">' + tt('back') + '</a>' : '<a class="btn" href="#schools">' + tt('back') + '</a>') + '</p></form>';
    var m = X.inst() ? X.page('backup', t('rs.h'), tt('bk.lead'), body) : bare(t('rs.h'), body);
    $('#sc-rs', m).addEventListener('submit', function (e) {
      e.preventDefault(); var f = $('#sc-rf', m).files[0], err = $('#sc-rerr', m); if (!f) { $('#sc-rf', m).focus(); return; }
      var how = $('input[name=how]:checked', m); how = how ? how.value : 'replace';
      err.textContent = t('bk.working');
      f.text().then(function (txt) { return ST.openFile(txt, $('#sc-rp', m).value); }).then(function (pkg) { return ST.restore(pkg, how); }).then(function (res) {
        return ST.loadAll().then(function (d) {
          X.D = d; err.textContent = '';
          var total = ST.STORES.reduce(function (s, k) { var v = d[k]; return s + (v == null ? 0 : Array.isArray(v) ? v.length : 1); }, 0);
          H.toast(t('rs.ok', { n: n(total) }));
          if (res.conflicts.length) { $('#sc-rres', m).innerHTML = '<p class="msch-note warn">' + esc(t('rs.conf', { n: n(res.conflicts.length) })) + '</p><ul class="msch-list">' + res.conflicts.slice(0, 50).map(function (c) { return '<li><span>' + esc(c.s) + ' · <bdi dir="auto">' + esc(c.name || c.id) + '</bdi></span><span class="muted">' + tt('rs.kept.' + c.kept) + '</span></li>'; }).join('') + '</ul>'; }
          else location.hash = '#schools/home';
        });
      }, function (er) { err.textContent = t('rs.err.' + ((er && er.code) || 'notjson')); });
    });
  }
  function bare(h1, body) {
    var m = X.main;
    m.innerHTML = '<div class="msch" data-tab="backup"><header class="msch-band"><div class="msch-lh"><span class="msch-slot" aria-hidden="true"></span><div class="msch-lh-name"><b>' + tt('title') + '</b><small>' + tt('room') + '</small></div><div class="msch-osom">' + X.osomMark() + '<span>' + tt('partner') + '</span></div></div><div class="msch-hero"><div><h1 class="msch-h1">' + esc(h1) + '</h1></div></div></header>' +
      '<div class="msch-honest" role="note">' + ic('admin') + '<p>' + tt('honest') + '</p></div><div class="msch-body">' + body + '</div></div>';
    return m;
  }

  /* ---------- printing: a print-only block, the rest of the page hidden ---------- */
  function printNow(html) {
    var box = $('.msch-print', X.main); if (!box) { box = document.createElement('div'); box.className = 'msch-print'; X.main.appendChild(box); }
    box.innerHTML = html;
    document.body.classList.add('msch-printing');
    var off = function () { document.body.classList.remove('msch-printing'); window.removeEventListener('afterprint', off); };
    window.addEventListener('afterprint', off);
    setTimeout(function () { window.print(); }, 60);
  }
  /* the letterhead on paper: the school's mark and name, OSOM's mark small */
  function printHead(title, sub) {
    var I = X.inst();
    return '<header class="msch-phead">' + X.schoolMark(I) + '<div><b dir="auto">' + esc(X.instName(I)) + '</b><span>' + esc(title) + (sub ? ' · ' + sub : '') + '</span></div><span class="msch-pdate">' + X.fmtDate(X.today()) + '</span></header>';
  }
  X.printNow = printNow; X.printHead = printHead;
  X.views.backup = backupView;
})();
