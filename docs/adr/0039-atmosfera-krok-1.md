# ADR-039: Atmosféra a čitelnost (grafika, krok 1)

- **Stav:** přijato
- **Proč:** Autor chce výrazně posunout grafiku. Krok 1 jsou rychlé efekty bez překreslování sprajtů; kroky 2 (svět kódem) a 3 (hotové obrázky) přijdou podle dohody.
- **Rozhodnutí:**
  - **Kamera:** přiblížení 2,5 místo 2 (`WORLD_ZOOM`), za jízdy oddálí až na 1,7. Hospoda má vlastní `PUB_ZOOM` = 2, ať je celá místnost vidět.
  - **Denní doba:** závoj přes svět mění barvu podle hodin (`skyGrade` v `systems/atmosphere.ts`): ráno růžový, přes den čistý, od 15:30 zlatá hodina, západ do červena, soumrak fialový, noc modrá. Herní tma pro reflektory a skupiny (`darkness`) se nemění.
  - **Déšť:** asi 40 % herních dnů přijde jedna přeháňka (70–160 s, s náběhem a doběhem, první den ne v prvních pěti minutách). Kapky přes obrazovku pod HUDem, šedší obraz, hláška „Začalo pršet. Morávka se aspoň umyje.“ Na jízdu nemá vliv. Počasí je stejné ve všech oblastech.
  - **Vinětace** kamery (jen WebGL, na Canvasu nic).
  - **Auta:** výfukový obláček při rozjezdu, prach za koly na trávě, hlíně a v lese. Jen auta na obrazovce, každý třetí snímek.
  - **Stíny:** budovy a stromy mají širší, měkčí stín doprava dolů (dvě vrstvy).
  - **HUD:** průhlednější panely, řádek s ovládáním jen 30 s po startu a 8 s po nastoupení nebo vystoupení.
- **Důsledky:** Playtest `scripts/playtest/grafika.cjs` fotí poledne, zlatou hodinu, západ, noc, ráno, déšť a jízdu. `GameScene.rainOverride` vynutí déšť (ladění a playtesty).
