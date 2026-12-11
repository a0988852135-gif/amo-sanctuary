(() => {
  const video = document.querySelector('.scene-video');
  const figure = video.closest('.page-art');
  const toggle = figure.querySelector('.scene-toggle');
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');

  function playScene() {
    if (!video.hasAttribute('src')) video.src = video.dataset.src;
    video.play().catch(() => {
      toggle.textContent = '播放動態';
    });
  }

  video.addEventListener('playing', () => {
    figure.classList.add('has-video-frame');
    toggle.textContent = '暫停動態';
  });
  video.addEventListener('pause', () => {
    toggle.textContent = '播放動態';
  });
  video.addEventListener('error', () => {
    figure.classList.remove('has-video-frame');
    toggle.hidden = true;
  });
  toggle.addEventListener('click', () => {
    if (video.paused) playScene();
    else video.pause();
  });
  toggle.hidden = false;

  if (motionPreference.matches) return;

  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    if (!motionPreference.matches && !video.hasAttribute('src')) playScene();
  });
  observer.observe(figure);
})();
