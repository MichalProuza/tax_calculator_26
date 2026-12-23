/* Spuštění: node --test
   Očekávané hodnoty pocházejí z úředních zdrojů nebo z ručního výpočtu v komentáři. */
"use strict";
const test = require("node:test");
const eq = require("node:assert/strict").equal;
const D = require("../2027/dane2027.js");
const P = D.parametry(2027), P26 = D.parametry(2026);

test("zákonné parametry 2027 odpovídají ČSSZ, MPSV a Finanční správě", () => {
  eq(Math.ceil(48900 * 1.0565), P.prumernaMzda);
  eq(P.socMinRok, 216996); eq(P.socMinZaloha, 5281);
  eq(P.socMinRokZacatek, 154992); eq(P.socMinZalohaZacatek, 3772);
  eq(P.zdrMinZaloha, 3488);
  eq(P.socMax, 2479824);
  eq(P.hranice23, 1859868);
  eq(P.bonusMinPrijem, 149400);
});

test("parametry 2026", () => {
  eq(P26.socMinZaloha, 5005); eq(P26.zdrMinZaloha, 3306);
  eq(P26.socMax, 2350416); eq(P26.hranice23, 1762812); eq(P26.bonusMinPrijem, 134400);
});

test("paušální zálohy", () => {
  const m = (prijem, sazba, off) => D.pausalniDan(P, prijem, sazba, off).mesicne;
  eq(m(800000, .6), 9661); eq(m(800000, .6, true), 11061);
  eq(m(1200000, .4), 16745); eq(m(1800000, .4), 27139);
  eq(D.pausalniDan(P26, 800000, .6).mesicne, 9162);
  // sociální složka I. pásma = 1,15násobek minimálního základu × 29,2 %
  eq(Math.ceil(Math.ceil(18083 * 1.15) * .292), P.pausal[1].soc);
});

test("pásma na hranicích příjmů", () => {
  const b = (p, s) => D.pasmo(P, p, s);
  eq(b(1000000, .4), 1); eq(b(1000001, .4), 2); eq(b(1500000, .4), 2); eq(b(1500001, .4), 3);
  eq(b(1500000, .6), 1); eq(b(1500001, .6), 2); eq(b(2000000, .6), 2);
  eq(b(2000000, .8), 1); eq(b(2000001, .8), null);
});

test("EET OFF jen v I. pásmu a do 1 mil. Kč", () => {
  eq(D.pausalniDan(P, 1200000, .6, true).prirazka, 0);
  eq(D.pausalniDan(P, 1200000, .4, true).prirazka, 0);
});

test("OSVČ 1 mil. Kč, paušál 40 %", () => {
  // zisk 600 000; daň 90 000 − 30 840 = 59 160; soc. 330 000 × 29,2 % = 96 360;
  // zdr.: 50 % zisku (300 000) je pod minimem 309 978 → 309 978 × 13,5 % = 41 848
  const r = D.osvc(P, 1000000, D.pausalniVydaje(P, 1000000, .4));
  eq(r.dan, 59160); eq(r.soc, 96360); eq(r.zdr, 41848); eq(r.celkem, 197368);
});

test("minimální odvody a začínající OSVČ", () => {
  const r = D.osvc(P, 300000, 180000);
  eq(r.dan, 0); eq(r.soc, 63363); eq(r.zdr, 41848);
  eq(D.osvc(P, 300000, 180000, { zacatek: true }).soc, 45258);
});

test("sazba 23 % a strop paušálních výdajů", () => {
  // příjem 3 mil., paušál 40 % ze 2 mil. = 800 000, zisk 2 200 000
  eq(D.pausalniVydaje(P, 3000000, .4), 800000);
  // 1 859 868 × 15 % + 340 132 × 23 % = 278 980,2 + 78 230,36 = 357 210,56 → 357 211 − 30 840
  eq(D.osvc(P, 3000000, 800000).dan, 326371);
});

