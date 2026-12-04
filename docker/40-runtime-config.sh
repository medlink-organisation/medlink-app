#!/bin/sh

set -eu

PRODUCTION="${MEDLINK_PRODUCTION:-false}"

GATEWAY_URL="${MEDLINK_GATEWAY_URL:-http://localhost:8876}"
KEYCLOAK_URL="${MEDLINK_KEYCLOAK_URL:-http://localhost:8080}"
KEYCLOAK_REALM="${MEDLINK_KEYCLOAK_REALM:-medilink}"
KEYCLOAK_CLIENT_ID="${MEDLINK_KEYCLOAK_CLIENT_ID:-medilink-angular}"

case "$PRODUCTION" in
  true|false) ;;
  *)
    echo "[ERROR] Invalid MEDLINK_PRODUCTION value"
    exit 1
    ;;
esac

if [ "$PRODUCTION" = "true" ]; then
    case "$GATEWAY_URL" in
        https://?*) ;;
        *)
            echo "[ERROR] Production gateway must use HTTPS"
            exit 1
            ;;
    esac

    case "$KEYCLOAK_URL" in
        https://?*) ;;
        *)
            echo "[ERROR] Production Keycloak must use HTTPS"
            exit 1
            ;;
    esac
fi

TARGET=/usr/share/nginx/html/runtime-config.js
TEMP_FILE=$(mktemp "${TARGET}.XXXXXX")

trap 'rm -f "$TEMP_FILE"' EXIT

{
    printf 'window.__MEDLINK_CONFIG__ = '

    jq -n \
        --argjson production "$PRODUCTION" \
        --arg gatewayUrl "$GATEWAY_URL" \
        --arg keycloakUrl "$KEYCLOAK_URL" \
        --arg realm "$KEYCLOAK_REALM" \
        --arg clientId "$KEYCLOAK_CLIENT_ID" \
        '{
            production: $production,
            gatewayUrl: $gatewayUrl,
            keycloak: {
                url: $keycloakUrl,
                realm: $realm,
                clientId: $clientId
            }
        }'

    printf ';\n'
} > "$TEMP_FILE"

chmod 644 "$TEMP_FILE"
mv "$TEMP_FILE" "$TARGET"

echo "[OK] MedLink runtime configuration generated"
