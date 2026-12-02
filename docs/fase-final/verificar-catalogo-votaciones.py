# GO-GROUP · Fase final · Bloque catálogo, votaciones y ruleta (RF-14, RF-12, RF-16).
# La ruleta se resuelve en la app (sin endpoint), así que aquí solo se verifican catálogo y votaciones.
# Uso: python docs/fase-final/verificar-catalogo-votaciones.py [http://localhost:5080]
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
    st=got[0]; good = bool(st==esp and cond); ok+=good; fail+= not good
    print(("OK  " if good else "FAIL"), desc, "->", st, "" if good else got[1])
    return got
def codigo(got): return (got[1] or {}).get("error",{}).get("code") if got[1] else None
(org,oid)=reg("Org"); (part,pid)=reg("Part"); (ext,xid)=reg("Ext")

# --- Catálogo (usa las 3 plantillas semilla) ---
todas=chk("catálogo sin filtros 200",200,r("GET","/catalogo",ext))[1]["data"]
chk("al menos las 3 plantillas semilla",200,(200,todas),len(todas)>=3)
x=chk("filtro 1 persona 200",200,r("GET","/catalogo?personas=1",ext))[1]["data"]
chk("con 1 persona solo plantillas que lo admiten",200,(200,x),all(p["personasMin"]<=1 for p in x) and len(x)>=1)
x=chk("filtro hasta 3 días 200",200,r("GET","/catalogo?diasMax=3",ext))[1]["data"]
chk("todas duran 3 días o menos",200,(200,x),all(p["duracionDias"]<=3 for p in x))
chk("personas fuera de rango 400",400,r("GET","/catalogo?personas=12",ext))
chk("rango de días invertido 400",400,r("GET","/catalogo?diasMin=5&diasMax=2",ext))
chk("sin token 401",401,r("GET","/catalogo"))
d=chk("detalle de la plantilla 1 200",200,r("GET","/catalogo/1",ext))[1]["data"]
chk("trae actividades por día",200,(200,d),len(d["actividades"])>0 and d["actividades"][0]["dia"]==1)
chk("plantilla inexistente 404",404,r("GET","/catalogo/99999",ext))
v=chk("usar plantilla 1 (grupal) 201",201,r("POST","/catalogo/1/usar",org,{"tipo":"Grupal","fechaInicio":"2026-12-12"}))[1]["data"]
chk("fechas y presupuesto de la plantilla",201,(201,v),v["fechaFin"]=="2026-12-15" and v["presupuestoPorPersona"]==d["costoEstimadoPorPersona"] and v["codigoInvitacion"])
acts=chk("actividades copiadas al itinerario",200,r("GET",f"/viajes/{v['id']}/actividades",org))[1]["data"]
chk("mismo número de actividades",200,(200,acts),len(acts)==len(d["actividades"]))
chk("usar sin fecha 400",400,r("POST","/catalogo/1/usar",org,{"tipo":"Grupal"}))
vid=v["id"]; r("POST","/viajes/unirse",part,{"codigo":v["codigoInvitacion"]})

# --- Votaciones ---
chk("participante crea votación 403",403,r("POST",f"/viajes/{vid}/votaciones",part,{"pregunta":"¿Cena?","opciones":["Tacos","Mariscos"]}))
chk("una sola opción 400",400,r("POST",f"/viajes/{vid}/votaciones",org,{"pregunta":"¿Cena?","opciones":["Tacos"]}))
chk("opciones repetidas 400",400,r("POST",f"/viajes/{vid}/votaciones",org,{"pregunta":"¿Cena?","opciones":["Tacos","tacos"]}))
vt=chk("organizador crea votación 201",201,r("POST",f"/viajes/{vid}/votaciones",org,{"pregunta":"¿A dónde cenamos?","opciones":["Tacos","Mariscos","Pizza"]}))[1]["data"]
op=[o["id"] for o in vt["opciones"]]
chk("no integrante lista 403",403,r("GET",f"/viajes/{vid}/votaciones",ext))
w=chk("participante vota 201",201,r("POST",f"/votaciones/{vt['id']}/votos",part,{"opcionId":op[1]}))[1]["data"]
chk("su voto queda marcado",201,(201,w),w["miVotoOpcionId"]==op[1] and w["totalVotos"]==1)
dv=chk("votar dos veces 409",409,r("POST",f"/votaciones/{vt['id']}/votos",part,{"opcionId":op[0]}))
chk("código YA_VOTO",409,dv,codigo(dv)=="YA_VOTO")
otra=r("POST",f"/viajes/{vid}/votaciones",org,{"pregunta":"¿Qué playa?","opciones":["Olas Altas","Isla de la Piedra"]})[1]["data"]
chk("opción de otra votación 400",400,r("POST",f"/votaciones/{vt['id']}/votos",org,{"opcionId":otra["opciones"][0]["id"]}))
chk("participante cierra 403",403,r("PATCH",f"/votaciones/{vt['id']}/cerrar",part))
c=chk("organizador cierra 200",200,r("PATCH",f"/votaciones/{vt['id']}/cerrar",org))[1]["data"]
chk("queda cerrada con fecha",200,(200,c),c["abierta"] is False and c["fechaCierre"])
vc=chk("votar en cerrada 409",409,r("POST",f"/votaciones/{vt['id']}/votos",org,{"opcionId":op[0]}))
chk("código VOTACION_CERRADA",409,vc,codigo(vc)=="VOTACION_CERRADA")
l=chk("listar votaciones 200",200,r("GET",f"/viajes/{vid}/votaciones",part))[1]["data"]
chk("abiertas primero",200,(200,l),l[0]["abierta"] and not l[-1]["abierta"])
ind=r("POST","/viajes",ext,{"nombre":"Solo","destino":"Oaxaca","tipo":"Individual","fechaInicio":"2026-12-12","fechaFin":"2026-12-13","presupuestoPorPersona":None})[1]["data"]
vi=chk("votación en viaje individual 400",400,r("POST",f"/viajes/{ind['id']}/votaciones",ext,{"pregunta":"¿Cena?","opciones":["A","B"]}))
chk("código SOLO_VIAJE_GRUPAL",400,vi,codigo(vi)=="SOLO_VIAJE_GRUPAL")

chk("eliminar viaje con votos 204",204,r("DELETE",f"/viajes/{vid}",org)); r("DELETE",f"/viajes/{ind['id']}",ext)
print(f"\n{ok} correctas, {fail} con error")
