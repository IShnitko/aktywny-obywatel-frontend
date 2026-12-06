# Aktywny Obywatel – frontend

Portal mieszkańców (praca dyplomowa, Politechnika Wrocławska): zgłoszenia problemów infrastrukturalnych, mapa, dyskusja na żywo, inicjatywy mieszkańców, gamifikacja, panel administratora i Strefa Urzędnika.

Technologie: React 19, Vite 5, Material UI 7, react-router-dom 7, Leaflet (kafle OpenStreetMap / CartoDB, bez kluczy API), STOMP/SockJS, zod, Vitest, Cypress.

## Uruchomienie

```bash
npm ci
npm run dev        # http://localhost:5173 (proxy /api i /ws do backendu)
```

Pełna instrukcja (backend, Docker, sekrety): `docs/PROJECT_SETUP.md` w repozytorium backendu. Kontrakt API: `docs/API.md`.

## Skrypty

| Polecenie | Opis |
|-----------|------|
| `npm run build` | build produkcyjny do `dist/` |
| `npm run lint` | ESLint |
| `npx vitest run` | testy jednostkowe (jsdom) |
| `npx cypress run` | testy E2E (wymagają działającego backendu) |

## Konfiguracja

Zmienne środowiskowe w `.env` (wzór: `.env.example`). `VITE_API_URL` może pozostać pusty przy lokalnym backendzie – dev-serwer przekazuje `/api` i `/ws`.
