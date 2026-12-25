# Audit kalkulačky, 23. 12. 2026

Prošel jsem `index.html` a `prechod-autor-hpp/index.html` ve stavu commitu `a3ba07f`: výpočty, soulad se zákony pro rok 2027, logiku, texty, přístupnost, mobil a nasazení. Zjištění označená „změřeno“ jsem ověřil spuštěním stránky v prohlížeči.

**Závěr:** Samotné sazby a vzorce byly v pořádku. Hlavní verdikt byl ale pro část lidí chybný, rok 2027 nebyl na veřejném webu vůbec a chyběly v něm letošní změny zákona.

**Stav k 25. 12. 2026:** Všechny chyby v kódu jsou opravené i na původních stránkách. Ty teď počítají stejným jádrem jako stránky v `/2027/`. Z bodu 3 zbývá přepnout výchozí větev repozitáře na `main`, to jde jen v nastavení GitHubu. Popis níže zachycuje stav před opravou.

Co se na původních stránkách změnilo v ovládání:

- Výdajový paušál (80, 60 nebo 40 %) si člověk vybere a verdikt platí pro něj. Ostatní paušály zůstaly pod ním pro srovnání.
- Sdílecí kód nahradil odkaz, který přenese celé zadání. Starší odkazy s `?castka=` fungují dál, staré kódy typu `R-1200000` ne.
- Výchozí příjem je 60 000 Kč měsíčně místo 10 000 Kč.
- Nové slevy se nabídnou po přepnutí na rok 2027.

## Kritické

### 1. Verdikt vybírá z variant, které si člověk nemůže zvolit
Vítěz se hledá napříč profily 60 % a 40 % (`index.html`, `computeAll`). Výdajový paušál ale určuje druh činnosti, nejde si ho vybrat.

- Autor s paušálem 40 % a příjmem 1,2 mil. Kč se dočte, že zaplatí **115 944 Kč**. Jeho skutečné minimum je **200 940 Kč**, tedy o 85 tisíc víc (změřeno, rok 2027).
- Při procházení příjmů od 120 tisíc do 2,4 mil. Kč dostane člověk s paušálem 40 % verdikt nižší, než je pro něj dosažitelné, ve **175 případech z 229** (změřeno).
- Na stejném vítězi stojí i oddíl „Ekvivalent na HPP“, takže je špatně i ten.

### 2. Verdikt „ušetříte 0 Kč ročně“
Když vyjdou oba profily stejně, porovnává se vítěz se svým dvojníkem. Stává se to v **54 případech z 229** a také **hned po otevření stránky** s výchozími hodnotami (změřeno). Při příjmu 800 tisíc Kč stránka hlásí úsporu 0 Kč, přitom paušální daň tam proti výdajovému paušálu 60 % ušetří 6 427 Kč.

### 3. Rok 2027 není na veřejném webu
GitHub Pages se nasazuje z větve `main`. PR #11 s rokem 2027 se ale sloučil do `claude/html-export-repository-afnvyq`, která je nastavená jako výchozí. Na webu je proto dodnes verze z 25. 8. 2026 a přepínač roku na ní chybí (ověřeno stažením webu).

**Náprava:** sloučit změny do `main` a nastavit `main` jako výchozí větev, jinak se to bude opakovat.

### 4. Skutečné výdaje se neodečítají od čistého příjmu
Při příjmu 1 mil. Kč a výdajích 700 tisíc Kč ukazuje stránka „čistý příjem“ 884 056 Kč. Ve skutečnosti zbude asi 184 tisíc. Ekvivalent na HPP pak doporučí hrubou mzdu 96 900 Kč místo minimální mzdy (změřeno).

## Závažné

### 5. Tvrzení „slevy se proti roku 2026 nemění“ neplatí
Zákon č. 180/2026 Sb. zavádí od 1. 1. 2027:

| Změna | Dopad |
|---|---|
| Sleva na studenta | 4 020 Kč ročně |
| Sleva za umístění dítěte (školkovné) | skutečné výdaje, nejvýš 24 900 Kč na dítě |
| Sleva na evidenci tržeb (§ 35be) | jednorázově do 5 000 Kč |
| EET OFF v I. pásmu | +1 400 Kč měsíčně |

Stránka zmiňuje jen přirážku, a to v poznámce. Do výpočtu nevstupuje nic.

### 6. Špatná záloha v I. pásmu pro rok 2027
V kódu je 9 662 Kč s rozpadem 100 + 6 074 + 3 488. Finanční správa uvádí **9 661 Kč** (100 + 6 073 + 3 488). Rozdíl je jen 12 Kč ročně, ale kdo by si podle stránky nastavil trvalý příkaz, platil by špatnou částku. Chyba je na obou stránkách.

### 7. Přechod na HPP počítá vždy s I. pásmem
- Honorář 100 000 Kč měsíčně patří do II. pásma (16 745 Kč), stránka odečte 9 662 Kč. Čistý příjem autora je tak nadhodnocený o 7 083 Kč měsíčně. Upozornění se zobrazí, čísla se neopraví.
- U honoráře 200 000 Kč (2,4 mil. ročně) už paušální daň využít nejde. Stránka přesto ukáže čistých 190 338 Kč místo asi 152 157 Kč.

### 8. Přehled ztracených slev nadhodnocuje
Oddíl B vypisuje nominální hodnotu slev bez ohledu na to, jestli je z čeho odečítat. Při příjmu 400 tisíc Kč hlásí ztrátu 54 540 Kč, skutečná ztráta je u paušálu 60 % 0 Kč, protože daň vynuluje už sleva na poplatníka. U příjmu 140 tisíc a dvou dětí hlásí 37 524 Kč, i když na bonus není nárok.

### 9. Na telefonu stránka přetéká
Při šířce 320 až 390 px je obsah široký 488 px (kalkulačka) a 433 px (přechod na HPP), takže se posouvá do strany (změřeno). Příčinou jsou nezalomitelné částky a mřížka `1fr` bez `minmax(0, 1fr)`.

### 10. Chybí začínající OSVČ
V prvních třech letech je minimální základ sociálního pojištění 25 % průměrné mzdy místo 35 %. Pro rok 2027 to dělá až 18 105 Kč ročně ve prospěch výdajového paušálu a může to otočit výsledek.

## Střední

11. **Vstupy se neověřují.** Úroky −1 000 000 Kč zvýší daň o 150 000 Kč a v přehledu se objeví „−-150 000 Kč“. Hodnota 1,5 dítěte se počítá jako dvě děti.
12. **Limit úroků je vždy 150 000 Kč.** U bydlení pořízeného do konce roku 2020 platí 300 000 Kč.
13. **Nápověda k penzijku mlčí o hranici 1 700 Kč měsíčně.** Odečíst lze jen část vkladu nad ní. Kdo zadá celý vklad, dostane vyšší odpočet, než na jaký má nárok.
14. **Orientační body u nízkého honoráře nedávají smysl.** Vypisují „o -4 345 Kč víc“ a nabízejí hrubou mzdu 11 700 Kč. Tlačítko pak bez vysvětlení nastaví minimální mzdu.
15. **Chybí profil 80 %** (řemesla a zemědělství). Stránka to přiznává v předpokladech.
16. **Sdílecí kód přenáší jen částku.** Rok, děti ani odpočty v něm nejsou. Částka nad rozsah se tiše ořízne (R-9999999 se načte jako 2,4 mil.) a stránka přesto ohlásí „Částka načtena“. Text o „odkazu na artefakt“ na veřejném webu nedává smysl.
17. **Nízký kontrast.** Modrý text má na bílé 3,3 : 1 a na modrém podkladu 2,7 : 1, zelený 2,6 až 2,9 : 1. Norma WCAG AA žádá 4,5 : 1.
18. **U přepínačů na hlavní stránce není vidět zaostření z klávesnice.** Obrys se kreslí na průhledný prvek.
19. **Čtečka při každém posunu posuvníku předčítá celé výsledky**, protože `aria-live` je na celém sloupci.

