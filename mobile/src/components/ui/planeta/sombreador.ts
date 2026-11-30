/**
 * Shader (SkSL) de la esfera. Se ejecuta en la GPU UNA VEZ POR PÍXEL del círculo que lo dibuja.
 *
 * Idea general (proyección ortográfica: la cámara está "muy lejos", sin perspectiva):
 * 1. Píxel → punto del disco q en [-1, 1] (y hacia arriba).
 * 2. Disco → esfera: z = sqrt(1 - x² - y²). n = (x, y, z) es el punto Y la normal de la superficie.
 * 3. Se deshace la inclinación (giro sobre el eje X) para llevar n al sistema de la Tierra.
 * 4. Punto 3D → latitud (asin y) y longitud (atan x/z) + la rotación actual `lon`.
 * 5. Lat/lon → coordenadas del mapa equirectangular y se lee el color de la textura de la NASA.
 * 6. Luz: lado de día/noche con terminador suave, brillo especular en el océano,
 *    oscurecimiento del borde y atmósfera azul en el contorno y como halo por fuera.
 *
 * Costuras y polos:
 * - La textura se lee con TileMode.Repeat en horizontal: la longitud -180° y +180° caen en el mismo
 *   texel y el filtrado lineal "da la vuelta" al mapa, así que no hay línea en el meridiano 180°.
 * - En vertical se usa Clamp y además la coordenada se limita a medio texel del borde.
 * - En el polo exacto atan(0, 0) no está definido (algunas GPU dan NaN): se protege, y cerca del
 *   polo se mezcla con el color promedio de la fila polar para que no se vea un "remolino".
 * - No se usan derivadas (dFdx) ni mipmaps, que es lo que suele producir la costura en otras GPU.
 */
export const SOMBREADOR_ESFERA = `
uniform shader tierra;   // textura equirectangular (ImageShader: repeat en x, clamp en y)
uniform float2 centro;   // centro del disco en píxeles del Canvas
uniform float radio;     // radio del disco en píxeles
uniform float halo;      // ancho del halo, en unidades del radio
uniform float2 tamTex;   // ancho y alto de la textura en píxeles
uniform float lon;       // longitud que queda al centro (radianes)
uniform float lat;       // inclinación hacia quien mira (radianes; + = se ve más el norte)
uniform float3 sol;      // dirección de la luz, normalizada (x derecha, y arriba, z hacia quien mira)
uniform float aparicion; // 0 → 1 para el fade al terminar de cargar la textura

const float PI = 3.14159265;
const float3 ATM = float3(0.376, 0.647, 0.980); // #60A5FA

float3 leer(float u, float v) {
  float2 uv = float2(u * tamTex.x, clamp(v * tamTex.y, 0.5, tamTex.y - 0.5));
  return float3(tierra.eval(uv).rgb);
}

half4 main(float2 p) {
  float2 q = (p - centro) / radio;
  q.y = -q.y;
  float r = length(q);
  float px = 1.0 / radio; // un píxel, en unidades del radio

  // Halo de atmósfera (fuera del disco), más visible del lado iluminado.
  float t = clamp((r - 1.0) / halo, 0.0, 1.0);
  float lado = clamp(dot(q / max(r, 0.0001), normalize(sol.xy)) * 0.5 + 0.5, 0.0, 1.0);
  float h = (1.0 - t) * (1.0 - t) * 0.30 * (0.35 + 0.65 * lado);
  float4 capaHalo = float4(ATM * h, h);

  // Borde suavizado del disco (antialiasing de ~2 px).
  float a = 1.0 - smoothstep(1.0 - 1.5 * px, 1.0 + 0.5 * px, r);
  if (a <= 0.0) {
    return half4(capaHalo * aparicion);
  }

  // 2. Disco → esfera.
  float z = sqrt(max(0.0, 1.0 - r * r));
  float3 n = float3(q, z);

  // 3. Deshacer la inclinación (rotación inversa sobre el eje X).
  float cl = cos(lat);
  float sl = sin(lat);
  float3 b = float3(n.x, n.y * cl + n.z * sl, -n.y * sl + n.z * cl);

  // 4. Latitud y longitud. En el polo exacto se evita atan(0, 0).
  float phi = asin(clamp(b.y, -1.0, 1.0));
  float lambda = (abs(b.x) + abs(b.z) < 0.00001) ? lon : atan(b.x, b.z) + lon;

  // 5. Mapa: u da la vuelta gracias a TileMode.Repeat; v va de 0 (norte) a 1 (sur).
  float u = lambda / (2.0 * PI) + 0.5;
  float v = 0.5 - phi / PI;
  float3 color = leer(u, v);

  // Cerca de los polos, mezcla con el promedio de la fila polar (evita el pellizco de la textura).
  float cercaPolo = smoothstep(0.985, 0.999, abs(b.y));
  if (cercaPolo > 0.0) {
    float vp = b.y > 0.0 ? 0.0 : 1.0;
    float3 polo = (leer(0.0, vp) + leer(0.25, vp) + leer(0.5, vp) + leer(0.75, vp)) * 0.25;
    color = mix(color, polo, cercaPolo);
  }

  // 6. Iluminación.
  float d = dot(n, sol);
  float dia = smoothstep(-0.12, 0.22, d); // terminador suave
  float3 noche = color * 0.07 + float3(0.008, 0.016, 0.045);
  float3 luz = color * (0.55 + 0.6 * max(d, 0.0));
  float3 c = mix(noche, luz, dia);

  // Brillo especular, más fuerte donde el color es "agua" (más azul que rojo/verde).
  float3 hv = normalize(sol + float3(0.0, 0.0, 1.0));
  float oceano = smoothstep(0.02, 0.12, color.b - max(color.r, color.g) * 0.9);
  c += pow(max(dot(n, hv), 0.0), 48.0) * (0.12 + 0.4 * oceano) * dia;

  // Oscurecimiento del borde y atmósfera en el contorno (efecto Fresnel).
  c *= 0.75 + 0.25 * z;
  c = mix(c, ATM, pow(1.0 - z, 3.0) * (0.12 + 0.5 * dia));

  // Colores premultiplicados por alfa: esfera encima del halo.
  float4 esfera = float4(c * a, a);
  return half4((esfera + capaHalo * (1.0 - a)) * aparicion);
}
`;
