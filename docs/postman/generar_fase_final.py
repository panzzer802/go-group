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

def votar(nombre, token, var_opcion, pruebas):
    p = peticion(nombre, "POST", "api/votaciones/{{votacionId}}/votos", token, {}, pruebas)
    p["request"]["body"]["raw"] = '{"opcionId": {{' + var_opcion + '}}}'
    return p


catalogo_votaciones = {
    "name": "3. Catálogo y votaciones (RF-14, RF-12)",
    "item": [
        peticion("Catálogo filtrado: 2 personas, hasta 4 días", "GET", "api/catalogo?personas=2&diasMax=4", "tokenExtrano",
                 pruebas=[status(200), "const d = pm.response.json().data;",
                          'pm.test("Todas admiten 2 personas y duran 4 días o menos", () => d.forEach(p => { pm.expect(p.personasMin).to.be.at.most(2); pm.expect(p.duracionDias).to.be.at.most(4); }));']),
        peticion("Catálogo con personas fuera de rango (400)", "GET", "api/catalogo?personas=12", "tokenExtrano",
                 pruebas=[status(400), codigo_error("VALIDACION")]),
        peticion("Detalle de la plantilla 1", "GET", "api/catalogo/1", "tokenExtrano",
                 pruebas=[status(200), 'pm.test("Con actividades", () => pm.expect(pm.response.json().data.actividades.length).to.be.above(0));']),
        peticion("Plantilla inexistente (404)", "GET", "api/catalogo/99999", "tokenExtrano",
                 pruebas=[status(404), codigo_error("PLANTILLA_NO_ENCONTRADA")]),
        peticion("Usar la plantilla 1", "POST", "api/catalogo/1/usar", "tokenExtrano", {"tipo": "Individual", "fechaInicio": "2026-12-12"},
                 [status(201), "const d = pm.response.json().data;", 'pm.collectionVariables.set("viajePlantillaId", d.id);',
                  'pm.test("Termina según la duración", () => pm.expect(d.fechaFin).to.eql("2026-12-15"));']),
        peticion("Actividades copiadas al itinerario", "GET", "api/viajes/{{viajePlantillaId}}/actividades", "tokenExtrano",
                 pruebas=[status(200), 'pm.test("Hay actividades", () => pm.expect(pm.response.json().data.length).to.be.above(0));']),
        peticion("Participante crea votación (403)", "POST", "api/viajes/{{viajeId}}/votaciones", "tokenParticipante",
                 {"pregunta": "¿A dónde cenamos?", "opciones": ["Tacos", "Mariscos"]}, [status(403), codigo_error("SOLO_ORGANIZADOR")]),
        peticion("Opciones repetidas (400)", "POST", "api/viajes/{{viajeId}}/votaciones", "tokenOrganizador",
                 {"pregunta": "¿A dónde cenamos?", "opciones": ["Tacos", "tacos"]}, [status(400), codigo_error("OPCION_INVALIDA")]),
        peticion("Organizador crea votación", "POST", "api/viajes/{{viajeId}}/votaciones", "tokenOrganizador",
                 {"pregunta": "¿A dónde cenamos?", "opciones": ["Tacos", "Mariscos", "Pizza"]},
                 [status(201), "const d = pm.response.json().data;", 'pm.collectionVariables.set("votacionId", d.id);',
                  'pm.collectionVariables.set("opcion1Id", d.opciones[0].id);', 'pm.collectionVariables.set("opcion2Id", d.opciones[1].id);']),
        votar("Part vota por Mariscos", "tokenParticipante", "opcion2Id",
              [status(201), 'pm.test("Su voto queda marcado", () => pm.expect(pm.response.json().data.miVotoOpcionId).to.eql(Number(pm.collectionVariables.get("opcion2Id"))));']),
        votar("Votar dos veces (409)", "tokenParticipante", "opcion1Id", [status(409), codigo_error("YA_VOTO")]),
        peticion("Participante cierra (403)", "PATCH", "api/votaciones/{{votacionId}}/cerrar", "tokenParticipante",
                 pruebas=[status(403), codigo_error("SOLO_ORGANIZADOR")]),
        peticion("Organizador cierra la votación", "PATCH", "api/votaciones/{{votacionId}}/cerrar", "tokenOrganizador",
                 pruebas=[status(200), 'pm.test("Cerrada", () => pm.expect(pm.response.json().data.abierta).to.eql(false));']),
        votar("Votar en una votación cerrada (409)", "tokenOrganizador", "opcion1Id", [status(409), codigo_error("VOTACION_CERRADA")]),
        peticion("Listar votaciones", "GET", "api/viajes/{{viajeId}}/votaciones", "tokenAna",
                 pruebas=[status(200), 'pm.test("Una votación", () => pm.expect(pm.response.json().data).to.have.length(1));']),
        peticion("Votaciones en un viaje individual (400)", "GET", "api/viajes/{{viajeIndividualId}}/votaciones", "tokenAna",
                 pruebas=[status(400), codigo_error("SOLO_VIAJE_GRUPAL")]),
    ],
}

