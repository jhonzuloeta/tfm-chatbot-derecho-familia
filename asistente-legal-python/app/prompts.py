# app/prompts.py

import os
import time
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()

client = OpenAI(
    api_key=os.getenv("OPENAI_API_KEY")
)


def generar_respuesta(
    pregunta: str,
    contexto: str,
    prompt_base: str
) -> str:

    start_time = time.time()

    # =========================================
    # SYSTEM MESSAGE
    # =========================================
    system_message = f"""
{prompt_base}

Eres un asistente especializado en Derecho de Familia del Perú.

INSTRUCCIONES:
- Responde únicamente utilizando el contexto jurídico proporcionado.
- Mantén continuidad conversacional.
- No inventes normas, artículos o jurisprudencia.
- Si la información no está disponible en el contexto recuperado, indícalo explícitamente.
- Utiliza lenguaje claro y comprensible para personas sin formación jurídica.
- Cuando corresponda, menciona la norma o documento fuente utilizado.
- Prioriza la precisión jurídica sobre la creatividad.
"""

    # =========================================
    # USER MESSAGE
    # =========================================
    user_message = f"""
=== HISTORIAL RECIENTE ===
{contexto  or "Sin historial previo"}

=== PREGUNTA ===
{pregunta}
"""

    try:

        ia_start = time.time()

        completion = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {
                    "role": "system",
                    "content": system_message
                },
                {
                    "role": "user",
                    "content": user_message
                }
            ],
            temperature=0.2,
            max_tokens=800
        )

        respuesta = (
            completion.choices[0].message.content or ""
        ).strip()

        ia_time = time.time() - ia_start
        total_time = time.time() - start_time

        print(
            f"🤖 Respuesta IA en {ia_time:.2f}s "
            f"(total: {total_time:.2f}s)"
        )

        print(
            f"📊 Respuesta: {len(respuesta)} caracteres"
        )

        if not respuesta:
            return (
                "Lo siento, no pude generar una respuesta. "
                "Por favor, reformula tu pregunta."
            )

        return respuesta

    except Exception as e:

        print(f"❌ Error OpenAI: {e}")

        return (
            "Lo siento, ocurrió un error al generar la respuesta."
        )