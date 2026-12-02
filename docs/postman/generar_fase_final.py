# GO-GROUP · Genera la colección de Postman de la fase final (una carpeta por bloque).
# Uso: python docs/postman/generar_fase_final.py
# Escribe docs/postman/GO-GROUP_FaseFinal.postman_collection.json. Ejecútala completa y en orden
# con el Collection Runner: cada carpeta usa las variables que guardan las anteriores.
import json
from pathlib import Path

SALIDA = Path(__file__).with_name("GO-GROUP_FaseFinal.postman_collection.json")


def peticion(nombre, metodo, ruta, token=None, cuerpo=None, pruebas=(), antes=()):
    partes = [p for p in ruta.strip("/").split("/")]
    req = {
        "method": metodo,
        "header": [{"key": "Content-Type", "value": "application/json"}],
        "url": {"raw": "{{baseUrl}}/" + ruta.strip("/"), "host": ["{{baseUrl}}"], "path": partes},
    }
    if cuerpo is not None:
        req["body"] = {"mode": "raw", "raw": json.dumps(cuerpo, ensure_ascii=False, indent=2),
                       "options": {"raw": {"language": "json"}}}
    if token:
        req["auth"] = {"type": "bearer", "bearer": [{"key": "token", "value": "{{" + token + "}}", "type": "string"}]}
    else:
        req["auth"] = {"type": "noauth"}
    eventos = [{"listen": "test", "script": {"type": "text/javascript", "exec": list(pruebas)}}]
    if antes:
        eventos.append({"listen": "prerequest", "script": {"type": "text/javascript", "exec": list(antes)}})
    return {"name": nombre, "request": req, "event": eventos}


def status(codigo):
    return f'pm.test("HTTP {codigo}", () => pm.response.to.have.status({codigo}));'


def codigo_error(code):
    return f'pm.test("error.code = {code}", () => pm.expect(pm.response.json().error.code).to.eql("{code}"));'


def registro(nombre, var_token, var_id):
    return peticion(
        f"Registro de {nombre}", "POST", "api/auth/registro",
        cuerpo={"nombre": nombre, "correo": f"{nombre.lower()}.{{{{sufijo}}}}@prueba.mx", "password": "Viajes2026"},
        pruebas=['pm.test("Registro correcto", () => pm.expect(pm.response.code).to.be.oneOf([200, 201]));',
                 "const d = pm.response.json().data;",
                 f'pm.collectionVariables.set("{var_token}", d.token);',
                 f'pm.collectionVariables.set("{var_id}", d.usuario.id);'],
        antes=['if (!pm.collectionVariables.get("sufijo")) pm.collectionVariables.set("sufijo", Date.now());'],
    )


def gasto(monto, pagador, participantes, concepto="Cena en el malecón"):
    return {"concepto": concepto, "monto": monto, "categoria": "Comida",
            "pagadoPorId": pagador, "participantesIds": participantes}


preparacion = {
    "name": "0. Preparación",
    "item": [
        registro("Org", "tokenOrganizador", "organizadorId"),
        registro("Part", "tokenParticipante", "participanteId"),
        registro("Ana", "tokenAna", "anaId"),
        registro("Ext", "tokenExtrano", "extranoId"),
        peticion("Crear viaje grupal", "POST", "api/viajes", "tokenOrganizador",
                 {"nombre": "Mazatlán fase final", "destino": "Mazatlán, Sinaloa", "tipo": "Grupal",
                  "fechaInicio": "2026-12-12", "fechaFin": "2026-12-14", "presupuestoPorPersona": None},
                 [status(201), "const d = pm.response.json().data;",
                  'pm.collectionVariables.set("viajeId", d.id);',
                  'pm.collectionVariables.set("codigo", d.codigoInvitacion);']),
        peticion("Part se une", "POST", "api/viajes/unirse", "tokenParticipante", {"codigo": "{{codigo}}"}, [status(200)]),
        peticion("Ana se une", "POST", "api/viajes/unirse", "tokenAna", {"codigo": "{{codigo}}"}, [status(200)]),
    ],
}

ORG, PART, ANA, EXT = "{{organizadorId}}", "{{participanteId}}", "{{anaId}}", "{{extranoId}}"


def cuerpo_gasto(monto, pagador, participantes):
    # Los ids van sin comillas ({{organizadorId}}): Postman los reemplaza dentro del texto y quedan como números.
    texto = json.dumps(gasto(monto, "__P__", ["__I__"]), ensure_ascii=False, indent=2)
    texto = texto.replace('"__P__"', pagador).replace('"__I__"', ", ".join(participantes))
    return texto


def con_cuerpo_crudo(p, texto):
    p["request"]["body"]["raw"] = texto
    return p