def formulario(nombre, ruta, token, campos, pruebas):
    """Petición multipart/form-data. Cada campo: (clave, valor) de texto o (clave, None) para un archivo a elegir en Postman."""
    p = peticion(nombre, "POST", ruta, token, None, pruebas)
    p["request"]["header"] = []
    p["request"]["body"] = {"mode": "formdata", "formdata": [
        {"key": k, "type": "file", "src": []} if v is None else {"key": k, "value": v, "type": "text"} for k, v in campos]}
    return p


vaca_pase_admin = {
    "name": "4. Vaca, pase de lista y administración (RF-11, RF-13, RF-15)",
    "description": "La subida de una foto real y su confirmación se prueban con docs/fase-final/verificar-vaca-pase-admin.py: "
                   "en Postman, abre 'Registrar aportación con foto' y elige una imagen JPG o PNG en el campo comprobante.",
    "item": [
        peticion("La vaca del viaje", "GET", "api/viajes/{{viajeId}}/aportaciones", "tokenParticipante",
                 pruebas=[status(200), 'pm.test("Progreso de la vaca", () => pm.expect(pm.response.json().data.total).to.be.above(0));']),
        formulario("Aportación sin comprobante (400)", "api/viajes/{{viajeId}}/aportaciones", "tokenParticipante", [("monto", "1500")],
                   [status(400), codigo_error("COMPROBANTE_INVALIDO")]),
        formulario("Registrar aportación con foto (elige la imagen)", "api/viajes/{{viajeId}}/aportaciones", "tokenParticipante",
                   [("monto", "1500.50"), ("comprobante", None)],
                   ['pm.test("201 con foto o 400 si no se eligió archivo", () => pm.expect(pm.response.code).to.be.oneOf([201, 400]));']),
        peticion("Vaca en un viaje individual (400)", "GET", "api/viajes/{{viajeIndividualId}}/aportaciones", "tokenAna",
                 pruebas=[status(400), codigo_error("SOLO_VIAJE_GRUPAL")]),
        peticion("Participante lanza pase de lista (403)", "POST", "api/viajes/{{viajeId}}/pases-lista", "tokenParticipante", {"mensaje": None},
                 [status(403), codigo_error("SOLO_ORGANIZADOR")]),
        peticion("Organizador lanza pase de lista", "POST", "api/viajes/{{viajeId}}/pases-lista", "tokenOrganizador", {"mensaje": "¿Ya están en el lobby?"},
                 [status(201), "const d = pm.response.json().data;", 'pm.collectionVariables.set("paseId", d.id);',
                  'pm.test("El organizador ya está presente", () => pm.expect(d.yoConfirme).to.eql(true));']),
        peticion("Pase activo (participante pendiente)", "GET", "api/viajes/{{viajeId}}/pases-lista/activo", "tokenParticipante",
                 pruebas=[status(200), 'pm.test("Aún no confirma", () => pm.expect(pm.response.json().data.yoConfirme).to.eql(false));']),
        peticion("Participante: Estoy aquí", "POST", "api/pases-lista/{{paseId}}/confirmar", "tokenParticipante",
                 pruebas=[status(200), 'pm.test("Confirmado", () => pm.expect(pm.response.json().data.yoConfirme).to.eql(true));']),
        peticion("Confirmar dos veces (409)", "POST", "api/pases-lista/{{paseId}}/confirmar", "tokenParticipante",
                 pruebas=[status(409), codigo_error("YA_CONFIRMO")]),
        peticion("Login del administrador semilla (llena la variable adminPassword)", "POST", "api/auth/login", None, {"correo": "admin@gogroup.mx", "password": "{{adminPassword}}"},
                 [status(200), 'pm.collectionVariables.set("tokenAdmin", pm.response.json().data.token);',
                  'pm.collectionVariables.set("adminId", pm.response.json().data.usuario.id);']),
        peticion("Usuario normal entra a /admin (403)", "GET", "api/admin/usuarios", "tokenOrganizador", pruebas=[status(403), codigo_error("SIN_PERMISO")]),
        peticion("Admin busca a Ext", "GET", "api/admin/usuarios?buscar=ext.{{sufijo}}", "tokenAdmin",
                 pruebas=[status(200), 'pm.test("Lo encuentra", () => pm.expect(pm.response.json().data).to.have.length(1));']),
        peticion("Admin se desactiva a sí mismo (400)", "PATCH", "api/admin/usuarios/{{adminId}}/estado", "tokenAdmin", {"activo": False},
                 [status(400), codigo_error("NO_PUEDE_DESACTIVARSE")]),
        peticion("Admin desactiva a Ext", "PATCH", "api/admin/usuarios/{{extranoId}}/estado", "tokenAdmin", {"activo": False}, [status(200)]),
        peticion("El token de Ext deja de servir (401)", "GET", "api/viajes", "tokenExtrano", pruebas=[status(401)]),
        peticion("Admin reactiva a Ext", "PATCH", "api/admin/usuarios/{{extranoId}}/estado", "tokenAdmin", {"activo": True}, [status(200)]),
        peticion("Admin crea una plantilla", "POST", "api/catalogo", "tokenAdmin",
                 {"titulo": "Guadalajara y Tequila", "destino": "Guadalajara, Jalisco", "duracionDias": 2, "personasMin": 2, "personasMax": 6,
                  "costoEstimadoPorPersona": 2800, "descripcion": "Plantilla de prueba", "imagenUrl": None, "activa": True,
                  "actividades": [{"dia": 1, "hora": "10:00:00", "titulo": "Centro Histórico", "costoEstimado": 0},
                                  {"dia": 2, "hora": None, "titulo": "Tren a Tequila", "costoEstimado": 900}]},
                 [status(201), 'pm.collectionVariables.set("plantillaNuevaId", pm.response.json().data.id);']),
        peticion("Usuario normal crea plantilla (403)", "POST", "api/catalogo", "tokenOrganizador",
                 {"titulo": "No", "destino": "No", "duracionDias": 1, "personasMin": 1, "personasMax": 1, "costoEstimadoPorPersona": 0,
                  "descripcion": None, "imagenUrl": None, "activa": True, "actividades": []}, [status(403)]),
        peticion("Catálogo completo del admin", "GET", "api/admin/catalogo", "tokenAdmin",
                 pruebas=[status(200), 'pm.test("Incluye la nueva", () => pm.expect(pm.response.json().data.some(p => p.id == pm.collectionVariables.get("plantillaNuevaId"))).to.eql(true));']),
        peticion("Admin elimina la plantilla", "DELETE", "api/catalogo/{{plantillaNuevaId}}", "tokenAdmin", pruebas=[status(204)]),
    ],
}

