# ADR-043: Animace postav (grafika, krok 3)

- **Stav:** přijato
- **Proč:** Postavy měly jen tři snímky (stoj, krok levou, krok pravou) a otáčely se skokem. Chůze cukala, sprint vypadal stejně jako chůze a stojící lidi byli jak sochy.
- **Rozhodnutí:**
  - **Deset snímků na postavu** (`HUMAN_FRAMES`, list 240×16, rámeček 24×16 a střed ramen v 8,8 beze změny): 0 stoj, 1–4 chůze (půlkrok a krok levou, půlkrok a krok pravou), 5–7 běh (levá, pravá, přenos), 8–9 rozhlížení. Kreslí je `human()` podle pózy (`POSES` v `src/art/sprites.ts`).
  - **Chůze** v cyklu [1, 2, 1, 0, 3, 4, 3, 0], snímek každých 3,5 px. Zadní noha je tmavší, plný krok má delší nohu a botu.
  - **Běh** nad 95 px/s (sprint hráče 125, utíkající chodci): cyklus [5, 7, 6, 7] po 8 px, delší krok, trup o pixel vpřed, pokrčené ruce.
  - **Stání:** po 1,5–4,5 s se postava na chvilku rozhlédne doleva nebo doprava (hlava o pixel k rameni), pak zas kouká rovně.
  - **Otočky** chodců plynule 15 rad/s (půlobrat za ~0,2 s): `Pedestrian.setRotation` nastaví cíl, `preUpdate` ho dohání. Před prvním snímkem a u mrtvých hned. Hráč s myší dál míří okamžitě, na mobilu se otáčí plynule.
  - **Zásah** chodce: bílé bliknutí 70 ms. **Smrt:** mrtvola dosedne (zmenšení z 1,2 a pootočení, 260 ms).
  - **eRko:** postavy u stolů se taky rozhlížejí, Plotková s tácem kráčí.
  - Logika snímků je v `src/entities/walk.ts` (`walkFrame`, testy ve `walk.test.ts`). Starší listy se třemi snímky (divočák) dostanou náhradní snímky.
- **Důsledky:** Nová postava přes `NPC_LOOKS` dostane všechny animace sama. Playtest `scripts/playtest/postavy.cjs [složka]` udělá arch snímků zvětšený 6× a výřezy hráče v chůzi, sprintu a stoji.
