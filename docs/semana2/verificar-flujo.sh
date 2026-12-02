#!/usr/bin/env bash
# =====================================================================================
# GO-GROUP · Semana 2 · Verificación del flujo completo con curl
#
# registro → login → crear viaje grupal → registrar a un segundo usuario → unirse con el
# código → listar miembros → editar con el participante (403) → llenar el viaje hasta 8
# → noveno usuario (409 VIAJE_LLENO).
#
# Uso (con la API corriendo):   bash docs/semana2/verificar-flujo.sh [http://localhost:5080]
# Requiere: curl y python (solo para leer el JSON de las respuestas).
# =====================================================================================
set -euo pipefail

API="${1:-http://localhost:5080}/api"
SUFIJO="$(date +%s)"           # correos únicos en cada corrida
PASS="Viajes2026"
FALLAS=0

json() { python -c "import sys,json; d=json.load(sys.stdin); print(eval('d' + sys.argv[1]))" "$1"; }

# peticion METODO RUTA [TOKEN] [CUERPO] -> imprime "STATUS<TAB>CUERPO"
peticion() {
  local metodo="$1" ruta="$2" token="${3:-}" cuerpo="${4:-}"
  local args=(-s -o /tmp/gg_resp.json -w "%{http_code}" -X "$metodo" "$API$ruta" -H "Content-Type: application/json")
  [[ -n "$token" ]] && args+=(-H "Authorization: Bearer $token")
  # El cuerpo se envía desde un archivo para conservar el UTF-8 (acentos) también en Windows.
  if [[ -n "$cuerpo" ]]; then printf '%s' "$cuerpo" > /tmp/gg_body.json; args+=(--data-binary @/tmp/gg_body.json); fi
  local status; status=$(curl "${args[@]}")
  printf "%s\t%s" "$status" "$(cat /tmp/gg_resp.json 2>/dev/null)"
}

paso() { printf "\n\033[1;36m▶ %s\033[0m\n" "$1"; }
espera() { # espera STATUS_ESPERADO STATUS_REAL CUERPO
  if [[ "$1" == "$2" ]]; then printf "  \033[32m✔ HTTP %s\033[0m %s\n" "$2" "${3:0:220}"
  else printf "  \033[31m✘ Se esperaba %s y llegó %s\033[0m %s\n" "$1" "$2" "${3:0:300}"; FALLAS=$((FALLAS+1)); fi
}

registrar() { # registrar NOMBRE CORREO -> token
  local r; r=$(peticion POST /auth/registro "" "{\"nombre\":\"$1\",\"correo\":\"$2\",\"password\":\"$PASS\"}")
  [[ "${r%%$'\t'*}" == "201" ]] || { echo "  ✘ No se pudo registrar a $2: $r" >&2; exit 1; }
  echo "${r#*$'\t'}" | json "['data']['token']"
}

paso "1. Registro del organizador"
R=$(peticion POST /auth/registro "" "{\"nombre\":\"José Galván\",\"correo\":\"jose.$SUFIJO@gogroup.mx\",\"password\":\"$PASS\"}")
espera 201 "${R%%$'\t'*}" "${R#*$'\t'}"

paso "1b. Registro con el mismo correo (409 CORREO_DUPLICADO)"
R=$(peticion POST /auth/registro "" "{\"nombre\":\"Otro\",\"correo\":\"jose.$SUFIJO@gogroup.mx\",\"password\":\"$PASS\"}")
espera 409 "${R%%$'\t'*}" "${R#*$'\t'}" CORREO_DUPLICADO

paso "2. Login con contraseña incorrecta (401, mensaje genérico)"
R=$(peticion POST /auth/login "" "{\"correo\":\"jose.$SUFIJO@gogroup.mx\",\"password\":\"Incorrecta1\"}")
espera 401 "${R%%$'\t'*}" "${R#*$'\t'}" CREDENCIALES_INVALIDAS

paso "2b. Login correcto (JWT)"
R=$(peticion POST /auth/login "" "{\"correo\":\"jose.$SUFIJO@gogroup.mx\",\"password\":\"$PASS\"}")
espera 200 "${R%%$'\t'*}" "${R#*$'\t'}"
TOKEN_ORG=$(echo "${R#*$'\t'}" | json "['data']['token']")

paso "2c. Endpoint protegido sin token (401)"
R=$(peticion GET /viajes)
espera 401 "${R%%$'\t'*}" "${R#*$'\t'}" NO_AUTENTICADO

paso "3. Crear viaje con fechas al revés (400 FECHAS_INVALIDAS)"
R=$(peticion POST /viajes "$TOKEN_ORG" '{"nombre":"Prueba","destino":"Mazatlán","tipo":"Grupal","fechaInicio":"2026-12-14","fechaFin":"2026-12-12","presupuestoPorPersona":3500}')
espera 400 "${R%%$'\t'*}" "${R#*$'\t'}" FECHAS_INVALIDAS

