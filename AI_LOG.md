# AI Log — PDF Insight

## Narzędzia AI wykorzystane w projekcie

- **Claude (Anthropic)** — generowanie architektury, komponentów React, konfiguracji CI/CD, implementacja feature'ów (chunking, historia, OCR)
- **OpenAI GPT-4o-mini** — silnik analizy dokumentów w runtime (backend, nie development)
- **Tesseract.js** — OCR klient-side dla skanów PDF

## Kluczowe prompty

### 1. Scaffold projektu i architektura

```
Zrób mi React SPA z TypeScript strict i Vite. Aplikacja uploaduje PDF,
wyciąga tekst z pdfjs-dist, wysyła do API które zwraca JSON z analizą.
Frontend na GitHub Pages, backend jako Vercel Serverless Function żeby
ukryć klucz API OpenAI. Zod do walidacji odpowiedzi AI. GitHub Actions CI/CD.
```

**Wynik:** Claude wygenerował pełną strukturę projektu z podziałem na frontend/backend. Kluczowa decyzja architektoniczna — ekstrakcja tekstu po stronie klienta (zmniejsza payload do API i obciążenie serwera).

**Poprawka:** AI zainicjalizował projekt z React 19 (`^19.3.1`), ale brief wymaga React 18. Musiałem sam zdowngrade'ować: `npm install react@18 react-dom@18`. Podobnie TypeScript — AI zainstalował v7.0.2, ale `typescript-eslint` go nie obsługuje. Downgrade do 5.9.3.

### 2. System prompt dla GPT-4o-mini

```
Napisz system prompt do analizy dokumentów PDF. JSON musi mieć schemat
z briefu: document, summary, keyPoints, entities, amounts, dates, keywords.
Podsumowanie w języku dokumentu, daty ISO 8601, ochrona przed prompt
injection z treści PDF.
```

**Wynik:** Dobry pierwszy draft, ale po dokładnym porównaniu z briefem brakowało 4 zasad:
- Brak ISO 4217 dla walut (brief wymaga)
- Brak instrukcji `null` / `[]` gdy brakuje danych
- Brak "klucze JSON po angielsku, wartości w języku dokumentu"
- Tylko `summary` miało adnotację o języku dokumentu — a `keyPoints`, `keywords` i `context` też powinny

Wszystko poprawiłem ręcznie, porównując linijka po linijce z briefem.

### 3. Walidacja Zod vs brief "pola można dodawać"

```
Schemat Zod musi walidować JSON z briefu ale brief mówi "pola można
dodawać, nie można ich usuwać". Sprawdź czy Zod nie obcina dodatkowych
pól z odpowiedzi AI.
```

**Wynik:** Faktycznie — domyślnie `z.object()` robi `strip` (usuwa nieznane pola). Musiałem dodać `.passthrough()` do wszystkich 5 schematów Zod, żeby AI mogło zwracać dodatkowe pola bez ich utraty.

### 4. OCR dla skanów PDF bez warstwy tekstowej (F-10)

```
Dodaj OCR fallback gdy PDF nie ma tekstu. Tesseract.js client-side,
renderuj strony na canvas w 2x skali dla lepszej jakości, polski i angielski.
Max 20 stron. Dynamic import żeby nie ładować Tesseract gdy nie potrzeba.
```

**Wynik:** Implementacja prawidłowa — dynamiczny import (code splitting), canvas rendering w skali 2.0, heurystyka `isTextMeaningful()` z progiem 50 znaków. Testowałem na wygenerowanej skanowanej fakturze (obraz bez warstwy tekstowej) — OCR poprawnie odczytał tekst, AI rozpoznała typ "faktura" i wyciągnęła kwoty, daty, podmioty.

### 5. CI/CD pipeline z GitHub Actions

```
Zrób workflow GitHub Actions: lint (eslint + tsc + prettier), testy
(vitest), build i deploy na GitHub Pages. Trzy osobne joby z zależnościami.
```

**Wynik:** Pipeline działał, ale brakowało krytycznej zmiennej — `VITE_API_URL` nie było przekazywane do `npm run build`. Bez tego produkcyjny build używałby fallbacka `/api/analyze` co nie zadziała na GitHub Pages. Dodałem `env: VITE_API_URL: ${{ secrets.VITE_API_URL }}` do kroku build.

## Gdzie AI się pomyliło i jak to naprawiłem

| # | Problem | Co AI zrobiło źle | Moja poprawka |
|---|---------|-------------------|---------------|
| 1 | **React 19 zamiast 18** | AI zainstalował `react@^19.3.1`, brief wymaga React 18 | `npm install react@18 react-dom@18`, sprawdzenie typów `@types/react@18` |
| 2 | **TypeScript 7.0.2** | Za nowa wersja, `typescript-eslint` nie obsługuje TS 7 | Downgrade do `typescript@^5.9.3` |
| 3 | **Niekompletny system prompt** | Brak ISO 4217, brak null/[], brak reguły "klucze EN / wartości w języku dokumentu" | Ręczna edycja po porównaniu z briefem punkt po punkcie |
| 4 | **Zod strip unknown fields** | `z.object()` bez `.passthrough()` — brief mówi "pola można dodawać" | Dodanie `.passthrough()` do wszystkich 5 schematów |
| 5 | **Brak VITE_API_URL w CI** | Workflow nie przekazywał zmiennej env do `npm run build` | Dodanie `env: VITE_API_URL` w kroku build |
| 6 | **Worker path pdfjs-dist** | AI użył `pdf.worker.min.js`, nowa wersja wymaga `.mjs` | Sprawdzenie `node_modules/pdfjs-dist/build/` i poprawienie rozszerzenia |
| 7 | **chunkInfo ignorowany przez serwer** | Frontend wysyłał `chunkInfo` (numer fragmentu) do API, ale serwer go nie odczytywał — AI nie wiedziało że analizuje fragment większego dokumentu | Dodanie destructuringu `chunkInfo` w `api/analyze.ts` i dopisanie "Fragment: 2/3" do wiadomości user |

## Podsumowanie

AI przyspieszyło development, ale **nie zastąpiło weryfikacji** — każdy wygenerowany fragment przeszedł review pod kątem zgodności z briefem. Największe problemy to wersje zależności (AI domyślnie bierze najnowsze) i niekompletne odwzorowanie wymagań z briefu (pomijanie detali jak ISO 4217 czy reguła `.passthrough()`). 26/26 testów przechodzi, linter czysty, build bez błędów.