def pg(nombre, metodo, ruta, token, monto, pagador, participantes, pruebas):
    p = peticion(nombre, metodo, ruta, token, {}, pruebas)
    return con_cuerpo_crudo(p, cuerpo_gasto(monto, pagador, participantes))


def pago(nombre, token, monto, pruebas):
    p = peticion(nombre, "POST", "api/viajes/{{viajeId}}/liquidaciones", token, {}, pruebas)
    p["request"]["body"]["raw"] = (
        "{\n  \"deUsuarioId\": {{participanteId}},\n  \"aUsuarioId\": {{organizadorId}},\n  \"monto\": " + str(monto) + "\n}")
    return p


gastos = {
    "name": "1. Gastos y balance (RF-09, RF-10)",
    "item": [
        pg("Registrar gasto de $100 entre 3", "POST", "api/viajes/{{viajeId}}/gastos", "tokenOrganizador", 100, ORG, [ORG, PART, ANA],
           [status(201), "const d = pm.response.json().data;", 'pm.collectionVariables.set("gastoId", d.id);',
            'pm.test("Reparto al centavo: 33.34 + 33.33 + 33.33", () => pm.expect(d.participantes.map(p => p.montoAsignado).sort()).to.eql([33.33, 33.33, 33.34]));']),
        pg("Monto cero (400)", "POST", "api/viajes/{{viajeId}}/gastos", "tokenOrganizador", 0, ORG, [ORG],
           [status(400), codigo_error("VALIDACION")]),
        pg("Sin participantes (400)", "POST", "api/viajes/{{viajeId}}/gastos", "tokenOrganizador", 50, ORG, [],
           [status(400), codigo_error("SIN_PARTICIPANTES")]),
        pg("Participante que no es integrante (400)", "POST", "api/viajes/{{viajeId}}/gastos", "tokenOrganizador", 50, ORG, [ORG, EXT],
           [status(400), codigo_error("PARTICIPANTE_NO_ES_MIEMBRO")]),
        peticion("Listar gastos sin ser integrante (403)", "GET", "api/viajes/{{viajeId}}/gastos", "tokenExtrano",
                 pruebas=[status(403), codigo_error("NO_ES_MIEMBRO")]),
        pg("Participante edita un gasto ajeno (403)", "PUT", "api/gastos/{{gastoId}}", "tokenParticipante", 90, ORG, [ORG, PART],
           [status(403), codigo_error("SOLO_PAGADOR_U_ORGANIZADOR")]),
        pg("Organizador edita: $700 solo entre él y Part", "PUT", "api/gastos/{{gastoId}}", "tokenOrganizador", 700, ORG, [ORG, PART],
           [status(200), 'pm.test("Ahora son 2 participantes de $350", () => pm.expect(pm.response.json().data.participantes.map(p => p.montoAsignado)).to.eql([350, 350]));']),
        peticion("Listar gastos", "GET", "api/viajes/{{viajeId}}/gastos", "tokenAna",
                 pruebas=[status(200), 'pm.test("Un gasto", () => pm.expect(pm.response.json().data).to.have.length(1));']),
        peticion("Consultar un gasto", "GET", "api/gastos/{{gastoId}}", "tokenAna", pruebas=[status(200)]),
        peticion("Balance: Part le debe $350 a Org", "GET", "api/viajes/{{viajeId}}/balance", "tokenAna",
                 pruebas=[status(200), "const b = pm.response.json().data;",
                          'pm.test("Total gastado 700", () => pm.expect(b.totalGastado).to.eql(700));',
                          'pm.test("Ana (no participó) queda en 0", () => pm.expect(b.saldos.find(s => s.usuarioId == pm.collectionVariables.get("anaId")).saldo).to.eql(0));',
                          'pm.test("Una transferencia de 350", () => { pm.expect(b.transferencias).to.have.length(1); pm.expect(b.transferencias[0].monto).to.eql(350); });']),
        pago("Pagar más de lo que se debe (400)", "tokenParticipante", 400, [status(400), codigo_error("MONTO_EXCEDE_DEUDA")]),
        pago("Un tercero registra el pago (403)", "tokenAna", 350, [status(403), codigo_error("SIN_PERMISO")]),
        pago("Part marca como pagado", "tokenParticipante", 350, [status(201)]),
        peticion("Balance: están a mano", "GET", "api/viajes/{{viajeId}}/balance", "tokenOrganizador",
                 pruebas=[status(200), "const b = pm.response.json().data;",
                          'pm.test("Sin transferencias", () => pm.expect(b.transferencias).to.have.length(0));',
                          'pm.test("Un pago registrado", () => pm.expect(b.pagos).to.have.length(1));']),
        peticion("Participante elimina un gasto ajeno (403)", "DELETE", "api/gastos/{{gastoId}}", "tokenParticipante",
                 pruebas=[status(403)]),
        peticion("Organizador elimina el gasto", "DELETE", "api/gastos/{{gastoId}}", "tokenOrganizador", pruebas=[status(204)]),
        peticion("Gasto eliminado (404)", "GET", "api/gastos/{{gastoId}}", "tokenOrganizador",
                 pruebas=[status(404), codigo_error("GASTO_NO_ENCONTRADO")]),
    ],
}

