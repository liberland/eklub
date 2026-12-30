# eKLUB — web

Nový web jazykové školy eKLUB (Hradec Králové), postavený od nuly podle dodaného designu
(`eklub-web.html`). Čisté statické HTML/CSS/JS: žádný WordPress, žádný framework, žádný build
nutný k provozu.

## Struktura

```
index.html                 jediná stránka (one-page)
assets/css/fonts.css       @font-face, fonty jsou self-hostované (žádné Google Fonts)
assets/css/tokens.css      barvy, světlý + tmavý motiv (design tokens)
assets/css/components.css  komponenty ek-* (tlačítka, bubliny, karty, formulář…)
assets/css/page.css        rozložení stránky w-* + mobilní menu
assets/css/motion.css      animace (nájezdy při scrollu, hover efekty)
assets/js/eklub.js         ikony, logo, „ručně kreslené“ obrysy (z designu)
assets/js/main.js          mobilní menu, kontaktní formulář
assets/js/motion.js        animace při scrollu, počítadla, zvýraznění sekce v menu
assets/fonts/              Bricolage Grotesque, DM Sans, DM Mono, Caveat (woff2, SIL OFL)
assets/img/                ilustrace (SVG), favicon
build.py                   sbalí web do jednoho souboru dist/eklub.html
```

## Spuštění

```
python3 -m http.server     # pak http://localhost:8000
```

Na hosting stačí nahrát obsah složky (bez `build.py` a `dist/`). Pro Netlify je přiložen
`netlify.toml`.

Jednosouborová verze (vše vložené, otevře se i offline dvojklikem, dá se poslat e-mailem):

```
python3 build.py           # → dist/eklub.html
```

## Jak program funguje

Jedna statická stránka pro zájemce o kurzy angličtiny. Skripty ji oživují, ale obsah je celý
v HTML a funguje i bez nich.

**Vstup:** `index.html`, kliknutí, scrollování a text ve formuláři
**Výstup:** hotová stránka; po odeslání formuláře otevřený e-mail na `eklub@eklub.cz`

```
STRÁNKA eKLUB
|
+-- V hlavičce: zapnout animace                        [skript v <head>]
|      IF prohlížeč je umí a návštěvník nechce omezit pohyb?
|         yes -> třída ek-motion na <html>; když do 3 s nenaběhne motion.js, zase ji sundat
|         no  -> nic, stránka zůstane v klidu
|
+-- KRESBY                                             [eklub.js: hydrate]
|      vložit filtr pro „ručně kreslené“ obrysy        [addRoughFilter]
|      FOR EACH data-ek-icon -> nakreslit ikonu        [drawIcon, icon]
|      FOR EACH data-ek-logo -> nakreslit logo         [drawLogo]
|
+-- CHOVÁNÍ STRÁNKY                                    [main.js: startPage]
|   |
|   +-- 1. Nakreslit ikony a logo                      [Eklub.hydrate]
|   |
|   +-- 2. Mobilní menu                                [setUpMobileMenu]
|   |      tlačítko otevírá a zavírá; odkaz a klávesa Esc zavírají
|   |
|   +-- 3. Odkazy, které předvolí téma                 [setUpTopicLinks]
|   |
|   +-- 4. Kontaktní formulář                          [setUpContactForm]
|          po odeslání:
|          přečíst pole                                [readForm]
|          složit zprávu a otevřít e-mail              [messageText, mailtoLink]
|          napsat, že zprávu zbývá odeslat             [showSentNote]
|
+-- ANIMACE                                            [motion.js: startMotion]
    |
    +-- 1. Menu podle čtené sekce                      [followSectionsInMenu, currentSection]
    |      běží vždy, i s omezeným pohybem
    |
    +-- 2. IF chybí třída ek-motion?
    |         yes -> konec
    |         no  -> pokračovat
    |
    +-- 3. Schovat, co má najet                        [hideContentToReveal, markForReveal]
    |
    +-- 4. Ukázat to, až se k tomu doscrolluje         [revealOnScroll, reveal]
           IF je to číslo ve statistikách?
              yes -> dopočítat ho                      [runCounter, parseCounter, counterValue]
                     IF je to rozsah (2–4)?
                        yes -> nechat, jak je
                        no  -> počítat, pak ukázat „fakt!“
              no  -> jen najet
```

**Rozhodnutí**

- Formulář jen otevře e-mail návštěvníka, protože web nemá server. Jestli se poštovní program
  opravdu otevřel, stránka nepozná, a proto pod formulářem nabídne i telefon.
- Obsah schovává až třída `ek-motion`, kterou přidává skript. Bez JavaScriptu tak nikdy
  nezůstane neviditelný.
- `0 Kč` se počítá dolů (z 590), ostatní čísla nahoru od nuly.

