# Frontend: build Vite → nginx z proxy do backendu (WNF-13: docker compose up)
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
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
