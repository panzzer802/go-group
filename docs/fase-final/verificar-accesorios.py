# GO-GROUP · Fase final · Bloque de pulido visual: accesorios del avatar (RF-06).
# Uso: python docs/fase-final/verificar-accesorios.py [http://localhost:5080]
import sys
import json, time, urllib.request, urllib.error
API=(sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5080") + "/api"; s=str(int(time.time()))
def r(m, p, t=None, b=None):
    req=urllib.request.Request(API+p, method=m, data=json.dumps(b).encode() if b is not None else None, headers={"Content-Type":"application/json", **({"Authorization":"Bearer "+t} if t else {})})
    try:
        with urllib.request.urlopen(req) as x: body=x.read(); return x.status, json.loads(body) if body else None
    except urllib.error.HTTPError as e: body=e.read(); return e.code, json.loads(body) if body else None
ok=0; fail=0
def chk(desc, esp, got, cond=True):
    global ok, fail
    st=got[0]; good=bool(st==esp and cond); ok+=good; fail+= not good
    print(("OK  " if good else "FAIL"), desc, "->", st, "" if good else got[1])
    return got
def codigo(got): return (got[1] or {}).get("error",{}).get("code") if got[1] else None

d=r("POST","/auth/registro",b={"nombre":"Acc","correo":f"acc{s}@prueba.mx","password":"Viajes2026"})[1]["data"]; t=d["token"]
chk("perfil nuevo sin accesorios",200,(200,d),d["usuario"]["avatarAccesorios"]==[])
p=chk("poner gorra, lentes y bufanda 200",200,r("PUT","/usuarios/me",t,{"nombre":"Acc","avatarAnimal":"zorro","avatarAccesorios":["gorra","lentes","bufanda"]}))[1]["data"]
chk("se devuelven en orden",200,(200,p),p["avatarAccesorios"]==["gorra","lentes","bufanda"])
x=chk("dos en la cabeza 400",400,r("PUT","/usuarios/me",t,{"nombre":"Acc","avatarAnimal":"zorro","avatarAccesorios":["gorra","sombrero"]}))
chk("código ACCESORIO_INVALIDO",400,x,codigo(x)=="ACCESORIO_INVALIDO")
chk("accesorio inexistente 400",400,r("PUT","/usuarios/me",t,{"nombre":"Acc","avatarAnimal":"zorro","avatarAccesorios":["corona"]}))
p=chk("sin el campo se conservan 200",200,r("PUT","/usuarios/me",t,{"nombre":"Acc 2","avatarAnimal":"zorro"}))[1]["data"]
chk("siguen los 3",200,(200,p),len(p["avatarAccesorios"])==3)
v=r("POST","/viajes",t,{"nombre":"Prueba","destino":"Oaxaca","tipo":"Grupal","fechaInicio":"2026-12-12","fechaFin":"2026-12-13","presupuestoPorPersona":None})[1]["data"]
chk("los integrantes traen sus accesorios",201,(201,v),v["miembros"][0]["avatarAccesorios"]==["gorra","lentes","bufanda"])
p=chk("lista vacía los quita 200",200,r("PUT","/usuarios/me",t,{"nombre":"Acc","avatarAnimal":"zorro","avatarAccesorios":[]}))[1]["data"]
chk("sin accesorios",200,(200,p),p["avatarAccesorios"]==[])
r("DELETE",f"/viajes/{v['id']}",t)
print(f"\n{ok} correctas, {fail} con error")
