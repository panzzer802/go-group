# GO-GROUP · Semana 3 · Verificación de itinerario y notas contra la API real.
# Uso: python docs/semana3/verificar-itinerario.py [http://localhost:5080]
import sys
import json, time, urllib.request, urllib.error
API=(sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5080") + "/api"; s=str(int(time.time()))
def r(m, p, t=None, b=None):
    req=urllib.request.Request(API+p, method=m, data=json.dumps(b).encode() if b is not None else None, headers={"Content-Type":"application/json", **({"Authorization":"Bearer "+t} if t else {})})
    try:
        with urllib.request.urlopen(req) as x: body=x.read(); return x.status, json.loads(body) if body else None
    except urllib.error.HTTPError as e: body=e.read(); return e.code, json.loads(body) if body else None
def reg(n): return r("POST","/auth/registro",b={"nombre":n,"correo":f"{n.lower()}{s}@prueba.mx","password":"Viajes2026"})[1]["data"]["token"]
ok=0; fail=0
def chk(desc, esp, got):
    global ok, fail
    st=got[0]; good = st==esp; ok+=good; fail+= not good
    print(("OK  " if good else "FAIL"), desc, "->", st, "" if good else got[1])
    return got
org=reg("Org"); part=reg("Part"); ext=reg("Ext")
v=r("POST","/viajes",org,{"nombre":"Prueba S3","destino":"Mazatlán","tipo":"Grupal","fechaInicio":"2026-12-12","fechaFin":"2026-12-14","presupuestoPorPersona":None})[1]["data"]
r("POST","/viajes/unirse",part,{"codigo":v["codigoInvitacion"]})
vid=v["id"]
a=chk("crear actividad 201",201,r("POST",f"/viajes/{vid}/actividades",org,{"titulo":"Playa","fecha":"2026-12-12","horaInicio":"10:00:00","lugar":"Malecón","costoEstimado":150}))[1]["data"]
chk("fecha fuera del viaje 400",400,r("POST",f"/viajes/{vid}/actividades",org,{"titulo":"Fuera","fecha":"2026-12-20"}))
chk("no integrante lista 403",403,r("GET",f"/viajes/{vid}/actividades",ext))
chk("participante edita ajena 403",403,r("PUT",f"/actividades/{a['id']}",part,{"titulo":"Cambio","fecha":"2026-12-12"}))
chk("organizador edita 200",200,r("PUT",f"/actividades/{a['id']}",org,{"titulo":"Playa Olas Altas","fecha":"2026-12-13","horaInicio":"09:30:00"}))
chk("listar por fecha 200",200,r("GET",f"/viajes/{vid}/actividades?fecha=2026-12-13",part))
n=chk("participante crea nota 201",201,r("POST",f"/viajes/{vid}/notas",part,{"contenido":"Llevar bloqueador","actividadId":a["id"]}))[1]["data"]
chk("nota sin actividad ni fecha 400",400,r("POST",f"/viajes/{vid}/notas",part,{"contenido":"x"}))
chk("listar notas 200",200,r("GET",f"/viajes/{vid}/notas?actividadId={a['id']}",org))
chk("no integrante borra nota 403",403,r("DELETE",f"/notas/{n['id']}",ext))
chk("organizador borra nota 204",204,r("DELETE",f"/notas/{n['id']}",org))
chk("eliminar actividad 204",204,r("DELETE",f"/actividades/{a['id']}",org))
chk("actividad borrada 404",404,r("DELETE",f"/actividades/{a['id']}",org))
r("DELETE",f"/viajes/{vid}",org)
print(f"\n{ok} correctas, {fail} con error")
