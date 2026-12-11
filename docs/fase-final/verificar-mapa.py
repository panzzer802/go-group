# GO-GROUP · RF-18 Mapa del itinerario: ubicación de actividades y buscador de lugares (Nominatim).
# Uso: python docs/fase-final/verificar-mapa.py [http://localhost:5080]
# La búsqueda de lugares necesita internet en la computadora de la API.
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


(org, _), (ext, _) = reg("Mapa"), reg("Ext")
v = dato(r("POST", "/viajes", org, {"nombre": "Mapa", "destino": "Mazatlán, Sinaloa", "tipo": "Individual",
                                    "fechaInicio": "2026-12-12", "fechaFin": "2026-12-14", "presupuestoPorPersona": None}))
A = f"/viajes/{v['id']}/actividades"
base = {"titulo": "Faro", "descripcion": None, "fecha": "2026-12-12", "horaInicio": "07:00:00", "lugar": "El Faro", "costoEstimado": None}

# --- Ubicación de las actividades ---
x = chk("crear con ubicación 201", 201, r("POST", A, org, {**base, "latitud": 23.17760149, "longitud": -106.42748812}))
a = dato(x)
chk("guarda 6 decimales", 201, x, a["latitud"] == 23.177601 and a["longitud"] == -106.427488)
x = chk("crear sin ubicación 201 (es opcional)", 201, r("POST", A, org, {**base, "titulo": "Desayuno"}))
chk("sin ubicación viene en null", 201, x, dato(x)["latitud"] is None and dato(x)["longitud"] is None)
x = r("POST", A, org, {**base, "latitud": 23.18}); chk("solo latitud 400", 400, x, cod(x) == "UBICACION_INCOMPLETA")
chk("latitud fuera de rango 400", 400, r("POST", A, org, {**base, "latitud": 91, "longitud": 0}))
chk("longitud fuera de rango 400", 400, r("POST", A, org, {**base, "latitud": 0, "longitud": -181}))
chk("coordenada como texto 400", 400, r("POST", A, org, {**base, "latitud": "norte", "longitud": 0}))
x = chk("mover el punto 200", 200, r("PUT", f"/actividades/{a['id']}", org, {**base, "latitud": 23.2, "longitud": -106.43}))
chk("punto nuevo", 200, x, dato(x)["latitud"] == 23.2)
x = chk("quitar la ubicación 200", 200, r("PUT", f"/actividades/{a['id']}", org, base))
chk("ya no tiene ubicación", 200, x, dato(x)["latitud"] is None)
x = chk("la lista trae las coordenadas 200", 200, r("GET", A, org))
chk("campos latitud y longitud en la lista", 200, x, all("latitud" in a and "longitud" in a for a in dato(x)))

# --- Buscador de lugares ---
L = "/lugares/buscar?"
chk("buscar sin sesión 401", 401, r("GET", L + "q=Faro"))
x = r("GET", L + "q=Fa", org); chk("texto de 2 letras 400", 400, x, cod(x) == "VALIDACION")
x = r("GET", L + urllib.parse.urlencode({"q": "Faro", "cerca": "Mazatlán, Sinaloa"}), org)
if x[0] == 503:
    chk("sin internet: 503 con mensaje claro", 503, x, cod(x) == "LUGARES_NO_DISPONIBLES" and "toca el mapa" in x[1]["error"]["message"])
else:
    lugares = dato(chk("buscar Faro cerca de Mazatlán 200", 200, x))
    chk("hasta 5 resultados con nombre, dirección y coordenadas", 200, x,
        0 < len(lugares) <= 5 and all({"nombre", "direccion", "latitud", "longitud"} <= set(l) for l in lugares))
    chk("encuentra el faro de Mazatlán", 200, x, any("Faro" in l["nombre"] and 23.1 < l["latitud"] < 23.3 and -106.5 < l["longitud"] < -106.3 for l in lugares))
    y = r("GET", L + urllib.parse.urlencode({"q": "  faro ", "cerca": "mazatlán, sinaloa"}), org)
    chk("la misma búsqueda sale de la caché (rápida)", 200, y, dato(y) == lugares and y[2] < 0.5)
    t0 = time.monotonic()
    for q in ("Plazuela Machado", "Acuario Mazatlán"):
        r("GET", L + urllib.parse.urlencode({"q": q, "cerca": "Mazatlán, Sinaloa"}), org)
    chk("dos búsquedas nuevas respetan 1 por segundo", 200, (200, None), time.monotonic() - t0 >= 1.0)
    inv = r("POST", "/auth/invitado")
    if inv[0] == 200:
        chk("la demo de solo lectura también busca", 200, r("GET", L + "q=Faro", dato(inv)["token"]))

chk("quien no es integrante no ve las actividades 403", 403, r("GET", A, ext))
chk("limpieza 204", 204, r("DELETE", f"/viajes/{v['id']}", org))
print(f"\n{ok} correctas, {fail} con error")
