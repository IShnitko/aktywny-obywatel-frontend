# =============================================================================
# Frontend: build Vite -> nginx (WNF-13: docker compose up).
# Faza 6: non-root (pełny /etc/nginx/nginx.conf ze ścieżkami w /tmp + USER nginx),
# listen 8080, HEALTHCHECK na /healthz.
# =============================================================================
FROM node:21-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
# Flaga deweloperska (tryb bez SMTP): link aktywacyjny pokazywany w UI po rejestracji
ARG VITE_DEV_SHOW_VERIFY_LINK=0
ENV VITE_DEV_SHOW_VERIFY_LINK=$VITE_DEV_SHOW_VERIFY_LINK
COPY . .
RUN npx vite build

FROM nginx:1.27-alpine
# Faza 6: pełny główny config (pid/temp w /tmp) -> nginx może działać bez roota
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf
COPY nginx-default.conf /etc/nginx/conf.d/default.conf

# Faza 6: aplikacja NIE działa jako root (użytkownik nginx z oficjalnego obrazu)
USER nginx

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
