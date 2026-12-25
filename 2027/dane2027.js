/* Výpočetní jádro všech stránek (roky 2026 i 2027). Bez závislosti na DOM: v prohlížeči se načte jako
   globální objekt Dane, v Node přes require() (viz tests/dane2027.test.js).

   Prameny pro rok 2027 (ověřeno 23. 12. 2026):
   - průměrná mzda 51 663 Kč: nařízení vlády č. 177/2026 Sb. (48 900 × 1,0565)
   - minimální mzda 24 900 Kč: sdělení MPSV č. 171/2026 Sb.
   - paušální zálohy: tisková zpráva Finanční správy „Paušální daň 2027"
   - nové slevy (student, školkovné, evidence tržeb) a EET OFF: zákon č. 180/2026 Sb.
   - minima OSVČ a strop sociálního pojištění: přehled ČSSZ pro rok 2027 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Dane = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  /* zaokrouhlení nahoru odolné proti chybě plovoucí čárky (např. 100 × 0,071 = 7,1000000000000005) */
  const up = x => Math.ceil(x - 1e-6);

  const SAZBY = {
    danNizka: 0.15, danVysoka: 0.23,
    osvcSoc: 0.292, osvcSocPodil: 0.55,
    osvcZdr: 0.135, osvcZdrPodil: 0.5,
    zamSoc: 0.071, zamZdr: 0.045,
    firmaSoc: 0.248, zdrCelkem: 0.135
  };

  const ROKY = {
    2026: { prumernaMzda: 48967, minMzda: 22400, noveSlevy: false,
            pausal: { 1: { dan: 100, soc: 5756, zdr: 3306 }, 2: { dan: 4963, soc: 8191, zdr: 3591 }, 3: { dan: 9320, soc: 12527, zdr: 5292 } } },
    2027: { prumernaMzda: 51663, minMzda: 24900, noveSlevy: true,
            pausal: { 1: { dan: 100, soc: 6073, zdr: 3488 }, 2: { dan: 4963, soc: 8191, zdr: 3591 }, 3: { dan: 9320, soc: 12527, zdr: 5292 } } }
  };

  function parametry(rok) {
    const r = ROKY[rok];
    if (!r) throw new Error("Neznámý rok: " + rok);
    const pm = r.prumernaMzda;
    const socMinMes = up(pm * 0.35), socMinMesZacatek = up(pm * 0.25), zdrMinMes = pm / 2;
    return {
      rok, prumernaMzda: pm, minMzda: r.minMzda, noveSlevy: r.noveSlevy, pausal: r.pausal,
      hranice23: 36 * pm,                       // roční základ daně, nad kterým je sazba 23 %
      socMax: 48 * pm,                          // maximální vyměřovací základ sociálního pojištění
      socMinRok: 12 * socMinMes, socMinZaloha: up(socMinMes * SAZBY.osvcSoc),
      socMinRokZacatek: 12 * socMinMesZacatek, socMinZalohaZacatek: up(socMinMesZacatek * SAZBY.osvcSoc),
      zdrMinRok: 12 * zdrMinMes, zdrMinZaloha: up(zdrMinMes * SAZBY.osvcZdr),
      slevaPoplatnik: 30840, slevaManzel: 24840,
      slevaStudent: r.noveSlevy ? 4020 : 0,
      skolkovneNaDite: r.noveSlevy ? r.minMzda : 0,
      slevaEet: r.noveSlevy ? 5000 : 0,
      deti: [15204, 22320, 27840],
      bonusMinPrijem: 6 * r.minMzda,
      urokyMax: 150000, urokyMaxStare: 300000, penzeMax: 48000,
      eetOffPrirazka: r.noveSlevy ? 1400 : 0, eetOffMaxPrijem: 1000000,
      pausalMaxPrijem: 2000000, vydajePrijemMax: 2000000,
      benefitPenzeMax: 50000
    };
  }

  /* situace poplatníka; chybějící údaje znamenají nulu / ne */
  function situace(s) {
    s = s || {};
    const cislo = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 0; };
    const deti = Math.min(12, Math.floor(cislo(s.deti)));
    return {
      deti,
      skolkaDeti: Math.min(deti, Math.floor(cislo(s.skolkaDeti))),
      skolkovne: cislo(s.skolkovne),
      manzel: !!s.manzel, student: !!s.student, eet: !!s.eet, zacatek: !!s.zacatek,
      uroky: cislo(s.uroky), stareUroky: !!s.stareUroky, penze: cislo(s.penze)
    };
  }

  function zvyhodneniDeti(P, n) {
    let x = 0;
    for (let i = 0; i < n; i++) x += P.deti[Math.min(i, 2)];
    return x;
  }

  function odpocty(P, s) {
    return Math.min(s.uroky, s.stareUroky ? P.urokyMaxStare : P.urokyMax) + Math.min(s.penze, P.penzeMax);
  }

  /* daň ze základu zaokrouhleného na stokoruny dolů, sama se zaokrouhluje na koruny nahoru */
  function danZeZakladu(P, zaklad) {
    const z = Math.floor(Math.max(0, zaklad) / 100) * 100;
    return up(Math.min(z, P.hranice23) * SAZBY.danNizka + Math.max(0, z - P.hranice23) * SAZBY.danVysoka);
  }

  /* § 35be: nejvýš 5 000 Kč a nejvýš kladný rozdíl 15 % dílčího základu § 7 a slevy na poplatníka */
  function slevaEet(P, dilciZaklad) {
    return Math.min(P.slevaEet, Math.max(0, Math.floor(dilciZaklad * 0.15 - P.slevaPoplatnik)));
  }

  /* roční daň po slevách; záporná hodnota = daňový bonus na děti */
  function danPoSlevach(P, zaklad, s, prijemProBonus, eet) {
    const slevy = P.slevaPoplatnik + (s.manzel ? P.slevaManzel : 0) + (s.student ? P.slevaStudent : 0)
      + Math.min(s.skolkovne, s.skolkaDeti * P.skolkovneNaDite) + (eet || 0);
    const dan = Math.max(0, danZeZakladu(P, zaklad) - slevy) - zvyhodneniDeti(P, s.deti);
    return dan < 0 && prijemProBonus < P.bonusMinPrijem ? 0 : dan;
  }

  /* OSVČ v běžném režimu, hlavní činnost po celý rok */
  function osvc(P, prijem, vydaje, vstup) {
    const s = situace(vstup);
    const zisk = Math.max(0, prijem - vydaje);
    const dan = danPoSlevach(P, zisk - odpocty(P, s), s, prijem, s.eet ? slevaEet(P, zisk) : 0);
    const socZaklad = Math.min(P.socMax, Math.max(up(zisk * SAZBY.osvcSocPodil), s.zacatek ? P.socMinRokZacatek : P.socMinRok));
    const soc = up(socZaklad * SAZBY.osvcSoc);
    const zdr = up(Math.max(zisk * SAZBY.osvcZdrPodil, P.zdrMinRok) * SAZBY.osvcZdr);
    return { zisk, dan, soc, zdr, celkem: dan + soc + zdr };
  }

  /* Kolik která sleva v běžném režimu skutečně ušetří. Uplatňují se po řadě (odpočty, slevy,
     děti) a každá dostane jen to, co po předchozích zbylo, takže součet = celková úspora. */
  function rozpadSlev(P, prijem, vydaje, vstup) {
    const s = situace(vstup);
    const zisk = Math.max(0, prijem - vydaje);
    const poPoplatnikovi = zaklad => Math.max(0, danZeZakladu(P, zaklad) - P.slevaPoplatnik);
    const uroky = Math.min(s.uroky, s.stareUroky ? P.urokyMaxStare : P.urokyMax);
    const out = [];
    let zbyva = poPoplatnikovi(zisk);
    const pridej = (klic, zadano, castka) => { if (zadano) out.push({ klic, castka }); zbyva -= castka; };
    pridej("uroky", s.uroky > 0, zbyva - poPoplatnikovi(zisk - uroky));
    pridej("penze", s.penze > 0, zbyva - poPoplatnikovi(zisk - odpocty(P, s)));
    pridej("manzel", s.manzel, s.manzel ? Math.min(zbyva, P.slevaManzel) : 0);
    pridej("student", s.student, s.student ? Math.min(zbyva, P.slevaStudent) : 0);
    pridej("eet", s.eet, s.eet ? Math.min(zbyva, slevaEet(P, zisk)) : 0);
    pridej("skolka", s.skolkaDeti > 0 && s.skolkovne > 0, Math.min(zbyva, s.skolkovne, s.skolkaDeti * P.skolkovneNaDite));
    pridej("deti", s.deti > 0, zbyva - osvc(P, prijem, vydaje, s).dan);
    return out;
  }

  /* paušální výdaje se počítají nejvýš z příjmů 2 mil. Kč */
  function pausalniVydaje(P, prijem, sazba) {
    return Math.min(prijem, P.vydajePrijemMax) * sazba;
  }

  /* nejnižší dostupné pásmo; předpoklad: jediný druh příjmů, stejný příjem loni i letos */
  function pasmo(P, prijem, sazba) {
    if (prijem > P.pausalMaxPrijem) return null;
    if (sazba >= 0.8 || prijem <= 1000000 || (sazba >= 0.6 && prijem <= 1500000)) return 1;
    if (sazba >= 0.6 || prijem <= 1500000) return 2;
    return 3;
  }

  function pausalniDan(P, prijem, sazba, eetOff) {
    const c = pasmo(P, prijem, sazba);
    if (!c) return null;
    const prirazka = eetOff && c === 1 && prijem <= P.eetOffMaxPrijem ? P.eetOffPrirazka : 0;
    const { dan, soc, zdr } = P.pausal[c];
    const mesicne = dan + soc + zdr + prirazka;
    return { pasmo: c, mesicne, prirazka, dan: 12 * (dan + prirazka), soc: 12 * soc, zdr: 12 * zdr, celkem: 12 * mesicne };
  }

  /* zaměstnanec se stejnou hrubou mzdou po celý rok, po ročním zúčtování;
     sociální pojistné se od dosažení ročního stropu do konce roku neplatí */
  function zamestnanec(P, hrubaMesic, vstup) {
    const s = situace(vstup);
    const hruba = 12 * hrubaMesic;
    let soc = 0, firmaSoc = 0, zbyva = P.socMax;
    for (let m = 0; m < 12; m++) {
      const z = Math.min(hrubaMesic, zbyva);
      zbyva -= z;
      soc += up(z * SAZBY.zamSoc);
      firmaSoc += up(z * SAZBY.firmaSoc);
    }
    const zdrCelkem = 12 * up(hrubaMesic * SAZBY.zdrCelkem);
    const zdr = 12 * up(hrubaMesic * SAZBY.zamZdr);
    const dan = danPoSlevach(P, hruba - odpocty(P, s), s, hruba, 0);
    return {
      hruba, soc, zdr, dan, cista: hruba - soc - zdr - dan,
      firmaSoc, firmaZdr: zdrCelkem - zdr, naklad: hruba + firmaSoc + zdrCelkem - zdr,
      nadStropem: hruba > P.socMax
    };
  }

  /* nejnižší hrubá měsíční mzda v násobcích `krok`, pro kterou fn(mzda) >= cil */
  function hledejHrubou(fn, cil, krok) {
    let lo = 0, hi = Math.ceil(5000000 / krok);
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (fn(mid * krok) >= cil) hi = mid; else lo = mid + 1;
    }
    return lo * krok;
  }

  return { SAZBY, parametry, situace, zvyhodneniDeti, danZeZakladu, slevaEet, osvc, rozpadSlev, pausalniVydaje, pasmo, pausalniDan, zamestnanec, hledejHrubou };
});
