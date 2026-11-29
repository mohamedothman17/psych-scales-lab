/* OSOM static pages: when a visitor follows a link into the app, open the app in the language of the page they came
   from. English pages choose English; Arabic pages choose Modern Standard Arabic unless the visitor already picked the
   Egyptian interface. Nothing else is stored. */
(function () {
  'use strict';
  var lang = document.documentElement.lang === 'en' ? 'en' : 'ar';
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[data-app]') : null;
    if (!a) return;
    try {
      var now = localStorage.getItem('hub-lang');
      if (lang === 'en') localStorage.setItem('hub-lang', 'en');
      else if (now !== 'eg') localStorage.setItem('hub-lang', 'ar');
    } catch (err) {}
  });
})();
