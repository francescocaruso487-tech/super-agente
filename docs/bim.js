/* 🧊 Modelli BIM sul telefono (v214, scelto da Francesco l'8/12): apre i file IFC che mandano progettisti e imprese.
   Gira tutto sul telefono, niente esce: web-ifc (That Open Company, MPL-2.0) legge il file, three.js (MIT) lo disegna.
   Le librerie (circa 1,2 MB compressi) si scaricano solo la prima volta che apri un modello e poi restano sul telefono.
   Cosa fa: giri e ingrandisci con le dita, tocchi un elemento e vedi cos'è, misuri tra due punti, tagli in altezza e vedi un piano alla volta. */
(() => {
  const LIB = "vendor/bim-0.0.81/";
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const TIPI = { IFCWALL: "Muro", IFCWALLSTANDARDCASE: "Muro", IFCSLAB: "Solaio", IFCROOF: "Copertura", IFCWINDOW: "Finestra", IFCDOOR: "Porta", IFCCOLUMN: "Pilastro", IFCBEAM: "Trave", IFCSTAIR: "Scala", IFCSTAIRFLIGHT: "Rampa di scala", IFCRAILING: "Parapetto", IFCFURNISHINGELEMENT: "Arredo", IFCCOVERING: "Rivestimento", IFCPLATE: "Lastra", IFCMEMBER: "Elemento strutturale", IFCFOOTING: "Fondazione", IFCSPACE: "Locale", IFCBUILDINGELEMENTPROXY: "Elemento", IFCCURTAINWALL: "Facciata continua", IFCFLOWTERMINAL: "Terminale impianto", IFCFLOWSEGMENT: "Tubazione o canale", IFCPILE: "Palo" };
  let L = null, V = null;
  async function libreria() {
    if (L) return L;
    L = await import("./" + LIB + "bim-lib.js");
    return L;
  }
  function stile() {
    if ($("#bim-stile")) return;
    const s = document.createElement("style"); s.id = "bim-stile";
    s.textContent = `.bim-o{position:fixed;inset:0;z-index:9999;background:#eef1f6;display:flex;flex-direction:column}.bim-top{display:flex;gap:6px;align-items:center;padding:8px;background:#fff;box-shadow:0 1px 3px #0002;flex-wrap:wrap}.bim-top b{flex:1;min-width:120px;font-size:.95em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bim-c{flex:1;position:relative;touch-action:none}.bim-c canvas{display:block;width:100%;height:100%}.bim-info{position:absolute;left:8px;right:8px;bottom:8px;background:#fffffff0;border-radius:12px;padding:10px 12px;font-size:.9em;box-shadow:0 1px 4px #0003}.bim-info:empty{display:none}.bim-piani{display:flex;gap:6px;overflow-x:auto;padding:6px 8px;background:#fff;border-top:1px solid #e3e7ef}.bim-piani button{white-space:nowrap}.bim-taglio{display:flex;gap:8px;align-items:center;padding:6px 10px;background:#fff}.bim-taglio input{flex:1}.bim-on{background:#1d4fb8!important;color:#fff!important}.bim-car{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:20px;color:#334}`;
    document.head.appendChild(s);
  }
  function chiudi() {
    if (!V) return;
    try { cancelAnimationFrame(V.raf); V.ro && V.ro.disconnect(); V.renderer && V.renderer.dispose(); V.api && V.mid != null && V.api.CloseModel(V.mid); } catch (e) { /* già chiuso */ }
    V.o.remove(); V = null;
  }
  // apre un modello: dati = Blob, File o ArrayBuffer; nome = nome del file
  async function apri(dati, nome) {
    stile(); chiudi();
    const o = document.createElement("div"); o.className = "bim-o";
    o.innerHTML = `<div class="bim-top"><b>🧊 ${esc(nome || "Modello 3D")}</b><button class="mini" data-bim-mis>📏 Misura</button><button class="mini" data-bim-vista>🏠 Vista</button><button class="mini" data-bim-x aria-label="Chiudi">✖</button></div>
      <div class="bim-c"><div class="bim-car">⏳ Preparo il visore 3D…<br><small>La prima volta scarico le librerie (circa 1 MB), poi restano sul telefono.</small></div><div class="bim-info"></div></div>
      <div class="bim-taglio"><small>📐 Taglio</small><input type="range" min="0" max="1000" value="1000" data-bim-taglio aria-label="Altezza del taglio"><small data-bim-h>tutto</small></div><div class="bim-piani"></div>`;
    document.body.appendChild(o);
    V = { o, mis: false, punti: [], segni: [] };
    const car = $(".bim-car", o), info = $(".bim-info", o);
    try {
      const T = await libreria(), buf = new Uint8Array(dati instanceof ArrayBuffer ? dati : await dati.arrayBuffer());
      if (!V || V.o !== o) return; // chiuso (o aperto un altro modello) mentre caricava
      car.innerHTML = "⏳ Leggo il modello…";
      const api = new T.IfcAPI(); api.SetWasmPath(new URL(LIB, location.href).href, true); await api.Init();
      if (!V || V.o !== o) return;
      const mid = api.OpenModel(buf, { COORDINATE_TO_ORIGIN: true }); V.api = api; V.mid = mid;
      if (mid < 0) throw new Error("il file non è un IFC valido");
      // geometrie unite per colore (veloce sul telefono); per ogni triangolo si ricorda l'elemento, per poterlo toccare
      const gruppi = new Map(), m4 = new T.Matrix4(), p = new T.Vector3(), nn = new T.Vector3();
      let nEl = 0;
      api.StreamAllMeshes(mid, (mesh) => {
        nEl++;
        const n = mesh.geometries.size();
        for (let i = 0; i < n; i++) {
          const pg = mesh.geometries.get(i), geo = api.GetGeometry(mid, pg.geometryExpressID);
          const v = api.GetVertexArray(geo.GetVertexData(), geo.GetVertexDataSize()), ix = api.GetIndexArray(geo.GetIndexData(), geo.GetIndexDataSize());
          m4.fromArray(pg.flatTransformation);
          const c = pg.color, k = [c.x, c.y, c.z, c.w].map((x) => x.toFixed(2)).join(",");
          let g = gruppi.get(k); if (!g) { g = { pos: [], nor: [], idx: [], ids: [], c }; gruppi.set(k, g); }
          const base = g.pos.length / 3;
          for (let j = 0; j < v.length; j += 6) {
            p.set(v[j], v[j + 1], v[j + 2]).applyMatrix4(m4); g.pos.push(p.x, p.y, p.z);
            nn.set(v[j + 3], v[j + 4], v[j + 5]).transformDirection(m4); g.nor.push(nn.x, nn.y, nn.z);
          }
          for (let j = 0; j < ix.length; j++) g.idx.push(base + ix[j]);
          for (let j = 0; j < ix.length / 3; j++) g.ids.push(mesh.expressID);
          geo.delete();
        }
      });
      if (!gruppi.size) throw new Error("nel file non ci sono elementi da disegnare");
      const scena = new T.Scene(); scena.background = new T.Color(0xeef1f6);
      const piano = new T.Plane(new T.Vector3(0, -1, 0), 1e6), modello = new T.Group(), meshes = [];
      for (const g of gruppi.values()) {
        const bg = new T.BufferGeometry();
        bg.setAttribute("position", new T.BufferAttribute(new Float32Array(g.pos), 3));
        bg.setAttribute("normal", new T.BufferAttribute(new Float32Array(g.nor), 3));
        bg.setIndex(new T.BufferAttribute(g.pos.length / 3 > 65535 ? new Uint32Array(g.idx) : new Uint16Array(g.idx), 1));
        const mat = new T.MeshLambertMaterial({ color: new T.Color(g.c.x, g.c.y, g.c.z), transparent: g.c.w < 0.99, opacity: g.c.w, side: T.DoubleSide, clippingPlanes: [piano] });
        const me = new T.Mesh(bg, mat); me.userData.ids = g.ids; modello.add(me); meshes.push(me);
      }
      scena.add(modello);
      scena.add(new T.HemisphereLight(0xffffff, 0x8a8f99, 1.6)); const sole = new T.DirectionalLight(0xffffff, 1.4); sole.position.set(30, 60, 40); scena.add(sole);
      const box = new T.Box3().setFromObject(modello), centro = box.getCenter(new T.Vector3()), dim = box.getSize(new T.Vector3()), raggio = Math.max(dim.x, dim.y, dim.z) || 10;
      const cont = $(".bim-c", o), cam = new T.PerspectiveCamera(50, 1, raggio / 1000, raggio * 50);
      const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.localClippingEnabled = true; renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      cont.insertBefore(renderer.domElement, car); car.remove();
      const ctrl = new T.OrbitControls(cam, renderer.domElement); ctrl.enableDamping = true;
      const vista = () => { cam.position.set(centro.x + raggio * 1.25, centro.y + raggio * 0.9, centro.z + raggio * 1.25); ctrl.target.copy(centro); ctrl.update(); };
      const misura = () => { const w = cont.clientWidth || 400, h = cont.clientHeight || 600; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
      Object.assign(V, { T, scena, cam, renderer, ctrl, meshes, piano, box, vista, nEl });
      vista(); misura(); V.ro = new ResizeObserver(misura); V.ro.observe(cont);
      const giro = () => { V.raf = requestAnimationFrame(giro); ctrl.update(); renderer.render(scena, cam); }; giro();
      // 🏢 piani (IfcBuildingStorey) con la quota; il taglio a +1,20 m mostra la pianta di quel piano
      const piani = [];
      const vp = api.GetLineIDsWithType(mid, T.IFCBUILDINGSTOREY);
      for (let i = 0; i < vp.size(); i++) {
        const l = api.GetLine(mid, vp.get(i)); piani.push({ nome: (l.Name && l.Name.value) || (l.LongName && l.LongName.value) || "Piano", q: +((l.Elevation && l.Elevation.value) || 0) });
      }
      piani.sort((a, b) => a.q - b.q);
      // la quota è nelle unità del progetto (metri o millimetri): si riporta all'altezza del disegno
      const scala = piani.length && Math.max(...piani.map((x) => Math.abs(x.q))) > dim.y * 5 && Math.max(...piani.map((x) => Math.abs(x.q))) > 50 ? 0.001 : 1;
      // il modello è stato spostato vicino all'origine (COORDINATE_TO_ORIGIN): lo stesso spostamento vale per le quote dei piani
      let dy = 0; try { const cm = api.GetCoordinationMatrix(mid); dy = +cm[13] || 0; } catch (e) { dy = 0; }
      const base = dy;
      V.piani = piani.map((x) => ({ nome: x.nome, y: base + x.q * scala }));
      $(".bim-piani", o).innerHTML = V.piani.length ? `<button class="mini bim-on" data-bim-piano="-1">Tutto</button>` + V.piani.map((x, i) => `<button class="mini" data-bim-piano="${i}">🏢 ${esc(x.nome)}</button>`).join("") : `<small class="ass-nota">Il file non indica i piani: usa il taglio.</small>`;
      info.innerHTML = `${nEl} elementi · ${dim.x.toFixed(1)} × ${dim.z.toFixed(1)} m, alto ${dim.y.toFixed(1)} m. Tocca un elemento per sapere cos'è.`;
      V.pronto = true;
    } catch (e) {
      if (!V || V.o !== o) return;
      car.innerHTML = `⚠️ Non riesco ad aprire il modello: ${esc((window.Italiano ? Italiano.traduci(String(e.message || e)) : String(e.message || e)))}<br><small>Servono file IFC (2x3 o 4). Se il file è molto grande, il telefono potrebbe non farcela.</small>`;
      V.errore = (window.Italiano ? Italiano.traduci(String(e.message || e)) : String(e.message || e));
    }
  }
  function taglia(y, testo) {
    if (!V || !V.pronto) return; V.piano.constant = y; const h = $("[data-bim-h]", V.o); if (h) h.textContent = testo;
  }
  function tocco(ev) {
    if (!V || !V.pronto) return;
    const T = V.T, r = V.renderer.domElement.getBoundingClientRect(), pt = new T.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    const ray = new T.Raycaster(); ray.setFromCamera(pt, V.cam);
    const hit = ray.intersectObjects(V.meshes, false).find((x) => x.point.y <= V.piano.constant + 1e-6); const info = $(".bim-info", V.o);
    if (!hit) return;
    if (V.mis) {
      const pallino = new T.Mesh(new T.SphereGeometry(V.box.getSize(new T.Vector3()).length() / 300, 12, 8), new T.MeshBasicMaterial({ color: 0xd92d20 }));
      pallino.position.copy(hit.point); V.scena.add(pallino); V.segni.push(pallino); V.punti.push(hit.point.clone());
      if (V.punti.length === 2) {
        const [a, b] = V.punti, d = a.distanceTo(b), lin = new T.Line(new T.BufferGeometry().setFromPoints([a, b]), new T.LineBasicMaterial({ color: 0xd92d20 }));
        V.scena.add(lin); V.segni.push(lin); V.ultimaMisura = d;
        info.innerHTML = `📏 <b>${d.toFixed(2).replace(".", ",")} m</b> · in pianta ${Math.hypot(a.x - b.x, a.z - b.z).toFixed(2).replace(".", ",")} m · dislivello ${Math.abs(a.y - b.y).toFixed(2).replace(".", ",")} m<br><small>Tocca altri due punti per una nuova misura.</small>`;
        V.punti = [];
      } else {
        if (V.segni.length > 3) V.segni.splice(0, V.segni.length - 1).forEach((s) => V.scena.remove(s));
        info.innerHTML = "📏 Primo punto preso: tocca il secondo.";
      }
      return;
    }
    const id = hit.object.userData.ids[hit.faceIndex];
    try {
      const l = V.api.GetLine(V.mid, id), tipo = V.api.GetNameFromTypeCode(V.api.GetLineType(V.mid, id)) || "";
      const nome = (l.Name && l.Name.value) || "", tag = (l.Tag && l.Tag.value) || "";
      V.ultimoTocco = { id, tipo };
      info.innerHTML = `<b>${esc(TIPI[tipo.toUpperCase()] || tipo.replace(/^Ifc/i, ""))}</b>${nome ? " · " + esc(nome) : ""}${tag ? ` <small>(${esc(tag)})</small>` : ""}<br><small>Quota del punto toccato: ${(hit.point.y - V.box.min.y).toFixed(2).replace(".", ",")} m dal punto più basso</small>`;
    } catch (e) { info.textContent = "Elemento senza dati."; }
  }
  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest && e.target.closest(s);
    if (b("[data-bim-x]")) { chiudi(); return; }
    if (b("[data-bim-vista]") && V && V.pronto) { V.vista(); return; }
    const m = b("[data-bim-mis]"); if (m && V) { V.mis = !V.mis; V.punti = []; m.classList.toggle("bim-on", V.mis); $(".bim-info", V.o).textContent = V.mis ? "📏 Tocca due punti del modello." : "Tocca un elemento per sapere cos'è."; return; }
    const pi = b("[data-bim-piano]"); if (pi && V && V.pronto) {
      V.o.querySelectorAll("[data-bim-piano]").forEach((x) => x.classList.toggle("bim-on", x === pi));
      const i = +pi.dataset.bimPiano, x = V.piani[i];
      if (i < 0 || !x) { taglia(1e6, "tutto"); $("[data-bim-taglio]", V.o).value = 1000; }
      else { const y = x.y + 1.2; taglia(y, x.nome); $("[data-bim-taglio]", V.o).value = Math.round(((y - V.box.min.y) / (V.box.max.y - V.box.min.y || 1)) * 1000); }
      return;
    }
    const doc = b("[data-bim-doc]"); if (doc && window.SA_DOC) { window.SA_DOC(doc.dataset.bimDoc).then((d) => d && apri(d.blob, d.nome)); return; }
    const fi = b("[data-bim-file]"); if (fi) { const i = document.createElement("input"); i.type = "file"; i.accept = ".ifc"; i.onchange = () => { if (i.files[0]) apri(i.files[0], i.files[0].name); }; i.click(); }
  });
  document.addEventListener("input", (e) => {
    const r = e.target.closest && e.target.closest("[data-bim-taglio]"); if (!r || !V || !V.pronto) return;
    const v = +r.value; if (v >= 1000) return taglia(1e6, "tutto");
    const y = V.box.min.y + (V.box.max.y - V.box.min.y) * v / 1000; taglia(y, (y - V.box.min.y).toFixed(1).replace(".", ",") + " m");
    V.o.querySelectorAll("[data-bim-piano]").forEach((x) => x.classList.remove("bim-on"));
  });
  // un tocco breve (non un trascinamento) sceglie l'elemento o il punto da misurare
  let giu = null;
  document.addEventListener("pointerdown", (e) => { if (V && e.target === (V.renderer || {}).domElement) giu = { x: e.clientX, y: e.clientY, t: Date.now() }; });
  document.addEventListener("pointerup", (e) => { if (giu && V && e.target === V.renderer.domElement && Math.hypot(e.clientX - giu.x, e.clientY - giu.y) < 8 && Date.now() - giu.t < 500) tocco(e); giu = null; });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && V) chiudi(); });
  window.BIM = { apri, chiudi, stato: () => V && { pronto: !!V.pronto, errore: V.errore || "", piani: (V.piani || []).map((x) => x.nome), elementi: V.nEl || 0, misura: V.ultimaMisura, tocco: V.ultimoTocco, taglio: V.piano && V.piano.constant }, _tocco: tocco };
})();
