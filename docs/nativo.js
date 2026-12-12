/* v302 — Ponte con le funzioni native dell'APK (guscio Capacitor). Nel browser e nella PWA non fa nulla.
   Nell'APK la WebView non sa scaricare file creati dall'app (blob:) né aprire certi selettori: qui
   1) ogni «scarica» (link con download) salva il file nella memoria temporanea del telefono e apre il foglio «Condividi/Salva»
      di Android (Salva in File, Drive, WhatsApp…);
   2) i plugin nativi (selettore file, file, condividi) si chiamano con NativoApk.plugin(nome). */
(function () {
  const C = window.Capacitor, nativo = !!(C && C.isNativePlatform && C.isNativePlatform());
  const plugin = (n) => { try { if (!C) return null; if (C.isPluginAvailable && !C.isPluginAvailable(n)) return null; return (C.registerPlugin ? C.registerPlugin(n) : (C.Plugins || {})[n]) || null; } catch (e) { return null; } };
  const b64 = (u8) => { let s = ""; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return btoa(s); };
  async function salva(href, nome) {
    const Fs = plugin("Filesystem"), Sh = plugin("Share"); if (!Fs || !Sh) throw new Error("mancano i pezzi nativi (reinstalla l'ultimo APK)");
    const blob = await (await fetch(href)).blob(), path = "scarichi/" + (nome || "file").replace(/[^\w.\- àèéìòù]/gi, "_"), PEZZO = 3 * 1024 * 1024; let uri = "";
    for (let o = 0, primo = true; o < blob.size || primo; o += PEZZO, primo = false) {
      const d = b64(new Uint8Array(await blob.slice(o, o + PEZZO).arrayBuffer()));
      if (primo) { const r = await Fs.writeFile({ path, data: d, directory: "CACHE", recursive: true }); uri = r.uri; } else await Fs.appendFile({ path, data: d, directory: "CACHE" });
    }
    await Sh.share({ title: nome, dialogTitle: "Salva o condividi «" + nome + "»", url: uri });
  }
  window.NativoApk = { nativo, plugin, salva, disponibile: (n) => !!plugin(n) };
  if (!nativo) return;
  const orig = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.hasAttribute("download") && /^(blob:|data:)/.test(this.href)) {
      const href = this.href, nome = this.getAttribute("download") || "file";
      salva(href, nome).catch((e) => { const m = String((e && e.message) || e); if (!/cancel|dismiss/i.test(m)) alert("Non riesco a salvare «" + nome + "»: " + m); });
      return;
    }
    return orig.apply(this, arguments);
  };
})();
