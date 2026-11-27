// GO-GROUP · Pantalla de inicio (prototipo web)
// React + Tailwind CSS + Framer Motion
const { useState } = React;
const { motion, AnimatePresence } = window.Motion;

const VIAJES = [
  { id: 1, nombre: "Mazatlán con la banda", fechas: "12–14 dic", personas: 6, tipo: "Grupal", emoji: "🏖️", vaca: 0.67 },
  { id: 2, nombre: "Barrancas del Cobre", fechas: "3–7 ene", personas: 1, tipo: "Individual", emoji: "🏔️", vaca: null },
  { id: 3, nombre: "CDMX cultural", fechas: "20–24 feb", personas: 4, tipo: "Grupal", emoji: "🏛️", vaca: 0.25 },
];

const CODIGO_VALIDO = "MZT8K2"; // en la app real lo valida la API (POST /api/viajes/unirse)

/* ---------- Planeta animado ---------- */
function Continentes() {
  return (
    <svg viewBox="0 0 160 160" preserveAspectRatio="none" className="h-full w-1/2 shrink-0">
      <g fill="#34d399" opacity="0.9">
        <path d="M20 40 q15 -15 35 -5 q10 10 -2 22 q-10 8 -5 20 q-12 6 -22 -6 q-12 -14 -6 -31z" />
        <path d="M80 25 q20 -8 38 4 q8 14 -6 20 q-16 4 -22 -4 q-14 -6 -10 -20z" />
        <path d="M95 75 q22 -6 30 12 q6 22 -12 34 q-14 8 -20 -6 q-6 -14 -4 -24 q-2 -10 6 -16z" />
        <path d="M30 100 q14 -4 20 8 q4 14 -8 20 q-12 2 -16 -10 q-2 -12 4 -18z" />
      </g>
    </svg>
  );
}

