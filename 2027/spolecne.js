/* Pomocné funkce všech stránek: formátování, čtení formuláře, odkaz s výpočtem. */
"use strict";
const Stranka = (() => {
  const $ = id => document.getElementById(id);
  const nf = new Intl.NumberFormat("cs-CZ", { maximumFractionDigits: 0 });
  const pf = new Intl.NumberFormat("cs-CZ", { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const cele = n => Math.round(n) || 0;                       // || 0 odstraní zápornou nulu
  const fmt = n => (cele(n) < 0 ? "−" : "") + nf.format(Math.abs(cele(n))) + "\u00a0Kč";
  const vic = n => cele(n) === 0 ? "beze změny" : (cele(n) > 0 ? "+" : "") + fmt(n);
  const cislo = id => { const n = parseFloat($(id).value); return Number.isFinite(n) && n > 0 ? n : 0; };
  const volba = jmeno => document.querySelector(`input[name="${jmeno}"]:checked`).value;

  /* Stav se ukládá za # – tahle část adresy se neposílá na server. */
  function doOdkazu(pole) {
    const q = new URLSearchParams();
    pole.volby.forEach(n => q.set(n, volba(n)));
    pole.cisla.forEach(id => { if ($(id).value.trim() !== "") q.set(id, cislo(id)); });
    pole.ano.forEach(id => { if ($(id).checked) q.set(id, 1); });
    return location.href.split("#")[0] + "#" + q;
  }
  function zOdkazu(pole) {
    if (location.hash.length < 2) return;
    const q = new URLSearchParams(location.hash.slice(1));
    pole.volby.forEach(n => document.querySelectorAll(`input[name="${n}"]`).forEach(r => { if (q.get(n) === r.value) r.checked = true; }));
    pole.cisla.forEach(id => { const x = parseFloat(q.get(id)); if (Number.isFinite(x) && x >= 0) $(id).value = Math.min(x, 1e9); });
    pole.ano.forEach(id => { $(id).checked = q.get(id) === "1"; });
  }

  function start(pole, render) {
    const form = $("form");
    form.addEventListener("submit", e => e.preventDefault());
    form.addEventListener("input", render);
    form.addEventListener("change", e => {                    // zápornou a příliš velkou hodnotu po opuštění pole srovná
      const el = e.target;
      if (el.type === "number" && el.value !== "") {
        let x = Math.max(0, parseFloat(el.value) || 0);
        if (el.max) x = Math.min(x, +el.max);
        if (el.step === "1") x = Math.floor(x);
        if (String(x) !== el.value) el.value = x;
      }
      render();
    });
    window.addEventListener("hashchange", () => { zOdkazu(pole); render(); });
    if ($("tisk")) $("tisk").addEventListener("click", () => window.print());
    $("odkaz").addEventListener("click", async () => {
      const url = doOdkazu(pole);
      history.replaceState(null, "", url);
      try { await navigator.clipboard.writeText(url); $("stav").textContent = "Odkaz je ve schránce."; }
      catch { $("stav").textContent = "Odkaz je v adresním řádku, zkopírujte ho odtud."; }
    });
    zOdkazu(pole);
    render();
  }
  return { $, fmt, vic, cislo, volba, start, pct: x => pf.format(x) };
})();
