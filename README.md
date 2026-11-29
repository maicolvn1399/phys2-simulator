# physics2-simulator

Simulaciones interactivas para el curso **Física General II (FI-1102)** del Instituto Tecnológico de Costa Rica.
Cada simulación muestra el fenómeno en un lienzo interactivo y, al lado, el cálculo completo paso a paso con los valores actuales.

**Sitio:** https://sim-physics2.live

**Autores:**

- Ignacio Mesa Leandro
- Michael Valverde Navarro
- Anette Zuñiga Gamez

## Simulaciones

| Simulación | Qué permite hacer | Escenarios |
|---|---|---|
| **Ley de Ampère** | Colocar alambres rectos infinitos (corriente que sale o entra) y un punto P; ver el campo de cada alambre por la ley de Ampère y su suma vectorial en P. | Casos básicos, ejercicios del curso y de exámenes |
| **Biot–Savart** | Dibujar tramos rectos y arcos de alambre y obtener **B** en P con la integral de Biot–Savart de cada tramo, en forma simbólica (en función de *a*) y numérica. Unidades de longitud mm / cm / m. | Casos básicos, del curso y de exámenes |
| **Circuitos** | Armar circuitos de resistencias con una o varias fuentes ε; reducción animada a R_eq (con una fuente) y leyes de Kirchhoff por **mallas** y por **ramas**, resueltas con fracciones exactas; tabla de corrientes, voltajes y potencias. | Casos básicos, Práctica 7 del folleto y exámenes 2023–2025 |
| **Ley de Gauss** | Esfera aislante con carga distribuida (uniforme, ρ ∝ r o senoidal); mover la superficie gaussiana y ver q_enc, Φ y E(r) con sus gráficas. | Casos básicos y examen |
| **Inducción** | Ley de Faraday y de Lenz: B variable (lineal o senoidal), barra móvil sobre rieles (B uniforme o B = C x), espira giratoria y cable con corriente i(t) = i₀ sen ωt junto a una espira. Gráficas de Φ(t) y ε(t). | Casos básicos, Práctica 11 y examen III 2026 |

Además:

- **Guía** en cada simulación (botón «? Guía»): recorrido por los controles, se puede omitir. Solo en pantallas de escritorio.
- **Tema claro / oscuro** y botón **‹ Volver**; el botón «atrás» del navegador también funciona.
- Las notas de cada escenario de curso o examen incluyen la respuesta del enunciado para compararla con el simulador.

## Correr en local

Requiere Node.js 18 o superior.

```bash
git clone https://github.com/maicolvn1399/phys2-simulator.git
cd phys2-simulator
npm install
npm run dev            # abre http://localhost:5173
```

> En Windows, si las fórmulas se ven mal en localhost, clone el proyecto en una ruta sin tildes ni OneDrive (por ejemplo `C:\dev`).

Otros comandos:

```bash
npm run build          # build para desplegar (carpeta dist/)
npm run preview        # sirve dist/ en local para probar el build
npm run build:single   # un solo HTML autocontenido en dist-single/index.html
npm run verify:biot    # pruebas de Biot–Savart contra soluciones independientes (ver docs/)
```

## Despliegue

- `develop`: rama de trabajo.
- `main`: protegida; los cambios entran por pull request desde `develop`.
- GitHub Actions (`.github/workflows/deploy.yml`) compila cada PR (check **Build**) y, al fusionar en `main`, publica en GitHub Pages → sim-physics2.live.

## Estructura