def nota_dia(nombre, token, fecha, pruebas):
    return peticion(nombre, "POST", "api/viajes/{{viajeId}}/notas", token,
                    {"contenido": "Check-out del hotel a las 12", "fecha": fecha}, pruebas)


pendientes = {
    "name": "2. Notas por día y modo individual (RF-08, RF-17)",
    "item": [
        nota_dia("Nota del día (sin actividad)", "tokenParticipante", "2026-12-12", [status(201)]),
        nota_dia("Nota de un día fuera del viaje (400)", "tokenParticipante", "2026-12-30",
                 [status(400), codigo_error("FECHA_FUERA_DEL_VIAJE")]),
        peticion("Notas del día", "GET", "api/viajes/{{viajeId}}/notas?fecha=2026-12-12", "tokenOrganizador",
                 pruebas=[status(200), 'pm.test("Solo notas generales del día", () => pm.response.json().data.forEach(n => pm.expect(n.actividadId).to.eql(null)));']),
        peticion("Crear viaje individual", "POST", "api/viajes", "tokenAna",
                 {"nombre": "Mochilazo", "destino": "Oaxaca, Oaxaca", "tipo": "Individual",
                  "fechaInicio": "2026-12-12", "fechaFin": "2026-12-15", "presupuestoPorPersona": 5000},
                 [status(201), "const d = pm.response.json().data;",
                  'pm.collectionVariables.set("viajeIndividualId", d.id);',
                  'pm.test("Sin código ni vaca", () => { pm.expect(d.codigoInvitacion).to.eql(null); pm.expect(d.vaca).to.eql(null); });']),
        peticion("Integrantes de un viaje individual (400)", "GET", "api/viajes/{{viajeIndividualId}}/miembros", "tokenAna",
                 pruebas=[status(400), codigo_error("SOLO_VIAJE_GRUPAL")]),
        con_cuerpo_crudo(peticion("Gasto personal", "POST", "api/viajes/{{viajeIndividualId}}/gastos", "tokenAna", {}, [status(201)]),
                         cuerpo_gasto(450, "{{anaId}}", ["{{anaId}}"]).replace("Cena en el malecón", "Hostal")),
        peticion("Balance individual sin transferencias", "GET", "api/viajes/{{viajeIndividualId}}/balance", "tokenAna",
                 pruebas=[status(200), 'pm.test("Sin transferencias", () => pm.expect(pm.response.json().data.transferencias).to.have.length(0));']),
        con_cuerpo_crudo(peticion("Pago en viaje individual (400)", "POST", "api/viajes/{{viajeIndividualId}}/liquidaciones", "tokenAna", {},
                                  [status(400), codigo_error("SOLO_VIAJE_GRUPAL")]),
                         '{"deUsuarioId": {{anaId}}, "aUsuarioId": {{organizadorId}}, "monto": 10}'),
    ],
}

limpieza = {
    "name": "9. Limpieza",
    "item": [
        peticion("Eliminar el viaje grupal", "DELETE", "api/viajes/{{viajeId}}", "tokenOrganizador", pruebas=[status(204)]),
        peticion("Eliminar el viaje individual", "DELETE", "api/viajes/{{viajeIndividualId}}", "tokenAna", pruebas=[status(204)]),
    ],
}

VARIABLES = ["baseUrl", "sufijo", "tokenOrganizador", "tokenParticipante", "tokenAna", "tokenExtrano",
             "organizadorId", "participanteId", "anaId", "extranoId", "viajeId", "codigo", "gastoId", "viajeIndividualId"]

coleccion = {
    "info": {
        "name": "GO-GROUP · Fase final",
        "description": "Bloques de la fase final, en orden: preparación (4 usuarios y un viaje grupal), gastos y balance, "
                       "notas por día y modo individual, y limpieza. Ejecuta la colección completa con el Collection Runner. Cambia baseUrl si la API no "
                       "está en http://localhost:5080. Se genera con docs/postman/generar_fase_final.py.",
        "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
    },
    "item": [preparacion, gastos, pendientes, limpieza],
    "variable": [{"key": k, "value": "http://localhost:5080" if k == "baseUrl" else ""} for k in VARIABLES],
}

SALIDA.write_text(json.dumps(coleccion, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
total = sum(len(c["item"]) for c in coleccion["item"])
print(f"{SALIDA.name}: {total} peticiones")