function Planeta() {
  return (
    <div className="relative mx-auto my-4 h-44 w-44">
      {/* halo que respira */}
      <motion.div
        className="absolute inset-0 rounded-full bg-sky-400/40 blur-2xl"
        animate={{ scale: [1, 1.15, 1], opacity: [0.5, 0.85, 0.5] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      />
      {/* esfera: los continentes se desplazan dentro del círculo y parece que gira */}
      <div className="absolute inset-4 overflow-hidden rounded-full bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-700 shadow-[inset_-18px_-18px_30px_rgba(0,0,0,0.4)]">
        <motion.div
          className="absolute inset-y-0 left-0 flex w-[200%]"
          animate={{ x: ["0%", "-50%"] }}
          transition={{ duration: 16, repeat: Infinity, ease: "linear" }}
        >
          <Continentes />
          <Continentes />
        </motion.div>
        <div className="absolute left-5 top-4 h-8 w-14 -rotate-[25deg] rounded-full bg-white/30 blur-md" />
      </div>
      {/* órbita con avión */}
      <div className="absolute -inset-2 rounded-full border border-dashed border-white/25" />
      <motion.div
        className="absolute -inset-2"
        animate={{ rotate: 360 }}
        transition={{ duration: 7, repeat: Infinity, ease: "linear" }}
      >
        <span className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 rotate-45 text-xl">✈️</span>
      </motion.div>
    </div>
  );
}

/* ---------- Título letra por letra ---------- */
function Titulo({ texto }) {
  return (
    <motion.h1
      className="text-center text-3xl font-extrabold tracking-tight text-white"
      initial="oculto"
      animate="visible"
      variants={{ visible: { transition: { staggerChildren: 0.04, delayChildren: 0.2 } } }}
    >
      {texto.split("").map((c, i) => (
        <motion.span
          key={i}
          className="inline-block"
          variants={{ oculto: { opacity: 0, y: 24 }, visible: { opacity: 1, y: 0 } }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
        >
          {c === " " ? " " : c}
        </motion.span>
      ))}
    </motion.h1>
  );
}

/* ---------- Tarjeta de viaje ---------- */
function TarjetaViaje({ viaje }) {
  return (
    <motion.li
      variants={{ oculto: { opacity: 0, x: -30 }, visible: { opacity: 1, x: 0 } }}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.97 }}
      className="flex cursor-pointer items-center gap-3 rounded-2xl bg-white/10 p-3 ring-1 ring-white/15 backdrop-blur"
    >
      <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white/15 text-2xl">{viaje.emoji}</div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-white">{viaje.nombre}</p>
        <p className="text-xs text-white/60">
          {viaje.fechas} · {viaje.personas} {viaje.personas === 1 ? "persona" : "personas"} · {viaje.tipo}
        </p>
        {viaje.vaca !== null && (
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-amber-300 to-orange-400"
              initial={{ width: 0 }}
              animate={{ width: `${viaje.vaca * 100}%` }}
              transition={{ duration: 1.2, delay: 0.8, ease: "easeOut" }}
            />
          </div>
        )}
      </div>
      <span className="text-white/40">›</span>
    </motion.li>
  );
}

/* ---------- Hoja inferior "Unirme con código" ---------- */
function HojaUnirse({ abierta, onCerrar }) {
  const [codigo, setCodigo] = useState("");
  const [estado, setEstado] = useState("normal"); // normal | error | ok

  const enviar = () => {
    if (codigo.toUpperCase() === CODIGO_VALIDO) setEstado("ok");
    else setEstado("error");
  };

  return (
    <AnimatePresence>
      {abierta && (
        <>
          <motion.div
            className="absolute inset-0 z-20 bg-black/50"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onCerrar}
          />
          <motion.div
            className="absolute inset-x-0 bottom-0 z-30 rounded-t-3xl bg-white p-6 pb-8"
            initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 260, damping: 28 }}
            drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => info.offset.y > 100 && onCerrar()}
          >
            <div className="mx-auto mb-5 h-1.5 w-12 rounded-full bg-slate-300" />
            <AnimatePresence mode="wait">
              {estado === "ok" ? (
                <motion.div key="ok" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center">
                  <motion.div className="text-5xl" animate={{ rotate: [0, -15, 15, 0] }} transition={{ duration: 0.6 }}>🎉</motion.div>
                  <p className="mt-3 text-lg font-bold text-slate-800">¡Ya estás dentro!</p>
                  <p className="text-sm text-slate-500">Te uniste a "Mazatlán con la banda"</p>
                </motion.div>
              ) : (
                <motion.div key="form" exit={{ opacity: 0 }}>
                  <h2 className="text-lg font-bold text-slate-800">Unirme con código</h2>
                  <p className="mb-4 text-sm text-slate-500">Pídele el código de 6 caracteres al organizador.</p>
                  <motion.input
                    value={codigo}
                    onChange={(e) => { setCodigo(e.target.value.slice(0, 6)); setEstado("normal"); }}
                    placeholder="Ej. MZT8K2"
                    animate={estado === "error" ? { x: [0, -10, 10, -8, 8, 0] } : { x: 0 }}
                    transition={{ duration: 0.4 }}
                    className={`w-full rounded-xl border-2 px-4 py-3 text-center text-2xl font-bold uppercase tracking-[0.4em] outline-none transition-colors ${
                      estado === "error" ? "border-rose-400 text-rose-500" : "border-slate-200 text-slate-800 focus:border-indigo-500"
                    }`}
                  />
                  {estado === "error" && <p className="mt-2 text-center text-sm text-rose-500">Ese código no existe. Revísalo.</p>}
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    disabled={codigo.length < 6}
                    onClick={enviar}
                    className="mt-5 w-full rounded-xl bg-indigo-600 py-3 font-semibold text-white disabled:opacity-40"
                  >
                    Unirme
                  </motion.button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/* ---------- Barra de pestañas ---------- */
const TABS = [
  { id: "inicio", label: "Inicio", icono: "🏠" },
  { id: "explorar", label: "Explorar", icono: "🧭" },
  { id: "perfil", label: "Perfil", icono: "🐼" },
];

function BarraTabs({ activa, onCambiar }) {
  return (
    <nav className="absolute inset-x-0 bottom-0 z-10 flex justify-around border-t border-white/10 bg-slate-950/80 px-4 pb-5 pt-2 backdrop-blur">
      {TABS.map((t) => (
        <button key={t.id} onClick={() => onCambiar(t.id)} className="relative flex w-20 flex-col items-center gap-0.5 py-1">
          {activa === t.id && (
            <motion.span layoutId="indicador" className="absolute inset-0 rounded-xl bg-white/10"
              transition={{ type: "spring", stiffness: 400, damping: 30 }} />
          )}
          <span className="relative text-lg">{t.icono}</span>
          <span className={`relative text-[11px] ${activa === t.id ? "font-semibold text-white" : "text-white/50"}`}>{t.label}</span>
        </button>
      ))}
    </nav>
  );
}

/* ---------- Pantalla ---------- */
function GoGroupInicio() {
  const [hojaAbierta, setHojaAbierta] = useState(false);
  const [tab, setTab] = useState("inicio");

  return (
    <div className="grid min-h-screen place-items-center bg-slate-200 p-6">
      {/* marco de celular */}
      <div className="relative h-[780px] w-[380px] overflow-hidden rounded-[3rem] border-[10px] border-slate-900 bg-gradient-to-b from-indigo-950 via-indigo-900 to-slate-950 shadow-2xl">
        <div className="absolute left-1/2 top-0 z-40 h-6 w-32 -translate-x-1/2 rounded-b-2xl bg-slate-900" />

        <div className="h-full overflow-y-auto px-5 pb-28 pt-10">
          <motion.header
            className="flex items-center justify-between"
            initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          >
            <div>
              <p className="text-xs text-white/50">Hola,</p>
              <p className="font-semibold text-white">José 👋</p>
            </div>
            <div className="grid h-10 w-10 place-items-center rounded-full bg-amber-300 text-xl ring-2 ring-white/40">🐼</div>
          </motion.header>

          <div className="mt-6"><Titulo texto="¿A dónde vamos?" /></div>
          <Planeta />

          <motion.div className="grid grid-cols-2 gap-3"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }}>
            <motion.button whileHover={{ y: -2 }} whileTap={{ scale: 0.95 }}
              className="rounded-2xl bg-gradient-to-r from-orange-400 to-rose-500 py-3 font-semibold text-white shadow-lg shadow-rose-500/30">
              + Crear viaje
            </motion.button>
            <motion.button whileHover={{ y: -2 }} whileTap={{ scale: 0.95 }} onClick={() => setHojaAbierta(true)}
              className="rounded-2xl bg-white/10 py-3 font-semibold text-white ring-1 ring-white/25">
              Unirme con código
            </motion.button>
          </motion.div>

          <h2 className="mb-3 mt-7 text-sm font-semibold uppercase tracking-wider text-white/60">Mis viajes</h2>
          <motion.ul className="space-y-3" initial="oculto" animate="visible"
            variants={{ visible: { transition: { staggerChildren: 0.12, delayChildren: 1.1 } } }}>
            {VIAJES.map((v) => <TarjetaViaje key={v.id} viaje={v} />)}
          </motion.ul>
        </div>

        <BarraTabs activa={tab} onCambiar={setTab} />
        <HojaUnirse abierta={hojaAbierta} onCerrar={() => setHojaAbierta(false)} />
      </div>
    </div>
  );
}

if (!window.Motion) {
  document.getElementById("root").innerHTML = '<p style="font-family:sans-serif;padding:24px">No se pudo cargar Framer Motion desde el CDN.</p>';
} else {
  ReactDOM.createRoot(document.getElementById("root")).render(<GoGroupInicio />);
}
