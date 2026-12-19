# Changelog

Co přibylo, po fázích a dnech. Nejnovější nahoře. Podrobnosti v commitech a v [docs/adr/](docs/adr/README.md).

## 2026-12-19

### Aplikace na plochu (ADR-049)
- Hra jde nainstalovat do mobilu jako aplikace s vlastní pixel-art ikonou.
- Na Androidu je v hlavním menu „Nainstalovat na plochu“, na iPhonu „Přidat na plochu“ s radou, kde ťuknout.
- Po prvním spuštění jede i bez signálu; nové verze se stáhnou samy.

## 2026-12-07

### Komplikované mise a konec Aktu 1 (ADR-048)
- **Najdi Lakatoše** (Hasič Pepa u zbrojnice): stopy po vesnici, Lakatoš zadlužený v Hospůdce u Hráze (zaplatit, ukecat, nebo silou), cestou přiznání s Pepovou kartou (prásknout, krýt, prodat Metějkovi).
- **Obchod do eRka** (Vesta): pomocník mění průběh, zboží v procentech, Prchard u vchodu, Vesta poprvé venku, chybějící pětistovka s Mini Vestou. Pod pultem se pak nakupuje u eRka.
- **Pivo od konkurence** (Prchard): sudy ze sklepa Hospůdky v noci potichu, s Kibim, nebo koupené; sudy v zatáčkách vypadávají; Omyxův heřmánek v sudu.
- **Zavřou eRko** (finále): příprava 3 z 5 úkolů, kontrola v pěti otázkách, kontrolor je Lojzův bratranec. Po výhře končí Akt 1 a začíná **Akt 2: Válka hospod**.
- Interiér **Hospůdky u Hráze**: Lojza, hosté, sklep se sudy, v noci zavřeno.
- Nové postavy: Hasič Pepa, Lakatoš, Lojza od Hráze, inženýr Kuchař.

## 2026-12-05

### Oprava: Zjebal domů na nové mapě, stabilní playtest mise-p2
- Před dveřmi Ajiny roste strom, navigace pak nenašla cestu a limit jízdy spadl na 12 s. Trasa teď cíl na stromě nebo zdi posune na nejbližší průjezdné místo (limit je zase reálný, ~20 s). Test v `route.test.ts`.
- Playtest `mise-p2` projde spolehlivě (8 z 8 běhů): bez náhodného parťáka, opakované nastoupení a vstup do eRka, autopilot pro novou fyziku aut, a sám ohlásí nedokončenou misi.

### Animace úderu a střelby (ADR-047)
- Pálka, sekera, láhev a Karel se při úderu protočí kolem ruky přes celé tělo.
- Pěst a hod mají nataženou ruku, výstřel cukne zpětným rázem.
- Z pistole a samopalu odletují nábojnice, z brokovnice červené patrony.
- Animují se i rváči, skupiny a policajti.

### Srážky celou délkou i pro provoz (ADR-045)
- Auta v provozu se teď srážejí celou délkou i mezi sebou, ne jen kolečkem uprostřed.
- Otření bokem už není nehoda: síla nárazu se bere jen ve směru dotyku.
- Auta v provozu už nekrouží kolem bodu trasy, na který nedotočí.

## 2026-12-04

### Mapa Morávky podle mapy.cz (ADR-046)
- Silnice, řeka Morávka a Vlaský potok podle mapy.cz: křižovatka u eRka, škola s oválem u silnice na jih, silnice podél řeky k hrázi, pravý břeh. Přehrada dole, mapa je vyšší (120 × 110).
- Výjezd na Raškovice je severně od eRka (vlevo nahoře). Nahoře se silnice spojují, auta z mapy nemizí.
- Na Morávce není kostel: na jeho místě je Foop obchod. Zrušená tělocvična.
- Autoúpravy Dan hned u eRka. Nově Hospůdka u Hráze, sběrný dvůr s kontejnery (stojí tam Omyx), Dům u Petra.
- Lešení se nakládá u obecního úřadu, Karel se schovává u hřiště, hrob z mise Pohřeb v lese je v lese u Vlaského potoka. Hlášky o kostele a faráři přepsané.

### Fyzika aut a herní bugy (ADR-045)
- Auta už nezajíždějí čumákem ani kufrem do domů, stromů a do sebe (srážky podle celé délky auta).
- Ruční brzda konečně dělá smyk; bez ručky auto v zatáčce drží stopu, jen trochu podklouzne.
- Zaparkované auto po ťuknutí do boku neklouže jako po ledu a pěšák ho neodstrčí.
- Pěšák nevejde do auta zepředu ani zezadu.
- Auta, která mají stát (nehoda, konec trasy, policie vystupuje), už necouvají.
- Náraz se vždycky započítá do poškození.
- Nový playtest `scripts/playtest/auta.cjs`; zastaralý playtest `partaci` zase prochází (Metějka nabídne parťáka až po kulečníku).

