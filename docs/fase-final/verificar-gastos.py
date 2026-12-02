# GO-GROUP · Fase final · Bloque gastos: verificación de gastos, balance y pagos contra la API real.
# Uso: python docs/fase-final/verificar-gastos.py [http://localhost:5080]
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
(org,oid)=reg("Org"); (part,pid)=reg("Part"); (ana,aid)=reg("Ana"); (ext,xid)=reg("Ext")
v=r("POST","/viajes",org,{"nombre":"Prueba gastos","destino":"Mazatlán","tipo":"Grupal","fechaInicio":"2026-12-12","fechaFin":"2026-12-14","presupuestoPorPersona":None})[1]["data"]
for t in (part, ana): r("POST","/viajes/unirse",t,{"codigo":v["codigoInvitacion"]})
vid=v["id"]
def gasto(monto, pagador, ids, concepto="Cena"): return {"concepto":concepto,"monto":monto,"categoria":"Comida","pagadoPorId":pagador,"participantesIds":ids}

g=chk("crear gasto 100 entre 3 -> 201",201,r("POST",f"/viajes/{vid}/gastos",org,gasto(100,oid,[oid,pid,aid])))[1]["data"]
chk("reparto al centavo 33.34+33.33+33.33",201,(201,g),sorted(p["montoAsignado"] for p in g["participantes"])==[33.33,33.33,33.34])
chk("monto cero 400",400,r("POST",f"/viajes/{vid}/gastos",org,gasto(0,oid,[oid])))
chk("sin participantes 400",400,r("POST",f"/viajes/{vid}/gastos",org,gasto(50,oid,[])))
chk("participante ajeno al viaje 400",400,r("POST",f"/viajes/{vid}/gastos",org,gasto(50,oid,[oid,xid])))
chk("no integrante lista gastos 403",403,r("GET",f"/viajes/{vid}/gastos",ext))
chk("participante edita gasto ajeno 403",403,r("PUT",f"/gastos/{g['id']}",part,gasto(90,oid,[oid,pid])))
chk("organizador edita (700 entre él y Part) 200",200,r("PUT",f"/gastos/{g['id']}",org,gasto(700,oid,[oid,pid])))
chk("consultar gasto 200",200,r("GET",f"/gastos/{g['id']}",ana))
b=chk("balance 200",200,r("GET",f"/viajes/{vid}/balance",ana))[1]["data"]
t=b["transferencias"]
chk("una transferencia: Part le paga 350 a Org",200,(200,b),len(t)==1 and t[0]["deUsuarioId"]==pid and t[0]["aUsuarioId"]==oid and t[0]["monto"]==350)
chk("pago mayor a la deuda 400",400,r("POST",f"/viajes/{vid}/liquidaciones",part,{"deUsuarioId":pid,"aUsuarioId":oid,"monto":400}))
chk("tercero registra pago ajeno 403",403,r("POST",f"/viajes/{vid}/liquidaciones",ana,{"deUsuarioId":pid,"aUsuarioId":oid,"monto":350}))
chk("Part marca como pagado 201",201,r("POST",f"/viajes/{vid}/liquidaciones",part,{"deUsuarioId":pid,"aUsuarioId":oid,"monto":350}))
b=chk("balance a mano 200",200,r("GET",f"/viajes/{vid}/balance",org))[1]["data"]
chk("sin transferencias y saldos en cero",200,(200,b),b["transferencias"]==[] and all(x["saldo"]==0 for x in b["saldos"]))
chk("participante elimina gasto ajeno 403",403,r("DELETE",f"/gastos/{g['id']}",part))
chk("organizador elimina gasto 204",204,r("DELETE",f"/gastos/{g['id']}",org))
chk("gasto borrado 404",404,r("GET",f"/gastos/{g['id']}",org))
chk("eliminar viaje con pagos registrados 204",204,r("DELETE",f"/viajes/{vid}",org))
print(f"\n{ok} correctas, {fail} con error")
