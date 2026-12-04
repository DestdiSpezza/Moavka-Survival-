# ADR-036: Upozornění po logu

- **Stav:** přijato
- **Proč:** Autor chce po logu studia klasické filmové upozornění s pointou.
- **Rozhodnutí:** Po logu (ADR-028) tři obrazovky na černé, pak titulní obrazovka:
  1. „Všechny postavy jsou smyšlené.“ (menším: „Kdyby nebyly, autor by už neměl kam chodit na pivo.“)
  2. „Všechny hlasy jsou imitace. Všechna podobnost se skutečnými osobami, živými či zesnulými, je čistě náhodná.“ (menším: „Jestli se v někom poznáte, gratulujeme. Pivo neplatíme.“)
  3. „Takže se neposerte. Bude to sranda. Aspoň pro někoho.“ a v pozadí pixelový fakáč (kreslený kódem, tlumeně).
- Každá obrazovka se sama přepne (3,6 s; 5,2 s; 3,6 s); ťuknutí nebo klávesa přeskočí na další. Celý úvod do menu trvá asi 19 s.
- Dovětky a sarkastičtější titulky prologu a obrazovky hrdiny přibyly 4. 12. 2026 na přání autora.
- **Důsledky:** Playtesty čekají na menu až 40 s; `logo-prolog.cjs` fotí všechny tři obrazovky.
