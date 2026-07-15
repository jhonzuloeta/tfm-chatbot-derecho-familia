import os
import json
import numpy as np
import faiss
from tqdm import tqdm
from openai import OpenAI
from dotenv import load_dotenv

# ===========================
# 🔹 Configuración
# ===========================
load_dotenv()
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

TXT_DIR = "data/txts"
FAISS_DIR = "data/faiss_index"
CORPUS_DIR = "data/corpus_jsonl"

os.makedirs(FAISS_DIR, exist_ok=True)
os.makedirs(CORPUS_DIR, exist_ok=True)

INDEX_PATH = os.path.join(FAISS_DIR, "index.faiss")
IDS_PATH = os.path.join(FAISS_DIR, "ids.json")
CORPUS_PATH = os.path.join(CORPUS_DIR, "corpus.jsonl")

# ===========================
# 🔹 Extracción y Embedding
# ===========================
vectors = []
ids = []
records = []
id_counter = 0


def chunk_text(text, chunk_size=500, overlap=100):

    if overlap >= chunk_size:
        raise ValueError("overlap debe ser menor que chunk_size")

    words = text.split()
    chunks = []

    start = 0

    while start < len(words):

        end = start + chunk_size

        chunk = words[start:end]

        chunks.append(" ".join(chunk))

        start += chunk_size - overlap

    return chunks


print("📘 Leyendo documentos desde:", TXT_DIR)

for txt_file in tqdm(os.listdir(TXT_DIR)):
    if not txt_file.endswith(".txt"):
        continue

    txt_path = os.path.join(TXT_DIR, txt_file)
    print(f"\n📄 Procesando {txt_file}...")

    try:

        with open(txt_path, "r", encoding="utf-8") as f:
            text = f.read().strip()

        if not text:
            continue

        chunks = chunk_text(text)

        for chunk in chunks:
            emb = client.embeddings.create(model="text-embedding-3-small", input=chunk)
            vector = np.array(emb.data[0].embedding, dtype="float32")
            vector_id = f"{txt_file}-{id_counter}"

            vectors.append(vector)
            ids.append(vector_id)
            records.append({"id": vector_id, "document": txt_file, "text": chunk})

            id_counter += 1

    except Exception as e:
        print(f"⚠️ Error procesando {txt_file}: {e}")

# ===========================
# 🔹 Guardar resultados
# ===========================
if vectors:
    # Crear índice FAISS
    dim = len(vectors[0])
    matrix = np.vstack(vectors).astype("float32")
    # Normalizar embeddings
    faiss.normalize_L2(matrix)
    # Coseno
    index = faiss.IndexFlatIP(dim)
    index.add(matrix)
    faiss.write_index(index, INDEX_PATH)

    # Guardar IDs
    with open(IDS_PATH, "w", encoding="utf-8") as f:
        json.dump(ids, f, ensure_ascii=False, indent=2)

    # Guardar corpus
    with open(CORPUS_PATH, "w", encoding="utf-8") as f:
        for r in records:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")

    print("\n✅ Índice FAISS y corpus generados con éxito:")
    print(f"📦 {INDEX_PATH}")
    print(f"🧾 {IDS_PATH}")
    print(f"📚 {CORPUS_PATH}")
    print(f"📊 Total de fragmentos indexados: {len(ids)}")

else:
    print("⚠️ No se generaron embeddings. Revisa los archivos TXT.")
