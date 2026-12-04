# ADR-040: Přemalovaný svět (grafika, krok 2)

- **Stav:** přijato
- **Proč:** Po atmosféře (ADR-039) chce autor víc detailu ve světě. Vše se dál kreslí kódem (`src/art/ground.ts`, `PubScene`), bez obrázků ze souborů.
- **Rozhodnutí:**
  - **Střechy:** sedlové nebo valbové (skoro čtvercové domy), přechod od hřebene k okapu, řady tašek s polodrážkou, nároží, okap se žlabem, mech na starších domech, komín se stínem; náhodně solární panely, střešní okno, satelit.
  - **Průčelí:** vyšší (10 px u domů a hospody), stín pod okapem, sokl, okna s rámy, okenice a truhlíky s kytkami, dveře se schodkem. Hospoda má dvoukřídlé dveře, štít s pivem a lucerny, které v noci svítí.
  - **Hasičská zbrojnice:** červená střecha, sušicí věž s majákem (v noci modře září), červená vrata s bílým rámem.
  - **Stromy:** smrky v patrech zubatých větví, listnáče ze shluku chomáčů se světlem a stínem; měkčí dvouvrstvý stín.
  - **Terén:** velké plochy světlejší a tmavší trávy, místy suchá; v lese tmavá místa a mech (hladký šum `vnoise`).
  - **Noc:** okna vrhají světlo na zem před domem.
  - **eRko uvnitř:** přítmí, teplé lampy nad stoly, kulečníkem a barem (občas bliknou), jukebox mění barvy, prach ve světle a kouř nad stoly. Bez vinětace: postFX na kameře dělá okraje průhledné a prosvítala by hra venku.
  - **Postavy:** zůstávají v rámečku 16 px (fyzika a kolize beze změny), větší jsou díky bližší kameře (ADR-039). Nově mají tmavý obrys ze ztmavené barvy sousedního pixelu (`Painter.outline`), ať se čtou na trávě, asfaltu i v hospodě. Divočák taky.
- **Důsledky:** Playtest `scripts/playtest/galerie.cjs [složka]` fotí budovy a les bez HUDu (porovnání před a po). Nové postavy dostanou obrys samy (kreslí se přes `sheet`).
