# GO-GROUP · RF-19 Notificaciones push: registro del token y que los avisos no bloqueen las peticiones.
# Uso: python docs/fase-final/verificar-push.py [http://localhost:5080]
# Los tokens de prueba no existen en Expo: el backend intenta enviarles el aviso en segundo plano,
# Expo responde DeviceNotRegistered y el backend los borra (se ve en el log de la API).
import json, sys, time, urllib.error, urllib.parse, urllib.request

API = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5080") + "/api"; s = str(int(time.time()))


def r(m, p, t=None, b=None):
    q = urllib.request.Request(API + p, method=m, data=json.dumps(b).encode() if b is not None else None,
                               headers={"Content-Type": "application/json", **({"Authorization": "Bearer " + t} if t else {})})
    inicio = time.monotonic()
    try:
        with urllib.request.urlopen(q, timeout=60) as x: c = x.read(); return x.status, json.loads(c) if c else None, time.monotonic() - inicio
    except urllib.error.HTTPError as e: c = e.read(); return e.code, json.loads(c) if c else None, time.monotonic() - inicio


def cod(x): return ((x[1] or {}).get("error") or {}).get("code")
def dato(x): return (x[1] or {}).get("data")


ok = fail = 0
def chk(desc, esperado, x, cond=True):
    global ok, fail
    bien = bool(x[0] == esperado and cond); ok += bien; fail += not bien
    print("OK  " if bien else "FAIL", desc, "->", x[0], "" if bien else x[1]); return x


def reg(n):
    d = dato(r("POST", "/auth/registro", b={"nombre": n, "correo": f"{n.lower()}{s}@prueba.mx", "password": "Viajes2026"}))
    return d["token"], d["usuario"]["id"]


(org, orgId), (ana, anaId) = reg("Push"), reg("Ana")
T = "/usuarios/me/push-token"
tok_org, tok_ana = f"ExponentPushToken[prueba{s}org0000]", f"ExponentPushToken[prueba{s}ana0000]"

chk("registrar sin sesión 401", 401, r("PUT", T, b={"token": tok_org}))
x = r("PUT", T, org, {"token": "no-es-un-token"}); chk("token con formato inválido 400", 400, x, cod(x) == "TOKEN_PUSH_INVALIDO")
chk("token vacío 400", 400, r("PUT", T, org, {}))
chk("registrar el token 204", 204, r("PUT", T, org, {"token": tok_org}))
chk("registrarlo otra vez 204 (no duplica)", 204, r("PUT", T, org, {"token": tok_org}))
chk("Ana registra su token 204", 204, r("PUT", T, ana, {"token": tok_ana}))
inv = r("POST", "/auth/invitado")
if inv[0] == 200:
    x = r("PUT", T, dato(inv)["token"], {"token": tok_ana}); chk("la demo no registra tokens 403", 403, x, cod(x) == "SOLO_LECTURA")

# Eventos que mandan aviso: deben responder igual de rápido aunque el envío tarde o falle.
v = dato(r("POST", "/viajes", org, {"nombre": "Push", "destino": "Mazatlán", "tipo": "Grupal",
                                    "fechaInicio": "2026-12-12", "fechaFin": "2026-12-14", "presupuestoPorPersona": None}))
chk("Ana se une 200", 200, r("POST", "/viajes/unirse", ana, {"codigo": v["codigoInvitacion"]}))
x = chk("registrar un gasto 201 (aviso a Ana)", 201, r("POST", f"/viajes/{v['id']}/gastos", org,
        {"concepto": "Cena", "monto": 900, "categoria": "Comida", "pagadoPorId": orgId, "participantesIds": [orgId, anaId]}))
chk("el gasto no espera al envío (< 2 s)", 201, x, x[2] < 2)
x = chk("crear votación 201 (aviso)", 201, r("POST", f"/viajes/{v['id']}/votaciones", org, {"pregunta": "¿Cenamos?", "opciones": ["Sí", "No"]}))
chk("la votación no espera al envío (< 2 s)", 201, x, x[2] < 2)
x = chk("lanzar pase de lista 201 (aviso)", 201, r("POST", f"/viajes/{v['id']}/pases-lista", org, {"mensaje": "Nos vamos"}))
chk("el pase no espera al envío (< 2 s)", 201, x, x[2] < 2)

chk("quitar el token al cerrar sesión 204", 204, r("DELETE", T + "?" + urllib.parse.urlencode({"token": tok_org}), org))
chk("quitar un token que no es mío 204 (no hace nada)", 204, r("DELETE", T + "?" + urllib.parse.urlencode({"token": tok_ana}), org))
chk("limpieza 204", 204, r("DELETE", f"/viajes/{v['id']}", org))
print(f"\n{ok} correctas, {fail} con error")