test("sleva na evidenci tržeb § 35be", () => {
  eq(D.slevaEet(P, 205600), 0);
  eq(D.slevaEet(P, 220000), 2160);          // 33 000 − 30 840
  eq(D.slevaEet(P, 300000), 5000);
  eq(D.osvc(P, 1000000, 400000, { eet: true }).dan, 54160);
  eq(D.osvc(P26, 1000000, 400000, { eet: true }).dan, 59160);
});

test("nové slevy 2027: student a školkovné se stropem minimální mzdy na dítě", () => {
  eq(D.osvc(P, 1000000, 400000, { student: true }).dan, 55140);
  eq(D.osvc(P, 1000000, 400000, { deti: 1, skolkaDeti: 1, skolkovne: 60000 }).dan, 59160 - 24900 - 15204);
  eq(D.osvc(P, 1000000, 400000, { deti: 1, skolkaDeti: 3, skolkovne: 60000 }).dan, 59160 - 24900 - 15204);
  eq(D.osvc(P26, 1000000, 400000, { student: true, deti: 1, skolkaDeti: 1, skolkovne: 60000 }).dan, 59160 - 15204);
});

test("daňový bonus až od šestinásobku minimální mzdy", () => {
  eq(D.osvc(P, 149399, 0, { deti: 1 }).dan, 0);
  eq(D.osvc(P, 149400, 0, { deti: 1 }).dan, -15204);
});

test("odpočty: stropy, starší hypotéka, záporný a neplatný vstup", () => {
  const dan = s => D.osvc(P, 1000000, 0, s).dan;
  eq(dan({ uroky: 400000 }), dan({ uroky: 150000 }));
  eq(dan({ uroky: 400000, stareUroky: true }), 150000 - 45000 - 30840);
  eq(dan({ penze: 90000 }), dan({ penze: 48000 }));
  eq(dan({ uroky: -1000000, penze: "x", deti: -2 }), dan({}));
  eq(dan({ deti: 1.9 }), dan({ deti: 1 }));
});

test("zaměstnanec 45 000 Kč", () => {
  const z = D.zamestnanec(P, 45000);
  eq(z.soc / 12, 3195); eq(z.zdr / 12, 2025); eq(z.dan / 12, 4180); eq(z.cista / 12, 35600);
  eq(z.naklad / 12, 60210);
});

test("pojistné zaměstnance se zaokrouhluje nahoru", () => {
  const z = D.zamestnanec(P, 24901);            // 1 767,971 → 1 768; 1 120,545 → 1 121
  eq(z.soc / 12, 1768); eq(z.zdr / 12, 1121);
  eq((z.zdr + z.firmaZdr) / 12, 3362);          // 3 361,635
});

test("strop sociálního pojištění platí pro zaměstnance i firmu", () => {
  const z = D.zamestnanec(P, 300000);
  eq(z.nadStropem, true);
  eq(Math.abs(z.soc - 2479824 * .071) < 12, true);
  eq(Math.abs(z.firmaSoc - 2479824 * .248) < 12, true);
});

test("hledání hrubé mzdy vrací nejnižší vyhovující násobek", () => {
  const cista = g => D.zamestnanec(P, g).cista / 12;
  for (const cil of [15000, 35600, 80000, 200000]) {
    const g = D.hledejHrubou(cista, cil, 100);
    eq(cista(g) >= cil && cista(g - 100) < cil, true);
  }
});

test("rozpad slev dává přesně rozdíl proti výpočtu bez slev", () => {
  const vse = { deti: 2, skolkaDeti: 1, skolkovne: 30000, uroky: 100000, penze: 48000, manzel: true, student: true, eet: true };
  for (const s of [vse, { deti: 1 }, { uroky: 200000, stareUroky: true }, { eet: true, student: true }, {}])
    for (let prijem = 50000; prijem <= 4000000; prijem += 37000) {
      const r = D.rozpadSlev(P, prijem, prijem * .4, s);
      const soucet = r.reduce((a, x) => a + x.castka, 0);
      eq(soucet, D.osvc(P, prijem, prijem * .4).dan - D.osvc(P, prijem, prijem * .4, s).dan);
      eq(r.every(x => x.castka >= 0), true);
    }
});