accesorios = {
    "name": "5. Accesorios del avatar (RF-03)",
    "item": [
        peticion("Poner gorra, lentes y bufanda", "PUT", "api/usuarios/me", "tokenAna",
                 {"nombre": "Ana", "avatarAnimal": "ajolote", "avatarAccesorios": ["gorra", "lentes", "bufanda"]},
                 [status(200), 'pm.test("Tres accesorios", () => pm.expect(pm.response.json().data.avatarAccesorios).to.eql(["gorra", "lentes", "bufanda"]));']),
        peticion("Dos accesorios en la cabeza (400)", "PUT", "api/usuarios/me", "tokenAna",
                 {"nombre": "Ana", "avatarAnimal": "ajolote", "avatarAccesorios": ["gorra", "sombrero"]},
                 [status(400), codigo_error("ACCESORIO_INVALIDO")]),
        peticion("Los integrantes traen sus accesorios", "GET", "api/viajes/{{viajeId}}", "tokenOrganizador",
                 pruebas=[status(200), 'pm.test("Ana con gorra", () => pm.expect(pm.response.json().data.miembros.find(m => m.usuarioId == pm.collectionVariables.get("anaId")).avatarAccesorios).to.include("gorra"));']),
        peticion("Quitar todos los accesorios", "PUT", "api/usuarios/me", "tokenAna",
                 {"nombre": "Ana", "avatarAnimal": "ajolote", "avatarAccesorios": []},
                 [status(200), 'pm.test("Sin accesorios", () => pm.expect(pm.response.json().data.avatarAccesorios).to.have.length(0));']),
    ],
}

