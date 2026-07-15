# Microservicio Python — Motor IA del Asistente Legal

Servicio FastAPI que implementa la capa de inteligencia artificial del chatbot. Recibe una pregunta ya enriquecida con un prompt de sistema, busca los fragmentos más relevantes en el índice vectorial FAISS y genera la respuesta final con GPT-4o-mini.

---

## Rol en la arquitectura

```mermaid
flowchart LR
    ND["⚙️ Node.js\nlocalhost:4000"]
    PY["🐍 Este servicio\nlocalhost:8001"]
    OAI["☁️ OpenAI API"]
    DATA["💾 FAISS Index\n+ Corpus JSONL"]

    ND -->|"POST /consultar/\n{ pregunta, contexto }"| PY
    PY <-->|"embeddings + chat"| OAI
    PY <-->|"lectura vectores/texto"| DATA
    PY -->|"{ respuesta }"| ND

    style PY fill:#fef9c3,stroke:#eab308,stroke-width:2px
```

---

## Pipeline completo de una consulta

```mermaid
flowchart TD
    IN[/"Pregunta recibida\n+ prompt de sistema"/]

    subgraph SEARCH["retriever.py — Búsqueda semántica"]
        EMB["Generar embedding\ntext-embedding-3-small\n→ vector [1536 dims]"]
        FAISS["Buscar en FAISS\ntop-5 más similares\n(distancia L2)"]
        FETCH["Recuperar textos\ndel corpus.jsonl"]
        EMB --> FAISS --> FETCH
    end

    subgraph GEN["prompts.py — Generación"]
        CTX["Truncar contexto\na 2500 caracteres"]
        PROMPT["Construir prompt:\nsistema + contexto + pregunta"]
        GPT["GPT-4o-mini\nmax_tokens: 800"]
        FALL["Fallback:\ngpt-5-nano"]
        CTX --> PROMPT --> GPT
        GPT -->|error| FALL
    end

    OUT[/"Respuesta final"/]

    IN --> SEARCH
    FETCH --> GEN
    GPT --> OUT
    FALL --> OUT
```

---

## Pipeline de indexación (setup inicial)

```mermaid
flowchart LR
    subgraph INPUT["Entrada (data/pdfs/)"]
        PDF["📄 15 PDFs\nNIIF · NIA · NICSP · PYMES"]
    end

    subgraph STEPS["create_index.py"]
        S1["1. Abrir PDF\nfitz.open()"]
        S2["2. Extraer texto\npor página"]
        S3["3. Chunking\nsubstrings de 2000 chars"]
        S4["4. Embedding\nOpenAI API por chunk"]
        S5["5. Acumular vectores\nnumpy float32"]
        S1 --> S2 --> S3 --> S4 --> S5
    end

    subgraph OUTPUT["Salida (data/)"]
        F1["🗃️ faiss_index/index.faiss\nÍndice IndexFlatL2"]
        F2["🔑 faiss_index/ids.json\nLista de IDs"]
        F3["📚 corpus_jsonl/corpus.jsonl\nTexto + metadatos"]
    end

    INPUT --> STEPS
    S5 --> F1
    S5 --> F2
    S3 --> F3
```

---

## Estructura de archivos

```
asistente-legal-python/
├── .env                        ← (crear localmente, no está en git)
├── app/
│   ├── main.py                 ← FastAPI: rutas /upload_pdf/ y /consultar/
│   ├── retriever.py            ← Búsqueda semántica en FAISS
│   ├── prompts.py              ← Llamada a OpenAI + generación de respuesta
│   ├── embedder.py             ← Módulo alternativo de construcción de índice
│   ├── extractor.py            ← Extracción y chunking de PDFs (módulo base)
│   ├── create_index.py         ← Script principal de indexación (usar este)
│   └── requirements.txt
└── data/
    ├── pdfs/                   ← Documentos fuente (15 PDFs oficiales)
    ├── faiss_index/            ← Generado por create_index.py
    │   ├── index.faiss
    │   └── ids.json
    └── corpus_jsonl/           ← Generado por create_index.py
        └── corpus.jsonl
```

> **Nota:** `create_index.py` es el script unificado que hace todo el proceso. `embedder.py` y `extractor.py` son módulos base usados como referencia.

---

## API

### `GET /`
Verificación de salud.

```json
{ "message": "Bienvenido al Asistente Legal IA" }
```

### `POST /upload_pdf/`
Sube un PDF a `data/pdfs/`. Después de subir documentos nuevos, ejecutar `create_index.py` para regenerar el índice.

**Form-data:** `file` (archivo PDF)

**Response:**
```json
{ "status": "ok", "filename": "NIA 2016.pdf" }
```

### `POST /consultar/`
Procesa una consulta con búsqueda RAG + generación de texto.

**Request:**
```json
{
  "pregunta": "¿Qué es el valor razonable según NIIF 13?"
}
```

**Response:**
```json
{
  "pregunta": "¿Qué es el valor razonable según NIIF 13?",
  "respuesta": "Según la NIIF 13, el valor razonable es..."
}
```

---

## Configuración

Crear el archivo `.env` en la raíz de esta carpeta:

```env
OPENAI_API_KEY=sk-...
```

---

## Comandos

```bash
# Instalar dependencias
pip install -r app/requirements.txt

# Construir el índice vectorial (primera vez o cuando se agregan PDFs nuevos)
python app/create_index.py

# Iniciar el servidor de desarrollo
python app/main.py
# → Disponible en http://localhost:8001
# → Documentación interactiva en http://localhost:8001/docs
```

---

## Documentos indexados

| Norma | Archivos PDF |
|-------|-------------|
| NIIF Completas | IFRS Bolsillo 2019, NIIF 2020 Libro Rojo (Parte A/B/C) |
| NIIF para PYMES | NIIF PYME 2017 (Parte A/B), NIIF para las PYMES |
| NIA | NIA 2016, NIA 2013 (Parte I/II) |
| NICSP | NICSP Vol. 1/2, NICSP 2017, Brochure NICSP 2018, IPSAS 2005 |

---

## Dependencias principales

| Paquete | Uso |
|---------|-----|
| `fastapi` + `uvicorn` | Servidor web ASGI |
| `openai` | Embeddings (text-embedding-3-small) y generación (GPT-4o-mini) |
| `faiss-cpu` | Índice vectorial para búsqueda semántica eficiente |
| `PyMuPDF` (fitz) | Extracción de texto de PDFs página por página |
| `numpy` | Operaciones vectoriales para FAISS |
| `python-multipart` | Soporte para subida de archivos (multipart/form-data) |
| `tqdm` | Barras de progreso durante la indexación |
