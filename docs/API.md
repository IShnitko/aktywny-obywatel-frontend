# API Contract – Aktywny Obywatel

Kontrakt zgodny z implementacją backendu (Spring Boot 3.4, Java 21). Źródłem prawdy jest OpenAPI generowane przez springdoc:

- Swagger UI: `https://localhost:8443/swagger-ui` (lub `http://localhost:8080/swagger-ui`)
- Specyfikacja JSON: `/v3/api-docs`

## Base URL
Konfigurowany w `src/config/api.js` (zmienna `VITE_API_URL`).

## Uwierzytelnianie
- JWT (HS256, bezstanowy; sekret z `JWT_SECRET`, min. 32 znaki). Nagłówek: `Authorization: Bearer <token>` – dołączany przez interceptor Axios.
- Publiczne: `/api/auth/**`, `/api/complaints/**`, `/ws/discussions/**`, Swagger.
- `ROLE_USER` / `ROLE_ADMIN`: pozostałe `/api/**`; `/api/admin/**` wymaga `ROLE_ADMIN`.
- `ROLE_INTEGRATION`: `/api/integration/**` (klucz API departamentu).

## Format błędów
`{ "error": "komunikat" }` z kodem HTTP 400/401/403/404/409.

## Auth (`/api/auth`)
| Endpoint | Metoda | Żądanie | Odpowiedź |
|----------|--------|---------|-----------|
| `/register` | POST | `{ email, phoneNumber, password, firstName, lastName }` | 201 `{ userId, verificationToken }` |
| `/login` | POST | `{ email, password }` | 200 `{ token, email, role }`; 401 błędne dane; 403 konto zablokowane |
| `/verify?token=` | POST | – | 200 `{ message }` |
| `/request-password-reset` | POST | `{ email }` | 200 `{ message }` (zawsze, bez ujawniania istnienia konta) |
| `/confirm-password-reset?token=` | POST | `{ newPassword }` | 200 `{ message }`; 400 token nieprawidłowy/wygasły |

Reguły: hasło ≥ 8 znaków, co najmniej jedna litera i cyfra; telefon w formacie E.164 (`^\+[1-9]\d{9,14}$`, separatory spacje/myślniki/nawiasy są usuwane; przechowywany wyłącznie jako HMAC-SHA256 z kluczem serwera `PHONE_HASH_KEY`). Token resetu: ważny 60 min, jednorazowy, w bazie tylko skrót SHA-256; link w e-mailu: `{FRONTEND_URL}/reset-hasla?token=...`.

## Użytkownik (`/api/users`, wymaga JWT)
| Endpoint | Metoda | Żądanie | Odpowiedź |
|----------|--------|---------|-----------|
| `/profile` | GET | – | `{ id, email, firstName, lastName, isVerified, isAdmin }` |
| `/profile` | PUT | `{ firstName, lastName, phoneNumber? }` (zmiana e-mail → 400) | zaktualizowany profil |
| `/password` | PUT | `{ currentPassword, newPassword }` | `{ message }`; 400 przy błędnym haśle |
| `/notifications` | GET | – | `{ channels:{email,push,inApp}, events:{statusChange,authorityReply,weeklyDigest} }` |
| `/notifications` | PUT | jak wyżej | zapisane preferencje |
| `/me` oraz `/account` | DELETE | – | 204; anonimizacja konta (RODO) |

## Zgłoszenia (`/api/complaints`, publiczne)
| Endpoint | Metoda | Opis |
|----------|--------|------|
| `/categories` | GET | `[ { id, label, color, topics[], disclaimer } ]` |
| `/popular-topics?limit=5` | GET | `[ string ]` |
| `/` | POST | Utworzenie zgłoszenia (poniżej) |
| `/{id}` | GET | Szczegóły wraz z `history[]` |
| `/my?userId&page=0&size=20` | GET | Strona zgłoszeń użytkownika |
| `/?page=0&size=20` | GET | Strona wszystkich zgłoszeń |
| `/map?minLat&maxLat&minLng&maxLng` | GET | Zgłoszenia w obszarze mapy |
| `/{id}/views` | POST | Zwiększenie licznika wyświetleń (204) |
| `/{id}/attachments` | POST | `multipart/form-data`, pole `file`; EXIF usuwany; zwraca `FileAttachmentDto` |
| `/{id}/attachments` | GET | Lista `FileAttachmentDto` |
| `/attachments/{attachmentId}/download` | GET | Strumień pliku |
| `/attachments/{attachmentId}` | DELETE | Usunięcie załącznika |

