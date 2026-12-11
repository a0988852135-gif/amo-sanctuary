(() => {
  const collection = document.querySelector('.moon-collection');

  function openFolder(hash) {
    const folder = document.getElementById(hash.slice(1));
    if (collection.contains(folder)) folder.open = true;
  }

  document.querySelector('.lotus-links').addEventListener('click', event => {
    const link = event.target.closest('a');
    if (link) openFolder(link.hash);
  });
  window.addEventListener('hashchange', () => openFolder(location.hash));
  openFolder(location.hash);
})();
