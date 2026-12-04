# GO-GROUP · Genera el ícono y la splash de la app a partir de icono.html (necesita Edge o Chrome).
# Uso: python mobile/assets/fuente/generar.py
import base64
import pathlib
import subprocess
import tempfile

AQUI = pathlib.Path(__file__).resolve().parent
ASSETS = AQUI.parent
NAVEGADOR = next(p for p in (
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
) if pathlib.Path(p).exists())
SALIDAS = {"icono": "icon.png", "frente": "android-icon-foreground.png", "mono": "android-icon-monochrome.png", "splash": "splash-icon.png"}

# La textura va incrustada: el navegador no deja leer píxeles de otro archivo local.
textura = AQUI / "textura.js"
textura.write_text('const TEXTURA = "data:image/webp;base64,' + base64.b64encode((ASSETS / "planeta" / "tierra.webp").read_bytes()).decode() + '";')
try:
    for modo, archivo in SALIDAS.items():
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as perfil:
            subprocess.run([NAVEGADOR, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                            "--window-size=1024,1024", "--default-background-color=00000000", "--virtual-time-budget=20000",
                            f"--user-data-dir={perfil}", f"--screenshot={ASSETS / archivo}", f"{(AQUI / 'icono.html').as_uri()}?modo={modo}"],
                           check=True, capture_output=True, timeout=120)
        print(archivo, (ASSETS / archivo).stat().st_size // 1024, "KB")
finally:
    textura.unlink(missing_ok=True)
