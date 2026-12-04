# Mapa Morávky

Morávka je postavená podle mapy.cz (ADR-046): silnice, řeka Morávka a Vlaský potok jsou odečtené
ze screenshotu centra obce, místa pro mise jsou doplněná podle autora. Přehrada pod vesnicí je přidaná
zkráceně. Mapa je v `src/world/realMoravka.ts` (120 × 110 dlaždic), Raškovice jsou generované údolí
(`src/world/moravka.ts`, 120 × 90).

![Náhled mapy](img/mapa-moravka.jpg)

## Místa

| Místo | Co tam je |
|---|---|
| Hospoda eRko | Západně od křižovatky; dveře dole. Vlevo parkoviště s traktorem a vlečkou (ADR-029). Zastávka s Renatou. |
| Autoúpravy Dan | Garáž Vysokého Dennyho hned pod eRkem. |
| Foop obchod | U úřadu (lékárničky). Na Morávce není kostel. |
| Obecní úřad | U zastávky Morávka-střed; tady se nakládá lešení (mise Lešení). |
| Vesta | Obchod pod pultem pod úřadem (a cíl mise s jeřábem). |
| Dům u Petra | Ulice u úřadu. |
| Hasičská zbrojnice | Severně od křižovatky, u silnice k mostu. |
| Zdravotní středisko | Naproti Hasičům, kousek od zastávky. |
| Škola, Školka, hřiště s oválem | U silnice na jih; Omladina se drží u hřiště. |
| Sběrný dvůr | Kontejnery u řeky nahoře; přes den tam stojí Omyx. |
| Stará pila | Za Vlaským potokem na západě; ateliér Dennyho sochaře. |
| Les u Vlaského potoka | Mýtina u silnice na jihozápad, hrob pro misi Pohřeb v lese. |
| Chata (safe house) | Pravý břeh u hráze. |
| Hospůdka u Hráze | U hráze, pro budoucí mise. |
| Přehrada a hráz | Dole, silnice po koruně hráze spojuje oba břehy. |
| Výjezd na Raškovice | Silnice na sever od eRka, levý horní roh. |

## Silnice a voda

Silnice a potoky jsou osy (lomené čáry), mřížka dlaždic se z nich promítne. Body jsou v pixelech
screenshotu mapy.cz (funkce `p()` je převede na dlaždice). Hlavní smyčka pro provoz: od Raškovic na
křižovatku, na jih kolem školy, po hrázi, pravým břehem nahoru, přes horní spojku a most zpátky.
Silnice po levém břehu (cyklotrasa 6113) je normální silnice. Řeka Morávka teče od hráze na sever,
Vlaský potok na západě podél silnice na jihozápad.
