# ADR-049: Hra jako aplikace na plochu (PWA)

- **Stav:** přijato (zadání autora ze 19. 12. 2026)
- **Proč:** Autor chce mít hru v mobilu jako aplikaci s ikonou na ploše. Prodej přes Google Play nebo App Store zatím ne (poplatky, schvalování, u iPhonu potřeba Macu).
- **Rozhodnutí:**
  - **Webová aplikace (PWA)** místo balíčku do obchodů: instaluje se z odkazu, zdarma, aktualizuje se sama s každým nasazením z `main`.
  - **Ikony** kreslí `scripts/ikony.py` (pixel-art 32×32: noční nebe, Beskydy, bílé GT a žluté M jako titulek hry) do `public/icons/`: 192, 512 (i maskovatelná), apple-touch-icon 180 a favicon. Obsah drží v bezpečné zóně, Android si ikonu ořízne do kruhu.
  - **Offline:** service worker (`src/pwa/sw.js`). Build (`vite.config.ts`, plugin `moravka-sw`) do něj doplní seznam všech souborů hry a verzi podle otisku obsahu. Stránka jde nejdřív ze sítě (ať přijde nová verze), bez signálu z mezipaměti; skripty a obrázky z mezipaměti. Písmo z Google Fonts se uloží taky, když to jde. Při vývoji (`npm run dev`) se service worker neregistruje.
  - **Instalace z menu** (`src/pwa/install.ts`): Android a Chrome pošlou výzvu, v hlavním menu pak přibude „Nainstalovat na plochu“ a otevře systémové okno. iPhone výzvu neumí, v menu je „Přidat na plochu“ s radou „Sdílet → Přidat na plochu“. Nainstalovaná hra tlačítko neukazuje.
  - Uložené hry (localStorage) se nemění; nainstalovaná a webová verze na stejné adrese sdílejí uložení jen na Androidu, iPhone má pro aplikaci na ploše vlastní úložiště.
- **Důsledky:** Playtest `scripts/playtest/apka.cjs` kontroluje manifest, ikony, service worker, spuštění bez signálu a obě tlačítka. Kdyby se později hra dávala do obchodů, jde na tohle navázat (Trusted Web Activity pro Google Play, Capacitor pro iPhone).
