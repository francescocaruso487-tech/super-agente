/* v275 — dà a ogni pratica, cliente e gruppo di notizie la sua tinta stabile (da un numero ricavato dal nome), per riconoscerli a colpo d'occhio.
   Solo aspetto: imposta la variabile --h; non tocca testi, dati o tasti. */
(() => {
  const ore = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return h; };
  const SEL = ".ass-faldone, .grp-head";
  const chiave = (el) => el.dataset.assApri || el.dataset.assCli || el.dataset.grp || "";
  let att = 0;
  function tingi() {
    document.querySelectorAll(SEL).forEach((el) => {
      if (el.style.getPropertyValue("--h")) return;
      const k = chiave(el); if (k) el.style.setProperty("--h", ore(k));
    });
  }
  const pianifica = () => { if (att) return; att = requestAnimationFrame(() => { att = 0; tingi(); }); };
  new MutationObserver(pianifica).observe(document.body, { childList: true, subtree: true });
  tingi();
})();