### Animace postav (ADR-043)
- Plynulejší chůze: deset snímků místo tří, plný krok s viditelnou nohou a botou.
- Sprint a útěk mají vlastní běh: delší krok, předklon, pokrčené ruce.
- Kdo stojí, občas se rozhlédne. I štamgasti v eRku, Plotková s tácem kráčí.
- Chodci se otáčejí plynule, ne skokem. Na mobilu i hráč.
- Zásah chodce blikne bíle, mrtvý se dopotácí na zem.

### Logické rozpory (kontrola)
- Zjebal a Ajina mluví o čase podle hodin ve hře (ráno, odpoledne, večer, po desáté).
- Kibiho ženské (Zuzka, Monika, Jarka) mají vlastní barvy, nevypadají jako Plotková, Renata a Ajina.
- Metějka už neposílá festival „ven“, Vesta varuje před Renatou u eRka, banner po vstupu do eRka hlásí, že festival dohořel.
- Mini Vesta je Vestův syn (ADR-041); Vesta sedí pořád v eRku (ADR-042).
- Traktor s vlečkou u eRka je zamčený, dokud neodvezeš Zjebala; pak máš klíčky a nekradeš (ADR-044).
- Omluva štamgastovi po „S nikým se bavit nechci“ má i mužský tvar („{unavenej|unavená}“).
- POSTAVY.md a PRIBEH.md srovnané s hrou: Renata dřív Kobyla, Ajina „Z eRka“, Omyx v eRku jen při festivalu, Metějkův kulečník mezi nevýhodami, stav P2, počty štamgastů a misí, překlep.

### Oprava: E u auta s parťákem
- Když za tebou chodí parťák (třeba Denny sochař, co se přidá sám), E u auta teď nastoupí, místo aby otevřelo parťákovy kecy. S parťákem se mluví, když u něj žádné auto není.
- Playtest `mise-p2` zase projde celý (padal na misi Zjebal domů).

### Přepis dialogů
- Všechny dialogy, nabídky misí, hlášky skupin, kupci, parťáci, rozhlas a vysílačka přepsané hovorověji a kratší, s pointou na konci.
- Každá postava si drží svůj hlas (Omyx křičí, Denny „Hm.“, Natala ostravsky, Zjebal „hehe“, Omladina slang).
- Rozhlas: místo „Hospody U Kapra“ hledá brigádníka eRko.

### Grafika, krok 2: přemalovaný svět (ADR-040)
- Střechy s taškami, valby, komíny, solární panely a satelity; průčelí s okny, okenicemi a truhlíky.
- Hasičárna s věží a majákem, hospoda s lucernami.
- Objemnější smrky a listnáče, pestřejší tráva a les.
- V noci svítí okna na zem, lucerny u eRka a maják hasičů.
- eRko uvnitř: teplé lampy, jukebox, kouř a prach ve světle.
- Postavy a divočáci mají tmavý obrys, líp se čtou.

### Grafika, krok 1: atmosféra (ADR-039)
- Bližší kamera (postavy větší), za jízdy se oddálí víc.
- Barvy podle denní doby: ráno, zlatá hodina, západ, soumrak, noc.
- Občas prší: kapky přes obrazovku, šedší obraz, hláška.
- Výfuky a prach za auty, měkčí stíny budov a stromů, vinětace.
- Vzdušnější HUD, ovládání se po chvíli schová.

### Sarkastičtější intro
- Upozornění po logu s dovětky, nové titulky prologu, obrazovka hrdiny („Kdo dobrovolně jede…“), příspěvek z Instagramu a první hláška Renaty (dřív Slečna Kobyla): „Hele, další oběť!“
- Slečna Kobyla se teď jmenuje Renata, v celé hře (ADR-038). Vtip „SLEČNO!“ zůstal, koňské narážky pryč.

### Awe je kluk
- Awe mluví v mužském rodě (ztratil, měl, nedal) a místo dívčího punku má číro.

## 2026-11-28

### Mise Omladiny (ADR-037)
- Nové postavy: Přčka s BMW, Awe a Mini Vesta s babetou u hřiště, Ta z Chaty aj z Ostravy u Chaty.
- Mise: Nafta pro Přčku a Babeta (Raškovice), Kde je Karel (náhodná skrýš, kód a soupeř za hru), Pohřeb v lese (dodávka nebo traktor, Denny s bagrem).
- Karel jako zbraň (7 / Q): lidi utíkají a křičí.
- Nové kecy o Omladině u všech skupin; playtest `scripts/playtest/mise-omladina.cjs`.