paso "3b. Crear viaje grupal"
R=$(peticion POST /viajes "$TOKEN_ORG" '{"nombre":"Mazatlán con la banda","destino":"Mazatlán, Sinaloa","tipo":"Grupal","fechaInicio":"2026-12-12","fechaFin":"2026-12-14","presupuestoPorPersona":3500}')
espera 201 "${R%%$'\t'*}" "${R#*$'\t'}"
VIAJE_ID=$(echo "${R#*$'\t'}" | json "['data']['id']")
CODIGO=$(echo "${R#*$'\t'}" | json "['data']['codigoInvitacion']")
echo "  → viajeId=$VIAJE_ID  código=$CODIGO"

paso "4. Registrar a un segundo usuario"
TOKEN_P=$(registrar "Jesús Isaguirre" "jesus.$SUFIJO@gogroup.mx")
echo "  ✔ token del participante obtenido"

paso "4b. El segundo usuario intenta ver el viaje antes de unirse (403 NO_ES_MIEMBRO)"
R=$(peticion GET "/viajes/$VIAJE_ID" "$TOKEN_P")
espera 403 "${R%%$'\t'*}" "${R#*$'\t'}" NO_ES_MIEMBRO

paso "5. Unirse con el código"
R=$(peticion POST /viajes/unirse "$TOKEN_P" "{\"codigo\":\"$CODIGO\"}")
espera 200 "${R%%$'\t'*}" "${R#*$'\t'}"
VACA=$(echo "${R#*$'\t'}" | json "['data']['vaca']")
if [[ "$VACA" == "{'aportaron': 0, 'total': 2}" ]]; then printf "  \033[32m✔ vaca = 0 de 2 ya aportaron\033[0m\n"
else printf "  \033[31m✘ vaca inesperada: %s\033[0m\n" "$VACA"; FALLAS=$((FALLAS+1)); fi

paso "5b. Unirse otra vez (409 YA_ES_MIEMBRO)"
R=$(peticion POST /viajes/unirse "$TOKEN_P" "{\"codigo\":\"$CODIGO\"}")
espera 409 "${R%%$'\t'*}" "${R#*$'\t'}" YA_ES_MIEMBRO

paso "5c. Código que no existe (404 CODIGO_INVALIDO)"
R=$(peticion POST /viajes/unirse "$TOKEN_P" '{"codigo":"ZZZZZZ"}')
espera 404 "${R%%$'\t'*}" "${R#*$'\t'}" CODIGO_INVALIDO

paso "6. Listar miembros"
R=$(peticion GET "/viajes/$VIAJE_ID/miembros" "$TOKEN_P")
espera 200 "${R%%$'\t'*}" "${R#*$'\t'}"

paso "7. El participante intenta editar el viaje (403 SOLO_ORGANIZADOR)"
R=$(peticion PUT "/viajes/$VIAJE_ID" "$TOKEN_P" '{"nombre":"Hackeado","destino":"Ningún lado","fechaInicio":"2026-12-12","fechaFin":"2026-12-14","presupuestoPorPersona":1}')
espera 403 "${R%%$'\t'*}" "${R#*$'\t'}" SOLO_ORGANIZADOR

paso "7b. El organizador intenta salirse (400 ORGANIZADOR_NO_PUEDE_SALIR)"
ORG_ID=$(peticion GET /usuarios/me "$TOKEN_ORG" | cut -f2- | json "['data']['id']")
R=$(peticion DELETE "/viajes/$VIAJE_ID/miembros/$ORG_ID" "$TOKEN_ORG")
espera 400 "${R%%$'\t'*}" "${R#*$'\t'}" ORGANIZADOR_NO_PUEDE_SALIR

paso "8. Llenar el viaje hasta 8 integrantes (6 usuarios más)"
for i in 3 4 5 6 7 8; do
  T=$(registrar "Amigo $i" "amigo$i.$SUFIJO@gogroup.mx")
  R=$(peticion POST /viajes/unirse "$T" "{\"codigo\":\"$CODIGO\"}")
  espera 200 "${R%%$'\t'*}" "integrante $i/8"
done

paso "8b. Noveno usuario intenta unirse (409 VIAJE_LLENO)"
T9=$(registrar "Noveno" "noveno.$SUFIJO@gogroup.mx")
R=$(peticion POST /viajes/unirse "$T9" "{\"codigo\":\"$CODIGO\"}")
espera 409 "${R%%$'\t'*}" "${R#*$'\t'}" VIAJE_LLENO

paso "9. Mis viajes del organizador"
R=$(peticion GET /viajes "$TOKEN_ORG")
espera 200 "${R%%$'\t'*}" "${R#*$'\t'}"

echo
if [[ $FALLAS -eq 0 ]]; then printf "\033[1;32m✅ Flujo completo verificado sin fallas.\033[0m\n"
else printf "\033[1;31m❌ %s verificación(es) fallaron.\033[0m\n" "$FALLAS"; exit 1; fi
