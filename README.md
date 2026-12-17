# Galaktyczne kółko i krzyżyk

Gra w kółko i krzyżyk w przeglądarce: **gracz (X) kontra komputer (O)**, w kosmicznym, neonowym wydaniu.
Wynik każdej zakończonej partii zapisywany jest w bazie PostgreSQL, a panel obok planszy pokazuje 5 ostatnich gier.

Cała aplikacja (baza, backend, frontend) uruchamia się jedną komendą w Dockerze.

## Spis treści

- [Funkcje](#funkcje)
- [Technologie](#technologie)
- [Wymagania](#wymagania)
- [Uruchomienie](#uruchomienie)
- [Adresy](#adresy)
- [Podgląd bazy danych](#podgląd-bazy-danych)
- [Zasady gry i komputer](#zasady-gry-i-komputer)
- [API](#api)
- [Architektura](#architektura)
- [Struktura projektu](#struktura-projektu)
- [Konfiguracja (.env)](#konfiguracja-env)
- [Przydatne komendy Dockera](#przydatne-komendy-dockera)
- [Praca lokalna bez Dockera (opcjonalnie)](#praca-lokalna-bez-dockera-opcjonalnie)
- [Rozwiązywanie problemów](#rozwiązywanie-problemów)

## Funkcje

- Plansza 3×3, gracz zawsze zaczyna i gra **X**, komputer gra **O**.
- Plansza jest zablokowana, dopóki gracz nie poda nazwy i nie kliknie **„Graj”**.
- Komputer odpowiada po ok. 400 ms: wygrywa, gdy może, blokuje wygraną gracza, w pozostałych przypadkach wybiera losowe wolne pole.
- Licznik czasu partii (od kliknięcia „Graj” do końca gry).
- Po zakończeniu partii: podświetlenie zwycięskiej linii, zapis wyniku (`WIN` / `LOSE` / `DRAW`) w bazie i odświeżenie historii.
- Historia 5 ostatnich gier (nazwa, wynik, czas, data) pobierana z bazy.
- Błąd połączenia z API pokazuje komunikat, ale nie blokuje gry.
- Ciemny, galaktyczny motyw z neonowymi kolorami; układ responsywny (na wąskich ekranach panel przechodzi pod planszę).

## Technologie

| Warstwa      | Technologia                                                              |
|--------------|---------------------------------------------------------------------------|
| Frontend     | React 18, Vite, Tailwind CSS 4, `fetch`                                   |
| Backend      | Python 3.12, FastAPI, Uvicorn, SQLAlchemy 2 (ORM), psycopg 3, Pydantic 2  |
| Baza danych  | PostgreSQL 16 (`postgres:16-alpine`)                                      |
| Uruchomienie | Docker Compose (serwisy `db`, `backend`, `frontend`)                      |

## Wymagania

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (lub Docker Engine) z **Docker Compose v2** — komenda `docker compose`.
- Wolne porty: **5173** (frontend), **8000** (backend), **5432** (PostgreSQL).

Nie trzeba instalować lokalnie Pythona, Node.js ani PostgreSQL — wszystko działa w kontenerach.

## Uruchomienie

```bash
cp .env.example .env
docker compose up --build
```

Pierwsze uruchomienie pobiera obrazy i instaluje zależności, więc może potrwać kilka minut.
Aplikacja jest gotowa, gdy w logach pojawi się `Application startup complete.` (backend) oraz `VITE ... ready` (frontend).

Zatrzymanie: `Ctrl+C`, a potem opcjonalnie `docker compose down` (dane w bazie zostają).

## Adresy

| Co                     | Adres                                  |
|------------------------|----------------------------------------|
| Gra (frontend)         | http://localhost:5173                  |
| Dokumentacja API (Swagger) | http://localhost:8000/docs         |
| Healthcheck API        | http://localhost:8000/api/health       |

## Podgląd bazy danych

```bash
docker compose exec db psql -U ttt -d tictactoe -c "SELECT * FROM games ORDER BY played_at DESC;"
```

Tabela `games`:

| Kolumna            | Typ                        | Opis                                               |
|--------------------|----------------------------|----------------------------------------------------|
| `id`               | `SERIAL PRIMARY KEY`       |                                                    |
| `username`         | `VARCHAR(50) NOT NULL`     | nazwa gracza                                       |
| `result`           | `VARCHAR(4) NOT NULL`      | `WIN` / `LOSE` / `DRAW` (z perspektywy gracza), `CHECK` w bazie |
| `duration_seconds` | `INTEGER NOT NULL`         | czas partii w sekundach, `CHECK (>= 0)`            |
| `played_at`        | `TIMESTAMPTZ NOT NULL DEFAULT now()` | data i godzina zakończenia partii       |

Tabela tworzy się automatycznie przy starcie backendu.

## Zasady gry i komputer

1. Wpisz nazwę gracza — przycisk „Graj” jest nieaktywny, dopóki nazwa jest pusta.
2. Kliknij „Graj”: plansza się czyści i odblokowuje, rusza licznik czasu, pole nazwy blokuje się na czas partii.
3. Klikasz wolne pole (X), komputer odpowiada (O). Gdy komputer „myśli”, plansza jest zablokowana.
4. Partia kończy się wygraną, przegraną albo remisem — wynik trafia do bazy i do historii.
5. Przycisk zmienia się na „Zagraj ponownie”; nazwę można zmienić.

Strategia komputera (`frontend/src/game/ai.js`), w tej kolejności:

1. jeśli może wygrać jednym ruchem — wygrywa,
2. jeśli gracz może wygrać w następnym ruchu — blokuje,
3. w przeciwnym razie wybiera losowe wolne pole.

## API

Bazowy adres: `http://localhost:8000`. Pełna, interaktywna dokumentacja: http://localhost:8000/docs.

| Metoda | Ścieżka                 | Opis                                                               |
|--------|-------------------------|--------------------------------------------------------------------|
| GET    | `/api/health`           | stan API: `{"status": "ok"}`                                       |
| POST   | `/api/games`            | zapis wyniku partii → `201` + zapisany rekord                      |
| GET    | `/api/games?limit=10`   | ostatnie gry, od najnowszej (`limit` 1–100, domyślnie 10)          |

Walidacja `POST /api/games` (błędne dane → `422`):

- `username` — po obcięciu spacji 1–50 znaków,
- `result` — tylko `WIN`, `LOSE` lub `DRAW`,
- `duration_seconds` — liczba całkowita ≥ 0.

Przykłady:

```bash
# zapis gry
curl -X POST http://localhost:8000/api/games \
  -H "Content-Type: application/json" \
  -d '{"username": "Ala", "result": "WIN", "duration_seconds": 42}'

# 5 ostatnich gier (tyle pobiera frontend)
curl "http://localhost:8000/api/games?limit=5"
```

## Architektura

```
przeglądarka ──► frontend (Vite, :5173)        serwuje aplikację React
przeglądarka ──► backend  (FastAPI, :8000) ──► db (PostgreSQL, :5432)
```

Zapytania `fetch` wykonuje przeglądarka, dlatego frontend łączy się z API przez `http://localhost:8000`,
a backend z bazą przez nazwę serwisu `db` w sieci Dockera.

**Backend** jest podzielony na warstwy; dostęp do bazy wyłącznie przez ORM SQLAlchemy:

```
endpoint (main.py) → GameService → GameRepository → model Game (ORM) → PostgreSQL
```

| Warstwa    | Plik                                   | Odpowiedzialność                                         |
|------------|----------------------------------------|----------------------------------------------------------|
| Model      | `app/models.py`                        | mapowanie ORM tabeli `games` i ograniczenia `CHECK`      |
| Schematy   | `app/schemas.py`                       | walidacja wejścia (`GameCreate`) i format odpowiedzi (`GameOut`) |
| Repository | `app/repositories/game_repository.py`  | operacje na bazie: zapis, lista ostatnich gier           |
| Service    | `app/services/game_service.py`         | logika: tworzenie gry, limit listy                       |
| Endpointy  | `app/main.py`                          | cienkie handlery HTTP, CORS, tworzenie tabeli przy starcie |

**Frontend**: logika gry (`game/logic.js`, `game/ai.js`) to czyste funkcje bez zależności od Reacta;
stan rozgrywki trzyma `App.jsx`, a komunikację z API — `api.js`.

## Struktura projektu

```
.
├── docker-compose.yml        # serwisy db, backend, frontend
├── .env.example              # domyślna konfiguracja (skopiuj do .env)
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   └── app/
│       ├── main.py           # FastAPI: endpointy, CORS, create_all przy starcie
│       ├── database.py       # engine, sesja, Base, get_db
│       ├── models.py         # model ORM Game
│       ├── schemas.py        # GameCreate, GameOut
│       ├── repositories/game_repository.py
│       └── services/game_service.py
└── frontend/
    ├── Dockerfile
    ├── package.json
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx           # stan gry, układ: plansza + panel
        ├── index.css         # Tailwind + motyw galaktyczny
        ├── api.js            # getGames(), saveGame()
        ├── game/
        │   ├── logic.js      # WIN_LINES, checkWinner(), isDraw()
        │   └── ai.js         # getComputerMove()
        └── components/
            ├── Board.jsx
            ├── Square.jsx
            ├── PlayerForm.jsx
            └── GameHistory.jsx
```

## Konfiguracja (.env)

Plik `.env` nie trafia do repozytorium (jest w `.gitignore`); w repo jest tylko `.env.example`:

| Zmienna             | Domyślnie                                              | Opis                               |
|---------------------|--------------------------------------------------------|------------------------------------|
| `POSTGRES_USER`     | `ttt`                                                  | użytkownik bazy                    |
| `POSTGRES_PASSWORD` | `ttt`                                                  | hasło bazy                         |
| `POSTGRES_DB`       | `tictactoe`                                            | nazwa bazy                         |
| `DATABASE_URL`      | `postgresql+psycopg://ttt:ttt@db:5432/tictactoe`       | połączenie backendu z bazą         |
| `CORS_ORIGINS`      | `http://localhost:5173`                                | dozwolone źródła (po przecinku)    |
| `VITE_API_URL`      | `http://localhost:8000`                                | adres API używany przez frontend   |

Po zmianie użytkownika, hasła lub nazwy bazy zaktualizuj też `DATABASE_URL`.

## Przydatne komendy Dockera

```bash
docker compose up -d --build          # uruchom w tle
docker compose ps                     # stan serwisów (db powinno mieć status "healthy")
docker compose logs -f backend        # logi backendu na żywo (analogicznie frontend, db)
docker compose stop                   # zatrzymaj, bez usuwania
docker compose down                   # usuń kontenery (dane bazy zostają w wolumenie pgdata)
docker compose down -v                # usuń kontenery i wolumeny — UWAGA: kasuje wszystkie zapisane gry
```

Kod backendu i frontendu jest zamontowany w kontenerach — zmiany w plikach przeładowują się automatycznie (hot reload).

Po zmianie zależności (`frontend/package.json` lub `backend/requirements.txt`) przebuduj obraz:

```bash
docker compose up -d --build -V frontend   # -V odświeża wolumen node_modules
docker compose up -d --build backend
```

## Praca lokalna bez Dockera (opcjonalnie)

Przydatne np. do podpowiedzi w edytorze. Baza i tak może działać w Dockerze (`docker compose up -d db`).

Backend (środowisko w `backend/venv/`, ignorowane przez git):

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
DATABASE_URL=postgresql+psycopg://ttt:ttt@localhost:5432/tictactoe uvicorn app.main:app --reload
```

Frontend (wymaga Node.js 20.19+ lub 22.12+):

```bash
cd frontend
npm install
npm run dev
```

## Rozwiązywanie problemów

| Problem | Rozwiązanie |
|---------|-------------|
| `port is already allocated` / `address already in use` | Port 5173, 8000 lub 5432 zajmuje inny program (np. lokalny PostgreSQL). Zatrzymaj go albo zmień lewą stronę mapowania portów w `docker-compose.yml`. |
| `required variable ... is missing a value: brak pliku .env` | Brak pliku `.env` — wykonaj `cp .env.example .env` i uruchom ponownie. |
| W panelu „Nie udało się pobrać historii gier.” | Backend nie działa lub jeszcze startuje — sprawdź `docker compose ps` i `docker compose logs backend`. |
| Frontend: błąd o brakującym pakiecie po zmianie zależności | `docker compose up -d --build -V frontend`. |
| Chcę zacząć z pustą bazą | `docker compose exec db psql -U ttt -d tictactoe -c "TRUNCATE games RESTART IDENTITY;"` (kasuje wszystkie gry). |
