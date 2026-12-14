(()=>{
 const palette={
  cat:'#71627f',fox:'#a08a69',wolf:'#7188a2',rabbit:'#bd929c',
  deer:'#929e82',bear:'#80644f',raven:'#6c6b82',dragon:'#925b61'
 };
 let key='cat';
 try{key=localStorage.getItem('amoAnimalTheme')||'cat'}catch{}
 if(!Object.prototype.hasOwnProperty.call(palette,key))key='cat';
 const color=palette[key],lightTheme=key==='fox'||key==='rabbit'||key==='deer';
 const root=document.documentElement;
 root.style.setProperty('--animal',color);
 root.style.setProperty('--animal-soft',`${color}44`);
 root.dataset.animal=key;
 if(document.body)document.body.dataset.diet=lightTheme?'light':'dark';
})();

/* Google Sites already supplies navigation around the embedded site. */
(() => {
  if (window.self === window.top) return;
  const fromGoogleSites = (url) => {
    try {
      const host = new URL(url).hostname;
      return host === 'sites.google.com' || host === 'gstatic.com' || host === 'www.gstatic.com';
    } catch { return false; }
  };
  if (![document.referrer, ...Array.from(window.location.ancestorOrigins ?? [])].some(fromGoogleSites)) return;
  const header = document.querySelector('body > header.site-header');
  if (header) {
    header.hidden = true;
    header.style.setProperty('display', 'none', 'important');
  }
})();
