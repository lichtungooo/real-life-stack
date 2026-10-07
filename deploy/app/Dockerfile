# Reference-App als Instanz-Artefakt.
#
# EIN Image, viele Instanzen: Endpunkte und Branding kommen zur Laufzeit aus
# config.json (Spec 11), nicht aus dem Build. Einkompiliert wird nur der
# Basispfad — er steckt in jeder Asset-URL und ist Teil des Auslieferungs-
# Layouts, nicht der Instanz-Identitaet.
#
# Dieses Dockerfile bauen nur wir. Instanzen ziehen das fertige Image; ihre
# compose-Dateien kennen keinen Build-Kontext (siehe deploy/app/README.md).

# ---------- Build ----------
FROM node:22-alpine AS build
WORKDIR /src

RUN corepack enable

# Nur die Manifeste zuerst — so bleibt die Dependency-Schicht im Cache,
# solange sich keine Abhaengigkeit aendert.
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY packages/data-interface/package.json packages/data-interface/
COPY packages/toolkit/package.json packages/toolkit/
COPY packages/wot-connector/package.json packages/wot-connector/
COPY packages/local-connector/package.json packages/local-connector/
COPY packages/mock-connector/package.json packages/mock-connector/
COPY packages/supabase-connector/package.json packages/supabase-connector/
# Prototyp trustdonation: unsere beiden Pakete gehoeren in dieselbe Schicht.
# Fehlen sie hier, installiert pnpm sie nicht, und der Bau bricht ab, sobald
# eines von ihnen etwas aus data-interface importiert.
COPY packages/td-core/package.json packages/td-core/
COPY packages/td-ui/package.json packages/td-ui/
# Der Kreis (docs/spec/modules/kreis.md): Kern und Flaeche.
COPY packages/kreis-core/package.json packages/kreis-core/
COPY packages/kreis-ui/package.json packages/kreis-ui/
COPY packages/kreis-livekit/package.json packages/kreis-livekit/
# TrackForge (DEFINITION Teil 15): Kern und Fläche.
COPY packages/musik-core/package.json packages/musik-core/
COPY packages/musik-ui/package.json packages/musik-ui/
# TaxForge (DEFINITION Teil 16): Kern und Fläche.
COPY packages/steuer-core/package.json packages/steuer-core/
COPY packages/steuer-ui/package.json packages/steuer-ui/
COPY apps/reference/package.json apps/reference/
RUN pnpm install --frozen-lockfile --filter reference...

COPY . .

# Die App liegt unter /app, die Landingpage der Instanz auf /.
ARG BASE_PATH=/app
ENV VITE_BASE_PATH=${BASE_PATH}

# Der Commit des gebauten Baums. Muss hereingereicht werden: `node:22-alpine`
# hat kein git, und der Build-Kontext ist kein Checkout — scripts/build-info.mjs
# faende hier sonst nichts, und die App zeigte ihre Version ohne Commit.
# Der Workflow ermittelt ihn nach dem Checkout, wo git noch da ist.
ARG BUILD_COMMIT=""
ENV RLS_BUILD_COMMIT=${BUILD_COMMIT}
RUN pnpm --filter reference... build

# ---------- Laufzeit ----------
# Unprivilegiert: laeuft als UID 101 und lauscht auf 8080. Ein Webserver, der
# nur statische Dateien ausliefert, braucht kein root.
FROM nginxinc/nginx-unprivileged:1.27-alpine

USER root
COPY --from=build /src/apps/reference/dist /usr/share/nginx/html/app
COPY deploy/app/nginx.conf /etc/nginx/conf.d/default.conf
COPY deploy/app/entrypoint.sh /docker-entrypoint.d/40-rls-config.sh
COPY deploy/app/landing-default/ /srv/landing-default/

# /srv/landing und /srv/branding sind Mountpunkte fuer den Betreiber. Ohne
# Mount greift die mitgelieferte Platzhalterseite; Branding ist dann leer und
# die App laeuft mit ihren Standardwerten.
#
# Der Entrypoint schreibt config.json in das app-Verzeichnis — es muss dem
# Laufzeitnutzer gehoeren, sonst scheitert der Start als non-root.
RUN mkdir -p /srv/landing /srv/branding \
 && cp -r /srv/landing-default/. /srv/landing/ \
 && chmod +x /docker-entrypoint.d/40-rls-config.sh \
 && chown -R 101:101 /usr/share/nginx/html/app /srv/landing /srv/branding

USER 101
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/app/index.html || exit 1
