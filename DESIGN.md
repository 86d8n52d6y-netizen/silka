---
name: Siłka
description: Barwione szkło nad miękkim światłem; jeden kolor na jedną miarę
colors:
  tlo: "#14161d"
  podloga: "#0c0f14"
  tekst: "#ffffff"
  przygaszony: "#cbd0da"
  kafel: "rgb(24 28 38 / .66)"
  kafel-pelny: "#1c212c"
  kafel-wyzej: "rgb(255 255 255 / .12)"
  pole: "rgb(8 10 15 / .6)"
  linia: "rgb(255 255 255 / .14)"
  krawedz: "rgb(255 255 255 / .15)"
  szklo: "rgb(30 34 44 / .72)"
  akcent: "#ffffff"
  na-akcencie: "#12151c"
  serie: "#c6f432"
  objetosc: "#4fe3e3"
  czas: "#ffd60a"
  ciezar: "#ffa04a"
  waga: "#6cc2ff"
  bieg: "#ff8dbd"
  boks: "#bba4ff"
  uwaga: "#ffc061"
  trening-a: "#c9412b"
  trening-a-gleboki: "#8f2116"
  trening-a-jasny: "#ff7d61"
  trening-b: "#2a62cf"
  trening-b-gleboki: "#133a8a"
  trening-b-jasny: "#6faeff"
  trening-awaryjny: "#177a56"
  trening-awaryjny-gleboki: "#0b4633"
  trening-awaryjny-jasny: "#3fd99a"
  swiatlo-bursztyn: "rgb(255 157 92 / .34)"
  swiatlo-koral: "rgb(209 70 46 / .72)"
  swiatlo-blekit: "rgb(42 98 207 / .78)"
  swiatlo-morskie: "rgb(15 156 141 / .6)"
  swiatlo-fiolet: "rgb(122 85 214 / .55)"
typography:
  liczba-w-pierscieniu:
    fontFamily: "ui-rounded, system-ui, sans-serif"
    fontSize: "min(24cqi, 70cqi / długość)"
    fontWeight: 700
    lineHeight: 1
  liczba:
    fontFamily: "ui-rounded, system-ui, sans-serif"
    fontSize: "1.6rem"
    fontWeight: 600
  tytul:
    fontFamily: "system-ui, -apple-system, sans-serif"
    fontSize: "2rem"
    fontWeight: 800
    letterSpacing: "-0.02em"
  tytul-kafla:
    fontFamily: "system-ui, -apple-system, sans-serif"
    fontSize: "1.2rem"
    fontWeight: 700
  tekst:
    fontFamily: "system-ui, -apple-system, sans-serif"
    fontSize: "1rem"
    lineHeight: 1.35
  drobny:
    fontFamily: "system-ui, -apple-system, sans-serif"
    fontSize: "0.85rem"
rounded:
  kafel-startu: "1.9rem"
  kafel: "1.75rem"
  kafel-maly: "1.3rem"
  przycisk: "1.4rem"
  glowny: "2rem"
spacing:
  sm: "0.5rem"
  md: "0.75rem"
  lg: "1.2rem"
components:
  przycisk-glowny:
    backgroundColor: "{colors.serie}"
    textColor: "{colors.na-akcencie}"
    rounded: "{rounded.glowny}"
    height: "4rem"
  przycisk:
    backgroundColor: "{colors.linia}"
    textColor: "{colors.akcent}"
    rounded: "{rounded.przycisk}"
    height: "44px"
  kafel:
    backgroundColor: "{colors.kafel}"
    textColor: "{colors.tekst}"
    rounded: "{rounded.kafel}"
    padding: "1.1rem 1.2rem"
---

# Design System: Siłka

## Overview

**Creative North Star: „Barwione szkło”**

Przydymione szklane kafle nad miękkim, kolorowym światłem. Kafel z liczbą jest lekko zabarwiony kolorem swojej miary, a trening na dziś to jeden duży, nasycony kafel. Wybrane przez użytkownika 2026-12-28 z pięciu makiet; zastępuje „Pierścienie” na czerni z 2026-12-24, ale zostawia ich pierścień serii i zasadę kolorów. Wdrożenie: `src/index.css`, `src/ui.tsx`, `src/Pic.tsx`, `src/Muscles.tsx`.