## 2026-11-27

### Upozornění po logu (ADR-036)
- Tři obrazovky po logu: postavy smyšlené, hlasy imitace, „Takže se neposerte.“ s fakáčem v pozadí.

### Nový název: Grand Theft Morávka (ADR-035)
- Titulní obrazovka, záložka prohlížeče, ikona na ploše a dokumentace. Uložené hry zůstávají.

## 2026-11-26

### Skupiny napadají až od −65 (ADR-034)
- Přejetý člen skupiny už neznamená, že tě hned napadnou; útočí až od respektu −65, všude od −85.

### Volant a zpátečka na mobilu (ADR-033)
- Místo šipek půlkruhový volant vlevo dole, otáčí se palcem a vrací se.
- Tlačítko D/R: se zpátečkou PLYN couvá; BRZDA jen brzdí.

### Auto na mobilu tlačítky, odtlačování aut (ADR-032)
- V autě vlevo volant ◀ ▶, vpravo PLYN, BRZDA (i couvání), RUČKA; pěšky zůstává joystick.
- Těžší auto odtlačí lehčí (dodávka, traktor, zásahovka odsunou fízly), osobák stojícího fízla nepřetlačí.

### Analogový joystick na mobilu (ADR-031)
- Pěšky jdeš přesně tam, kam joystick ukazuje, rychlost podle vychýlení.
- V autě joystick ukazuje, kam jet: auto zatočí samo, dozadu couvá.

### Nové rozložení eRka (ADR-030)
- Hospoda podle náčrtu autora: salonek, kuchyň a WC, bar do L s regálem lahví, kulečník dole, dveře vlevo dole.
- Víc stolů a židlí, šipky, paroží, koberec, bedny od piva, hrací automat, sudy za barem.

### Parkoviště u eRka (ADR-029)
- Asfaltové parkoviště vlevo od hospody: srovnaná stání, traktor s vlečkou, volno před dveřmi.

### Logo, titulní malba, prolog (ADR-028)
- Logo Grand Morávka Game Studios při spuštění, malba Morávky na titulní obrazovce, prolog nové hry s titulky.

### Méně přejetých chodců a bouraček (ADR-027)
- Chodci obcházejí silnici, řidiči jsou opatrnější. Soak: přejetí 10–13 → 1–2, bouračky 7–14 → ~5 za 6 herních minut.

### Fáze P3: Štamgasti v praxi (ADR-006, 015, 025, 026)
- Parťáci (jeden štamgast s hráčem, výhoda i nevýhoda), těžší start, Denny sochař a pěsti.
- Mise: kulečník (Metějka), jeřáb z Raškovic (Vesta, červená mikina), schovej Kibiho, flašky pro Omladinu (Plotková).
- Mobil: celá obrazovka se obnovuje, manifest pro „Přidat na plochu“.

### Ovládání na mobilu (ADR-024)
- Joystick, tlačítka ÚTOK / E / SPRINT-BRZDA / ZBRAŇ / pauza, ťukání do menu a rozhovorů, výzva otočit telefon.

## 2026-11-25

### Fáze P2: Mise v eRku (ADR-016 až 023)
- Dřevaři → Hasiči, Biomatky pryč.
- Mise: beskydský čaj a handlování (Omyx), Zjebal domů a Ajina, auto pro Dennyho, lešení traktorem s vlečkou.
- Skill `moravka-dialogy` pro styl textů.

### Fáze P1: Akt 1 – Příjezd (ADR-001 až 015)
- Příběh místo zakázek, hrdina nebo hrdinka, příspěvek o festivalu, autobus a Slečna Kobyla, interiér eRka, dialogy se třemi volbami, Prchard, Plotková a štamgasti, garáž jako rozhovor s Vysokým Dennym.

### Mapa a vesnice
- Mapa Morávky podle skutečné vesnice; Omladina, Omyx, kecy skupin v bublinách, chodci bez zasekávání, hlášky policie.

### Fáze 0–9: základ hry
- Kostra projektu, hráč a mapa, auta a krádeže, zbraně a chodci, policie s pěti hvězdami, skupiny a respekt, zakázky (později nahrazené příběhem), skóre a ekonomika, Raškovice a uložení, zvuk a menu, pixel-art, živá vesnice. Viz [docs/vyvoj/PLAN-ZAKLAD.md](docs/vyvoj/PLAN-ZAKLAD.md).
