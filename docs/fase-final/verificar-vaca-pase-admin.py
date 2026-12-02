# GO-GROUP · Fase final · Bloque vaca, pase de lista y administración (RF-11, RF-13, RF-15).
# Uso: python docs/fase-final/verificar-vaca-pase-admin.py [http://localhost:5080]
# La parte de administración necesita la contraseña del administrador semilla en la variable de
# entorno GOGROUP_ADMIN_PASSWORD (la misma de Seed:AdminPassword); sin ella, esa parte se omite.
import os, sys, uuid
import json, time, urllib.request, urllib.error
API=(sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5080") + "/api"; s=str(int(time.time()))
ADMIN=("admin@gogroup.mx", os.environ.get("GOGROUP_ADMIN_PASSWORD", ""))

def enviar(m, p, t=None, datos=None, tipo="application/json"):
    req=urllib.request.Request(API+p, method=m, data=datos, headers={"Content-Type":tipo, **({"Authorization":"Bearer "+t} if t else {})})
    try:
        with urllib.request.urlopen(req) as x:
            body=x.read(); ct=x.headers.get("Content-Type","")
            return x.status, (json.loads(body) if body and "json" in ct else {"bytes": body, "tipo": ct})
    except urllib.error.HTTPError as e: body=e.read(); return e.code, json.loads(body) if body else None
def r(m, p, t=None, b=None): return enviar(m, p, t, json.dumps(b).encode() if b is not None else None)
def multipart(p, t, monto, archivo=None, nombre="foto.jpg", tipo_archivo="image/jpeg"):
    limite=uuid.uuid4().hex; partes=[]
    if monto is not None: partes.append(f'--{limite}\r\nContent-Disposition: form-data; name="monto"\r\n\r\n{monto}\r\n'.encode())
    if archivo is not None:
        partes.append(f'--{limite}\r\nContent-Disposition: form-data; name="comprobante"; filename="{nombre}"\r\nContent-Type: {tipo_archivo}\r\n\r\n'.encode() + archivo + b"\r\n")
    partes.append(f"--{limite}--\r\n".encode())
    return enviar("POST", p, t, b"".join(partes), f"multipart/form-data; boundary={limite}")
def reg(n):
    d=r("POST","/auth/registro",b={"nombre":n,"correo":f"{n.lower()}{s}@prueba.mx","password":"Viajes2026"})[1]["data"]
    return d["token"], d["usuario"]["id"]
ok=0; fail=0
def chk(desc, esp, got, cond=True):
    global ok, fail
    st=got[0]; good=bool(st==esp and cond); ok+=good; fail+= not good
    print(("OK  " if good else "FAIL"), desc, "->", st, "" if good else got[1])
    return got
def codigo(got): return (got[1] or {}).get("error",{}).get("code") if isinstance(got[1], dict) else None

JPG=bytes([0xFF,0xD8,0xFF,0xE0,0x00,0x10])+b"JFIF\x00"+b"\x00"*200+bytes([0xFF,0xD9])
EXE=b"MZ\x90\x00"+b"\x00"*200
(org,oid)=reg("Org"); (part,pid)=reg("Part"); (ext,xid)=reg("Ext")
v=r("POST","/viajes",org,{"nombre":"Vaca y pase","destino":"Mazatlán","tipo":"Grupal","fechaInicio":"2026-12-12","fechaFin":"2026-12-14","presupuestoPorPersona":3000})[1]["data"]
r("POST","/viajes/unirse",part,{"codigo":v["codigoInvitacion"]}); vid=v["id"]

# --- Vaca ---
chk("aportación sin comprobante 400",400,multipart(f"/viajes/{vid}/aportaciones",part,"1500"))
x=chk("ejecutable renombrado a .jpg 400",400,multipart(f"/viajes/{vid}/aportaciones",part,"1500",EXE))
chk("código COMPROBANTE_INVALIDO",400,x,codigo(x)=="COMPROBANTE_INVALIDO")
chk("archivo de más de 5 MB rechazado",400,multipart(f"/viajes/{vid}/aportaciones",part,"1500",JPG+b"\x00"*(5*1024*1024)))
chk("monto cero 400",400,multipart(f"/viajes/{vid}/aportaciones",part,"0",JPG))
chk("no integrante aporta 403",403,multipart(f"/viajes/{vid}/aportaciones",ext,"100",JPG))
a=chk("aportación con JPG 201",201,multipart(f"/viajes/{vid}/aportaciones",part,"1500.50",JPG))[1]["data"]
chk("queda pendiente con ruta protegida",201,(201,a),a["estado"]=="Pendiente" and a["comprobanteUrl"]==f"/api/aportaciones/{a['id']}/comprobante")
c=chk("integrante ve el comprobante 200",200,enviar("GET",f"/aportaciones/{a['id']}/comprobante",org))
chk("devuelve la misma imagen",200,c,c[1].get("bytes")==JPG and "image/jpeg" in c[1].get("tipo",""))
chk("no integrante ve el comprobante 403",403,enviar("GET",f"/aportaciones/{a['id']}/comprobante",ext))
chk("sin token no hay comprobante 401",401,enviar("GET",f"/aportaciones/{a['id']}/comprobante"))
chk("participante confirma 403",403,r("PATCH",f"/aportaciones/{a['id']}/confirmar",part))
chk("organizador confirma 200",200,r("PATCH",f"/aportaciones/{a['id']}/confirmar",org))
chk("confirmar dos veces 409",409,r("PATCH",f"/aportaciones/{a['id']}/confirmar",org))
# Eliminar una aportación pendiente propia (con su comprobante)
b2=chk("segunda aportación pendiente 201",201,multipart(f"/viajes/{vid}/aportaciones",part,"300",JPG))[1]["data"]
x=chk("otro integrante la elimina 403",403,r("DELETE",f"/aportaciones/{b2['id']}",org))
chk("código SOLO_QUIEN_APORTO",403,x,codigo(x)=="SOLO_QUIEN_APORTO")
chk("eliminar una confirmada 409",409,r("DELETE",f"/aportaciones/{a['id']}",part))
chk("quien la registró la elimina 204",204,r("DELETE",f"/aportaciones/{b2['id']}",part))
chk("su comprobante ya no existe 404",404,enviar("GET",f"/aportaciones/{b2['id']}/comprobante",org))
va=chk("vaca 200",200,r("GET",f"/viajes/{vid}/aportaciones",part))[1]["data"]
chk("1 de 2 aportaron y 1500.50 confirmado",200,(200,va),va["aportaron"]==1 and va["total"]==2 and va["totalConfirmado"]==1500.5 and va["metaPorPersona"]==3000)
det=r("GET",f"/viajes/{vid}",org)[1]["data"]
chk("el detalle del viaje refleja la vaca",200,(200,det),det["vaca"]=={"aportaron":1,"total":2})

# --- Pase de lista ---
x=r("GET",f"/viajes/{vid}/pases-lista/activo",part)
chk("sin pase activo: data null",200,x,x[1] is not None and x[1]["data"] is None)
chk("participante lanza 403",403,r("POST",f"/viajes/{vid}/pases-lista",part,{"mensaje":None}))
p1=chk("organizador lanza 201",201,r("POST",f"/viajes/{vid}/pases-lista",org,{"mensaje":"¿Ya están en el lobby?"}))[1]["data"]
chk("el organizador ya cuenta como presente",201,(201,p1),p1["yoConfirme"] and len(p1["pendientes"])==1)
act=chk("pase activo 200",200,r("GET",f"/viajes/{vid}/pases-lista/activo",part))[1]["data"]
chk("el participante aparece pendiente",200,(200,act),act["id"]==p1["id"] and not act["yoConfirme"])
chk("participante confirma 200",200,r("POST",f"/pases-lista/{p1['id']}/confirmar",part))
x=chk("confirmar dos veces 409",409,r("POST",f"/pases-lista/{p1['id']}/confirmar",part))
chk("código YA_CONFIRMO",409,x,codigo(x)=="YA_CONFIRMO")
r("POST",f"/viajes/{vid}/pases-lista",org,{"mensaje":None})
x=chk("confirmar un pase reemplazado 409",409,r("POST",f"/pases-lista/{p1['id']}/confirmar",part))
chk("código PASE_EXPIRADO",409,x,codigo(x)=="PASE_EXPIRADO")
chk("no integrante consulta el pase 403",403,r("GET",f"/viajes/{vid}/pases-lista/activo",ext))

# --- Administración ---
adm=r("POST","/auth/login",b={"correo":ADMIN[0],"password":ADMIN[1]}) if ADMIN[1] else (0,"sin GOGROUP_ADMIN_PASSWORD")
if adm[0]!=200:
    print("AVISO: no se pudo entrar como administrador; se omiten las pruebas de administración.", adm)
else:
    at=adm[1]["data"]["token"]; aid=adm[1]["data"]["usuario"]["id"]
    chk("usuario normal en /admin 403",403,r("GET","/admin/usuarios",org))
    u=chk("admin busca usuarios 200",200,r("GET",f"/admin/usuarios?buscar=ext{s}",at))[1]["data"]
    chk("encuentra al usuario por correo",200,(200,u),len(u)==1 and u[0]["id"]==xid)
    x=chk("admin no se desactiva a sí mismo 400",400,r("PATCH",f"/admin/usuarios/{aid}/estado",at,{"activo":False}))
    chk("código NO_PUEDE_DESACTIVARSE",400,x,codigo(x)=="NO_PUEDE_DESACTIVARSE")
    chk("admin desactiva a Ext 200",200,r("PATCH",f"/admin/usuarios/{xid}/estado",at,{"activo":False}))
    chk("el token de Ext deja de servir 401",401,r("GET","/viajes",ext))
    x=chk("Ext no puede iniciar sesión 403",403,r("POST","/auth/login",b={"correo":f"ext{s}@prueba.mx","password":"Viajes2026"}))
    chk("código CUENTA_DESACTIVADA",403,x,codigo(x)=="CUENTA_DESACTIVADA")
    chk("admin reactiva a Ext 200",200,r("PATCH",f"/admin/usuarios/{xid}/estado",at,{"activo":True}))
    plantilla={"titulo":f"Guadalajara {s}","destino":"Guadalajara, Jalisco","duracionDias":2,"personasMin":2,"personasMax":6,
               "costoEstimadoPorPersona":2800,"descripcion":"Prueba","imagenUrl":None,"activa":True,
               "actividades":[{"dia":1,"hora":"10:00:00","titulo":"Centro Histórico","costoEstimado":0},{"dia":2,"hora":None,"titulo":"Tequila","costoEstimado":900}]}
    chk("usuario normal crea plantilla 403",403,r("POST","/catalogo",org,plantilla))
    chk("plantilla incoherente 400",400,r("POST","/catalogo",at,{**plantilla,"personasMin":6,"personasMax":2}))
    pl=chk("admin crea plantilla 201",201,r("POST","/catalogo",at,plantilla))[1]["data"]
    chk("aparece en el catálogo público",200,r("GET",f"/catalogo/{pl['id']}",org))
    usada=r("POST",f"/catalogo/{pl['id']}/usar",org,{"tipo":"Grupal","fechaInicio":"2026-12-20"})[1]["data"]
    chk("admin la oculta 200",200,r("PUT",f"/catalogo/{pl['id']}",at,{**plantilla,"activa":False,"actividades":plantilla["actividades"][:1]}))
    chk("oculta: el público recibe 404",404,r("GET",f"/catalogo/{pl['id']}",org))
    lista=chk("el admin la sigue viendo 200",200,r("GET","/admin/catalogo",at))[1]["data"]
    chk("oculta y con 1 actividad",200,(200,lista),any(p["id"]==pl["id"] and not p["activa"] and len(p["actividades"])==1 for p in lista))
    chk("admin elimina la plantilla 204",204,r("DELETE",f"/catalogo/{pl['id']}",at))
    chk("el viaje creado con ella se conserva",200,r("GET",f"/viajes/{usada['id']}",org))
    r("DELETE",f"/viajes/{usada['id']}",org)

chk("eliminar viaje con aportaciones y pases 204",204,r("DELETE",f"/viajes/{vid}",org))
print(f"\n{ok} correctas, {fail} con error")