**Key Characteristics:**

- Zawsze ciemny, jeden zestaw kolorów.
- Kolor to miara: ta sama liczba ma ten sam kolor na każdym ekranie.
- Obsługa jednym kciukiem: menu, „+” i główny przycisk na dole.
- Światło jest rysowane w CSS i stoi w miejscu; żadnych zdjęć.

## Colors

- **Miary**: serie limonkowe, objętość turkusowa, czas żółty, ciężar i 1RM pomarańczowe, waga błękitna, bieg różowy, boks fioletowy.
- **Treningi**: A koralowy, B niebieski, awaryjny zielony. Ten sam kolor ma kafel startu, dzień w kalendarzu, talerze na sztandze i litera w Historii.
- **Akcent** (biały): wybrana zakładka, wybrana opcja, przycisk zapisu. Limonkowe są tylko „Zaczynam serię”, zrobione serie oraz ocena „lepiej” i „utrzymane”. Mniej powtórzeń jest przygaszone, ostrzega dopiero spadek ciężaru.
- **Stany treningu**: rozgrzewka żółta, seria pomarańczowa, przerwa turkusowa.
- **Zabarwiony kafel** (`.tint`): 24% koloru miary na ciemnym szkle, krawędź 38%.
- Gradienty tylko w świetle tła, na kaflach startu i na kaflu rekordów, dość ciemne dla białego tekstu. Kontrast tekstu na gradiencie mierzy się na zrzucie (min. 4,5:1), bo axe go nie ocenia.

## Typography

Systemowa czcionka iPhone'a; liczby w odmianie zaokrąglonej (`ui-rounded`), o stałej szerokości cyfr. Rozmiary w `rem`, żeby działał duży tekst z iOS; tekst w pierścieniu rośnie razem z pierścieniem. Ciężar maleje, gdy jest dłuższy (`102,5`), żeby zawsze był widoczny w całości.

## Layout

Jedna kolumna, marginesy 1rem, kafle co `{spacing.md}`, małe kafle po dwa w rzędzie (przy dużym tekście jeden pod drugim). Na dole pływające menu z czterema zakładkami: Trening, Historia, Waga (razem z redukcją i masą), Plan, a obok „+”. Ustawienia otwiera ikona w prawym górnym rogu, „Wróć” jest w lewym. Ekrany przesuwa się palcem. W trakcie treningu menu i „+” chowają się za okrągłym przyciskiem obok głównego.

Start to pulpit: następny trening, uwagi, liczby tygodnia, mapa mięśni, kalendarz z podsumowaniem miesiąca, objętość treningów, drugi trening i awaryjny, plan.

## Elevation & Depth

Pod wszystkim jest jedna nieruchoma warstwa światła (`#root::before`). Kafle są półprzezroczyste, ale bez rozmycia: tło jest już miękkie, więc wygląda to jak szkło, a przewijanie na iPhonie zostaje lekkie. Prawdziwe rozmycie ma tylko sterowanie (`.glass`: 22px, cienka jasna krawędź, neutralny cień). Panele poprawki i „+” są nieprzezroczyste. Treść gaśnie pod sterowaniem. Przy zwiększonym kontraście i ograniczonej przezroczystości szkło staje się pełnym kolorem.

## Motion

Tylko CSS, jedna krzywa `cubic-bezier(.16, 1, .3, 1)`. Kafle wchodzą po kolei z rozmycia, gdy ekran otwarto tapnięciem; po przesunięciu palcem i w treningu nie, bo ekran już widać. Pigułka płynie do wybranej zakładki, słupki rosną, cyfry się przewijają (gotowa liczba jest w DOM od razu). Przy ograniczonym ruchu nie ma animacji.

## Shapes

Kafle `{rounded.kafel}`, małe kafle `{rounded.kafel-maly}`, przyciski jako pigułki, ikony i piktogramy w kołach. Cele dotyku min. 44px, także listy wyboru (własna strzałka, bo systemowa lista w Safari jest niższa).

## Components

### Pierścień

