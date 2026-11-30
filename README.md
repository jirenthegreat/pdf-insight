# PDF Insight

> Inteligentna analiza dokumentów PDF z wykorzystaniem AI

![Screenshot](docs/screenshot.png)

## Demo

[Live demo](https://TWOJ-USERNAME.github.io/pdf-insight/)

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
  pdf.js (ekstrakcja tekstu w przeglądarce)
```

- **Frontend:** React 18 + TypeScript (strict) + Vite — hostowany na GitHub Pages
- **Backend:** Vercel Serverless Function — proxy dla OpenAI API (klucz API po stronie serwera)
- **AI:** OpenAI GPT-4o-mini z JSON mode
- **Walidacja:** Zod — schemat walidowany przed wyświetleniem
- **PDF:** pdfjs-dist — ekstrakcja tekstu po stronie klienta

## Bezpieczeństwo

- Klucz API OpenAI **nigdy** nie trafia do frontendu ani historii git
- Backend proxy z rate limiting (10 req/min)
- CORS ograniczony do domeny demo
- Treść PDF traktowana jako dane, nie instrukcje (ochrona przed prompt injection)
- Brak `dangerouslySetInnerHTML`
- Walidacja pliku: tylko PDF, maks. 10 MB

## Uruchomienie lokalne

```bash
# 1. Klonowanie
git clone https://github.com/TWOJ-USERNAME/pdf-insight.git
cd pdf-insight

# 2. Instalacja
npm install

# 3. Konfiguracja
cp .env.example .env.local
# Dodaj swój klucz OPENAI_API_KEY w .env.local

# 4. Frontend (dev server)
npm run dev

# 5. Backend (Vercel dev)
npx vercel dev
```

## Skrypty

| Polecenie | Opis |
|-----------|------|
| `npm run dev` | Serwer deweloperski |
| `npm run build` | Build produkcyjny |
| `npm run preview` | Podgląd builda |
| `npm run test` | Testy jednostkowe (Vitest) |
| `npm run lint` | Sprawdzenie TypeScript |
| `npm run format` | Formatowanie kodu |

## Stack technologiczny

- React 18 + TypeScript strict
- Vite 6
- pdfjs-dist
- Zod
- Vitest
- Vercel Serverless Functions
- GitHub Actions CI/CD

## Znane ograniczenia

- Obsługuje tylko PDF z warstwą tekstową (brak OCR)
- Tekst dłuższy niż 30 000 znaków jest przycinany
- Rate limit: 10 zapytań na minutę
- Model GPT-4o-mini — szybki i tani, ale nie najdokładniejszy