**ComplaintRequestDto**: `{ title?, address, category, description, urgent?, userId }`;
**AddressDto**: `{ displayName, latitude, longitude, osmPlaceId, street?, houseNumber?, city?, postalCode?, country? }`.
**ComplaintResponseDto**: `{ id, title, address, category, description, status, createdAt, updatedAt, userId, assignedDepartment, viewCount, urgent, firstAttachmentId, history[] }`.
**Status**: `NEW`, `ROUTED`, `IN_PROGRESS`, `RESOLVED`, `ARCHIVED`.
**FileAttachmentDto**: `{ id, fileName, minioPath, contentType, fileSize, uploadedAt }`.
**PagedResponseDto**: `{ content[], pageNumber, pageSize, totalElements, totalPages }`.

## Analityka (`/api/analytics`)
`GET /api/analytics` – statystyki globalne; `GET /api/analytics/{category}` – statystyki kategorii.

## Panel administratora (`ROLE_ADMIN`)
| Endpoint | Metoda | Opis |
|----------|--------|------|
| `/api/admin/complaints?page&size&status&search&sortOrder` | GET | Strona zgłoszeń |
| `/api/admin/complaints/{id}` | GET / PUT / DELETE | Szczegóły / edycja (`ComplaintUpdateDto`) / usunięcie |
| `/api/admin/complaints/{id}/status` | PUT | `{ status, comment }` |
| `/api/admin/complaints/export?status&search` | GET | Eksport CSV |
| `/api/admin/users?role=` | GET | `[ { id, email, createdAt, reports, role } ]` |
| `/api/admin/users/{id}` | DELETE | Anonimizacja użytkownika (administratora nie można usunąć) |
| `/api/admin/departments` | GET / POST | Lista / utworzenie departamentu (`DepartmentDto`) |
| `/api/admin/departments/{id}` | PUT / DELETE | Edycja / usunięcie |
| `/api/admin/departments/{id}/api-key` | POST | Generuje klucz API `{ apiKey, warning }` (widoczny raz) |
| `/api/admin/routing` | GET / PUT | Reguły routingu kategoria → departament |
| `/api/admin/routing/departments/{code}/complaints`, `/api/admin/inbox/departments/{name}/complaints` | GET | Skrzynka departamentu |
| `/api/admin/routing/complaints/{id}/status`, `/api/admin/inbox/complaints/{id}/status` | PATCH | Zmiana statusu przez departament |

## Integracje zewnętrzne (`ROLE_INTEGRATION`, klucz API)
- `GET /api/integration/complaints?status=` – zgłoszenia dla departamentu (model pull).
- `PATCH /api/integration/complaints/{id}/status` – `{ status, comment }`.
- Wychodzące: Open311 GeoReport v2, REST push/pull (OAuth2 client credentials lub klucz API), fallback e-mail (SendGrid); adresy walidowane przez `OutboundUrlPolicy` (`INTEGRATION_ALLOWED_HOSTS`).

## WebSocket
`/ws/discussions/{complaintId}` – kanał dyskusji (relay wiadomości tekstowych JSON `{ author, text, at }` do wszystkich uczestników tego samego zgłoszenia; wiadomości nie są zapisywane). Połączenia dopuszczone z origin z `CORS_ALLOWED_ORIGINS`. Klient: `src/services/discussionService.js`, komponent `DiscussionPanel` na stronie szczegółów zgłoszenia.
