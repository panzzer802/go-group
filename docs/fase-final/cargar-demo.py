# GO-GROUP · Datos de demostración para la exposición.
#
# Crea, SOLO a través de la API (así se respetan todas las reglas de negocio), un escenario completo:
#   - 4 usuarios con avatar y accesorios (correos y contraseña en docs/fase-final/CUENTAS_DEMO.md, fuera de Git)
#   - "Mazatlán con la banda": viaje grupal creado desde la plantilla 1 del catálogo, con gastos
#     opcionales, un pago registrado, la vaca con comprobantes, votaciones (abierta y cerrada),
#     notas y un pase de lista activo
#   - "Mochilazo a Oaxaca": viaje individual de Jose con gastos personales
#
# Se puede ejecutar varias veces: si los viajes de demo ya existen, los elimina y los vuelve a crear.
# Uso (la contraseña de las cuentas de demo va en una variable de entorno, nunca en el código):
#   PowerShell:  $env:GOGROUP_DEMO_PASSWORD = "..."; python docs/fase-final/cargar-demo.py [http://localhost:5080]
#   Git Bash:    GOGROUP_DEMO_PASSWORD="..." python docs/fase-final/cargar-demo.py [http://localhost:5080]
import datetime
import json
import os
import struct
import sys
import urllib.error
import urllib.request
import uuid
import zlib

API = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5080") + "/api"
PASSWORD = os.environ.get("GOGROUP_DEMO_PASSWORD", "")
if len(PASSWORD) < 8:
    sys.exit("Define GOGROUP_DEMO_PASSWORD (mínimo 8 caracteres con letras y números); ver docs/fase-final/CUENTAS_DEMO.md.")
VIAJE_GRUPAL = "Mazatlán con la banda"
VIAJE_INDIVIDUAL = "Mochilazo a Oaxaca"


def llamar(metodo, ruta, token=None, cuerpo=None, datos=None, tipo="application/json"):
    if cuerpo is not None:
        datos = json.dumps(cuerpo).encode()
    cab = {"Content-Type": tipo}
    if token:
        cab["Authorization"] = "Bearer " + token
    req = urllib.request.Request(API + ruta, data=datos, method=metodo, headers=cab)
    try:
        with urllib.request.urlopen(req) as r:
            texto = r.read()
            return r.status, (json.loads(texto)["data"] if texto else None)
    except urllib.error.HTTPError as e:
        texto = e.read()
        return e.code, (json.loads(texto) if texto else None)


def exigir(resultado, *esperados):
    estado, datos = resultado
    if estado not in esperados:
        sys.exit(f"Falló una petición ({estado}): {datos}")
    return datos


