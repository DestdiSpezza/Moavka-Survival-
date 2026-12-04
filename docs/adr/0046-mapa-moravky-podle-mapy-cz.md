# ADR-046: Mapa Morávky podle mapy.cz

- **Stav:** přijato (2026-12-04), nahrazuje rozložení z commitu „Mapa Morávky podle skutečné vesnice“
- **Kontext:** Autor chtěl, aby mapa Morávky odpovídala skutečné vesnici v Beskydech. Z cloudu nejde načíst OpenStreetMap ani mapy.cz, takže podkladem je autorův screenshot mapy.cz centra obce. Náhled prošel pěti koly připomínek (v1–v5), autor ho schválil.
- **Rozhodnutí:**
  - Silnice a řeky jsou odečtené ze screenshotu (11,47 px screenshotu = 1 dlaždice): křižovatka u eRka, silnice na sever k Raškovicím (výjezd vlevo nahoře), na jihozápad podél Vlaského potoka, hlavní silnice na jih kolem školy a podél Morávky k hrázi, silnice na pravém břehu. Nahoře se silnice od eRka a z pravého břehu spojují (auta nemizí z mapy). Silnice po levém břehu (cyklotrasa 6113) je normální silnice pro auta.
  - Přehrada na screenshotu není: je přidaná zkráceně pod vesnici. Morávka má proto 120 × 110 dlaždic (Raškovice dál 120 × 90).
  - **Na Morávce není kostel.** Místo něj stojí u úřadu Foop obchod (lékárničky). Tělocvična taky není (stála v cestě).
  - Autoúpravy Dan hned vedle eRka. Nová místa: Hospůdka u Hráze (budoucí mise), sběrný dvůr s kontejnery u řeky (tam stojí Omyx), Dům u Petra u úřadu, mýtina v lese u Vlaského potoka (hrob).
  - Mise bez kostela: *Lešení* se nakládá u obecního úřadu (lešení po opravě střechy, platí starosta), Karel se místo u kostela schová u hřiště, hlášky o kostele a faráři v Morávce přepsané. *Pohřeb v lese* kope hrob na mýtině u Vlaského potoka (`spots.camp`), ne za Chatou.
- **Dopad:** `src/world/realMoravka.ts` (osy, budovy, zóny, provoz, `MORAVKA_H`), `TractorJob`, `KarelJob`, `BurialJob`, texty v `offers.ts`, `dialogs.ts`, `bargain.ts`, `announcer.ts`, kreslení kontejneru a Hospůdky v `src/art/ground.ts`. Divočák hledá přeběh na víc pokusů (hustší vesnice). Náhled `docs/hra/img/mapa-moravka.jpg`.
