# ADR-045: Fyzika aut: kapsle místo kruhu a skutečný smyk

- **Stav:** přijato
- **Proč:** Autor: „fyzika u aut je zvláštní“. Průchod kódem našel čtyři příčiny:
  - Auto bylo v kolizích jen kruh přes střed (Arcade tělo se neotáčí). Čumák a kufr vjížděly do domů, stromů, jiných aut i do pěšáků.
  - Jízdní model po každém natočení přenesl celou rychlost do nového směru. Auto jelo jako po kolejích a ruční brzda nedělala smyk (boční rychlost byla vždy nula).
  - Stojící auto na ruční brzdě mělo skoro nulovou boční přilnavost, takže po ťuknutí do boku klouzalo jako po ledu.
  - Brzdění při stání (nehoda, konec trasy, policie vystupuje) bylo „plyn -1“: stojící auto začalo couvat.
- **Rozhodnutí:**
  - **Kapsle:** auto je pro srážky úsečka podél celé délky s poloměrem půl šířky (`systems/capsule.ts`). Sousední pruhy (16 px) se dál nedotýkají.
  - Srážky aut mezi sebou počítá hra sama v každém kroku fyziky (`worldstep`), ne Phaser. Hráč a policie kapslí a podle pravidel ADR-032 (váha, držení na brzdě). Dvě auta z provozu zůstávají kruhy přes střed a jen dělí překryv podle váhy jako dřív: trasy mají ostré vracáky (třeba u výjezdu na sever), kde se protijedoucí auta míjí těsněji než na délku auta, a s kapslí bylo v soaku 16–27 nehod místo 3–7.
  - Řidiči v provozu a hlídky vidí v pruhu celé auto (střed, čumák i kufr), ne jen jeho střed.
  - Phaser dál drží střed auta v mapě; čumák a kufr vytlačí ze zdí `Vehicle.pushOutOfWalls` a zastaví rychlost do zdi (počítá se jako náraz).
  - Pěšák (hráč) se z kapsle auta vytlačí; auto se od pěšáka nehne (dřív ho šlo strkat).
  - Chodci zůstávají u kruhové kontroly přejetí (ladění ADR-027 se nemění).
  - **Smyk:** auto se nejdřív natočí, pak se setrvačná rychlost rozloží vůči novému směru. Boční složku tlumí přilnavost `grip × 3` (osobák v plné zatáčce zhruba 7° smyku). Ruční brzda nad 40 px/s sníží přilnavost na 12 % (drift), pod 40 px/s auto drží.
  - **Zastavit a stát:** `brakeToStop(rychlost)` brzdí proti směru jízdy a ve stoji drží ručku.
  - Příznak `Vehicle.bumped`: náraz se započítá do poškození, i když v jednom snímku proběhnou dva kroky fyziky.
- **Důsledky:** Auta nezajíždějí do domů ani do sebe, ručka driftuje a nechává smyky, zaparkovaná auta se neposouvají. Testy `capsule.test.ts` a `vehicleModel.test.ts`, playtest `auta.cjs`. Soak (6 min): 3 bouračky, v normě ADR-027.
