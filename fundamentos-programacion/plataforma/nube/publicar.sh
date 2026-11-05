#!/usr/bin/env bash
# Publica en Vercel lo que hay en esta carpeta. Si el sitio no responde, vuelve a la versión anterior y falla.
set -euo pipefail
cd "$(dirname "$0")/../.."
SITIO=https://academia-don-polito.vercel.app
ANTERIOR=$(vercel inspect "$SITIO" 2>&1 | grep -oE 'https://academia-don-polito-[a-z0-9]+-[a-z0-9-]+\.vercel\.app' | head -1 || true)
node plataforma/nube/construir.mjs 2>&1 | grep -vE 'INEFFECTIVE|ExperimentalWarning|trace-warnings' | tail -1
vercel deploy --prebuilt --prod --yes >/dev/null 2>&1
for i in 1 2 3 4 5 6 7 8; do
  A=$(curl -s -o /dev/null -w '%{http_code}' "$SITIO/")
  B=$(curl -s -o /dev/null -w '%{http_code}' "$SITIO/api/sesion")
  [ "$A" = 200 ] && [ "$B" = 200 ] && { echo "Producción al día: $SITIO"; exit 0; }
  sleep 4
done
echo "El sitio no responde ($A, $B)." >&2
[ -n "$ANTERIOR" ] && vercel promote "$ANTERIOR" --yes >/dev/null 2>&1 && echo "Se restauró la versión anterior." >&2
exit 1
