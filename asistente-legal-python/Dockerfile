FROM python:3.11-slim

WORKDIR /app

# 🔹 copiar requirements
COPY app/requirements.txt .

# 🔹 instalar dependencias
RUN pip install --no-cache-dir -r requirements.txt

# 🔹 copiar todo el proyecto
COPY . .

# 🔹 exponer puerto
EXPOSE 8000

# 🔥 levantar FastAPI
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]