```
src/
├── main.jsx, Shell.jsx, styles.css   # entrada, navegación por #hash (con historial) y estilos
├── home/                 # página principal con las tarjetas y vistas previas animadas
├── ampere-law-sim/       # Ley de Ampère
│   ├── AmpereApp.jsx
│   ├── components/       # FieldCanvas, EquationPanel, VectorSum, CoordInput
│   ├── physics/field.js
│   └── presets.js
├── magnetic-field-sim/   # Biot–Savart
│   ├── BiotApp.jsx, BiotCanvas.jsx, BiotEquations.jsx, Palette.jsx
│   ├── physics.js        # campo de tramos rectos y arcos
│   ├── exact.js, segExam.js  # resultados simbólicos exactos
│   ├── units.js          # unidades de longitud (mm / cm / m)
│   └── presets.js
├── circuit-sim/          # Circuitos
│   ├── CircuitApp.jsx, CircuitCanvas.jsx, CircuitEquations.jsx
│   ├── model.js          # análisis nodal, mallas, ramas y reducción a R_eq
│   ├── frac.js           # fracciones exactas
│   ├── names.js, presets.js
├── gauss-law-sim/        # Ley de Gauss
│   ├── GaussApp.jsx, GaussCanvas.jsx, GaussEquations.jsx, GaussCharts.jsx
│   ├── physics.js        # ρ, q_enc, Φ, E_r (uniforme, ρ ∝ r, senoidal)
│   ├── presets.js, gauss.css
├── induction-sim/        # Inducción
│   ├── InductionApp.jsx, InductionCanvas.jsx, InductionEquations.jsx, InductionCharts.jsx
│   ├── physics.js        # Φ(t), ε(t) y sentido de la corriente (Lenz)
│   ├── presets.js, induction.css
└── shared/               # Tex.jsx (KaTeX), Tour.jsx (guía), format.js, units.js,
                          # useThemeTokens.js, Slider, NumField, CurrentInput, LineChart
scripts/verify-biot.mjs   # verificación de Biot–Savart
docs/PRUEBAS-BIOT-SAVART.md
```

Rutas: `#ampere`, `#biot-savart`, `#circuitos`, `#gauss`, `#induccion` (sin hash: página principal).

## Dependencias

Versiones fijas en `package.json` (se instalan con `npm install`, o `npm ci` para respetar exactamente `package-lock.json`).

**De ejecución** (van dentro del sitio publicado):

| Paquete | Versión | Uso |
|---|---|---|
| `react` | 18.3.1 | Interfaz de cada simulación |
| `react-dom` | 18.3.1 | Renderizado de React en el navegador |
| `katex` | 0.16.47 | Ecuaciones (LaTeX) del cálculo paso a paso |
| `framer-motion` | 11.11.17 | Animaciones de la interfaz (paneles de ecuaciones y suma vectorial en Ampère, Biot–Savart y Circuitos) |

**De desarrollo** (solo para compilar):

| Paquete | Versión | Uso |
|---|---|---|
| `vite` | 5.4.21 | Servidor de desarrollo y build |
| `@vitejs/plugin-react` | 4.3.4 | Soporte de React/JSX en Vite |
| `vite-plugin-singlefile` | 2.0.3 | `npm run build:single`: todo el sitio en un solo HTML |

Los lienzos usan Canvas 2D del navegador, sin bibliotecas extra. Requiere **Node.js 18 o superior** (el despliegue usa Node 20).

### Instalar todo para correrlo en local

**1. Requisitos del sistema: Node.js (incluye npm) y Git**

```bash
# Windows (PowerShell)
winget install OpenJS.NodeJS.LTS
winget install Git.Git

# macOS (Homebrew)
brew install node git

# Ubuntu / Debian
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs git
```

Comprobar las versiones (cierre y vuelva a abrir la terminal después de instalar):

```bash
node -v    # v18 o superior
npm -v
git --version
```

**2. Descargar el proyecto e instalar sus dependencias**

```bash
git clone https://github.com/maicolvn1399/phys2-simulator.git
cd phys2-simulator
npm ci                 # instala exactamente las versiones de package-lock.json
```

`npm ci` instala todos los paquetes de las tablas de arriba. Si se prefiere instalarlos uno por uno (por ejemplo en un proyecto nuevo), son estos:

```bash
npm install --save-exact react@18.3.1 react-dom@18.3.1 katex@0.16.47 framer-motion@11.11.17
npm install --save-exact -D vite@5.4.21 @vitejs/plugin-react@4.3.4 vite-plugin-singlefile@2.0.3
```

**3. Correr el simulador**

```bash
npm run dev            # servidor de desarrollo en http://localhost:5173 (se recarga al guardar)
```

O, para probar la versión compilada igual a la publicada:

```bash
npm run build
npm run preview        # http://localhost:4173
```

Para detener el servidor: `Ctrl + C` en la terminal.