## Jak program funguje: `build.py`

Sbalí celý web do jednoho souboru, který jde otevřít offline nebo poslat e-mailem.

**Vstup:** `index.html` a soubory v `assets/`
**Výstup:** `dist/eklub.html`

```
SBALIT WEB                                             [main]
|
+-- 1. Načíst index.html
+-- 2. Vyhodit přednačítání souborů                    [remove_preloads]
+-- 3. Vložit styly i s fonty                          [inline_styles]
+-- 4. Vložit skripty                                  [inline_scripts]
+-- 5. Vložit obrázky                                  [inline_images]
+-- 6. IF zbyl odkaz do assets/?                       [check_nothing_left]
|         yes -> skončit chybou
|         no  -> pokračovat
+-- 7. Zapsat dist/eklub.html a vypsat velikost        [write_bundle]
```

**Rozhodnutí**

- Zapomenutý odkaz build zastaví: offline by místo obrázku nebylo nic. Proto se `assets/` nesmí
  objevit ani v komentářích uvnitř skriptů a HTML.

## Testy

```
node --test
python3 -m unittest discover tests
```

Trvají pod sekundu a nepotřebují prohlížeč ani instalaci (stačí Node.js 22 a Python 3). GitHub je
spouští u každého pull requestu.

| Soubor | Co hlídá |
|---|---|
| `tests/main.test.js` | mobilní menu, předvolba tématu, text a adresa e-mailu z formuláře |
| `tests/motion.test.js` | která sekce je v menu označená, pořadí nájezdů, počítadla |
| `tests/eklub.test.js` | ikony a logo; každá ikona použitá v `index.html` existuje |
| `tests/test_build.py` | vložení stylů, fontů, skriptů a obrázků do jednoho souboru |

**Nepokryto:** vzhled stránky, samotné spuštění animací při scrollu a to, jestli se návštěvníkovi
opravdu otevře poštovní program. To je potřeba zkontrolovat v prohlížeči.

## Nasazení

Web běží na **https://eklub.ll.land** přes GitHub Pages. Každý push do `main` ho nasadí
(`.github/workflows/deploy.yml`), nasazený commit je v `/version.txt`. Doména je CNAME na
`liberland.github.io` v DNS zóně `ll.land`.

## Odchylky od designu

Design je převzatý 1:1 (markup, třídy, tokeny, ilustrace, fonty). Změněno bylo jen to, bez čeho
by web nefungoval:

- **Tlačítko „Menu“** na mobilu otevírá navigaci (v designu nedělalo nic).
- **Kontaktní formulář** odesílá: otevře e-mailového klienta návštěvníka s vyplněnou zprávou na
  `eklub@eklub.cz`. Jméno a e-mail jsou povinné. Pro odesílání bez e-mailového klienta stačí
  doplnit backend (např. Netlify Forms nebo Formspree) do atributu `action` formuláře.
- **Mrtvé odkazy** (`href="#"` v patičce, „Termíny táborů“, „Nezávazná cenová nabídka“) vedou
  na příslušné sekce; e-mail a telefony v patičce jsou klikací; mustwatch.eu odkazuje na web.
- Odkazy „Jazykový audit zdarma“, „Ukázková hodina“ a „Nezávazná cenová nabídka“ ve formuláři
  předvolí téma („Pro firmu“ / „Překlad“).
- Doplněny meta značky pro sdílení (Open Graph).

## Animace

Animace z designu (běžící pás, pohupující se nálepka a ilustrace, hover tlačítek a karet) zůstaly.
Navíc, ve stejném „pop“ stylu (`--ease-pop`):

- obsah při scrollu postupně najíždí (karty, kurzy, důvody, klienti, formulář), hero při načtení
  stránky, nálepka „1. hodina zdarma“ doskočí jako poslední;
- chatové bubliny se objevují postupně jako v konverzaci;
- čísla se dopočítají (20, 13), cena první hodiny spadne na 0 Kč a pak se dopíše „fakt!“;
- žlutý zvýrazňovač se „natře“, vlnka Labe pod slovy proteče;
- ilustrace v hero se vznáší, řetěz postaviček se pohupuje;
- v menu se podtržení přesouvá podle sekce, kterou čtete; hlavička dostane při scrollu stín;
- hover: šipky se posunou, ilustrace na kartách se natočí, kurzy a pole formuláře „vyskočí“;
  běžící pás se pod myší zastaví.

Kdo má v systému zapnuté „omezit pohyb“, nebo nemá JavaScript, uvidí statický web přesně podle
designu.

## K doplnění od klienta

- Termíny letních táborů (dnes vedou na kontakt).
- Případně fotografie lektorů místo ilustrací (slot `.ek-photo` je v CSS připravený).
