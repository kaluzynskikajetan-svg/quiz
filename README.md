# Polska grzeczność językowa — interaktywny quiz

Interaktywny quiz na podstawie materiału „Polska grzeczność językowa”. Każdy gracz
wpisuje swoje imię, odpowiada na 15 pytań o zachowanie w gościach, poznaje swój wynik
i trafia na **wspólną, ogólnodostępną tablicę wyników**.

Aplikacja to statyczna strona (`index.html`, `styles.css`, `app.js`) plus jedna funkcja
serverless (`api/leaderboard.js`), która obsługuje tablicę wyników. Wynika z tego zero
konfiguracji buildu — Vercel wykrywa projekt automatycznie.

## Jak działa tablica wyników

Wyniki zapisywane są w bazie **Redis (Vercel KV / Upstash)** przez REST API. Funkcja
serverless czyta dane dostępowe wyłącznie ze zmiennych środowiskowych wstrzykiwanych
przez Vercel — nie ma ich ani w kodzie po stronie przeglądarki, ani w repozytorium.

Dopóki baza nie jest podłączona, sam quiz działa w pełni (pytania, wynik, wyjaśnienia),
a tablica pokazuje komunikat, że nie jest jeszcze aktywna.

## Podłączenie bazy wyników na Vercel (jednorazowo)

1. Wejdź na [vercel.com](https://vercel.com) i otwórz projekt tego quizu (team **Kancelaria**).
2. Zakładka **Storage** → **Create Database** → wybierz **Upstash for Redis** (lub „KV”).
3. Zatwierdź darmowy plan i **Connect** bazę do tego projektu — Vercel sam doda zmienne
   `KV_REST_API_URL` i `KV_REST_API_TOKEN` (lub `UPSTASH_REDIS_REST_URL` / `..._TOKEN`).
4. Po podłączeniu zrób **Redeploy** projektu (zakładka *Deployments* → ostatni → *Redeploy*).

Od tego momentu wyniki wszystkich graczy trafiają na wspólną tablicę.

## Uruchomienie lokalne (opcjonalnie)

Do lokalnego testu z działającą funkcją użyj Vercel CLI:

```bash
npm i -g vercel
vercel dev
```

Sam frontend (bez tablicy) można otworzyć dowolnym serwerem statycznym, np.:

```bash
npx serve .
```

## Struktura projektu

```
index.html            # ekrany: start / pytania / wynik / tablica
styles.css            # style (font Montserrat, jasny + ciemny motyw)
app.js                # logika quizu, pytania, komunikacja z tablicą
api/leaderboard.js    # funkcja serverless: GET lista, POST zapis wyniku
```
