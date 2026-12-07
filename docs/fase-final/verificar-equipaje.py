# GO-GROUP · RF-22 Lista de equipaje compartida: verificación contra la API real.
# Uso: python docs/fase-final/verificar-equipaje.py [http://localhost:5080]
# Registra 4 usuarios @prueba.mx (cuentan para el límite de 10 registros por minuto).
import json, sys, time, urllib.error, urllib.request

API = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5080") + "/api"; s = str(int(time.time()))


def r(m, p, t=None, b=None):
    q = urllib.request.Request(API + p, method=m, data=json.dumps(b).encode() if b is not None else None,
                               headers={"Content-Type": "application/json", **({"Authorization": "Bearer " + t} if t else {})})
    try:
        with urllib.request.urlopen(q, timeout=60) as x: c = x.read(); return x.status, json.loads(c) if c else None
    except urllib.error.HTTPError as e: c = e.read(); return e.code, json.loads(c) if c else None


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


(org, oid), (ana, aid), (luis, lid), (ext, xid) = reg("Org"), reg("Ana"), reg("Luis"), reg("Ext")
base = {"nombre": "Equipaje", "destino": "Mazatlán", "fechaInicio": "2026-12-12", "fechaFin": "2026-12-14", "presupuestoPorPersona": None}
v = dato(r("POST", "/viajes", org, {**base, "tipo": "Grupal"})); vid = v["id"]
for t in (ana, luis): r("POST", "/viajes/unirse", t, {"codigo": v["codigoInvitacion"]})
E = f"/viajes/{vid}/equipaje"

# --- CRUD y asignación ---
x = chk("lista vacía 200", 200, r("GET", E, ana), dato(r("GET", E, ana)) == [])
x = chk("agregar asignado a Ana 201", 201, r("POST", E, org, {"nombre": "  Bocina  ", "asignadoAId": aid}))
bocina = dato(x)
chk("guarda el nombre sin espacios y quién lo lleva", 201, x, bocina["nombre"] == "Bocina" and bocina["asignadoANombre"] == "Ana" and not bocina["empacado"])
hielera = dato(chk("agregar sin asignar 201", 201, r("POST", E, luis, {"nombre": "Hielera", "asignadoAId": None})))
x = chk("Luis marca la bocina como empacada 200", 200, r("PUT", f"/equipaje/{bocina['id']}", luis, {"nombre": "Bocina", "asignadoAId": aid, "empacado": True}))
chk("queda empacada y sigue con Ana", 200, x, dato(x)["empacado"] and dato(x)["asignadoAId"] == aid)
x = chk("reasignar la hielera a Luis 200", 200, r("PUT", f"/equipaje/{hielera['id']}", ana, {"nombre": "Hielera grande", "asignadoAId": lid, "empacado": False}))
chk("nombre y persona nuevos", 200, x, dato(x)["nombre"] == "Hielera grande" and dato(x)["asignadoANombre"] == "Luis")
x = chk("todos ven la lista 200", 200, r("GET", E, luis))
chk("2 artículos, 1 empacado", 200, x, len(dato(x)) == 2 and sum(a["empacado"] for a in dato(x)) == 1)

# --- Validaciones ---
x = chk("asignar a alguien de fuera 400", 400, r("POST", E, org, {"nombre": "Toallas", "asignadoAId": xid}), cod(r("POST", E, org, {"nombre": "Toallas", "asignadoAId": xid})) == "ASIGNADO_NO_ES_MIEMBRO")
chk("nombre vacío 400", 400, r("POST", E, org, {"nombre": "   ", "asignadoAId": None}))
chk("nombre de 81 caracteres 400", 400, r("POST", E, org, {"nombre": "x" * 81, "asignadoAId": None}))
chk("empacado no booleano 400", 400, r("POST", E, org, {"nombre": "Toallas", "empacado": "quizá"}))
x = r("GET", E, ext); chk("quien no es integrante no ve la lista 403", 403, x, cod(x) == "NO_ES_MIEMBRO")
chk("ni la modifica 403", 403, r("PUT", f"/equipaje/{bocina['id']}", ext, {"nombre": "Mía", "asignadoAId": None, "empacado": False}))
chk("sin sesión 401", 401, r("GET", E))
x = r("PUT", "/equipaje/999999", org, {"nombre": "X", "asignadoAId": None, "empacado": False}); chk("artículo inexistente 404", 404, x, cod(x) == "ARTICULO_NO_ENCONTRADO")

# --- Eliminar: solo quien lo agregó o el organizador ---
x = r("DELETE", f"/equipaje/{hielera['id']}", ana); chk("Ana no elimina lo que agregó Luis 403", 403, x, cod(x) == "SOLO_CREADOR_U_ORGANIZADOR")
chk("Luis elimina lo suyo 204", 204, r("DELETE", f"/equipaje/{hielera['id']}", luis))

# --- Al salir del viaje, lo que llevaba queda sin asignar ---
chk("Ana sale del viaje 204", 204, r("DELETE", f"/viajes/{vid}/miembros/{aid}", ana))
x = r("GET", E, org); chk("la bocina queda sin asignar", 200, x, dato(x)[0]["asignadoAId"] is None and dato(x)[0]["empacado"])
snorkel = dato(r("POST", E, luis, {"nombre": "Snorkel", "asignadoAId": None}))
chk("el organizador elimina lo que agregó otro 204", 204, r("DELETE", f"/equipaje/{snorkel['id']}", org))

# --- Viaje individual: lista personal, sin asignar ---
ind = dato(r("POST", "/viajes", org, {**base, "tipo": "Individual"}))
EI = f"/viajes/{ind['id']}/equipaje"
x = chk("individual: agregar sin asignar 201", 201, r("POST", EI, org, {"nombre": "Pasaporte", "asignadoAId": None}))
chk("individual: marcar empacado 200", 200, r("PUT", f"/equipaje/{dato(x)['id']}", org, {"nombre": "Pasaporte", "asignadoAId": None, "empacado": True}))
x = r("POST", EI, org, {"nombre": "Cargador", "asignadoAId": oid}); chk("individual: asignar personas 400", 400, x, cod(x) == "SOLO_VIAJE_GRUPAL")

# --- Al eliminar el viaje se va su lista ---
chk("eliminar el viaje grupal 204", 204, r("DELETE", f"/viajes/{vid}", org))
chk("eliminar el viaje individual 204", 204, r("DELETE", f"/viajes/{ind['id']}", org))
chk("la lista ya no existe 404", 404, r("GET", EI, org))
print(f"\n{ok} correctas, {fail} con error")
