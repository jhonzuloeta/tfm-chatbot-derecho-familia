# Frontend — Interfaz del Asistente Legal

Aplicación React con Vite que implementa la interfaz de chat del asistente legal. Muestra un chat conversacional donde el usuario escribe preguntas sobre normas NIIF, NIA o NICSP y recibe respuestas formateadas en Markdown.

---

## Rol en la arquitectura

```mermaid
flowchart LR
    U([👤 Usuario])
    FE["🖥️ Este servicio\nlocalhost:5173\nReact + Vite"]
    ND["⚙️ Node.js\nlocalhost:4000"]

    U -->|"escribe pregunta"| FE
    FE -->|"POST /api/consultar\n{ pregunta }"| ND
    ND -->|"{ temaDetectado, respuesta }"| FE
    FE -->|"renderiza Markdown"| U

    style FE fill:#dbeafe,stroke:#3b82f6,stroke-width:2px
```

---

## Flujo de la interfaz

```mermaid
stateDiagram-v2
    [*] --> Idle: App carga con mensaje de bienvenida
    Idle --> Escribiendo: Usuario escribe en el input
    Escribiendo --> Enviando: Presiona Enter o botón Enviar
    Enviando --> Esperando: POST a /api/consultar
    Esperando --> MostrandoRespuesta: Respuesta recibida ✅
    Esperando --> MostrandoError: Error de red ❌
    MostrandoRespuesta --> Idle: Usuario puede escribir de nuevo
    MostrandoError --> Idle: Usuario puede reintentar
```

---

## Estructura de archivos

```
chatbot-legal/
├── index.html              ← HTML raíz, monta React en #root
├── vite.config.js          ← Config Vite con plugin React
├── eslint.config.js        ← Reglas ESLint
├── package.json
└── src/
    ├── main.jsx            ← Entry point, renderiza <App /> con StrictMode
    ├── App.jsx             ← Componente principal: toda la lógica del chat
    ├── styles.css          ← Estilos del chat (burbujas, header, input)
    ├── App.css             ← Estilos base generados por Vite (no usados)
    ├── index.css           ← Reset global de estilos
    ├── assets/
    │   └── react.svg
    └── components/
        ├── ChatInput.jsx   ← (por implementar)
        └── ChatMessage.jsx ← (por implementar)
```

> **Nota:** `ChatInput.jsx` y `ChatMessage.jsx` están creados pero vacíos. Toda la lógica actual vive en `App.jsx`.

---

## Componente principal — `App.jsx`

```mermaid
flowchart TD
    STATE["Estado:\nmessages[]\ninput (string)"]
    RENDER["Render:\n- Header\n- Lista de mensajes\n- Input + botón"]
    SEND["sendMessage()\n1. Agrega msg del usuario\n2. Limpia input\n3. Llama a API\n4. Agrega respuesta del bot"]
    API["fetch POST\nlocalhost:4000/api/consultar"]
    MD["ReactMarkdown\nrenderiza respuesta\ncon formato"]
    ANIM["Framer Motion\nanima entrada\nde cada burbuja"]

    STATE --> RENDER
    RENDER --> SEND
    SEND --> API
    API --> STATE
    RENDER --> MD
    RENDER --> ANIM
```

---

## Diseño visual

El chat tiene un diseño de interfaz conversacional fija (480×640px):

```
┌─────────────────────────────────┐
│   💼 Asistente Legal NIIF    │  ← Header gradiente azul
├─────────────────────────────────┤
│                                 │
│  ┌──────────────────────────┐  │
│  │ 👋 ¡Hola! Soy tu         │  │  ← Burbuja bot (fondo gris)
│  │ asistente legal...    │  │
│  └──────────────────────────┘  │
│                                 │
│              ┌──────────────┐  │
│              │ ¿Qué es NIIF │  │  ← Burbuja usuario (fondo azul)
│              │ 16?          │  │
│              └──────────────┘  │
│                                 │
│  ┌──────────────────────────┐  │
│  │ Según la NIIF 16...      │  │  ← Respuesta con Markdown
│  └──────────────────────────┘  │
│                                 │
├─────────────────────────────────┤
│ [Escribe tu consulta...] [Env] │  ← Input + botón
└─────────────────────────────────┘
```

---

## Configuración

El endpoint de la API está definido directamente en `App.jsx`:

```javascript
const API_URL = "http://localhost:4000/api/consultar";
```

Si el backend Node.js corre en otro host o puerto, actualizar esta constante.

---

## Comandos

```bash
# Instalar dependencias
npm install

# Servidor de desarrollo con HMR (Hot Module Replacement)
npm run dev
# → http://localhost:5173

# Verificar errores de código
npm run lint

# Build de producción
npm run build

# Preview del build de producción
npm run preview
```

---

## Dependencias principales

| Paquete | Versión | Uso |
|---------|---------|-----|
| `react` + `react-dom` | ^19.1.1 | Framework UI |
| `framer-motion` | ^12.23.24 | Animaciones de entrada de burbujas |
| `react-markdown` | ^10.1.0 | Renderizado de respuestas en Markdown |
| `vite` | ^7.1.7 | Bundler y servidor de desarrollo |
| `@vitejs/plugin-react` | ^5.0.4 | Soporte JSX + Fast Refresh |
