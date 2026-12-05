# ADR-047: Animace úderu a střelby

- **Stav:** přijato
- **Proč:** Po animacích chůze (ADR-043) útok pořád vypadal staticky: pálka trčela z ruky a jen se mihl bílý oblouk, při výstřelu se postava ani necukla.
- **Rozhodnutí:**
  - **Tři nové snímky postavy** (13 celkem): 10 švih (přední ruka vpřed, nástroj v ruce není), 11 úder pěstí nebo hod (ruka natažená), 12 zpětný ráz (trup o pixel vzad, zbraň cukne k tělu).
  - **Švih nástrojem:** nástroj (`tool-bat`, `tool-axe`, `tool-bottle`, `tool-knife`, `tool-sling`, `tool-karel`) je samostatná textura a za 190 ms (`Quad.out`) se otočí kolem ruky zprava doleva přes celé tělo. Rámeček postavy zůstává 24×16, fyzika beze změny. Bílý oblouk zůstal jako stopa švihu.
  - **Výběr animace** podle textury v ruce (`TOOL_OF`): bez nástroje pěst, pistole a dlouhé zbraně zpětný ráz, ostatní švih. Hod (Omladina, štamgasti) vždy natažená ruka.
  - **Délky:** švih 0,2 s, pěst 0,14 s, zpětný ráz 0,07 s (samopal tak při palbě cuká). Útok má přednost před chůzí.
  - **Nábojnice:** po výstřelu hráče vyletí do strany, chvíli leží a zmizí (brokovnice červená).
  - Animují se hráč, rváči, členové skupin (úder i hod) a policisté (výstřel). Z auta se neanimuje.
  - Kód: `src/entities/attack.ts` (`playAttack`), snímky v `walk.ts` (`ATTACK`, `startAttack`).
- **Důsledky:** Nová postava s nástrojem dostane animaci útoku sama. Nový nástroj k švihu potřebuje kreslení v `tool()` a zařazení do seznamu `tool-*` v `generateHumanSprites`. Playtest `scripts/playtest/postavy.cjs` fotí švih pálkou, výstřel a pěst.
