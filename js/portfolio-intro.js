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
      <div class="intro-materials">
        <div class="wire" aria-hidden="true"></div>
        <a class="intro-project" href="zmo.html" aria-label="ZMO gamepad">
          <img class="intro-cover" src="img/intro-wood.webp" alt="">
          <img class="intro-preview" src="img/opening.png" alt="">
          <span class="intro-project-name">ZMO <span aria-hidden="true">?</span></span>
        </a>
        <div class="wire" aria-hidden="true"></div>
      </div>
      <div class="intro-action">
        <h1 id="portfolio-intro-title">민승곽 포트폴리오</h1>
        <button type="button" autofocus>Enter portfolio <span aria-hidden="true">↗</span></button>
      </div>
    </div>`;

  const button = intro.querySelector('button');

  function enter(event) {
    event.preventDefault();
    if (button.getAttribute('aria-disabled') === 'true') return;
    button.setAttribute('aria-disabled', 'true');
    button.textContent = '로딩 중…';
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
      setTimeout(finish, 1000);
      return;
    }
    setTimeout(() => intro.classList.add('intro-leaving'), 480);
    setTimeout(finish, 1000);
  }
  intro.querySelector('.intro-project').addEventListener('click', () => {
    try { sessionStorage.setItem(seen, '1'); } catch {}
  });
  button.addEventListener('click', enter);
  intro.addEventListener('cancel', enter);
  document.body.prepend(intro);
  intro.showModal();
})();