## Drobné

20. Pojistné zaměstnance se zaokrouhluje matematicky. Podle zákona č. 589/1992 Sb. (§ 7 odst. 3) se zaokrouhluje nahoru. Rozdíl je do pár korun.
21. `Math.ceil` bez ošetření plovoucí čárky občas přidá korunu navíc (241 393 místo 241 392 Kč).
22. Parametry roku i výpočty jsou v obou souborech zvlášť. Chyba č. 6 je proto na dvou místech.
23. K výpočtům neexistují testy.
24. Pro rok 2027 stránka odkazuje na Investujeme.cz a PočítáMzdy.cz, i když existují úřední prameny (Finanční správa, ČSSZ, MPSV, Sbírka zákonů).

## Co je v pořádku

- Průměrná mzda 51 663 Kč, minimální mzda 24 900 Kč, hranice sazby 23 %, strop sociálního pojištění, minimální zálohy OSVČ i hranice daňového bonusu souhlasí s úředními údaji.
- Zálohy II. a III. pásma (16 745 a 27 139 Kč) platí i pro rok 2027.
- Limity pásem podle výdajového paušálu jsou správně.
- Nové jádro jsem porovnal se starým na 888 kombinacích příjmu, paušálu a slev. Daň, sociální i zdravotní pojištění se nikde neliší o víc než 1 Kč.

## Nové stránky

- `2027/`: srovnání paušální daně, výdajového paušálu (80, 60 nebo 40 %) a skutečných výdajů, dopad slev, meziroční rozdíl proti roku 2026, hranice příjmu, na kterých se výhodnost láme, a ekvivalent na HPP.
- `2027/prechod-autor-hpp/`: honorář proti HPP, pásmo podle výše honoráře, tři orientační mzdy a příspěvek na stáří.
- `2027/dane2027.js`: společné výpočetní jádro. Testy se spustí příkazem `node --test`.

**Co ani nové stránky nepočítají:** vedlejší činnost, souběh se zaměstnáním, slevy na invaliditu a ZTP/P, DPH, dovolenou a nemocenskou na HPP. Pásmo paušální daně se určuje podle příjmu za předchozí rok, stránky předpokládají, že je stejný jako letos.

## Prameny

- [Finanční správa: Paušální daň 2027, nové zálohy a EET OFF](https://financnisprava.gov.cz/cs/financni-sprava/media-a-verejnost/tiskove-zpravy-gfr/tiskove-zpravy-2026/pausalni-dan-2027-nove-zalohy-a-moznost-eet-off)
- [ČSSZ: Přehled údajů pro sociální zabezpečení v roce 2027](https://www.cssz.gov.cz/-/prehled-nejdulezitejsich-udaju-pro-socialni-zabezpeceni-v-roce-2027)
- [MPSV: Minimální mzda v roce 2027](https://mpsv.gov.cz/minimalni-mzda-v-roce-2027-vzroste-na-24-900-korun)
- [Nařízení vlády č. 177/2026 Sb.](https://www.zakonyprolidi.cz/cs/2026-177)
- [Zákon č. 180/2026 Sb.](https://www.zakonyprolidi.cz/cs/2026-180)
- [Zákon č. 589/1992 Sb.](https://www.zakonyprolidi.cz/cs/1992-589) a [zákon č. 592/1992 Sb.](https://www.zakonyprolidi.cz/cs/1992-592)
- Limity pásem podle výdajového paušálu: [Fakturoid](https://www.fakturoid.cz/almanach/dane/pausalni-dan) (neúřední zdroj)
