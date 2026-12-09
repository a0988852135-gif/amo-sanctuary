(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const hover = matchMedia('(hover: hover) and (pointer: fine)');
  document.querySelectorAll('.animal-tab').forEach(tab => {
    const img = tab.querySelector('.animal-tag-asset');
    if (!img) return;
    const still = img.getAttribute('src');
    const animation = still.replace('-still.webp', '-motion.webp');
    let timer;
    let generation = 0;
    const stop = () => {
      generation++;
      clearTimeout(timer);
      img.src = still;
    };
    const play = () => {
      if (reduced.matches) return;
      const id = ++generation;
      clearTimeout(timer);
      const preload = new Image();
      preload.onload = () => {
        if (id !== generation || reduced.matches) return;
        img.src = animation;
        timer = setTimeout(stop, 4100);
      };
      preload.onerror = stop;
      preload.src = animation;
    };
    tab.addEventListener('pointerenter', () => { if (hover.matches) play(); });
    tab.addEventListener('pointerleave', stop);
    tab.addEventListener('focus', () => {if (tab.matches(':focus-visible')) play();});
    tab.addEventListener('blur', stop);
    tab.addEventListener('click', () => { if (!hover.matches) play(); });
    reduced.addEventListener('change', stop);
  });
})();