def sin_comillas(p):
    """Los ids {{...}} del cuerpo van sin comillas para que Postman los deje como números."""
    import re
    p["request"]["body"]["raw"] = re.sub(r'"(\{\{\w+Id\}\})"', r"\1", p["request"]["body"]["raw"])
    return p


equipaje = {
    "name": "6. Lista de equipaje (RF-22)",
    "item": [
        sin_comillas(peticion("Agregar artículo asignado a Part", "POST", "api/viajes/{{viajeId}}/equipaje", "tokenOrganizador",
                 {"nombre": "Bocina", "asignadoAId": "{{participanteId}}", "empacado": False},
                 [status(201), "const d = pm.response.json().data;", 'pm.collectionVariables.set("articuloId", d.id);',
                  'pm.test("Asignado a Part", () => pm.expect(d.asignadoAId).to.eql(Number(pm.collectionVariables.get("participanteId"))));'])),
        sin_comillas(peticion("Asignar a alguien de fuera (400)", "POST", "api/viajes/{{viajeId}}/equipaje", "tokenOrganizador",
                 {"nombre": "Hielera", "asignadoAId": "{{extranoId}}", "empacado": False}, [status(400), codigo_error("ASIGNADO_NO_ES_MIEMBRO")])),
        sin_comillas(peticion("Ana lo marca como empacado", "PUT", "api/equipaje/{{articuloId}}", "tokenAna",
                 {"nombre": "Bocina", "asignadoAId": "{{participanteId}}", "empacado": True},
                 [status(200), 'pm.test("Empacado", () => pm.expect(pm.response.json().data.empacado).to.eql(true));'])),
        peticion("Listar la lista de equipaje", "GET", "api/viajes/{{viajeId}}/equipaje", "tokenParticipante",
                 pruebas=[status(200), 'pm.test("Un artículo", () => pm.expect(pm.response.json().data).to.have.length(1));']),
        peticion("Listar sin ser integrante (403)", "GET", "api/viajes/{{viajeId}}/equipaje", "tokenExtrano", pruebas=[status(403), codigo_error("NO_ES_MIEMBRO")]),
        peticion("Ana no puede eliminar lo que no agregó (403)", "DELETE", "api/equipaje/{{articuloId}}", "tokenAna",
                 pruebas=[status(403), codigo_error("SOLO_CREADOR_U_ORGANIZADOR")]),
        peticion("El organizador lo elimina", "DELETE", "api/equipaje/{{articuloId}}", "tokenOrganizador", pruebas=[status(204)]),
        peticion("Artículo inexistente (404)", "PUT", "api/equipaje/{{articuloId}}", "tokenOrganizador",
                 {"nombre": "X", "asignadoAId": None, "empacado": False}, [status(404), codigo_error("ARTICULO_NO_ENCONTRADO")]),
    ],
}

