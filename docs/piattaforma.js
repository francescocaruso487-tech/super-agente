// v391 Funzioni del telefono che non costano niente (nessuna libreria): numero sull'icona e schermo acceso mentre si registra.
// - Badge: sull'icona dell'app compare il numero delle scadenze passate e di oggi (dove il sistema lo permette).
// - Schermo acceso: durante dettatura e registrazioni lo schermo non si spegne; torna normale appena il microfono si chiude.
(function () {
  "use strict";
  let blocco = null, attivi = 0;
  async function tieniAcceso() { try { if (navigator.wakeLock && !blocco && !document.hidden) { blocco = await navigator.wakeLock.request("screen"); blocco.addEventListener("release", () => { blocco = null; }); } } catch (e) { blocco = null; } }
  function lascia() { try { if (blocco) blocco.release(); } catch (e) { /* già rilasciato */ } blocco = null; }
  const md = navigator.mediaDevices;
  if (md && md.getUserMedia && !md.__pf) {
    const orig = md.getUserMedia.bind(md);
    md.getUserMedia = async function (c) {
      const s = await orig(c);
      if (c && c.audio) {
        attivi++; tieniAcceso();
        let fine = false; const chiudi = () => { if (fine) return; fine = true; attivi = Math.max(0, attivi - 1); if (!attivi) lascia(); };
        s.getTracks().forEach((t) => t.addEventListener("ended", () => { if (s.getTracks().every((x) => x.readyState === "ended")) chiudi(); }));
        const stop = s.getTracks().map((t) => t.stop.bind(t));
        s.getTracks().forEach((t, i) => { t.stop = () => { stop[i](); if (s.getTracks().every((x) => x.readyState === "ended")) chiudi(); }; });
      }
      return s;
    };
    md.__pf = true;
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && attivi) tieniAcceso(); });
  function numero() {
    try { const S = window.homeStudio && window.homeStudio(); if (!S) return 0; const oggi = new Date(); const y = oggi.getFullYear() + "-" + String(oggi.getMonth() + 1).padStart(2, "0") + "-" + String(oggi.getDate()).padStart(2, "0"); return S.scadute.length + S.settimana.filter((c) => c.d === y).length; } catch (e) { return 0; }
  }
  function badge() {
    if (document.hidden || !navigator.setAppBadge) return;
    const n = numero(); try { if (n > 0) navigator.setAppBadge(Math.min(n, 99)); else if (navigator.clearAppBadge) navigator.clearAppBadge(); } catch (e) { /* non supportato */ }
  }
  setTimeout(badge, 4000); setInterval(() => { if (!document.hidden) badge(); }, 300000);
  document.addEventListener("visibilitychange", () => { if (document.hidden) badge0(); else setTimeout(badge, 800); });
  function badge0() { if (!navigator.setAppBadge) return; const n = numero(); try { if (n > 0) navigator.setAppBadge(Math.min(n, 99)); } catch (e) { /* ok */ } }
  window.Piattaforma = { numero, badge, _attivi: () => attivi, tieniAcceso, lascia };
})();
