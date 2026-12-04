# ADR-044: Traktor u eRka na klíčky od Zjebala

- **Stav:** přijato (2026-12-04), upřesňuje ADR-023
- **Kontext:** Lešení čekalo na Zjebala „kvůli klíčkům od traktoru“, ale traktor s vlečkou u eRka šel ukrást kdykoli.
- **Rozhodnutí:** Traktor s vlečkou na parkovišti u eRka nejde nastartovat, dokud hráč nesplní misi *Zjebal domů* („Zamčeno. Klíčky má Zjebal.“). Potom do něj hráč sedá bez krádeže (má klíčky). Ostatní traktory na mapě se kradou jako dřív, takže *Pohřeb v lese* jde udělat i traktorem odjinud nebo dodávkou.
- **Dopad:** `pubTractorLocked` v `src/story/jobs.ts`, kontrola v `GameScene.tryEnterVehicle`.