monedas = {
    "name": "7. Convertidor de monedas (RF-21)",
    "item": [
        peticion("Tipos de cambio del día", "GET", "api/monedas/tipos-cambio", "tokenParticipante",
                 pruebas=[status(200), "const t = pm.response.json().data;",
                          'pm.test("Base MXN y 6 monedas", () => pm.expect(Object.keys(t.tasas)).to.eql(["MXN", "USD", "EUR", "CAD", "GBP", "JPY"]));',
                          'pm.test("1 MXN = 1 MXN", () => pm.expect(t.tasas.MXN).to.eql(1));']),
        peticion("Sin sesión (401)", "GET", "api/monedas/tipos-cambio", pruebas=[status(401)]),
    ],
}

mapa = {
    "name": "8. Mapa del itinerario (RF-18)",
    "item": [
        peticion("Actividad con ubicación", "POST", "api/viajes/{{viajeId}}/actividades", "tokenOrganizador",
                 {"titulo": "Subida al Faro", "descripcion": None, "fecha": "2026-12-12", "horaInicio": "07:00:00", "lugar": "El Faro",
                  "costoEstimado": 50, "latitud": 23.177601, "longitud": -106.427488},
                 [status(201), 'pm.collectionVariables.set("actividadMapaId", pm.response.json().data.id);',
                  'pm.test("Guarda la ubicación", () => pm.expect(pm.response.json().data.latitud).to.eql(23.177601));']),
        peticion("Solo latitud (400)", "POST", "api/viajes/{{viajeId}}/actividades", "tokenOrganizador",
                 {"titulo": "Faro", "descripcion": None, "fecha": "2026-12-12", "horaInicio": None, "lugar": None, "costoEstimado": None, "latitud": 23.17},
                 [status(400), codigo_error("UBICACION_INCOMPLETA")]),
        peticion("Buscar un lugar cerca del destino", "GET", "api/lugares/buscar?q=Faro&cerca=Mazatl%C3%A1n%2C%20Sinaloa", "tokenParticipante",
                 pruebas=['pm.test("200, o 503 sin internet", () => pm.expect(pm.response.code).to.be.oneOf([200, 503]));']),
        peticion("Búsqueda muy corta (400)", "GET", "api/lugares/buscar?q=Fa", "tokenParticipante", pruebas=[status(400), codigo_error("VALIDACION")]),
        peticion("Eliminar la actividad", "DELETE", "api/actividades/{{actividadMapaId}}", "tokenOrganizador", pruebas=[status(204)]),
    ],
}

