/* Behaviour for the scrollable Pintxo modal sheet (see pintxo.css, "Modal sheet").
     var ui = PintxoModalSheet.init(document.querySelector('.pintxo-modal-sheet'));
     ui.reset();    // collapsed, scrolled to the top (call when opening)
     ui.refresh();  // recompute the shadows (call after the content changed or the sheet was shown)
   Sets is-expanded (list scrolled: the sheet rises) and has-top-shadow / has-bottom-shadow
   (content hidden behind the fixed top / footer) on the sheet element. */
(function () {
  window.PintxoModalSheet = {
    init: function (sheet) {
      var list = sheet.querySelector('.pintxo-modal-sheet__scroll');
      var last = 0;
      function expand(on) { sheet.classList.toggle('is-expanded', on); }
      function refresh() {
        sheet.classList.toggle('has-top-shadow', list.scrollTop > 0);
        sheet.classList.toggle('has-bottom-shadow', list.scrollTop + list.clientHeight < list.scrollHeight - 1);
      }
      list.addEventListener('wheel', function (e) {
        if (e.deltaY > 0) expand(true);
        else if (e.deltaY < 0 && list.scrollTop <= 0) expand(false);
      }, { passive: true });
      list.addEventListener('scroll', function () {
        if (list.scrollTop > 0) expand(true);
        else if (last > 0) expand(false);
        last = list.scrollTop;
        refresh();
      }, { passive: true });
      if (window.ResizeObserver) new ResizeObserver(refresh).observe(list);
      return {
        refresh: refresh,
        reset: function () { expand(false); list.scrollTop = 0; last = 0; refresh(); }
      };
    }
  };
})();
