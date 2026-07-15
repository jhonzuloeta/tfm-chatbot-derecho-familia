# Backend Node.js — Orquestador del Asistente Legal

Servicio Express que actúa como capa de orquestación entre el frontend y el microservicio IA de Python. Su responsabilidad principal es detectar el tipo de norma legal en la pregunta del usuario y enriquecer la consulta con el prompt especializado correspondiente.

---

## Rol en la arquitectura

```mermaid
flowchart LR
    FE["🖥️ Frontend\nlocalhost:5173"]
    ND["⚙️ Este servicio\nlocalhost:4000"]
    PY["🐍 Python IA\nlocalhost:8001"]

    FE -->|"POST /api/consultar\n{ pregunta }"| ND
    ND -->|"POST /consultar/\n{ pregunta, contexto }"| PY
    PY -->|"{ respuesta }"| ND
    ND -->|"{ temaDetectado, respuesta }"| FE

    style ND fill:#dcfce7,stroke:#22c55e,stroke-width:2px
```

---

## Lógica de detección de temas

```mermaid
flowchart TD
    Q[/"Pregunta del usuario"/]
    CHECK{¿Contiene\npalabras clave?}

    NIIF["niif · ifrs · activo · pasivo\nvalor razonable · arrendamiento"]
    NIA["auditoría · nia · riesgo\nevidencia · control interno"]
    NICSP["sector público · gobierno\nnicsp · ipsas · entidad pública"]
    PYME["pyme · pymes\nniif para pymes · microempresa"]

    T_NIIF[tema: niif]
    T_NIA[tema: nia]
    T_NICSP[tema: nicsp]
    T_PYME[tema: pyme]
    T_GEN[tema: general]

    PSEL[/"Prompt especializado\nde prompts.js"/]
    IA["Envío a microservicio\nPython IA"]

    Q --> CHECK
    CHECK -->|sí| NIIF --> T_NIIF --> PSEL
    CHECK -->|sí| NIA --> T_NIA --> PSEL
    CHECK -->|sí| NICSP --> T_NICSP --> PSEL
    CHECK -->|sí| PYME --> T_PYME --> PSEL
    CHECK -->|no| T_GEN --> PSEL
    PSEL --> IA
```

---

## Estructura de archivos

```
asistente-legal-node/
├── Dockerfile              ← Imagen Node 20 Alpine
├── package.json
├── .env                    ← (crear localmente, no está en git)
└── src/
    ├── server.js           ← Punto de entrada, configuración Express
    ├── prompts.js          ← Prompts de sistema por dominio legal
    ├── router/
    │   └── index.js        ← Detección de tema + enrutamiento
    └── services/
        └── iaService.js    ← Cliente HTTP hacia el microservicio Python
```

---

## API

### `GET /`
Verificación de salud del servicio.

```json
{ "message": "Asistente legal API - Node.js" }
```

### `POST /api/consultar`

Recibe la pregunta del usuario, detecta el tema y devuelve la respuesta del modelo IA.

**Request:**
```json
{
  "pregunta": "¿Cómo se reconoce un arrendamiento operativo bajo NIIF 16?",
  "contexto": "(opcional) contexto adicional"
}
```

**Response:**
```json
{
  "temaDetectado": "niif",
  "respuesta": "Según la NIIF 16, párrafo 22..."
}
```

**Posibles valores de `temaDetectado`:** `niif` · `nia` · `nicsp` · `pyme` · `general`

---

## Configuración

Crear el archivo `.env` en la raíz de esta carpeta:

```env
PORT=4000
PYTHON_URL=http://127.0.0.1:8001
```

| Variable | Default | Descripción |
|----------|---------|-------------|
| `PORT` | `4000` | Puerto del servidor Express |
| `PYTHON_URL` | `http://127.0.0.1:8001` | URL base del microservicio Python |

---

## Comandos

```bash
# Instalar dependencias
npm install

# Desarrollo con recarga automática
npm run dev

# Producción
npm start
```

---

## Docker

```bash
# Construir imagen
docker build -t asistente-legal-node .

# Ejecutar contenedor
docker run -p 4000:4000 \
  -e PYTHON_URL=http://host.docker.internal:8001 \
  asistente-legal-node
```

---

## Dependencias principales

| Paquete | Versión | Uso |
|---------|---------|-----|
| `express` | ^4.21.2 | Framework HTTP |
| `axios` | ^1.12.2 | Cliente HTTP para llamar a Python |
| `cors` | ^2.8.5 | Habilita peticiones desde el frontend (puerto 5173) |
| `morgan` | ^1.10.1 | Logging de peticiones HTTP |
| `dotenv` | ^16.6.1 | Carga de variables de entorno |
| `nodemon` | ^3.1.10 | Recarga automática en desarrollo |
