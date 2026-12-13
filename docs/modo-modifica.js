/* ✏️ Interruttore generale «Modifica» (v381, scelta di Francesco 13/12): in OFF ogni schermata è statica (niente «＋ Aggiungi», «Modifica»,
   trascinamento, menu a pressione, profili extra); in ON si può personalizzare tutto e compaiono anche le cose di fabbrica nascoste. */
(() => {
  const K = "ed_on", R = document.documentElement;
  const on = () => { try { return localStorage.getItem(K) === "1"; } catch (e) { return false; } };
  window.EdOn = on;
  function applica() { R.classList.toggle("ed-on", on()); const b = document.getElementById("btn-ed"); if (b) { b.classList.toggle("on", on()); b.setAttribute("aria-pressed", on() ? "true" : "false"); b.setAttribute("aria-label", on() ? "Modifica attiva: tocca per bloccare" : "Schermata bloccata: tocca per modificare"); } }
  function imposta(v) {
    try { localStorage.setItem(K, v ? "1" : "0"); } catch (e) { /* ok */ }
    applica();
    if (!v) { document.querySelectorAll("#qui-ov,#wd-ov,#lp-menu").forEach((n) => n.remove()); document.body.classList.remove("home-edit"); }
    if (window.HOME && window.HOME.ridisegna) window.HOME.ridisegna(); else document.dispatchEvent(new CustomEvent("ed-cambiato", { detail: v }));
    if (window.Popup) window.Popup.toast(v ? "Modifica attiva" : "Schermata bloccata");
  }
  function monta() {
    const az = document.querySelector(".top-az"); if (!az || document.getElementById("btn-ed")) return;
    const b = document.createElement("button"); b.id = "btn-ed"; b.className = "icon-btn"; b.type = "button";
    b.innerHTML = '<svg class="ic" viewBox="0 0 24 24"><path d="M4 20h4L19 9a2.1 2.1 0 00-3-3L5 17v3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg><i class="ed-pt"></i>';
    az.insertBefore(b, az.firstChild); applica();
  }
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("#btn-ed"); if (!b) return; e.preventDefault(); imposta(!on()); });
  window.EdModo = { on, imposta };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", monta); else monta();
  applica();
})();
