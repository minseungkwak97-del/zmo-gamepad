(() => {
  const seen = 'portfolio-intro-seen';
  try { if (sessionStorage.getItem(seen)) return; } catch {}
  const intro = document.createElement('dialog');
  if (typeof intro.showModal !== 'function') return;
  intro.className = 'portfolio-intro';
  intro.setAttribute('aria-labelledby', 'portfolio-intro-title');
  intro.innerHTML = `
    <div class="intro-layout">
      <div class="intro-name">MINSEUNG KWAK</div>
      <div class="intro-materials" aria-hidden="true">
        <img src="img/intro-metal.webp" alt="">
        <img src="img/intro-wood.webp" alt="">
        <img src="img/intro-stone.webp" alt="">
      </div>
      <div class="intro-action">
        <h1 id="portfolio-intro-title">Product Design Portfolio</h1>
        <button type="button" autofocus>Enter portfolio <span aria-hidden="true">↗</span></button>
      </div>
    </div>`;

  function enter(event) {
    event.preventDefault();
    if (intro.classList.contains('intro-leaving')) return;
    try { sessionStorage.setItem(seen, '1'); } catch {}
    const finish = () => {
      intro.close();
      intro.remove();
      const target = document.querySelector('main') || document.querySelector('header a');
      if (target) {
        if (target.tagName === 'MAIN') target.tabIndex = -1;
        target.focus({ preventScroll: true });
      }
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish();
      return;
    }
    intro.classList.add('intro-leaving');
    setTimeout(finish, 520);
  }
  intro.querySelector('button').addEventListener('click', enter);
  intro.addEventListener('cancel', enter);
  document.body.prepend(intro);
  intro.showModal();
})();
