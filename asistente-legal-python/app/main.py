from fastapi import FastAPI, UploadFile, File
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import os
import time

# 🔹 Módulos internos
from app.retriever import buscar_contexto, init_resources
from app.prompts import generar_respuesta
from app.embeddings import generar_embedding, guardar_embedding, buscar_recuerdos_similares

app = FastAPI(title="Asistente Legal - IA Documental")

# ========================
# 🚀 EVENTO STARTUP - Inicialización de recursos
# ========================
@app.on_event("startup")
async def startup_event():
    """
    🚀 Se ejecuta cuando FastAPI inicia
    Precarga FAISS, IDs y corpus en memoria global
    """
    print("\n" + "="*70)
    print("🚀 INICIANDO SERVIDOR FASTAPI")
    print("="*70)

    try:
        # Inicializar recursos FAISS (se carga UNA sola vez)
        init_resources()

        print("\n" + "="*70)
        print("✅ SERVIDOR LISTO - En espera de consultas")
        print("="*70 + "\n")

    except Exception as e:
        print(f"\n❌ STARTUP FALLIDO: {e}")
        print("El servidor no puede continuar sin los recursos FAISS")
        raise

# ========================
# 📍 Endpoint raíz
# ========================
@app.get("/")
def root():
    return {"message": "Bienvenido al Asistente Legal IA", "status": "ready"}

# ========================
# 📂 Subir PDF a data/pdfs
# ========================
@app.post("/upload_pdf/")
async def upload_pdf(file: UploadFile = File(...)):
    """Guarda el PDF en la carpeta data/pdfs"""
    pdf_dir = os.path.join("data", "pdfs")
    os.makedirs(pdf_dir, exist_ok=True)
    pdf_path = os.path.join(pdf_dir, file.filename)

    with open(pdf_path, "wb") as f:
        f.write(await file.read())

    return {"status": "ok", "filename": file.filename}

# ========================
# 🧠 Generar y guardar embedding
# ========================
class GenerateEmbeddingRequest(BaseModel):
    message_id: int
    content: str

@app.post("/generate_embedding/")
async def generate_embedding_endpoint(data: GenerateEmbeddingRequest):
    """
    Genera embedding para un mensaje y lo guarda en la base de datos
    """
    print(f"🧠 Endpoint /generate_embedding/ llamado con message_id: {data.message_id}, content length: {len(data.content)}")
    try:
        embedding = generar_embedding(data.content)
        print(f"🧠 Embedding generado, longitud: {len(embedding)}")
        if embedding:
            guardar_embedding(data.message_id, embedding)
            print(f"✅ Endpoint completado para message_id {data.message_id}")
            return {"status": "ok", "message_id": data.message_id}
        else:
            print("❌ Embedding vacío")
            return JSONResponse(status_code=500, content={"error": "Error generando embedding"})
    except Exception as e:
        print(f"❌ Error en endpoint: {e}")
        return JSONResponse(status_code=500, content={"error": str(e)})

# ========================
# 🤖 Consultar IA
# ========================
class Consulta(BaseModel):
    pregunta: str
    contexto: str = ""
    prompt_base: str = ""
    use_memory: bool = True
    user_id: int | None = None

@app.post("/consultar/")
async def consultar(data: Consulta):
    """
    🚀 Endpoint optimizado - Usa FAISS precargado en startup
    NO carga archivos en cada consulta
    """
    start_time = time.time()

    try:
        pregunta = data.pregunta
        contexto_conversacion = data.contexto or ""
        prompt_base = data.prompt_base or ""
        print(f"🧪 use_memory recibido en Python: {data.use_memory}")
        print(f"\n{'='*70}")
        print(f"📨 NUEVA CONSULTA")
        print(f"{'='*70}")
        print(f"🧠 Pregunta: {pregunta[:80]}...")
        print(f"📝 Contexto conversacional: {len(contexto_conversacion)} caracteres")

        # 🔥 OPTIMIZACIÓN: Recuerdos semánticos (usa PostgreSQL precargado)
        print(f"\n🔍 Fase 1: Buscando recuerdos semánticos...")
        recuerdos_start = time.time()

        if data.use_memory:
            recuerdos = buscar_recuerdos_similares(pregunta, top_k=5,user_id=data.user_id)
            contexto_recuerdos = "\n".join(recuerdos) if recuerdos else "No hay recuerdos relevantes."
        else:
            recuerdos = []
            contexto_recuerdos = "Memoria persistente deshabilitada para esta consulta."


        recuerdos_time = time.time() - recuerdos_start
        print(f"✅ Recuerdos encontrados en {recuerdos_time:.2f}s: {len(recuerdos)} memories")

        # 🔥 OPTIMIZACIÓN: Contexto documental (usa FAISS PRECARGADO en startup)
        print(f"\n🔍 Fase 2: Buscando contexto en FAISS (PRECARGADO EN MEMORIA)...")
        rag_start = time.time()
        contexto_documental = buscar_contexto(pregunta)
        rag_time = time.time() - rag_start
        print(f"✅ Contexto RAG en {rag_time:.2f}s: {len(contexto_documental)} caracteres")

        # Construir contexto final
        contexto_final = f"""
=== MEMORIA CONVERSACIONAL ===
{contexto_conversacion}

=== RECUERDOS SEMÁNTICOS ===
{contexto_recuerdos}

=== CONTEXTO DOCUMENTAL ===
{contexto_documental}
"""

        # 🔥 OPTIMIZACIÓN: Llamada a IA
        print(f"\n🔍 Fase 3: Generando respuesta con IA...")
        ia_start = time.time()
        respuesta = generar_respuesta(
            pregunta,
            contexto_final,
            prompt_base
        )
        ia_time = time.time() - ia_start
        print(f"✅ Respuesta generada en {ia_time:.2f}s")

        total_time = time.time() - start_time

        print(f"\n{'='*70}")
        print(f"⏱️ TIEMPOS:")
        print(f"  - Recuerdos: {recuerdos_time:.2f}s")
        print(f"  - FAISS (precargado): {rag_time:.2f}s")
        print(f"  - IA: {ia_time:.2f}s")
        print(f"  - TOTAL: {total_time:.2f}s")
        print(f"{'='*70}\n")

        return {
            "pregunta": pregunta,
            "respuesta": respuesta,
            "performance": {
                "total_time": f"{total_time:.2f}s",
                "recuerdos_time": f"{recuerdos_time:.2f}s",
                "rag_time": f"{rag_time:.2f}s",
                "ia_time": f"{ia_time:.2f}s",
                "faiss_status": "✅ PRECARGADO (Sin cargas de disco)"
            }
        }

    except Exception as e:
        import traceback
        print(f"\n❌ ERROR EN CONSULTA:")
        traceback.print_exc()

        return JSONResponse(
            status_code=500,
            content={"error": str(e)}
        )