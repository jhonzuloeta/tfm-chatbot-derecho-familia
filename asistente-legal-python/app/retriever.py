import faiss
import numpy as np
import json
from openai import OpenAI
from dotenv import load_dotenv
import os
import time

load_dotenv()
client = OpenAI()

INDEX_PATH = "data/faiss_index/index.faiss"
IDS_PATH = "data/faiss_index/ids.json"
CORPUS_PATH = "data/corpus_jsonl/corpus.jsonl"

# 🔥 OPTIMIZACIÓN: Variables globales CARGADAS AL STARTUP
_global_index = None
_global_ids = None
_global_corpus = None
_is_initialized = False

def init_resources():
    """
    🚀 INICIALIZACIÓN AL STARTUP - Se ejecuta UNA sola vez al iniciar FastAPI
    Carga FAISS, IDs y corpus en memoria global
    """
    global _global_index, _global_ids, _global_corpus, _is_initialized

    if _is_initialized:
        print("✅ Recursos FAISS ya están inicializados")
        return

    print("\n" + "="*60)
    print("🚀 STARTUP: Inicializando recursos FAISS...")
    print("="*60)

    try:
        # 1. Cargar índice FAISS
        print("\n📍 Cargando índice FAISS...")
        start_time = time.time()
        _global_index = faiss.read_index(INDEX_PATH)
        load_time = time.time() - start_time
        print(f"✅ Índice FAISS cargado en {load_time:.2f}s")
        print(f"   - Dimensiones: {_global_index.d}")
        print(f"   - Vectores: {_global_index.ntotal}")

        # 2. Cargar IDs
        print("\n📍 Cargando IDs...")
        start_time = time.time()
        with open(IDS_PATH, "r", encoding="utf-8") as f:
            _global_ids = json.load(f)
        load_time = time.time() - start_time
        print(f"✅ IDs cargados en {load_time:.2f}s")
        print(f"   - Total IDs: {len(_global_ids)}")

        # 3. Cargar corpus
        print("\n📍 Cargando corpus JSONL...")
        start_time = time.time()
        with open(CORPUS_PATH, "r", encoding="utf-8") as f:
            _global_corpus = [json.loads(line) for line in f]
        load_time = time.time() - start_time
        print(f"✅ Corpus cargado en {load_time:.2f}s")
        print(f"   - Total fragmentos: {len(_global_corpus)}")

        _is_initialized = True

        print("\n" + "="*60)
        print("✅ STARTUP COMPLETADO - Recursos listos para consultas")
        print("="*60 + "\n")

    except FileNotFoundError as e:
        print(f"\n❌ ERROR: Archivo no encontrado: {e}")
        print("   Asegúrate de que existen:")
        print(f"   - {INDEX_PATH}")
        print(f"   - {IDS_PATH}")
        print(f"   - {CORPUS_PATH}")
        raise
    except Exception as e:
        print(f"\n❌ ERROR CRÍTICO durante startup: {e}")
        raise


def search(query, top_k=3):
    """
    🔍 Búsqueda en FAISS usando recursos PRECARGADOS en memoria
    NO carga archivos - usa variables globales del startup
    """
    start_time = time.time()

    # VERIFICACIÓN: Asegurar que startup ha completado
    if not _is_initialized or _global_index is None:
        raise RuntimeError(
            "❌ ERROR: FAISS no está inicializado. "
            "El servidor debe haber ejecutado el startup correctamente."
        )

    # 🔹 Crear embedding de la pregunta
    emb_start = time.time()
    try:
        emb = client.embeddings.create(model="text-embedding-3-small", input=query)
        query_vec = np.array(emb.data[0].embedding, dtype="float32").reshape(1, -1)
        faiss.normalize_L2(query_vec)
        emb_time = time.time() - emb_start
        print(f"   🧠 Embedding: {emb_time:.3f}s")
    except Exception as e:
        print(f"❌ Error generando embedding: {e}")
        raise

    # 🔹 Búsqueda en FAISS (índice en memoria)
    search_start = time.time()
    D, I = _global_index.search(query_vec, top_k)
    search_time = time.time() - search_start
    print(f"   🔍 Búsqueda FAISS: {search_time:.3f}s")

    # 🔹 Recuperar fragmentos relevantes
    results = []
    retrieve_start = time.time()

    for idx in I[0]:
        if idx >= 0 and idx < len(_global_ids):  # Validación de índice
            file_id = _global_ids[idx]
            match = next((r for r in _global_corpus if r["id"] == file_id), None)
            if match:
                text = match["text"]
                if len(text) > 500:
                    text = text[:500] + "..."
                results.append(text)

    retrieve_time = time.time() - retrieve_start
    total_time = time.time() - start_time

    print(f"   📚 Recuperación: {retrieve_time:.3f}s")
    print(f"   ⏱️ Total búsqueda RAG: {total_time:.3f}s ({len(results)} resultados)")

    if total_time > 0.1:
        print(f"   ⚠️ AVISO: Búsqueda RAG tardó {total_time:.3f}s (objetivo: <0.1s)")

    return results


def buscar_contexto(pregunta: str) -> str:
    """
    🔄 Función compatibilidad con main.py
    Utiliza variables globales precargadas en startup
    """
    print(f"📚 Buscando contexto para: {pregunta[:60]}...")
    resultados = search(pregunta, top_k=3)
    contexto = "\n".join(resultados)
    print(f"📊 Contexto compilado: {len(contexto)} caracteres")
    return contexto
