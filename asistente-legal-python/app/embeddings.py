# app/embeddings.py

import os
import psycopg2
from psycopg2.extras import execute_values
from openai import OpenAI
from dotenv import load_dotenv
import numpy as np

load_dotenv()

# Configuración de OpenAI
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

# Configuración de PostgreSQL
DB_CONFIG = {
    "host": os.getenv("DB_HOST", "localhost"),
    "port": int(os.getenv("DB_PORT", 5432)),
    "user": os.getenv("DB_USER", "postgres"),
    "password": os.getenv("DB_PASSWORD", "postgres"),
    "database": os.getenv("DB_NAME", "chatbot_auditoria"),
}

def get_db_connection():
    """Conecta a PostgreSQL"""
    print(f"🔌 Conectando a DB: {DB_CONFIG['host']}:{DB_CONFIG['port']}/{DB_CONFIG['database']}")
    return psycopg2.connect(**DB_CONFIG)

def generar_embedding(texto: str) -> list:
    """
    Genera embedding usando OpenAI text-embedding-3-small
    """
    try:
        response = client.embeddings.create(
            model="text-embedding-3-small",
            input=texto
        )
        embedding = response.data[0].embedding
        return embedding
    except Exception as e:
        print(f"❌ Error generando embedding: {e}")
        return []

def guardar_embedding(message_id: int, embedding: list):
    """
    Guarda el embedding en la tabla message_embeddings
    """
    if not embedding:
        print("⚠️ Embedding vacío, no se guarda")
        return

    print(f"🔄 Intentando guardar embedding para message_id {message_id}, longitud: {len(embedding)}")
    conn = get_db_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO message_embeddings (message_id, embedding)
                VALUES (%s, %s::vector)
                """,
                (message_id, embedding)
            )
        conn.commit()
        print(f"✅ Embedding guardado para message_id {message_id}")
    except Exception as e:
        print(f"❌ Error guardando embedding: {e}")
        conn.rollback()
    finally:
        conn.close()

def buscar_recuerdos_similares(pregunta: str, top_k: int = 5,user_id: int | None = None) -> list:
    """
    Busca mensajes similares usando búsqueda semántica en pgvector
    """
    embedding_pregunta = generar_embedding(pregunta)
    if not embedding_pregunta:
        return []

    conn = get_db_connection()
    try:
        with conn.cursor() as cur:
            
            # Optimización pgvector
            cur.execute("SET ivfflat.probes = 5")
            # Consulta usando operador <=> para distancia coseno
            if user_id is not None:
                cur.execute(
                    """
                    SELECT m.content, me.embedding <=> %s::vector AS distance
                    FROM message_embeddings me
                    JOIN messages m ON me.message_id = m.id
                    JOIN conversations c ON m.conversation_id = c.id
                    WHERE m.role = 'user'
                    AND c.user_id = %s
                    ORDER BY me.embedding <=> %s::vector
                    LIMIT %s
                    """,
                    (embedding_pregunta, user_id, embedding_pregunta, top_k)
                )
            else:
                cur.execute(
                    """
                    SELECT m.content, me.embedding <=> %s::vector AS distance
                    FROM message_embeddings me
                    JOIN messages m ON me.message_id = m.id
                    WHERE m.role = 'user'
                    ORDER BY me.embedding <=> %s::vector
                    LIMIT %s
                    """,
                    (embedding_pregunta, embedding_pregunta, top_k)
                )

            resultados = cur.fetchall()
            return [row[0] for row in resultados]
    except Exception as e:
        print(f"❌ Error buscando recuerdos: {e}")
        return []
    finally:
        conn.close()