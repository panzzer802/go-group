# GO-GROUP · RF-23 Itinerario con IA y RF-24 asistente del viaje: reglas, límite y errores claros.
# Uso: python docs/fase-final/verificar-ia.py [http://localhost:5080] [--con-ia]
#   Sin --con-ia NO se llama a la IA real (no gasta saldo): se prueban permisos, validaciones,
#   la demo de solo lectura y, si el servidor no tiene clave, el 503.
#   Con --con-ia (y Anthropic:ApiKey configurada en el servidor) se genera UNA propuesta real
#   (aprox. 0.01 USD) y se revisa: fechas, horas, máximo 6 por día, que no se guarde nada y que
#   se puedan agregar las actividades elegidas; y UNA pregunta real al asistente (aprox. 0.01 USD).
import json, re, sys, time, urllib.error, urllib.request

args = [a for a in sys.argv[1:] if not a.startswith("--")]
CON_IA = "--con-ia" in sys.argv
API = (args[0] if args else "http://localhost:5080") + "/api"; s = str(int(time.time()))


def r(m, p, t=None, b=None):
    q = urllib.request.Request(API + p, method=m, data=json.dumps(b).encode() if b is not None else None,
                               headers={"Content-Type": "application/json", **({"Authorization": "Bearer " + t} if t else {})})
    inicio = time.monotonic()
    try:
        with urllib.request.urlopen(q, timeout=120) as x: c = x.read(); return x.status, json.loads(c) if c else None, time.monotonic() - inicio
    except urllib.error.HTTPError as e: c = e.read(); return e.code, json.loads(c) if c else None, time.monotonic() - inicio


def cod(x): return ((x[1] or {}).get("error") or {}).get("code")
def msg(x): return ((x[1] or {}).get("error") or {}).get("message") or ""
def dato(x): return (x[1] or {}).get("data")


ok = fail = 0
def chk(desc, esperado, x, cond=True):
    global ok, fail
    bien = bool(x[0] == esperado and cond); ok += bien; fail += not bien
    print("OK  " if bien else "FAIL", desc, "->", x[0], "" if bien else x[1]); return x


def reg(n):
    d = dato(r("POST", "/auth/registro", b={"nombre": n, "correo": f"{n.lower()}{s}@prueba.mx", "password": "Viajes2026"}))
    return d["token"], d["usuario"]["id"]


(org, orgId), (ext, _) = reg("Ia"), reg("Ext")
v = dato(r("POST", "/viajes", org, {"nombre": "IA", "destino": "Mazatlán, Sinaloa", "tipo": "Grupal",
                                    "fechaInicio": "2026-12-12", "fechaFin": "2026-12-14", "presupuestoPorPersona": 6000}))
P = f"/viajes/{v['id']}/ia/itinerario"
base = {"intereses": ["Playa", "Comida"], "ritmo": "Tranquilo", "comentario": "Sin mariscos"}

# --- Usos del día ---
chk("usos sin sesión 401", 401, r("GET", "/ia/usos"))
x = chk("usos 200", 200, r("GET", "/ia/usos", org))
usos = dato(x)
chk("límite diario de 5 y usos completos", 200, x, usos["limiteDiario"] == 5 and usos["restantesItinerario"] == 5)
print("     IA configurada en el servidor:", "sí" if usos["disponible"] else "no")

# --- Permisos y validaciones (no llegan a la IA) ---
chk("generar sin sesión 401", 401, r("POST", P, b=base))
x = r("POST", P, ext, base); chk("quien no es integrante 403", 403, x, cod(x) == "NO_ES_MIEMBRO")
chk("viaje que no existe 404", 404, r("POST", "/viajes/999999/ia/itinerario", org, base))
x = r("POST", P, org, {**base, "comentario": "a" * 201}); chk("comentario de 201 caracteres 400", 400, x, cod(x) == "VALIDACION")
chk("interés que no existe 400", 400, r("POST", P, org, {**base, "intereses": ["Esquí"]}))
chk("ritmo que no existe 400", 400, r("POST", P, org, {**base, "ritmo": "Rapidísimo"}))
chk("más de 6 intereses 400", 400, r("POST", P, org, {**base, "intereses": ["Playa"] * 7}))
x = r("POST", P, org, {**base, "desde": "2026-12-20"}); chk("día inicial fuera del viaje 400", 400, x, cod(x) == "FECHA_FUERA_DEL_VIAJE")

# --- Demo de solo lectura: no gasta saldo ---
inv = r("POST", "/auth/invitado")
if inv[0] == 200:
    t = dato(inv)["token"]
    viajes_demo = dato(r("GET", "/viajes", t)) or []
    if viajes_demo:
        x = r("POST", f"/viajes/{viajes_demo[0]['id']}/ia/itinerario", t, base)
        chk("la demo no puede generar 403 con invitación a crear cuenta", 403, x, cod(x) == "SOLO_LECTURA" and "Crea tu cuenta" in msg(x))
    chk("la demo sí consulta sus usos", 200, r("GET", "/ia/usos", t))