def png_comprobante(ancho=240, alto=320, monto_barras=5):
    """PNG real de un 'ticket' (fondo claro, encabezado oscuro y renglones), sin librerías externas."""
    filas = []
    for y in range(alto):
        fila = bytearray([0])  # filtro "ninguno"
        for x in range(ancho):
            if y < 48:
                color = (24, 24, 27)  # encabezado
            elif 70 <= y < 70 + monto_barras * 34 and (y - 70) % 34 < 12 and 24 <= x < ancho - 24 - ((y - 70) // 34) * 18:
                color = (161, 161, 170)  # renglones
            elif 260 <= y < 280 and 24 <= x < 150:
                color = (59, 130, 246)  # total en acento
            else:
                color = (244, 244, 245)
            fila += bytes(color)
        filas.append(bytes(fila))

    def bloque(tipo, contenido):
        return struct.pack(">I", len(contenido)) + tipo + contenido + struct.pack(">I", zlib.crc32(tipo + contenido) & 0xFFFFFFFF)

    cabecera = struct.pack(">IIBBBBB", ancho, alto, 8, 2, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + bloque(b"IHDR", cabecera) + bloque(b"IDAT", zlib.compress(b"".join(filas), 9)) + bloque(b"IEND", b"")


def aportar(token, viaje_id, monto):
    limite = uuid.uuid4().hex
    cuerpo = (
        f'--{limite}\r\nContent-Disposition: form-data; name="monto"\r\n\r\n{monto:.2f}\r\n'
        f'--{limite}\r\nContent-Disposition: form-data; name="comprobante"; filename="comprobante.png"\r\nContent-Type: image/png\r\n\r\n'
    ).encode() + png_comprobante() + f"\r\n--{limite}--\r\n".encode()
    return exigir(llamar("POST", f"/viajes/{viaje_id}/aportaciones", token, datos=cuerpo, tipo=f"multipart/form-data; boundary={limite}"), 201)


def usuario(nombre, correo, animal, accesorios):
    """Registra al usuario o, si ya existe, inicia sesión; después fija su avatar y accesorios."""
    estado, datos = llamar("POST", "/auth/registro", cuerpo={"nombre": nombre, "correo": correo, "password": PASSWORD})
    if estado == 409:
        datos = exigir(llamar("POST", "/auth/login", cuerpo={"correo": correo, "password": PASSWORD}), 200)
    elif estado not in (200, 201):
        sys.exit(f"No se pudo crear {correo} ({estado}): {datos}")
    token = datos["token"]
    perfil = exigir(llamar("PUT", "/usuarios/me", token, {"nombre": nombre, "avatarAnimal": animal, "avatarAccesorios": accesorios}), 200)
    return token, perfil["id"]


def main():
    hoy = datetime.date.today()
    inicio = hoy + datetime.timedelta(days=14)

    jose, jose_id = usuario("Jose Galván", "demo.jose@gogroup.mx", "zorro", ["gorra", "lentes"])
    jesus, jesus_id = usuario("Jesús Isaguirre", "demo.jesus@gogroup.mx", "leon", ["audifonos"])
    ana, ana_id = usuario("Ana López", "demo.ana@gogroup.mx", "ajolote", ["sombrero", "mono"])
    luis, luis_id = usuario("Luis Pérez", "demo.luis@gogroup.mx", "panda", ["bufanda"])
    print("Usuarios listos")

    # Viajes de una ejecución anterior: se eliminan para empezar limpio.
    for v in exigir(llamar("GET", "/viajes", jose), 200):
        if v["nombre"] in (VIAJE_GRUPAL, VIAJE_INDIVIDUAL) and v["miRol"] == "Organizador":
            exigir(llamar("DELETE", f"/viajes/{v['id']}", jose), 204)
            print("  eliminado el viaje anterior:", v["nombre"])

    # --- Viaje grupal desde la plantilla de Mazatlán ---
    viaje = exigir(llamar("POST", "/catalogo/1/usar", jose, {"nombre": VIAJE_GRUPAL, "tipo": "Grupal", "fechaInicio": inicio.isoformat()}), 201)
    vid = viaje["id"]
    for t in (jesus, ana, luis):
        exigir(llamar("POST", "/viajes/unirse", t, {"codigo": viaje["codigoInvitacion"]}), 200)
    print(f"Viaje grupal: {VIAJE_GRUPAL} (código {viaje['codigoInvitacion']})")

    # Mapa del itinerario (RF-18): coordenadas reales (OpenStreetMap) para las actividades de la plantilla
    # y algunas más, para que cada día tenga varios puntos. "Regreso a casa" queda sin ubicación a propósito.
    coordenadas = {
        "Atardecer en el Malecón y Olas Altas": (23.194639, -106.426980),
        "Cena de mariscos en el Centro Histórico": (23.198237, -106.423350),
        "Lancha a la Isla de la Piedra y día de playa": (23.188372, -106.410330),
        "Paseo en pulmonía por la Zona Dorada": (23.244872, -106.452210),
        "Subida al Faro de Mazatlán": (23.177601, -106.427480),
        "Aguachile en el Mercado Pino Suárez": (23.202213, -106.421120),
        "Acuario Mar de Cortés": (23.230147, -106.428180),
    }
    for a in exigir(llamar("GET", f"/viajes/{vid}/actividades", jose), 200):
        if a["titulo"] in coordenadas:
            lat, lon = coordenadas[a["titulo"]]
            campos = {k: a[k] for k in ("titulo", "descripcion", "fecha", "horaInicio", "lugar", "costoEstimado")}
            exigir(llamar("PUT", f"/actividades/{a['id']}", jose, {**campos, "latitud": lat, "longitud": lon}), 200)
    dia = lambda n: (inicio + datetime.timedelta(days=n - 1)).isoformat()
    extras = [
        (jose, 1, "15:00:00", "Check-in en el Hotel Belmar", "Hotel Belmar, Olas Altas", 23.196869, -106.426530),
        (ana, 2, "08:30:00", "Embarcadero a la Isla de la Piedra", "Embarcadero Playa Sur", 23.187566, -106.417930),
        (jesus, 3, "10:00:00", "Clavadistas en la Glorieta Sánchez Taboada", "Paseo Claussen", 23.201618, -106.430360),
        (luis, 3, "18:30:00", "Atardecer en el Cerro del Vigía", "Cerro del Vigía", 23.189280, -106.425990),
        (jose, 4, "17:00:00", "Regreso a casa", None, None, None),
    ]
    for token, n, hora, titulo, lugar, lat, lon in extras:
        exigir(llamar("POST", f"/viajes/{vid}/actividades", token, {"titulo": titulo, "descripcion": None, "fecha": dia(n), "horaInicio": hora,
                                                                     "lugar": lugar, "costoEstimado": None, "latitud": lat, "longitud": lon}), 201)
    print(f"Mapa: {len(coordenadas) + 4} actividades con ubicación y 1 sin ubicación")

    # Notas (por título: el orden cambió al agregar actividades)
    por_titulo = {a["titulo"]: a["id"] for a in exigir(llamar("GET", f"/viajes/{vid}/actividades", jose), 200)}
    exigir(llamar("POST", f"/viajes/{vid}/notas", ana, {"contenido": "Check-in del hotel a las 15:00; lleven INE.", "fecha": inicio.isoformat()}), 201)
    exigir(llamar("POST", f"/viajes/{vid}/notas", jesus, {"contenido": "Reservé mesa para 4 a las 20:30.", "actividadId": por_titulo["Cena de mariscos en el Centro Histórico"]}), 201)
    exigir(llamar("POST", f"/viajes/{vid}/notas", luis, {"contenido": "Lleven bloqueador y efectivo para la lancha.", "actividadId": por_titulo["Lancha a la Isla de la Piedra y día de playa"]}), 201)

    # Lista de equipaje (RF-22): asignada y con algo ya empacado
    for token, nombre, quien, empacado in ((jose, "Bocina portátil", jesus_id, True), (ana, "Bloqueador solar", ana_id, True),
                                          (luis, "Hielera", luis_id, False), (jesus, "Toallas de playa", None, False),
                                          (jose, "Efectivo para la lancha", jose_id, False)):
        exigir(llamar("POST", f"/viajes/{vid}/equipaje", token, {"nombre": nombre, "asignadoAId": quien, "empacado": empacado}), 201)
    print("Equipaje: 5 artículos, 2 empacados")

    # Gastos (algunos opcionales: no todos participan)
    todos = [jose_id, jesus_id, ana_id, luis_id]
    gastos = [
        (jose, "Hospedaje 3 noches", 4800, "Hospedaje", jose_id, todos),
        (jesus, "Gasolina y casetas", 1200, "Transporte", jesus_id, [jose_id, jesus_id, luis_id]),
        (ana, "Cena de mariscos", 1400, "Comida", ana_id, todos),
        (luis, "Lancha a la Isla de la Piedra", 800, "Actividades", luis_id, [ana_id, luis_id]),
        (jose, "Aguachiles en el mercado", 560, "Comida", jose_id, [jose_id, jesus_id]),
    ]
    for token, concepto, monto, categoria, pagador, participantes in gastos:
        exigir(llamar("POST", f"/viajes/{vid}/gastos", token,
                      {"concepto": concepto, "monto": monto, "categoria": categoria, "pagadoPorId": pagador, "participantesIds": participantes}), 201)
    balance = exigir(llamar("GET", f"/viajes/{vid}/balance", jose), 200)
    if balance["transferencias"]:
        t = balance["transferencias"][0]
        tokens = {jose_id: jose, jesus_id: jesus, ana_id: ana, luis_id: luis}
        exigir(llamar("POST", f"/viajes/{vid}/liquidaciones", tokens[t["deUsuarioId"]],
                      {"deUsuarioId": t["deUsuarioId"], "aUsuarioId": t["aUsuarioId"], "monto": t["monto"]}), 201)
    print(f"Gastos: {len(gastos)} (total ${sum(g[2] for g in gastos):,}), con un pago registrado")

    # Vaca: una aportación confirmada y otra pendiente
    a = aportar(jesus, vid, 1500)
    exigir(llamar("PATCH", f"/aportaciones/{a['id']}/confirmar", jose), 200)
    aportar(ana, vid, 1500)
    print("Vaca: 1 aportación confirmada y 1 pendiente")

    # Votaciones: una cerrada y una abierta
    cerrada = exigir(llamar("POST", f"/viajes/{vid}/votaciones", jose, {"pregunta": "¿A qué hora salimos el viernes?", "opciones": ["6:00", "8:00", "10:00"]}), 201)
    for token, i in ((jose, 1), (jesus, 1), (ana, 0), (luis, 1)):
        exigir(llamar("POST", f"/votaciones/{cerrada['id']}/votos", token, {"opcionId": cerrada["opciones"][i]["id"]}), 201)
    exigir(llamar("PATCH", f"/votaciones/{cerrada['id']}/cerrar", jose), 200)
    abierta = exigir(llamar("POST", f"/viajes/{vid}/votaciones", jose, {"pregunta": "¿Dónde cenamos el sábado?", "opciones": ["Mariscos El Muchacho Alegre", "Tacos de marlín", "Pizza en la Zona Dorada"]}), 201)
    for token, i in ((jesus, 0), (ana, 1)):
        exigir(llamar("POST", f"/votaciones/{abierta['id']}/votos", token, {"opcionId": abierta["opciones"][i]["id"]}), 201)
    print("Votaciones: 1 cerrada y 1 abierta (Jose y Luis aún no votan)")

    # Pase de lista activo (Jesús y Luis siguen pendientes)
    pase = exigir(llamar("POST", f"/viajes/{vid}/pases-lista", jose, {"mensaje": "¿Ya están en el lobby?"}), 201)
    exigir(llamar("POST", f"/pases-lista/{pase['id']}/confirmar", ana), 200)
    print("Pase de lista activo por 2 h (faltan Jesús y Luis)")

    # --- Viaje individual ---
    ind = exigir(llamar("POST", "/viajes", jose, {"nombre": VIAJE_INDIVIDUAL, "destino": "Oaxaca, Oaxaca", "tipo": "Individual",
                                                  "fechaInicio": (inicio + datetime.timedelta(days=20)).isoformat(),
                                                  "fechaFin": (inicio + datetime.timedelta(days=23)).isoformat(), "presupuestoPorPersona": 6000}), 201)
    for concepto, monto, categoria in (("Autobús ADO", 980, "Transporte"), ("Hostal en el centro", 1350, "Hospedaje")):
        exigir(llamar("POST", f"/viajes/{ind['id']}/gastos", jose,
                      {"concepto": concepto, "monto": monto, "categoria": categoria, "pagadoPorId": jose_id, "participantesIds": [jose_id]}), 201)
    print(f"Viaje individual: {VIAJE_INDIVIDUAL}")
    print("\nListo. Entra con demo.jose@gogroup.mx (organizador) o demo.jesus / demo.ana / demo.luis @gogroup.mx.")


if __name__ == "__main__":
    main()
