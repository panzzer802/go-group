# GO-GROUP · Lote 2 de la feria: demo de solo lectura, límites de intentos, expulsión, vaca y errores 400.
# Uso: python docs/fase-final/verificar-feria.py [http://localhost:5080]
# Necesita la demo cargada (cargar-demo.py) y los límites normales de la API. Bloquea tu IP un minuto para
# iniciar sesión, porque prueba el límite de intentos: córrelo al final.
import json, sys, time, urllib.error, urllib.request, uuid
API = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5080") + "/api"; s = str(int(time.time()))


def enviar(m, p, t=None, datos=None, tipo="application/json"):
    q = urllib.request.Request(API + p, method=m, data=datos, headers={"Content-Type": tipo, **({"Authorization": "Bearer " + t} if t else {})})
    try:
        with urllib.request.urlopen(q, timeout=60) as x: c = x.read(); return x.status, json.loads(c) if c and c[:1] == b"{" else None, x.headers
    except urllib.error.HTTPError as e: c = e.read(); return e.code, json.loads(c) if c else None, e.headers


def r(m, p, t=None, b=None): return enviar(m, p, t, json.dumps(b).encode() if b is not None else None)
def cod(x): return ((x[1] or {}).get("error") or {}).get("code")


ok = fail = 0
def chk(desc, esperado, x, cond=True):
    global ok, fail
    bien = bool(x[0] == esperado and cond); ok += bien; fail += not bien
    print("OK  " if bien else "FAIL", desc, "->", x[0], "" if bien else x[1]); return x


# --- Demo de invitado ---
x = chk("entrar a la demo sin cuenta 200", 200, r("POST", "/auth/invitado"))
if x[0] != 200: sys.exit("Carga la demo (cargar-demo.py) y arranca la API con el perfil lan.")
inv = x[1]["data"]["token"]
chk("la sesión dice que es de solo lectura", 200, x, x[1]["data"]["soloLectura"] is True)
viajes = chk("ve el viaje de ejemplo 200", 200, r("GET", "/viajes", inv))[1]["data"]
vid = next(v["id"] for v in viajes if v["tipo"] == "Grupal")
for ruta in ("", "/actividades", "/gastos", "/balance", "/votaciones", "/aportaciones", "/pases-lista/activo"):
    chk(f"consulta {ruta or 'el viaje'} 200", 200, r("GET", f"/viajes/{vid}{ruta}", inv))
pase = r("GET", f"/viajes/{vid}/pases-lista/activo", inv)[1]["data"]
for m, ruta, b in [("POST", "/viajes", {}), ("PUT", "/usuarios/me", {"nombre": "X"}), ("POST", f"/viajes/{vid}/gastos", {}), ("POST", f"/viajes/{vid}/notas", {"contenido": "x"}),
                   ("DELETE", f"/viajes/{vid}", None), ("PATCH", "/aportaciones/1/confirmar", None), ("POST", "/viajes/unirse", {"codigo": "ABC234"}),
                   ("POST", f"/pases-lista/{pase['id'] if pase else 1}/confirmar", None)]:
    x = r(m, ruta, inv, b); chk(f"no puede {m} {ruta} 403", 403, x, cod(x) == "SOLO_LECTURA")
chk("no entra a administración 403", 403, r("GET", "/admin/usuarios", inv))

# --- Expulsión, vaca y errores de validación ---
def reg(n): d = r("POST", "/auth/registro", b={"nombre": n, "correo": f"{n.lower()}{s}@prueba.mx", "password": "Viajes2026"})[1]["data"]; return d["token"], d["usuario"]["id"]
(org, oid), (ana, aid) = reg("Org"), reg("Ana")
base = {"nombre": "Feria", "destino": "Mazatlán", "tipo": "Grupal", "fechaInicio": "2026-12-12", "fechaFin": "2026-12-14", "presupuestoPorPersona": None}
v = r("POST", "/viajes", org, base)[1]["data"]; vid, codigo = v["id"], v["codigoInvitacion"]
r("POST", "/viajes/unirse", ana, {"codigo": codigo})


def subir(t, imagen):
    l = uuid.uuid4().hex
    d = f'--{l}\r\nContent-Disposition: form-data; name="monto"\r\n\r\n100.00\r\n--{l}\r\nContent-Disposition: form-data; name="comprobante"; filename="a.jpg"\r\nContent-Type: image/jpeg\r\n\r\n'.encode() + imagen + f"\r\n--{l}--\r\n".encode()
    return enviar("POST", f"/viajes/{vid}/aportaciones", t, d, f"multipart/form-data; boundary={l}")


JPG = b"\xff\xd8\xff\xe0" + b"\0" * 200
ap = subir(ana, JPG)[1]["data"]; r("PATCH", f"/aportaciones/{ap['id']}/confirmar", org)
r("DELETE", f"/viajes/{vid}/miembros/{aid}", ana); r("POST", "/viajes/unirse", ana, {"codigo": codigo})
x = r("GET", f"/viajes/{vid}", org); chk("quien aportó, salió y regresó sigue contando (1 de 2)", 200, x, x[1]["data"]["vaca"] == {"aportaron": 1, "total": 2})
x = r("GET", "/viajes", org); chk("también en Mis viajes", 200, x, x[1]["data"][0]["vaca"] == {"aportaron": 1, "total": 2})
chk("expulsar 204", 204, r("DELETE", f"/viajes/{vid}/miembros/{aid}", org))
chk("no puede volver con el código anterior 404", 404, r("POST", "/viajes/unirse", ana, {"codigo": codigo}))
x = subir(org, JPG + b"\0" * (8 * 1024 * 1024)); chk("archivo de 8 MB: mensaje en español 400", 400, x, "demasiado grande" in x[1]["error"]["message"])
g = {"concepto": "Cena", "monto": 10, "categoria": 99, "pagadoPorId": oid, "participantesIds": [oid]}
chk("categoría numérica 400", 400, r("POST", f"/viajes/{vid}/gastos", org, g))
chk("tipo de viaje numérico 400", 400, r("POST", "/viajes", org, {**base, "tipo": 7}))
chk("limpieza 204", 204, r("DELETE", f"/viajes/{vid}", org))

# --- Límite de intentos (al final: bloquea el login de esta IP por un minuto) ---
estados = [r("POST", "/auth/login", b={"correo": f"org{s}@prueba.mx", "password": f"mala{i}"}) for i in range(12)]
x = estados[-1]
chk("tras 10 intentos de login responde 429", 429, x, cod(x) == "DEMASIADOS_INTENTOS" and x[2].get("Retry-After") and [e[0] for e in estados].count(401) <= 10)
estados = [r("POST", "/viajes/unirse", org, {"codigo": "ZZZZZZ"}) for _ in range(12)]
chk("adivinar códigos también se limita 429", 429, estados[-1])
print(f"\n{ok} correctas, {fail} con error")
