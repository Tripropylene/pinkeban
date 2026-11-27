(() => {
  if (!document.body.hasAttribute('data-holiday-theme') || adminPage || lookupPage) return;
  const runner = document.querySelector('.christmas-tree-link');
  let previousY = Math.max(0,window.scrollY);
  let downwardTravel = 0;

  function revealOnScroll() {
    const currentY = Math.max(0,window.scrollY);
    downwardTravel = currentY > previousY ? downwardTravel+currentY-previousY : 0;
    previousY = currentY;
    if (downwardTravel < 18) return;
    window.removeEventListener('scroll',revealOnScroll);
    runner.hidden = false;
  }

  runner.addEventListener('animationend',event => {
    if (event.target === runner) runner.hidden = true;
  });
  window.addEventListener('scroll',revealOnScroll,{passive:true});
})();
