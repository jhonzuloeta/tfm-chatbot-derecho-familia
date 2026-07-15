# Chatbot Derecho de Familia IA

Sistema de asistente conversacional basado en inteligencia artificial orientado al dominio del derecho de familia peruano.

El sistema implementa una arquitectura basada en microservicios utilizando Docker, integrando memoria persistente, embeddings semánticos y Retrieval-Augmented Generation (RAG).

---

# Arquitectura del Sistema

```text
Frontend React (Vite)
        │
        ▼
Backend Node.js (Express + JWT)
        │
        ▼
Microservicio Python (FastAPI + IA)
        │
        ▼
PostgreSQL + pgvector
        │
        ▼
FAISS + Embeddings + RAG
```

---

# Tecnologías Utilizadas

* Docker
* Docker Compose
* Node.js
* Express
* React
* FastAPI
* PostgreSQL
* pgvector
* FAISS
* OpenAI API
* JWT Authentication

---

# Estructura del Proyecto

```text
chatbot-derecho-familia/
│
├── asistente-legal-node/
│   └── Dockerfile
│
├── asistente-legal-python/
│   └── Dockerfile
│
├── Asistente-Front/
│   └── chatbot-legal/
│       └── Dockerfile
│
├── docker-compose.yml
└── README.md
```

---

# Requisitos

Antes de ejecutar el proyecto se requiere:

* Docker Desktop
* Git
* OpenAI API Key

---

# Clonar Proyecto

```bash
git clone URL_DEL_REPOSITORIO
```

Ingresar al proyecto:

```bash
cd chatbot-derecho-familia
```

---

# Levantar el Sistema

```bash
docker compose up --build
```

Docker Compose levantará automáticamente:

* Frontend React
* Backend Node.js
* Servicio IA Python
* PostgreSQL + pgvector

---

# Servicios Docker

| Servicio | Puerto | Descripción           |
| -------- | ------ | --------------------- |
| frontend | 5173   | Frontend React        |
| app      | 4000   | API Backend Node.js   |
| python   | 8000   | Servicio IA FastAPI   |
| db       | 5435   | PostgreSQL + pgvector |

---

# Configuración Docker Compose

## Backend Node.js

```yaml
app:
  build: ./asistente-legal-node
  ports:
    - "4000:4000"
  depends_on:
    - db
  environment:
    - DB_HOST=db
    - DB_USER=postgres
    - DB_PASSWORD=postgres
    - DB_NAME=chatbot_derecho_familia
    - DB_PORT=5432
    - PYTHON_URL=http://python:8000
```

---

## PostgreSQL + pgvector

```yaml
db:
  image: ankane/pgvector
  container_name: postgres-db-legal
  restart: always
  environment:
    - POSTGRES_DB=chatbot_derecho_familia
    - POSTGRES_USER=postgres
    - POSTGRES_PASSWORD=postgres
  ports:
    - "5435:5432"
  volumes:
    - postgres_data:/var/lib/postgresql/data
```

---

## Servicio Python FastAPI

```yaml
python:
  build: ./asistente-legal-python
  ports:
    - "8000:8000"
  depends_on:
    - db
  environment:
    - DB_HOST=db
    - DB_PORT=5432
    - DB_USER=postgres
    - DB_PASSWORD=postgres
    - DB_NAME=chatbot_derecho_familia
  volumes:
    - ./asistente-legal-python/data:/app/data
```

---

## Frontend React

```yaml
frontend:
  build: ./Asistente-Front/chatbot-legal
  ports:
    - "5173:5173"
  depends_on:
    - app
```

---

# Comunicación Entre Servicios

Docker Compose permite comunicación interna entre contenedores utilizando el nombre del servicio como hostname.

Ejemplo:

```text
http://python:8000
```

---

# Variables de Entorno

## Backend Node.js

```env
DB_HOST=db
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=chatbot_derecho_familia
DB_PORT=5432
PYTHON_URL=http://python:8000
JWT_SECRET=secret_key
```

---

## Python FastAPI

```env
OPENAI_API_KEY=sk-xxxxxxxx
```

---

# Inicialización de Base de Datos

Ejecutar el script SQL para crear tablas y habilitar pgvector:

```bash
docker cp asistente-legal-node/src/database/init.sql postgres-db-legal:/init.sql
```

```bash
docker exec -it postgres-db-legal psql -U postgres -d chatbot_derecho_familia -f /init.sql
```

---

# Flujo General del Sistema

```text
Usuario
   │
   ▼
Frontend React
   │
   ▼
Backend Node.js
   │
   ▼
FastAPI IA
   │
   ▼
FAISS + Embeddings + RAG
   │
   ▼
PostgreSQL + pgvector
   │
   ▼
Respuesta IA
```

---

# Características Implementadas

* Autenticación JWT
* Persistencia de conversaciones
* Memoria semántica persistente
* Embeddings con OpenAI
* Recuperación semántica con FAISS
* Arquitectura basada en microservicios
* Integración React + Node + Python
* PostgreSQL con pgvector
* Dockerización completa
* Retrieval-Augmented Generation (RAG)

---

# Base de Conocimiento Jurídica

El sistema utiliza documentos jurídicos relacionados con derecho de familia peruano para implementar Retrieval-Augmented Generation (RAG).

Entre las áreas cubiertas se incluyen:

* alimentos
* divorcio
* filiación
* patria potestad
* tenencia y régimen de visitas

---

# Detener Contenedores

```bash
docker compose down
```

---

# Reconstruir Contenedores

```bash
docker compose up --build
```

---

# Persistencia de Datos

El proyecto utiliza volúmenes Docker para mantener la persistencia de la base de datos:

```yaml
volumes:
  postgres_data:
```

---

# Estado Actual

Actualmente el sistema cuenta con:

* autenticación funcional
* frontend conectado
* backend operativo
* integración FastAPI
* persistencia de mensajes
* PostgreSQL con pgvector configurado
* embeddings semánticos
* memoria persistente
* integración inicial de RAG
* arquitectura basada en microservicios