- Gotowość i seria (`SetRing`): tyle części, ile serii ma ćwiczenie; zrobione limonkowe, bieżąca pomarańczowa. W środku ciężar i powtórzenia.
- Rozgrzewka i przerwa (`Ring`): ubywa razem z czasem, w środku odliczanie i następna seria.

Czas liczony od znacznika zegara, więc nie gubi się po uśpieniu ekranu.

### Sztanga

`Barbell`: talerz to ćwiczenie, każda jego część to seria. Jest w podsumowaniu treningu, obie strony to ten sam trening. Na starcie zastąpił ją pierścień z ćwiczeniami (wybrana makieta 2026-12-28).

### Pierścień startu

`Orbit` na kaflu następnego treningu: piktogramy jego ćwiczeń dookoła, w środku „1 z 2 w tygodniu”, a wypełnienie to zrobione treningi tygodnia.

### Mapa mięśni

`Muscles`: własny rysunek przodu i tyłu. Im jaśniejszy mięsień, tym bliżej celu serii w tygodniu; tapnięcie pokazuje nazwę i liczbę. Pod „Wszystkie mięśnie” te same liczby jako paski.

### Pełny ekran serii

Od „Zaczynam serię” widać tylko ćwiczenie, ciężar, powtórzenia, czas serii i „Seria zrobiona”. „Pokaż wszystko” wraca do pełnego widoku tej serii.

### Panel „+”

`Add`: waga, bieg albo boks na dziś z każdego ekranu; te same pola i sprawdzenia co na Starcie i w Wadze.

### Wróć

Przycisk w lewym górnym rogu cofa po kolei odwiedzone ekrany. Nie ma go, gdy nie ma dokąd wrócić, i na ekranie treningu.

### Kalendarz

Osobny kafel `.month` na ekranie Trening, pod mapą mięśni: cały miesiąc od poniedziałku, strzałki zmieniają miesiąc, dziś ma jasną obwódkę. Zrobiony dzień jest cały w kolorze treningu, biegu albo boksu, z literą lub ikoną; drugi wpis tego dnia to kółko pod spodem, a zaplanowany to sama obwódka. Pod kalendarzem rozwija się podsumowanie wybranego miesiąca obok poprzedniego. Tapnięcie dnia otwiera pod spodem jego treningi i dopisywanie biegu lub boksu. Forma kalendarza na prośbę użytkownika (2026-12-24).

### Kafle serii i poprawka

Każdy kafel jest przyciskiem: zrobiona seria do poprawienia, bieżąca i przyszła do zaplanowania. Panel z kg, powtórzeniami i RIR otwiera się nad głównym przyciskiem i zapisuje od razu. „Inny wynik” otwiera bieżącą serię, a „Popraw” w przerwie ostatnią zapisaną.

### Główny przycisk

Jeden element w trzech stanach: **Zaczynam serię** (limonkowy) → **Seria zrobiona** (pomarańczowy) → **Pomiń przerwę** (turkusowe wypełnienie ubywa z czasem).

### Piktogramy

`Pic`: postać z jednej kreski, osobna dla ćwiczeń z planu, a dla pozostałych według głównego mięśnia. Zawsze obok nazwy, nigdy zamiast niej.

### Liczby, ocena i słupki

- **Liczby** (`Figures`): wartość w kolorze miary nad opisem.
- **Ocena** (`Trend`): strzałka albo znak równości i słowo lub procent.
- **Wykres** (`Chart`): słupek to jeden trening albo tydzień, oś z liczbami, tapnięcie wybiera najbliższy.

## Do's and Don'ts

### Do:

- **Do** używać koloru miary zgodnie z tabelą; nowa miara to nowy kolor.
- **Do** sprawdzać zrzutami zwykły i duży tekst oraz szerokość 360 px.
- **Do** pokazywać cel serii jako największy element; w przerwie jego miejsce zajmuje timer.

### Don't:

- **Don't** dodawać trybu jasnego ani drugiego motywu bez prośby użytkownika.
- **Don't** pokazywać wyniku samym kolorem: zawsze jest przy nim liczba, słowo albo ikona.
- **Don't** używać zdjęć ani cudzych znaków: aplikacja działa bez internetu, a repo jest publiczne.