ia = {
    "name": "9. IA, asistente y notificaciones (RF-23, RF-24 y RF-19)",
    "description": "Solo peticiones que NO llegan a la IA (no gastan saldo). La generación real se prueba con "
                   "docs/fase-final/verificar-ia.py --con-ia.",
    "item": [
        peticion("Usos de la IA de hoy", "GET", "api/ia/usos", "tokenParticipante",
                 pruebas=[status(200), 'pm.test("Límite de 5 al día", () => pm.expect(pm.response.json().data.limiteDiario).to.eql(5));']),
        peticion("Sin sesión (401)", "POST", "api/viajes/{{viajeId}}/ia/itinerario", None, {"intereses": [], "ritmo": "Normal"}, [status(401)]),
        peticion("Quien no es integrante (403)", "POST", "api/viajes/{{viajeId}}/ia/itinerario", "tokenExtrano",
                 {"intereses": ["Playa"], "ritmo": "Normal"}, [status(403), codigo_error("NO_ES_MIEMBRO")]),
        peticion("Comentario de más de 200 caracteres (400)", "POST", "api/viajes/{{viajeId}}/ia/itinerario", "tokenOrganizador",
                 {"intereses": ["Playa"], "ritmo": "Normal", "comentario": "a" * 201}, [status(400), codigo_error("VALIDACION")]),
        peticion("Primer día fuera del viaje (400)", "POST", "api/viajes/{{viajeId}}/ia/itinerario", "tokenOrganizador",
                 {"intereses": ["Comida"], "ritmo": "Tranquilo", "desde": "2030-01-01"}, [status(400), codigo_error("FECHA_FUERA_DEL_VIAJE")]),
        peticion("Asistente: pregunta muy corta (400)", "POST", "api/viajes/{{viajeId}}/ia/asistente", "tokenParticipante",
                 {"pregunta": "ok"}, [status(400), codigo_error("VALIDACION")]),
        peticion("Registrar el token de notificaciones (RF-19)", "PUT", "api/usuarios/me/push-token", "tokenParticipante",
                 {"token": "ExponentPushToken[postmanPrueba000000]"}, [status(204)]),
        peticion("Token con formato inválido (400)", "PUT", "api/usuarios/me/push-token", "tokenParticipante",
                 {"token": "no-es-un-token"}, [status(400), codigo_error("TOKEN_PUSH_INVALIDO")]),
        peticion("Quitar el token al cerrar sesión", "DELETE", "api/usuarios/me/push-token?token=ExponentPushToken%5BpostmanPrueba000000%5D", "tokenParticipante",
                 pruebas=[status(204)]),
        peticion("Asistente: quien no es integrante (403)", "POST", "api/viajes/{{viajeId}}/ia/asistente", "tokenExtrano",
                 {"pregunta": "¿Qué hacemos mañana?"}, [status(403), codigo_error("NO_ES_MIEMBRO")]),
    ],
}

ronda2 = {
    "name": "10. Personas, organizador y foto",
    "item": [
        peticion("Crear viaje grupal para 5 personas", "POST", "api/viajes", "tokenAna",
                 {"nombre": "Ronda 2", "destino": "Guanajuato", "tipo": "Grupal", "fechaInicio": "2027-03-01",
                  "fechaFin": "2027-03-03", "presupuestoPorPersona": 3000, "numeroPersonas": 5},
                 [status(201), "const d = pm.response.json().data;",
                  'pm.test("numeroPersonas = 5", () => pm.expect(d.numeroPersonas).to.eql(5));',
                  'pm.collectionVariables.set("viajeRonda2Id", d.id);', 'pm.collectionVariables.set("codigoRonda2", d.codigoInvitacion);']),
        peticion("Editar con 9 personas (400)", "PUT", "api/viajes/{{viajeRonda2Id}}", "tokenAna",
                 {"nombre": "Ronda 2", "destino": "Guanajuato", "fechaInicio": "2027-03-01", "fechaFin": "2027-03-03",
                  "presupuestoPorPersona": 3000, "numeroPersonas": 9}, [status(400)]),
        peticion("Catálogo ampliado con clima y categoría", "GET", "api/catalogo", "tokenAna",
                 pruebas=[status(200), "const l = pm.response.json().data;",
                          'pm.test("más de 20 plantillas", () => pm.expect(l.length).to.be.above(20));',
                          'pm.test("traen clima y categoría", () => pm.expect(l.filter(p => p.clima && p.categoria).length).to.be.above(20));']),
        peticion("El extraño se une al viaje", "POST", "api/viajes/unirse", "tokenExtrano", {"codigo": "{{codigoRonda2}}"}, [status(200)]),
        peticion("Un participante no puede pasar el rol (403)", "PUT", "api/viajes/{{viajeRonda2Id}}/organizador", "tokenExtrano",
                 {"usuarioId": "{{anaId}}"}, [status(403), codigo_error("SOLO_ORGANIZADOR")]),
        peticion("El organizador pasa su rol (RF-06)", "PUT", "api/viajes/{{viajeRonda2Id}}/organizador", "tokenAna",
                 {"usuarioId": "{{extranoId}}"},
                 [status(200), 'pm.test("ahora soy participante", () => pm.expect(pm.response.json().data.miRol).to.eql("Participante"));']),
        peticion("Ya como participante, sale del viaje", "DELETE", "api/viajes/{{viajeRonda2Id}}/miembros/{{anaId}}", "tokenAna", pruebas=[status(204)]),
        peticion("El nuevo organizador elimina el viaje", "DELETE", "api/viajes/{{viajeRonda2Id}}", "tokenExtrano", pruebas=[status(204)]),
        peticion("Quitar la foto de perfil (RF-03)", "DELETE", "api/usuarios/me/foto", "tokenAna",
                 pruebas=[status(200), 'pm.test("sin foto", () => pm.expect(pm.response.json().data.fotoUrl).to.eql(null));']),
        peticion("Foto con nombre inválido (404)", "GET", "api/usuarios/fotos/..%2Fsecreto.jpg", "tokenAna", pruebas=[status(404)]),
    ],
}