# --- Sin clave: 503 claro ---
if not usos["disponible"]:
    x = r("POST", P, org, base)
    chk("sin clave 503 IA_NO_CONFIGURADA", 503, x, cod(x) == "IA_NO_CONFIGURADA" and "Anthropic:ApiKey" in msg(x))
    y = r("GET", "/ia/usos", org); chk("el 503 no descuenta usos", 200, y, dato(y)["restantesItinerario"] == 5)

# --- IA real (opcional) ---
if CON_IA and usos["disponible"]:
    x = r("POST", P, org, base)
    if x[0] == 503:
        chk("la IA respondió (503 = servicio no disponible)", 200, x)
    else:
        p = dato(chk(f"propuesta real 200 en {x[2]:.1f} s", 200, x))
        acts = [a for d in p["dias"] for a in d["actividades"]]
        print(f"     {len(p['dias'])} días, {len(acts)} actividades, {sum(a['latitud'] is not None for a in acts)} con coordenadas")
        print("     Resumen:", p["resumen"])
        chk("rango 12 al 14 de diciembre", 200, x, p["desde"] == "2026-12-12" and p["hasta"] == "2026-12-14")
        chk("fechas dentro del viaje", 200, x, all("2026-12-12" <= a["fecha"] <= "2026-12-14" for a in acts))
        chk("máximo 6 por día", 200, x, all(len(d["actividades"]) <= 6 for d in p["dias"]))
        chk("horas válidas HH:mm:ss o nulas", 200, x, all(a["horaInicio"] is None or re.fullmatch(r"\d\d:\d\d:\d\d", a["horaInicio"]) for a in acts))
        chk("títulos de 2 a 100 caracteres", 200, x, all(2 <= len(a["titulo"]) <= 100 for a in acts))
        chk("descuenta un uso (quedan 4)", 200, x, p["usosRestantes"] == 4)
        y = r("GET", f"/viajes/{v['id']}/actividades", org); chk("no guarda nada sin confirmar", 200, y, dato(y) == [])
        campos = ("titulo", "descripcion", "fecha", "horaInicio", "lugar", "costoEstimado", "latitud", "longitud")
        for a in acts[:2]:
            chk(f"agregar la elegida \"{a['titulo']}\" 201", 201, r("POST", f"/viajes/{v['id']}/actividades", org, {k: a[k] for k in campos}))
        y = r("GET", f"/viajes/{v['id']}/actividades", org); chk("solo quedan las 2 elegidas", 200, y, len(dato(y) or []) == 2)
elif usos["disponible"]:
    print("     (Pruebas con la IA real omitidas: agrega --con-ia para generar una propuesta, aprox. 0.01 USD.)")

# --- RF-24 Asistente del viaje ---
A = f"/viajes/{v['id']}/ia/asistente"
chk("asistente sin sesión 401", 401, r("POST", A, b={"pregunta": "¿Qué sigue?"}))
x = r("POST", A, ext, {"pregunta": "¿Qué sigue?"}); chk("asistente: quien no es integrante 403", 403, x, cod(x) == "NO_ES_MIEMBRO")
x = r("POST", A, org, {"pregunta": "ok"}); chk("pregunta de 2 caracteres 400", 400, x, cod(x) == "VALIDACION")
chk("pregunta de 301 caracteres 400", 400, r("POST", A, org, {"pregunta": "a" * 301}))
chk("pregunta vacía 400", 400, r("POST", A, org, {}))
if inv[0] == 200 and viajes_demo:
    x = r("POST", f"/viajes/{viajes_demo[0]['id']}/ia/asistente", dato(inv)["token"], {"pregunta": "¿Qué sigue?"})
    chk("la demo no puede preguntar 403", 403, x, cod(x) == "SOLO_LECTURA" and "Crea tu cuenta" in msg(x))
if not usos["disponible"]:
    x = r("POST", A, org, {"pregunta": "¿Qué sigue?"}); chk("asistente sin clave 503", 503, x, cod(x) == "IA_NO_CONFIGURADA")
elif CON_IA:
    antes = dato(r("GET", "/ia/usos", org))
    r("POST", f"/viajes/{v['id']}/gastos", org, {"concepto": "Cena de mariscos", "monto": 1200, "categoria": "Comida", "pagadoPorId": orgId, "participantesIds": [orgId]})
    x = r("POST", A, org, {"pregunta": "¿Cuánto llevamos gastado y qué actividades hay?"})
    d = dato(chk(f"pregunta real 200 en {x[2]:.1f} s", 200, x)) or {}
    print("     Respuesta:", d.get("respuesta"))
    chk("la respuesta usa los datos del viaje (1,200)", 200, x, "1,200" in (d.get("respuesta") or "") or "1200" in (d.get("respuesta") or ""))
    chk("descuenta un uso del asistente y no del itinerario", 200, x,
        d.get("usosRestantes") == antes["restantesAsistente"] - 1 and dato(r("GET", "/ia/usos", org))["restantesItinerario"] == antes["restantesItinerario"])

chk("limpieza 204", 204, r("DELETE", f"/viajes/{v['id']}", org))
print(f"\n{ok} correctas, {fail} con error")
