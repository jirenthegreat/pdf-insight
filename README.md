# PDF Insight

> Inteligentna analiza dokumentów PDF z wykorzystaniem AI

![Screenshot](docs/screenshot.png)

## Demo

[Live demo](https://jirenthegreat.github.io/pdf-insight/)

## Opis

PDF Insight to aplikacja webowa, która analizuje dokumenty PDF za pomocą sztucznej inteligencji. Wyciąga tekst z pliku PDF, przesyła go do modelu GPT-4o-mini i zwraca ustrukturyzowane dane: podsumowanie, kluczowe punkty, podmioty, kwoty, daty i słowa kluczowe.

## Architektura

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────┐
│   React SPA     │────▶│  Vercel Function  │────▶│  OpenAI API │
│  (GitHub Pages) │◀────│   (API Proxy)     │◀────│  GPT-4o-mini│
└─────────────────┘     └──────────────────┘     └─────────────┘
       │
       ▼
  pdf.js + Tesseract.js (ekstrakcja tekstu / OCR w przeglądarce)
```

### Decyzje architektoniczne

- **Frontend:** React 18 + TypeScript (strict) + Vite — hostowany na GitHub Pages
- **Backend:** Vercel Serverless Function — proxy dla OpenAI API (klucz API po stronie serwera, nigdy w przeglądarce)
- **AI:** OpenAI GPT-4o-mini z JSON mode — szybki, tani, wystarczająco dokładny do ekstrakcji strukturalnej
- **Walidacja:** Zod — schemat walidowany po stronie klienta przed wyświetleniem
- **PDF:** pdfjs-dist — ekstrakcja tekstu po stronie klienta (zmniejsza obciążenie serwera)
- **OCR:** Tesseract.js — fallback klient-side dla skanów bez warstwy tekstowej (polski + angielski)
- **Chunking:** Długie dokumenty dzielone na fragmenty ~25k znaków na granicach akapitów, analizowane osobno, wyniki scalane z deduplicją
- **Historia:** localStorage — ostatnie 20 analiz zapisanych lokalnie

## Bezpieczeństwo

- Klucz API OpenAI **nigdy** nie trafia do frontendu ani historii git
- Backend proxy z rate limiting (10 req/min)
- CORS ograniczony do domeny demo i localhost
- Treść PDF traktowana jako dane, nie instrukcje (ochrona przed prompt injection)
- Brak `dangerouslySetInnerHTML`
- Walidacja pliku: tylko PDF, maks. 10 MB
- Tekst obcinany po stronie serwera do 35 000 znaków (dodatkowe zabezpieczenie)

## Uruchomienie lokalne

```bash
# 1. Klonowanie
git clone https://github.com/jirenthegreat/pdf-insight.git
cd pdf-insight

# 2. Instalacja
npm install

# 3. Konfiguracja
cp .env.example .env
# Dodaj swój klucz OPENAI_API_KEY w .env

# 4. Frontend (dev server)
npm run dev

# 5. Backend (Vercel dev) — w osobnym terminalu
npx vercel dev
```

### Zmienne środowiskowe

| Zmienna | Opis | Gdzie |
|---------|------|-------|
| `OPENAI_API_KEY` | Klucz API OpenAI | `.env` (backend) |
| `VITE_API_URL` | URL backendu | `.env` (frontend) |

## Skrypty

| Polecenie | Opis |
|-----------|------|
| `npm run dev` | Serwer deweloperski |
| `npm run build` | Build produkcyjny |
| `npm run preview` | Podgląd builda |
| `npm run test` | Testy jednostkowe (Vitest) |
| `npm run lint` | ESLint + sprawdzenie TypeScript |
| `npm run format` | Formatowanie Prettier |

## Stack technologiczny

- React 18 + TypeScript strict
- Vite 6
- pdfjs-dist (ekstrakcja tekstu)
- Tesseract.js (OCR)
- Zod (walidacja schematu)
- Vitest (testy jednostkowe)
- ESLint + Prettier (linting + formatowanie)
- Vercel Serverless Functions (backend)
- GitHub Actions CI/CD (lint → test → build → deploy)

## Znane ograniczenia

- OCR (Tesseract.js) działa w przeglądarce — może być wolny na dużych skanach; limit 20 stron OCR
- Model GPT-4o-mini — szybki i tani, ale nie najdokładniejszy przy złożonych dokumentach
- Rate limit backendu: 10 zapytań na minutę (in-memory, resetuje się przy restarcie)
- Historia analiz w localStorage — prywatna dla przeglądarki, nie synchronizuje się między urządzeniami
- Chunking scalając wyniki z wielu fragmentów może powielić informacje z pogranicza fragmentów
