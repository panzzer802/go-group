# GO-GROUP · Fase final · Bloque de pendientes rápidos: notas por día y modo individual (RF-08, RF-17).
# Uso: python docs/fase-final/verificar-pendientes.py [http://localhost:5080]
import sys
import json, time, urllib.request, urllib.error
API=(sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5080") + "/api"; s=str(int(time.time()))
def r(m, p, t=None, b=None):
    req=urllib.request.Request(API+p, method=m, data=json.dumps(b).encode() if b is not None else None, headers={"Content-Type":"application/json", **({"Authorization":"Bearer "+t} if t else {})})
    try:
        with urllib.request.urlopen(req) as x: body=x.read(); return x.status, json.loads(body) if body else None
    except urllib.error.HTTPError as e: body=e.read(); return e.code, json.loads(body) if body else None
def reg(n):
    d=r("POST","/auth/registro",b={"nombre":n,"correo":f"{n.lower()}{s}@prueba.mx","password":"Viajes2026"})[1]["data"]
    return d["token"], d["usuario"]["id"]
ok=0; fail=0
def chk(desc, esp, got, cond=True):
    global ok, fail
    st=got[0]; good = st==esp and cond; ok+=good; fail+= not good
    print(("OK  " if good else "FAIL"), desc, "->", st, "" if good else got[1])
    return got
def codigo(got): return (got[1] or {}).get("error",{}).get("code") if got[1] else None
(yo,yid)=reg("Solo"); (org,oid)=reg("Org"); (part,pid)=reg("Part")

# --- Notas por día (viaje grupal) ---
g=r("POST","/viajes",org,{"nombre":"Grupal notas","destino":"Mazatlán","tipo":"Grupal","fechaInicio":"2026-12-12","fechaFin":"2026-12-14","presupuestoPorPersona":None})[1]["data"]
r("POST","/viajes/unirse",part,{"codigo":g["codigoInvitacion"]})
a=r("POST",f"/viajes/{g['id']}/actividades",org,{"titulo":"Playa","fecha":"2026-12-12"})[1]["data"]
chk("nota de actividad 201",201,r("POST",f"/viajes/{g['id']}/notas",part,{"contenido":"Llevar bloqueador","actividadId":a["id"]}))
chk("nota del día 201",201,r("POST",f"/viajes/{g['id']}/notas",part,{"contenido":"Check-out a las 12","fecha":"2026-12-12"}))
chk("nota de día fuera del viaje 400",400,r("POST",f"/viajes/{g['id']}/notas",part,{"contenido":"x","fecha":"2026-12-30"}))
dia=chk("listar notas del día 200",200,r("GET",f"/viajes/{g['id']}/notas?fecha=2026-12-12",org))[1]["data"]
chk("el día solo trae su nota general",200,(200,dia),len(dia)==1 and dia[0]["actividadId"] is None)
x=r("GET",f"/viajes/{g['id']}/notas?fecha=2026-12-13",org)
chk("listar notas de otro día: vacío",200,x,x[1] is not None and x[1]["data"]==[])
chk("integrantes en viaje grupal 200",200,r("GET",f"/viajes/{g['id']}/miembros",part))

# --- Modo individual (RF-17) ---
v=chk("crear viaje individual 201",201,r("POST","/viajes",yo,{"nombre":"Mochilazo","destino":"Oaxaca","tipo":"Individual","fechaInicio":"2026-12-12","fechaFin":"2026-12-15","presupuestoPorPersona":5000}))[1]["data"]
chk("sin código ni vaca",201,(201,v),v["codigoInvitacion"] is None and v["vaca"] is None)
m=chk("integrantes en viaje individual 400",400,r("GET",f"/viajes/{v['id']}/miembros",yo))
chk("código SOLO_VIAJE_GRUPAL",400,m,codigo(m)=="SOLO_VIAJE_GRUPAL")
chk("el dueño no puede salirse 400",400,r("DELETE",f"/viajes/{v['id']}/miembros/{yid}",yo))
chk("gasto personal 201",201,r("POST",f"/viajes/{v['id']}/gastos",yo,{"concepto":"Hostal","monto":450,"categoria":"Hospedaje","pagadoPorId":yid,"participantesIds":[yid]}))
chk("gasto con otra persona 400",400,r("POST",f"/viajes/{v['id']}/gastos",yo,{"concepto":"Cena","monto":300,"categoria":"Comida","pagadoPorId":yid,"participantesIds":[yid,oid]}))
b=chk("balance individual 200",200,r("GET",f"/viajes/{v['id']}/balance",yo))[1]["data"]
chk("sin transferencias",200,(200,b),b["transferencias"]==[] and b["totalGastado"]==450)
p=chk("pago en viaje individual 400",400,r("POST",f"/viajes/{v['id']}/liquidaciones",yo,{"deUsuarioId":yid,"aUsuarioId":oid,"monto":10}))
chk("código SOLO_VIAJE_GRUPAL en pagos",400,p,codigo(p)=="SOLO_VIAJE_GRUPAL")
chk("nota del día en viaje individual 201",201,r("POST",f"/viajes/{v['id']}/notas",yo,{"contenido":"Comprar boletos del ADO","fecha":"2026-12-13"}))

r("DELETE",f"/viajes/{g['id']}",org); r("DELETE",f"/viajes/{v['id']}",yo)
print(f"\n{ok} correctas, {fail} con error")