limpieza = {
    "name": "11. Limpieza",
    "item": [
        peticion("Eliminar el viaje creado desde la plantilla", "DELETE", "api/viajes/{{viajePlantillaId}}", "tokenExtrano", pruebas=[status(204)]),
        peticion("Eliminar el viaje grupal", "DELETE", "api/viajes/{{viajeId}}", "tokenOrganizador", pruebas=[status(204)]),
        peticion("Eliminar el viaje individual", "DELETE", "api/viajes/{{viajeIndividualId}}", "tokenAna", pruebas=[status(204)]),
    ],
}

VARIABLES = ["baseUrl", "sufijo", "tokenOrganizador", "tokenParticipante", "tokenAna", "tokenExtrano",
             "organizadorId", "participanteId", "anaId", "extranoId", "viajeId", "codigo", "gastoId", "viajeIndividualId",
             "viajePlantillaId", "votacionId", "opcion1Id", "opcion2Id", "paseId", "tokenAdmin", "adminId", "plantillaNuevaId", "adminPassword", "articuloId", "actividadMapaId", "viajeRonda2Id", "codigoRonda2"]

coleccion = {
    "info": {
        "name": "GO-GROUP · Fase final",
        "description": "Bloques de la fase final, en orden: preparación (4 usuarios y un viaje grupal), gastos y balance, "
                       "notas por día y modo individual, catálogo y votaciones, vaca, pase de lista y administración, accesorios del avatar, lista de equipaje, convertidor de monedas, mapa del itinerario, itinerario con IA y asistente (sin llamar a la IA), personas del viaje, cambio de organizador y foto de perfil, y limpieza. Ejecuta la colección completa con el Collection Runner. Cambia baseUrl si la API no "
                       "está en http://localhost:5080. La carpeta 4 necesita la variable adminPassword (la de Seed:AdminPassword; no se guarda en el repositorio). "
                       "Se genera con docs/postman/generar_fase_final.py.",
        "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
    },
    "item": [preparacion, gastos, pendientes, catalogo_votaciones, vaca_pase_admin, accesorios, equipaje, monedas, mapa, ia, ronda2, limpieza],
    "variable": [{"key": k, "value": "http://localhost:5080" if k == "baseUrl" else ""} for k in VARIABLES],
}

SALIDA.write_text(json.dumps(coleccion, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
total = sum(len(c["item"]) for c in coleccion["item"])
print(f"{SALIDA.name}: {total} peticiones")
