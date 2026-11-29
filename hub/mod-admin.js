/* Owner / admin console (#admin). What each admin role sees is decided twice: here for the screens, and in
   firestore.rules for the data. Opening or exporting someone's data writes an audit record first; the rules refuse
   the read without it. Everything shown is real data or counts of real documents. */
(function () {
  'use strict';
  var H = window.Hub, A = window.HubAccounts, esc = H.esc, $ = H.$, $$ = H.$$, ic = H.ic, R = H.roles, AR = H.adminRoles;
  var main, cache = { users: null, manifests: null };
  /* New text in this file: MSA, Egyptian (empty = MSA), English. The older labels here are still Egyptian only. */
  function L(ar, eg, en) { var l = H.lang ? H.lang() : 'ar'; return l === 'en' ? en : l === 'eg' ? eg || ar : ar; }
  /* Admin roles that see teachers' exams and their students. Keep it equal to examReaders() in firestore.rules:
     to let supervisors in, make both ['owner', 'supervisor']. */
  var EXAM_READERS = ['owner'];
  var TABS = [['', 'نظرة عامة', ['owner', 'supervisor', 'support']], ['users', 'المستخدمين', ['owner', 'supervisor', 'support']], ['exams', L('الامتحانات', '', 'Exams'), EXAM_READERS], ['admins', 'المسؤولين', ['owner']], ['audit', 'سجل الاطّلاع', ['owner']], ['content', 'المحتوى', ['owner', 'content']]];
  var PART_NAMES = { core: 'الملف', projects: 'المشاريع البحثية', kids: 'الأطفال', 'mods-cases': 'الحالات وروايات أولياء الأمور', 'mods-kids': 'سجل أنشطة الأطفال', 'mods-explore': 'الأدبيات والفرص', 'mods-theories': 'مكتبة النظريات', 'mods-decide': 'أدوات القرار', 'mods-assistant': 'المساعد' };
  function role() { return H.who().admin; }
  function ms(t) { return t && t.toMillis ? t.toMillis() : typeof t === 'number' ? t : 0; }
  function day(m) { return m ? H.fmtDate(new Date(m).toISOString().slice(0, 10)) : '—'; }
  function when(m) { if (!m) return '—'; var d = new Date(m); return day(m) + ' <bdi class="num" dir="ltr">' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + '</bdi>'; }
  function err(e) { return A.msg(e); }
  function head(cur, title, lead) {
    var r = role();
    return '<header class="head madm-head"><p class="madm-kicker">لوحة الإدارة · ' + esc(AR[r] || '') + '</p><h1 class="mega">' + title + '</h1>' + (lead ? '<p class="lead">' + lead + '</p>' : '') + '</header>' +
      '<nav class="madm-tabs" aria-label="أقسام لوحة الإدارة">' + TABS.filter(function (t) { return t[2].indexOf(r) > -1; }).map(function (t) { return '<a href="#admin' + (t[0] ? '/' + t[0] : '') + '"' + (t[0] === cur ? ' aria-current="page"' : '') + '>' + t[1] + '</a>'; }).join('') + '</nav>';
  }
  function loading(cur, title) { main.innerHTML = head(cur, title) + '<p class="lead" role="status">بنجيب البيانات…</p>'; }
  function fail(cur, title, e) { main.innerHTML = head(cur, title) + '<p class="err" role="alert">' + esc(err(e)) + '</p>'; }
  function users() {
    if (cache.users) return Promise.resolve(cache.users);
    var db = A.db();
    return Promise.all([db.collection('hubUsers').get(), db.collection('hubData').get().catch(function () { return { docs: [] }; })]).then(function (r) {
      var man = {}; r[1].docs.forEach(function (d) { man[d.id] = d.data(); });
      cache.users = r[0].docs.map(function (d) { var x = d.data(); return { uid: d.id, name: x.name || '', email: x.email || '', roles: x.roles || [], active: x.activeRole, created: ms(x.createdAt), updated: ms(x.updatedAt), consents: x.consents || {}, consentVersion: x.consentVersion || '', profile: x.profile || {}, examConsent: x.examConsent && x.examConsent.v ? { v: x.examConsent.v, at: ms(x.examConsent.at) } : null, man: man[d.id] || null }; });
      return cache.users;
    });
  }

  /* ---------- overview: counts of real documents only ---------- */
  function vOverview() {
    loading('', 'نظرة عامة');
    var r = role(), extra = r === 'owner' ? Promise.all([A.db().collection('hubLinks').get().catch(function () { return null; }), A.db().collection('admins').where('role', '==', 'hub').get().catch(function () { return null; })]) : Promise.resolve([null, null]);
    Promise.all([users(), extra]).then(function (x) {
      var us = x[0], links = x[1][0], adm = x[1][1], now = Date.now();
      var count = function (f) { return us.filter(f).length; };
      var cells = [
        ['كل الحسابات', us.length, 'violet'],
        ['أولياء أمور', count(function (u) { return u.roles[0] === 'parent'; }), 'mint'],
        ['باحثين', count(function (u) { return u.roles.indexOf('researcher') > -1; }), 'sun'],
        ['أخصائيين', count(function (u) { return u.roles.indexOf('specialist') > -1; }), 'coral'],
        ['طلبة', count(function (u) { return u.roles.indexOf('student') > -1; }), 'lilac'],
        [L('معلمون ومحاضرون', 'مدرّسين ومحاضرين', 'Teachers and lecturers'), count(function (u) { return u.roles.indexOf('teacher') > -1; }), ''],
        ['حسابات بأكتر من دور', count(function (u) { return u.roles.length > 1; }), ''],
        ['اتعملت آخر 7 أيام', count(function (u) { return now - u.created < 7 * 864e5; }), ''],
        ['زامنت بيانات آخر 30 يوم', count(function (u) { return u.man && now - ms(u.man.updatedAt) < 30 * 864e5; }), '']
      ];
      if (links) cells.push(['روابط أولياء أمور شغّالة', links.docs.filter(function (d) { return d.data().status === 'active'; }).length, '']);
      if (adm) cells.push(['مسؤولين (غيرك)', adm.docs.length, '']);
      main.innerHTML = head('', 'نظرة عامة', 'أرقام محسوبة من الحسابات الموجودة فعلًا دلوقتي.') + '<div class="madm-stats">' + cells.map(function (c, i) { return '<div class="madm-stat' + (c[2] ? ' block ' + c[2] : '') + '" data-d="' + (i * 40) + '"><span class="madm-n num">' + c[1] + '</span><span class="madm-l">' + c[0] + '</span></div>'; }).join('') + '</div>' +
        '<p class="small muted">الأرقام من قاعدة البيانات لحظة فتح الصفحة. حساب الطفل مش حساب منفصل: الأطفال جوه حسابات أولياء الأمور.</p>';
    }, function (e) { fail('', 'نظرة عامة', e); });
  }

  /* ---------- directory ---------- */
  var F = { q: '', role: '', from: '', to: '' };
  function vUsers() {
    loading('users', 'المستخدمين');
    users().then(function (us) {
      function rows() {
        var q = F.q.trim().toLowerCase(), from = F.from ? Date.parse(F.from) : 0, to = F.to ? Date.parse(F.to) + 864e5 : Infinity;
        return us.filter(function (u) { return (!q || u.name.toLowerCase().indexOf(q) > -1 || u.email.indexOf(q) > -1) && (!F.role || u.roles.indexOf(F.role) > -1) && u.created >= from && u.created < to; })
          .sort(function (a, b) { return b.created - a.created; });
      }
      main.innerHTML = head('users', 'المستخدمين', 'دوّر بالاسم أو الإيميل، وصفّي بالدور وتاريخ التسجيل.') +
        '<form class="madm-filter card" id="madm-f"><div class="fld"><label for="f-q">بحث</label><input type="text" id="f-q" value="' + esc(F.q) + '" autocomplete="off"></div><div class="fld"><label for="f-role">الدور</label><select id="f-role"><option value="">كل الأدوار</option>' + Object.keys(R).map(function (k) { return '<option value="' + k + '"' + (F.role === k ? ' selected' : '') + '>' + R[k] + '</option>'; }).join('') + '</select></div><div class="fld"><label for="f-from">اتسجّل من</label><input type="date" id="f-from" value="' + esc(F.from) + '"></div><div class="fld"><label for="f-to">لحد</label><input type="date" id="f-to" value="' + esc(F.to) + '"></div></form><div id="madm-list"></div>';
      function draw() {
        var list = rows();
        $('#madm-list').innerHTML = '<p class="small muted" role="status"><span class="num">' + list.length + '</span> من <span class="num">' + us.length + '</span> حساب</p>' + (list.length ? '<div class="madm-tw"><table class="madm-t"><thead><tr><th>الاسم</th><th>الإيميل</th><th>الأدوار</th><th>اتسجّل</th><th>آخر مزامنة</th><th></th></tr></thead><tbody>' + list.map(function (u) {
          return '<tr><td>' + esc(u.name) + '</td><td><bdi dir="ltr">' + esc(u.email) + '</bdi></td><td>' + u.roles.map(function (r) { return esc(R[r] || r); }).join('، ') + '</td><td>' + day(u.created) + '</td><td>' + (u.man ? day(ms(u.man.updatedAt)) : '—') + '</td><td><a class="btn" href="#admin/user/' + esc(u.uid) + '">افتح</a></td></tr>';
        }).join('') + '</tbody></table></div>' : '<p>مفيش حسابات بالشروط دي.</p>');
      }
      $('#madm-f').addEventListener('input', function () { F.q = $('#f-q').value; F.role = $('#f-role').value; F.from = $('#f-from').value; F.to = $('#f-to').value; draw(); });
      $('#madm-f').addEventListener('submit', function (e) { e.preventDefault(); });
      draw();
    }, function (e) { fail('users', 'المستخدمين', e); });
  }

  /* ---------- one account ---------- */
  function canContent(u) { var r = role(); return r === 'owner' || (r === 'supervisor' && u.roles.indexOf('parent') < 0); }
  function vUser(uid, part) {
    loading('users', 'حساب');
    users().then(function (us) {
      var u = us.filter(function (x) { return x.uid === uid; })[0];
      if (!u) { main.innerHTML = head('users', 'حساب') + '<p>الحساب ده مش موجود أو اتمسح.</p><p><a class="btn" href="#admin/users">رجوع</a></p>'; return; }
      var m = u.man, r = role();
      var h = head('users', esc(u.name || 'حساب'), '<bdi dir="ltr">' + esc(u.email) + '</bdi>') +
        '<p class="row"><a class="btn" href="#admin/users">' + ic('back') + 'كل المستخدمين</a></p>' +
        '<div class="madm-acct"><section class="card"><h2>حالة الحساب</h2><dl class="madm-dl"><dt>الأدوار</dt><dd>' + u.roles.map(function (x) { return esc(R[x] || x); }).join('، ') + '</dd><dt>الدور الحالي</dt><dd>' + esc(R[u.active] || '—') + '</dd><dt>اتسجّل</dt><dd>' + when(u.created) + '</dd><dt>آخر تعديل في الحساب</dt><dd>' + when(u.updated) + '</dd><dt>الموافقة</dt><dd>' + Object.keys(u.consents).map(function (k) { return esc(R[k] || k) + ' <bdi dir="ltr" class="num">' + esc(u.consents[k]) + '</bdi>'; }).join('، ') + '</dd><dt>آخر مزامنة</dt><dd>' + (m ? when(ms(m.updatedAt)) : 'لسه ما زامنش') + '</dd><dt>حجم البيانات</dt><dd>' + (m ? '<span class="num">' + Math.round(m.bytes / 1024) + '</span> ك.ب في <span class="num">' + m.n + '</span> مستند' : '—') + '</dd></dl>' + profileDl(u) + '</section>';
      if (canContent(u)) h += '<section class="card madm-open"><h2>البيانات</h2><p class="small">فتح البيانات بيتسجل في سجل الاطّلاع باسمك: مين، وحساب مين، وإيه، وإمتى. العرض للقراية بس.</p><p class="row"><button class="btn primary" type="button" id="u-open">' + ic('library') + 'افتح البيانات (قراية بس)</button>' + (r === 'owner' ? '<button class="btn" type="button" id="u-export">' + ic('download') + 'صدّر البيانات</button><button class="btn danger" type="button" id="u-del">' + ic('trash') + 'امسح بيانات الحساب</button>' : '') + '</p><div id="u-data"></div></section>';
      else h += '<section class="card"><h2>البيانات</h2><p class="small">دورك (' + esc(AR[r]) + ') بيشوف حالة الحساب بس' + (r === 'supervisor' ? '، ومش بيفتح بيانات حسابات أولياء الأمور وأطفالهم' : '') + '.</p></section>';
      h += '</div>';
      main.innerHTML = h;
      var o = $('#u-open'); if (o) o.addEventListener('click', function () { openData(u, part); });
      if (part && o) openData(u, part);
      var ex = $('#u-export'); if (ex) ex.addEventListener('click', function () { exportUser(u, ex); });
      var dl = $('#u-del'); if (dl) dl.addEventListener('click', function () { deleteUser(u); });
    }, function (e) { fail('users', 'حساب', e); });
  }
  function profileDl(u) {
    var p = u.profile || {}, N = { level: 'المرحلة', field: 'التخصص', institution: 'المؤسسة', profession: 'التخصص المهني', workplace: 'مكان الشغل', qualified: 'إقرار التأهيل', university: 'الجامعة', year: 'السنة', relation: 'الصلة بالطفل', stage: L('مكان التدريس', 'بيدرّس فين', 'Where they teach'), subject: L('المادة', '', 'Subject') };
    var rows = []; Object.keys(p).forEach(function (r) { Object.keys(p[r] || {}).forEach(function (k) { var v = p[r][k]; if (v === '' || v == null) return; rows.push('<dt>' + esc(N[k] || k) + '</dt><dd>' + (v === true ? 'موافق' : esc(v)) + '</dd>'); }); });
    if (u.examConsent) rows.push('<dt>' + esc(L('تأكيد إذن بيانات الطلاب', 'تأكيد إذن بيانات الطلاب', 'Students’ data permission confirmed')) + '</dt><dd>' + when(u.examConsent.at) + '</dd>');
    return rows.length ? '<h3>بيانات التسجيل</h3><dl class="madm-dl">' + rows.join('') + '</dl>' : '';
  }
  function readParts(u) { return A.gate(u.uid).then(function () { return A.db().collection('hubData').doc(u.uid).collection('parts').get(); }).then(function (s) { return A.group(s.docs); }); }
  function openData(u, part) {
    var box = $('#u-data'); box.innerHTML = '<p class="small muted" role="status">بنفتح…</p>';
    readParts(u).then(function (g) {
      var names = Object.keys(g).sort(); if (!names.length) { box.innerHTML = '<p>الحساب ده لسه ما رفعش بيانات.</p>'; return; }
      var cur = names.indexOf(part) > -1 ? part : names[0];
      function draw() {
        box.innerHTML = '<div class="madm-parts" role="tablist">' + names.map(function (n) { return '<button type="button" role="tab" aria-selected="' + (n === cur) + '" data-p="' + esc(n) + '">' + esc(PART_NAMES[n] || n) + '</button>'; }).join('') + '</div><div class="madm-view" role="tabpanel">' + render(cur, A.parse(g[cur].json)) + '<p class="small muted">آخر تغيير في الجزء ده: ' + when(g[cur].at) + '</p></div>';
        $$('[data-p]', box).forEach(function (b) { b.addEventListener('click', function () { cur = b.getAttribute('data-p'); A.audit(u.uid, 'open:' + cur).catch(function () {}); draw(); }); });
      }
      A.audit(u.uid, 'open:' + cur).catch(function () {});
      draw();
    }, function (e) { box.innerHTML = '<p class="err" role="alert">' + esc(err(e)) + '</p>'; });
  }
  function render(name, v) {
    if (v === undefined) return '<p class="err">الجزء ده مش مقروء.</p>';
    if (name === 'core') { var p = (v && v.profile) || {}, ks = Object.keys(p).filter(function (k) { return String(p[k] || '').trim(); }); return ks.length ? '<dl class="madm-dl">' + ks.map(function (k) { return '<dt>' + esc(k) + '</dt><dd>' + esc(p[k]) + '</dd>'; }).join('') + '</dl>' : '<p>الملف فاضي.</p>'; }
    if (name === 'projects' && Array.isArray(v)) return v.length ? v.map(function (pr) { var d = pr.d || {}; return '<details class="madm-proj"><summary><strong>' + esc(pr.title || 'مشروع من غير عنوان') + '</strong> <span class="small muted">اتعدّل ' + esc(pr.updated || '') + '</span></summary><dl class="madm-dl"><dt>التصميم</dt><dd>' + esc(pr.design || '—') + '</dd><dt>المتغيرات</dt><dd>' + ((pr.vars || []).filter(function (x) { return x.name; }).map(function (x) { return esc(x.name) + ' (' + esc(x.role || '') + ')'; }).join('، ') || '—') + '</dd>' + Object.keys(d).filter(function (k) { return String(d[k] || '').trim(); }).map(function (k) { return '<dt>' + esc(k) + '</dt><dd class="madm-pre">' + esc(d[k]) + '</dd>'; }).join('') + '</dl></details>'; }).join('') : '<p>مفيش مشاريع.</p>';
    if (name === 'kids' && Array.isArray(v)) return v.length ? '<div class="madm-tw"><table class="madm-t"><thead><tr><th>الطفل</th><th>السن</th><th>الصف</th><th>ولي الأمر</th><th>تاريخ الموافقة</th></tr></thead><tbody>' + v.map(function (k) { return '<tr><td>' + esc(k.child) + '</td><td class="num">' + esc(k.age) + '</td><td>' + esc(k.grade) + '</td><td>' + esc(k.guardian) + '</td><td>' + esc(k.date) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p>مفيش أطفال مسجّلين.</p>';
    var json = JSON.stringify(v, null, 2);
    return '<pre class="madm-json" dir="ltr">' + esc(json.length > 60000 ? json.slice(0, 60000) + '\n…' : json) + '</pre>';
  }
  function download(name, text, type) {
    var a = document.createElement('a'), url = URL.createObjectURL(new Blob([text], { type: (type || 'application/json') + ';charset=utf-8' }));
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    API.lastDownload = { name: name, text: text };
  }
  function userLinks(uid) {
    var c = A.db().collection('hubLinks');
    return Promise.all([c.where('parentUid', '==', uid).get(), c.where('specialistUid', '==', uid).get()]).then(function (r) { return r[0].docs.concat(r[1].docs).map(function (d) { return Object.assign({ id: d.id }, d.data()); }); }, function () { return []; });
  }
  function exportUser(u, btn) {
    btn.disabled = true;
    A.gate(u.uid).then(function () { return A.audit(u.uid, 'export'); }).then(function () { return Promise.all([readParts(u), userLinks(u.uid)]); }).then(function (r) {
      var data = {}; Object.keys(r[0]).forEach(function (k) { data[k] = A.parse(r[0][k].json); });
      var links = r[1].map(function (l) { return { id: l.id, role: l.parentUid === u.uid ? 'parent' : 'specialist', child: l.child, status: l.status, scopes: l.scopes, created: ms(l.createdAt) }; });
      download('osom-user-' + u.uid + '-' + H.today() + '.json', JSON.stringify({ exported: new Date().toISOString(), by: H.who().email, account: { uid: u.uid, name: u.name, email: u.email, roles: u.roles, created: u.created, consents: u.consents, profile: u.profile }, data: data, links: links }, null, 2));
      btn.disabled = false; H.toast('اتصدّرت واتسجّلت في سجل الاطّلاع');
    }, function (e) { btn.disabled = false; H.toast(err(e)); });
  }
  function deleteUser(u) {
    var d = document.createElement('dialog'); d.className = 'macct-dlg madm-dlg';
    d.innerHTML = '<h2>تمسح بيانات الحساب ده؟</h2><p>هنمسح من السحابة: بيانات «' + esc(u.name) + '» كلها، ومستند الحساب، ونلغي ونمسح روابطه مع أولياء الأمور أو الأخصائيين. الخطوة بتتسجل في سجل الاطّلاع ومينفعش ترجع فيها. الحساب نفسه (الإيميل وكلمة السر) بيتمسح من Firebase Console ← Authentication.</p><label for="ud-c">اكتب إيميل الحساب للتأكيد</label><input id="ud-c" type="email" dir="ltr" autocomplete="off"><p class="err" role="alert" id="ud-e"></p><p class="row macct-dlg-end"><button type="button" class="btn danger" id="ud-go">امسح نهائي</button><button type="button" class="btn" id="ud-no">إلغاء</button></p>';
    document.body.appendChild(d);
    var close = function () { if (d.open && d.close) d.close(); d.remove(); };
    $('#ud-no', d).addEventListener('click', close); d.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
    $('#ud-go', d).addEventListener('click', function () {
      if ($('#ud-c', d).value.trim().toLowerCase() !== u.email) { $('#ud-e', d).textContent = 'الإيميل مش مطابق.'; return; }
      var b = this; b.disabled = true; var db = A.db();
      A.gate(u.uid).then(function () { return A.audit(u.uid, 'delete'); }).then(function () { return dropExams(u.uid); }).then(function () { return Promise.all([db.collection('hubData').doc(u.uid).collection('parts').get(), userLinks(u.uid)]); }).then(function (r) {
        var bt = db.batch(); r[0].docs.forEach(function (x) { bt.delete(x.ref); }); r[1].forEach(function (l) { bt.delete(db.collection('hubLinks').doc(l.id)); });
        bt.delete(db.collection('hubData').doc(u.uid)); bt.delete(db.collection('hubUsers').doc(u.uid)); return bt.commit();
      }).then(function () { close(); cache.users = null; H.toast('اتمسحت بيانات الحساب'); H.go('#admin/users'); }, function (e) { b.disabled = false; $('#ud-e', d).textContent = err(e); });
    });
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    $('#ud-c', d).focus();
  }

  /* every exam of one account, with its students (after the audit record) */
  function dropExams(uid) {
    var col = A.db().collection('hubData').doc(uid).collection('exams');
    return col.get().then(function (s) {
      return Promise.all(s.docs.map(function (d) { return col.doc(d.id).collection('parts').get().then(function (ps) { var b = A.db().batch(); ps.docs.forEach(function (x) { b.delete(x.ref); }); b.delete(col.doc(d.id)); return b.commit(); }); }));
    }, function () {});
  }

  /* ---------- the exam studio's data: teachers -> exams -> students (owner by default) ---------- */
  function exReady(done) {
    H.loadMod('exams', function () {
      var X = window.HubExams;
      if (!X || !X.ready) return done(null);
      X.ready(function (ok) { done(ok ? X : null); });
    });
  }
  function vExams() {
    var title = L('الامتحانات', '', 'Exams');
    loading('exams', title);
    users().then(function (us) {
      var list = us.filter(function (u) { return u.examConsent || u.roles.indexOf('teacher') > -1; }).sort(function (a, b) { return (b.examConsent ? b.examConsent.at : 0) - (a.examConsent ? a.examConsent.at : 0); });
      main.innerHTML = head('exams', title, esc(L('امتحانات المعلمين والمحاضرين وبيانات طلابهم: الأسماء والأرقام والإجابات والدرجات. فتح امتحانات أي حساب، وفتح كل امتحان، وتصديره، يُسجَّل في سجل الاطّلاع باسمك. والعرض للقراءة فقط.', 'امتحانات المدرّسين والمحاضرين وبيانات طلابهم: الأسامي والأرقام والإجابات والدرجات. فتح امتحانات أي حساب، وفتح كل امتحان، وتصديره، بيتسجل في سجل الاطّلاع باسمك. والعرض للقراية بس.', 'Teachers’ and lecturers’ exams and their students’ data: names, numbers, answers and marks. Opening an account’s exams, opening each exam and exporting it are logged under your name. Read only.'))) +
        (list.length ? '<div class="madm-tw"><table class="madm-t"><thead><tr><th>' + esc(L('الاسم', '', 'Name')) + '</th><th>' + esc(L('البريد', 'الإيميل', 'Email')) + '</th><th>' + esc(L('الأدوار', '', 'Roles')) + '</th><th>' + esc(L('أكّد إذن بيانات الطلاب', 'أكد إذن بيانات الطلاب', 'Confirmed permission for students’ data')) + '</th><th></th></tr></thead><tbody>' + list.map(function (u) {
          return '<tr><td>' + esc(u.name) + '</td><td><bdi dir="ltr">' + esc(u.email) + '</bdi></td><td>' + u.roles.map(function (r) { return esc(R[r] || r); }).join('، ') + '</td><td>' + (u.examConsent ? when(u.examConsent.at) : esc(L('لم يؤكد: لا تُحفظ بيانات طلاب في حسابه', 'ما أكدش: مفيش بيانات طلاب في حسابه', 'Not confirmed: no students’ data is saved in this account'))) + '</td><td>' + (u.examConsent ? '<a class="btn" href="#admin/exams/' + esc(u.uid) + '">' + esc(L('افتح امتحاناته', '', 'Open their exams')) + '</a>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '<p>' + esc(L('لا يوجد معلمون أو محاضرون بعد.', 'لسه مفيش مدرّسين أو محاضرين.', 'No teachers or lecturers yet.')) + '</p>');
    }, function (e) { fail('exams', title, e); });
  }
  function vTeacher(uid) {
    var title = L('الامتحانات', '', 'Exams');
    loading('exams', title);
    users().then(function (us) {
      var u = us.filter(function (x) { return x.uid === uid; })[0];
      if (!u) { main.innerHTML = head('exams', title) + '<p>' + esc(L('هذا الحساب غير موجود أو حُذف.', 'الحساب ده مش موجود أو اتمسح.', 'This account does not exist or was deleted.')) + '</p>'; return; }
      return A.gate(uid).then(function () { return A.audit(uid, 'exams'); }).then(function () { return A.exams.list(uid); }).then(function (list) {
        list.sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
        main.innerHTML = head('exams', esc(u.name || title), '<bdi dir="ltr">' + esc(u.email) + '</bdi>') + '<p class="row"><a class="btn" href="#admin/exams">' + ic('back') + esc(L('كل المعلمين', 'كل المدرّسين', 'All teachers')) + '</a></p>' +
          '<p class="small muted">' + esc(L('فتحك لهذه القائمة سُجّل في سجل الاطّلاع.', 'فتحك للقايمة دي اتسجّل في سجل الاطّلاع.', 'Opening this list was logged.')) + '</p>' +
          (list.length ? '<div class="madm-tw"><table class="madm-t"><thead><tr><th>' + esc(L('الامتحان', '', 'Exam')) + '</th><th>' + esc(L('المقرر', 'المادة', 'Course')) + '</th><th>' + esc(L('الأسئلة', '', 'Questions')) + '</th><th>' + esc(L('الطلاب', '', 'Students')) + '</th><th>' + esc(L('آخر تغيير', '', 'Last change')) + '</th><th></th></tr></thead><tbody>' + list.map(function (x) {
            return '<tr><td dir="auto">' + esc(x.title || L('امتحان بلا عنوان', 'امتحان من غير عنوان', 'Untitled exam')) + '</td><td dir="auto">' + esc([x.course, x.code, x.section].filter(Boolean).join(' · ')) + '</td><td class="num">' + esc(x.items) + '</td><td class="num">' + esc(x.students) + '</td><td>' + when(x.at) + '</td><td><a class="btn" href="#admin/exams/' + esc(uid) + '/' + esc(x.id) + '">' + esc(L('افتح', '', 'Open')) + '</a></td></tr>';
          }).join('') + '</tbody></table></div>' : '<p>' + esc(L('لا توجد امتحانات في هذا الحساب.', 'مفيش امتحانات في الحساب ده.', 'This account has no exams.')) + '</p>');
      });
    }).catch(function (e) { fail('exams', title, e); });
  }
  function vExam(uid, eid) {
    var title = L('الامتحانات', '', 'Exams');
    loading('exams', title);
    Promise.all([users(), new Promise(function (res) { exReady(res); })]).then(function (r) {
      var u = r[0].filter(function (x) { return x.uid === uid; })[0] || { name: '', email: '' }, X = r[1];
      if (!X) throw { code: 'unavailable' };
      return A.gate(uid).then(function () { return A.audit(uid, 'exam:' + eid); }).then(function () { return A.exams.read(uid, eid); }).then(function (d) {
        var ex = d.exam, S = d.students, C = X.C, V = X.versions(ex), m = ex.meta || {}, tm = ex.items.reduce(function (s2, it) { return s2 + (+it.marks || 0); }, 0);
        var by = {}; ex.items.forEach(function (it) { by[it.id] = it; });
        var recs = (S.recs || []).map(function (rc) {
          var sc = C.scoreRecord(rc, ex.items, V), v = V.filter(function (x) { return x.v === rc.v; })[0] || V[0], keys = C.keyRows(ex.items, v), tot = 0;
          var ans = v.order.map(function (id, i) { var it = by[id], got = it.type === 'essay' ? rc.e && rc.e[id] : rc.a ? rc.a[i + 1] : undefined, s1 = sc.scores[id] || 0; tot += s1; return { n: i + 1, it: it, got: Array.isArray(got) ? got.join(' + ') : got == null ? '' : String(got), key: keys[i] ? String(keys[i].key == null ? '' : keys[i].key) : '', score: s1 }; });
          return { r: rc, v: v.v, ans: ans, tot: tot };
        });
        var h = head('exams', '<bdi dir="auto">' + esc(m.title || m.course || L('امتحان بلا عنوان', 'امتحان من غير عنوان', 'Untitled exam')) + '</bdi>', esc(u.name) + ' · <bdi dir="ltr">' + esc(u.email) + '</bdi>') +
          '<p class="row"><a class="btn" href="#admin/exams/' + esc(uid) + '">' + ic('back') + esc(L('امتحانات هذا الحساب', 'امتحانات الحساب ده', 'This account’s exams')) + '</a><button class="btn primary" type="button" id="ex-csv">' + ic('download') + esc(L('صدّر الطلاب والإجابات (CSV لبرنامج Excel)', 'صدّر الطلاب والإجابات (CSV لـ Excel)', 'Export students and answers (CSV for Excel)')) + '</button></p>' +
          '<p class="small muted">' + esc(L('فتحك لهذا الامتحان سُجّل في سجل الاطّلاع، وكذلك أي تصدير. العرض للقراءة فقط.', 'فتحك للامتحان ده اتسجّل في سجل الاطّلاع، وكمان أي تصدير. العرض للقراية بس.', 'Opening this exam was logged, and so is any export. Read only.')) + '</p>' +
          '<dl class="madm-dl madm-exmeta">' + [[L('المقرر', 'المادة', 'Course'), [m.course, m.code].filter(Boolean).join(' · ')], [L('الشعبة', '', 'Section'), m.section], [L('الفصل الدراسي', 'الترم', 'Term'), m.term], [L('الأسئلة', '', 'Questions'), ex.items.length + ' · ' + tm + ' ' + L('درجة', '', 'marks')], [L('الطلاب', '', 'Students'), String(recs.length)], [L('آخر تغيير', '', 'Last change'), '']].map(function (x, i) { return '<dt>' + esc(x[0]) + '</dt><dd>' + (i === 5 ? when(d.at) : esc(x[1] || '—')) + '</dd>'; }).join('') + '</dl>';
        h += '<section class="card madm-exstu"><h2>' + esc(L('الطلاب وإجاباتهم', 'الطلاب وإجاباتهم', 'Students and their answers')) + '</h2>' + (recs.length ? '<div class="madm-tw"><table class="madm-t"><thead><tr><th>' + esc(L('رقم الطالب', '', 'Student number')) + '</th><th>' + esc(L('الاسم', '', 'Name')) + '</th><th>' + esc(L('النسخة', '', 'Version')) + '</th><th>' + esc(L('الدرجة', '', 'Score')) + '</th><th>%</th></tr></thead><tbody>' + recs.map(function (x) {
          return '<tr><td class="num" dir="ltr">' + esc(x.r.no) + '</td><td dir="auto">' + esc(x.r.name || '—') + '</td><td>' + esc(x.v) + '</td><td class="num"><bdi dir="ltr">' + esc((Math.round(x.tot * 10) / 10) + ' / ' + tm) + '</bdi></td><td class="num">' + esc(tm ? Math.round(x.tot / tm * 100) + '%' : '—') + '</td></tr>';
        }).join('') + '</tbody></table></div>' + recs.map(function (x) {
          return '<details class="madm-ans"><summary><bdi dir="ltr" class="num">' + esc(x.r.no) + '</bdi> ' + esc(x.r.name || '') + '</summary><div class="madm-tw"><table class="madm-t"><thead><tr><th>#</th><th>' + esc(L('النوع', '', 'Type')) + '</th><th>' + esc(L('إجابة الطالب', '', 'Student’s answer')) + '</th><th>' + esc(L('الإجابة الصحيحة', '', 'Key')) + '</th><th>' + esc(L('الدرجة', '', 'Score')) + '</th></tr></thead><tbody>' + x.ans.map(function (a) {
            return '<tr><td class="num">' + a.n + '</td><td>' + esc(X.typeName(a.it.type)) + '</td><td dir="auto">' + esc(a.got || '—') + '</td><td dir="auto">' + esc(a.it.type === 'essay' ? '—' : a.key) + '</td><td class="num"><bdi dir="ltr">' + esc((Math.round(a.score * 100) / 100) + ' / ' + (+a.it.marks || 0)) + '</bdi></td></tr>';
          }).join('') + '</tbody></table></div></details>';
        }).join('') : '<p>' + esc(L('لم تُدخل إجابات طلاب في هذا الامتحان.', 'مفيش إجابات طلاب في الامتحان ده.', 'No students’ answers in this exam.')) + '</p>') + '</section>';
        h += '<section class="madm-exan" id="ex-an" aria-label="' + esc(L('تحليل الفقرات', '', 'Item analysis')) + '"></section>';
        main.innerHTML = h;
        X.analysisStep($('#ex-an'), ex, { S: { recs: S.recs || [] }, readOnly: true });
        $('#ex-csv').addEventListener('click', function () {
          var b = this; b.disabled = true;
          A.audit(uid, 'exam-csv:' + eid).then(function () {
            var n = Math.max.apply(null, [0].concat(V.map(function (v) { return v.order.length; }))), head2 = ['student_no', 'name', 'version', 'score', 'out_of', 'percent'];
            for (var i = 1; i <= n; i++) head2.push('Q' + i, 'Q' + i + '_score');
            var rows = [head2].concat(recs.map(function (x) { var row = [x.r.no, x.r.name || '', x.v, Math.round(x.tot * 100) / 100, tm, tm ? Math.round(x.tot / tm * 1000) / 10 : '']; x.ans.forEach(function (a) { row.push(a.got, Math.round(a.score * 100) / 100); }); return row; }));
            download('osom-exam-' + eid + '-' + H.today() + '.csv', C.csv(rows), 'text/csv');
            b.disabled = false; H.toast(L('صُدّر الملف وسُجّل في سجل الاطّلاع', 'الملف اتصدّر واتسجّل في سجل الاطّلاع', 'Exported and logged'));
          }, function (e) { b.disabled = false; H.toast(err(e)); });
        });
      });
    }).catch(function (e) { fail('exams', title, e); });
  }

  /* ---------- admins (owner) ---------- */
  function vAdmins() {
    loading('admins', 'المسؤولين');
    var db = A.db();
    Promise.all([db.collection('admins').where('role', '==', 'hub').get(), db.collection('invites').get()]).then(function (r) {
      var ad = r[0].docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); }), inv = r[1].docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); }).filter(function (x) { return x.hubRole; });
      var scope = { supervisor: 'يقرا بيانات المستخدمين المهنيين وحالاتهم، قراية بس', support: 'قايمة المستخدمين وحالة الحساب بس، من غير محتوى', content: 'يعدّل المحتوى المنسّق زي الفرص، من غير بيانات مستخدمين' };
      main.innerHTML = head('admins', 'المسؤولين', 'إنت صاحب المنصة: دورك ثابت بإيميلك في قواعد الأمان. الباقيين بيتضافوا بدعوة على إيميلهم بدور محدد.') +
        '<div class="madm-acct"><section class="card"><h2>المسؤولين الحاليين</h2>' + (ad.length ? '<ul class="madm-ad">' + ad.map(function (a) { return '<li><div><strong>' + esc(a.name || a.email) + '</strong> <bdi dir="ltr" class="small">' + esc(a.email) + '</bdi><p class="small muted">' + esc(AR[a.hubRole] || a.hubRole) + ': ' + esc(scope[a.hubRole] || '') + '</p></div><button class="btn danger" type="button" data-rm="' + esc(a.id) + '">شيل الصلاحية</button></li>'; }).join('') + '</ul>' : '<p>لسه مفيش مسؤولين غيرك.</p>') +
        (inv.length ? '<h3>دعوات لسه متقبلتش</h3><ul class="madm-ad">' + inv.map(function (v) { return '<li><div><bdi dir="ltr">' + esc(v.id) + '</bdi><p class="small muted">' + esc(AR[v.hubRole]) + '</p></div><button class="btn" type="button" data-cancel="' + esc(v.id) + '">الغي الدعوة</button></li>'; }).join('') + '</ul>' : '') + '</section>' +
        '<form class="card form" id="madm-inv" novalidate><h2>ضيف مسؤول</h2><div class="fld"><label for="i-em">إيميله</label><input type="email" id="i-em" dir="ltr" autocomplete="off"></div><div class="fld"><label for="i-role">الدور</label><select id="i-role">' + ['supervisor', 'support', 'content'].map(function (k) { return '<option value="' + k + '">' + AR[k] + ': ' + scope[k] + '</option>'; }).join('') + '</select></div><p class="small">الشخص ده يعمل حساب مهني (مش ولي أمر) بنفس الإيميل ويأكده، وبعدين يفتح «حسابي» ويقبل الدعوة.</p><p class="err" role="alert" id="i-err"></p><p class="form-end"><button class="btn primary" type="submit">ابعت الدعوة</button></p></form></div>';
      $('#madm-inv').addEventListener('submit', function (e) {
        e.preventDefault(); var em = $('#i-em').value.trim().toLowerCase(), hr = $('#i-role').value;
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { $('#i-err').textContent = 'اكتب إيميل صحيح.'; return; }
        db.collection('invites').doc(em).set({ by: H.who().uid, created: A.TS(), hubRole: hr }).then(function () { A.audit(em, 'invite:' + hr).catch(function () {}); H.toast('اتسجّلت الدعوة. قول له يدخل ويقبلها من «حسابي».'); vAdmins(); }, function (e2) { $('#i-err').textContent = err(e2); });
      });
      $$('[data-rm]', main).forEach(function (b) { b.addEventListener('click', function () { if (b.getAttribute('data-sure') !== '1') { b.setAttribute('data-sure', '1'); b.textContent = 'متأكد؟ دوس تاني'; return; } db.collection('admins').doc(b.getAttribute('data-rm')).delete().then(function () { A.audit(b.getAttribute('data-rm'), 'admin-removed').catch(function () {}); vAdmins(); }, function (e) { H.toast(err(e)); }); }); });
      $$('[data-cancel]', main).forEach(function (b) { b.addEventListener('click', function () { db.collection('invites').doc(b.getAttribute('data-cancel')).delete().then(vAdmins, function (e) { H.toast(err(e)); }); }); });
    }, function (e) { fail('admins', 'المسؤولين', e); });
  }

  /* ---------- audit log (owner) ---------- */
  function vAudit() {
    loading('audit', 'سجل الاطّلاع');
    Promise.all([A.db().collection('hubAudit').get(), users().catch(function () { return []; })]).then(function (r) {
      var names = {}; r[1].forEach(function (u) { names[u.uid] = u.name + ' · ' + u.email; });
      var WHAT = { open: 'فتح بيانات الحساب', export: 'صدّر البيانات', delete: 'مسح البيانات', 'admin-removed': 'شال صلاحية مسؤول' };
      var list = r[0].docs.map(function (d) { var x = d.data(); return { by: x.email, target: x.target, what: x.what, at: ms(x.at) }; }).sort(function (a, b) { return b.at - a.at; });
      main.innerHTML = head('audit', 'سجل الاطّلاع', 'كل مرة مسؤول بيفتح أو يصدّر أو يمسح بيانات حساب. السجل بيتكتب بس، ومحدش يقدر يعدّله أو يمسحه، ولا حتى إنت.') +
        (list.length ? '<div class="madm-tw"><table class="madm-t"><thead><tr><th>إمتى</th><th>مين</th><th>حساب مين</th><th>عمل إيه</th></tr></thead><tbody>' + list.slice(0, 500).map(function (x) {
          var w = x.what.indexOf('open:') === 0 ? 'فتح «' + (PART_NAMES[x.what.slice(5)] || x.what.slice(5)) + '»' : x.what.indexOf('invite:') === 0 ? 'دعوة بدور ' + (AR[x.what.slice(7)] || '') :
            x.what === 'exams' ? L('فتح قائمة الامتحانات', 'فتح قايمة الامتحانات', 'Opened the list of exams') : x.what.indexOf('exam:') === 0 ? L('فتح امتحانًا بطلابه', 'فتح امتحان بطلابه', 'Opened an exam with its students') + ' (' + x.what.slice(5) + ')' : x.what.indexOf('exam-csv:') === 0 ? L('صدّر طلاب امتحان وإجاباتهم', '', 'Exported an exam’s students and answers') + ' (' + x.what.slice(9) + ')' : WHAT[x.what] || x.what;
          return '<tr><td>' + when(x.at) + '</td><td><bdi dir="ltr">' + esc(x.by) + '</bdi></td><td>' + esc(names[x.target] || x.target) + '</td><td>' + esc(w) + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '<p>لسه مفيش اطّلاع على أي حساب.</p>');
    }, function (e) { fail('audit', 'سجل الاطّلاع', e); });
  }

  /* ---------- curated content ---------- */
  function vContent() {
    main.innerHTML = head('content', 'المحتوى', 'المحتوى المنسّق اللي بيظهر لكل الناس. مفيش هنا أي بيانات مستخدمين.') +
      '<section class="block tile sun madm-content"><h2 class="block-label">لوحة الفرص</h2><p>منح، مؤتمرات، ونداءات نشر. التعديل بيتعمل في مسودة على جهازك، وبعدين بتصدّر الملف وصاحب المنصة يرفعه في <bdi dir="ltr">hub/data/opportunities.json</bdi>.</p><p class="row"><a class="btn inked" href="#explore/manage">افتح محرر الفرص</a></p></section>';
  }

  function route(a, b, c) {
    var r = role();
    if (!r) { main.innerHTML = '<header class="head"><h1>لوحة الإدارة</h1><p class="lead">الصفحة دي لإدارة المنصة بس.</p></header>'; return; }
    var t = TABS.filter(function (x) { return x[0] === (a === 'user' ? 'users' : a || ''); })[0];
    if (r === 'content' && a !== 'content') { H.go('#admin/content'); return; }
    if (!t || t[2].indexOf(r) < 0) { main.innerHTML = head('', 'لوحة الإدارة') + '<p>القسم ده مش ضمن دورك (' + esc(AR[r]) + ').</p>'; return; }
    if (!a) return vOverview();
    if (a === 'users') return vUsers();
    if (a === 'user') return vUser(b, c);
    if (a === 'exams') return c ? vExam(b, c) : b ? vTeacher(b) : vExams();
    if (a === 'admins') return vAdmins();
    if (a === 'audit') return vAudit();
    if (a === 'content') return vContent();
  }
  var API = { lastDownload: null, cache: cache };
  window.HubAdmin = API;
  H.register('admin', function (m, a, b) {
    main = m; var p = (location.hash || '').slice(1).split('/');
    if (A.mode() !== 'on' || !A.db()) { A.start().then(function () { route(p[1], p[2], p[3]); }, function () { m.innerHTML = '<header class="head"><h1>لوحة الإدارة</h1><p class="lead">الحسابات لسه متفعّلتش.</p></header>'; }); return; }
    cache.users = p[1] === 'users' || p[1] === 'exams' || !p[1] ? null : cache.users;
    route(p[1], p[2], p[3]);
  });
})();
