# GO-GROUP · RF-21 Convertidor de monedas: verificación contra la API real.
# Uso: python docs/fase-final/verificar-monedas.py [http://localhost:5080] [--sin-internet | --nunca-descargado]
#   sin opción          la API tiene internet: tipo de cambio del día, en caché.
#   --sin-internet      la API no llega a Frankfurter y lo guardado tiene más de 12 h: lo entrega como desactualizado.
#   --nunca-descargado  sin internet y sin archivo guardado: 503 con mensaje claro.
# Para simular sin internet, arranca la API con Monedas__UrlBase=http://127.0.0.1:9/ (y para el último caso,
# además Monedas__Archivo=App_Data/no-existe.json).
import json, sys, time, urllib.error, urllib.request

args = [a for a in sys.argv[1:] if not a.startswith("--")]
modo = next((a for a in sys.argv[1:] if a.startswith("--")), "--con-internet")
API = (args[0] if args else "http://localhost:5080") + "/api"; s = str(int(time.time()))


def r(m, p, t=None, b=None):
    q = urllib.request.Request(API + p, method=m, data=json.dumps(b).encode() if b is not None else None,
                               headers={"Content-Type": "application/json", **({"Authorization": "Bearer " + t} if t else {})})
    inicio = time.monotonic()
    try:
        with urllib.request.urlopen(q, timeout=60) as x: c = x.read(); return x.status, json.loads(c) if c else None, time.monotonic() - inicio
    except urllib.error.HTTPError as e: c = e.read(); return e.code, json.loads(c) if c else None, time.monotonic() - inicio


ok = fail = 0
def chk(desc, esperado, x, cond=True):
    global ok, fail
    bien = bool(x[0] == esperado and cond); ok += bien; fail += not bien
    print("OK  " if bien else "FAIL", desc, "->", x[0], "" if bien else x[1]); return x


d = r("POST", "/auth/registro", b={"nombre": "Monedas", "correo": f"monedas{s}@prueba.mx", "password": "Viajes2026"})[1]["data"]
tk = d["token"]
R = "/monedas/tipos-cambio"
chk("sin sesión 401", 401, r("GET", R))

if modo == "--nunca-descargado":
    x = r("GET", R, tk)
    chk("nunca descargado y sin internet 503", 503, x, x[1]["error"]["code"] == "TIPOS_CAMBIO_NO_DISPONIBLES" and "internet" in x[1]["error"]["message"])
    x = r("GET", R, tk)
    chk("el segundo intento responde rápido (no reintenta en 5 min)", 503, x, x[2] < 3)
else:
    x = chk("tipos de cambio 200", 200, r("GET", R, tk))
    t = x[1]["data"]
    chk("base MXN y las 6 monedas", 200, x, t["base"] == "MXN" and list(t["tasas"]) == ["MXN", "USD", "EUR", "CAD", "GBP", "JPY"] and t["tasas"]["MXN"] == 1)
    chk("tasas razonables (1 USD entre 10 y 40 MXN)", 200, x, 10 < 1 / t["tasas"]["USD"] < 40 and all(v > 0 for v in t["tasas"].values()))
    chk("trae fecha y hora de actualización", 200, x, len(t["fecha"]) == 10 and t["actualizadoEn"].endswith("Z"))
    if modo == "--sin-internet":
        chk("sin internet: el último guardado, marcado como desactualizado", 200, x, t["desactualizado"] is True)
    else:
        chk("del día (no desactualizado)", 200, x, t["desactualizado"] is False)
    y = r("GET", R, tk)
    chk("la segunda consulta sale de la caché (mismo momento de descarga, rápida)", 200, y, y[1]["data"]["actualizadoEn"] == t["actualizadoEn"] and y[2] < 2)
    inv = r("POST", "/auth/invitado")
    if inv[0] == 200:
        chk("la demo de solo lectura también lo consulta 200", 200, r("GET", R, inv[1]["data"]["token"]))
print(f"\n{ok} correctas, {fail} con error")
