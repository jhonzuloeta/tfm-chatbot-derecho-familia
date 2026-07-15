-- =========================================================
-- 🧠 CHATBOT AUDITORÍA - INIT.SQL
-- PostgreSQL + pgvector + Memoria Persistente
-- =========================================================

-- =========================================================
-- 🔹 EXTENSIÓN VECTORIAL
-- =========================================================
CREATE EXTENSION IF NOT EXISTS vector;

-- =========================================================
-- 🔐 TABLA USERS
-- =========================================================
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índice email
CREATE INDEX IF NOT EXISTS idx_users_email
ON users(email);

-- =========================================================
-- 💬 TABLA CONVERSATIONS
-- =========================================================
CREATE TABLE IF NOT EXISTS conversations (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índice conversaciones
CREATE INDEX IF NOT EXISTS idx_conversations_user
ON conversations(user_id);

-- =========================================================
-- 🧾 TABLA MESSAGES
-- =========================================================
CREATE TABLE IF NOT EXISTS messages (
    id SERIAL PRIMARY KEY,
    conversation_id INT REFERENCES conversations(id) ON DELETE CASCADE,

    role VARCHAR(20)
    CHECK (role IN ('user', 'assistant'))
    NOT NULL,

    content TEXT NOT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =========================================================
-- 🧠 TABLA EMBEDDINGS
-- =========================================================
CREATE TABLE IF NOT EXISTS message_embeddings (
    id SERIAL PRIMARY KEY,

    message_id INT REFERENCES messages(id)
    ON DELETE CASCADE,

    embedding VECTOR(1536),

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT unique_message_embedding
    UNIQUE (message_id)
);

-- =========================================================
-- 🚀 ÍNDICES DE RENDIMIENTO
-- =========================================================

-- 🔥 Índice vectorial pgvector
CREATE INDEX IF NOT EXISTS idx_embedding
ON message_embeddings
USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 100);

-- 🔥 Índice relación embeddings
CREATE INDEX IF NOT EXISTS idx_embeddings_message
ON message_embeddings(message_id);

-- 🔥 Índice conversaciones
CREATE INDEX IF NOT EXISTS idx_messages_conversation
ON messages(conversation_id);

-- 🔥 Índice optimizado historial usuario
CREATE INDEX IF NOT EXISTS idx_messages_user_role
ON messages(conversation_id)
WHERE role = 'user';

-- 🔥 Índice mensajes recientes
CREATE INDEX IF NOT EXISTS idx_messages_created_at
ON messages(created_at DESC);

-- =========================================================
-- 📊 ANALYZE PARA OPTIMIZAR QUERY PLANNER
-- =========================================================
ANALYZE message_embeddings;
ANALYZE messages;
ANALYZE conversations;

-- =========================================================
-- 👤 USUARIO DEMO
-- password: password123
-- =========================================================
INSERT INTO users (email, password, name) VALUES
('admin@legal.com', '$2a$10$f2xuuuY8.ezAaNCxZst0D.ZHM3KWJNq6g0HnecEKEBQeM7g5AJ6X2', 'Jhon'),
('user@legal.com', '$2a$10$f2xuuuY8.ezAaNCxZst0D.ZHM3KWJNq6g0HnecEKEBQeM7g5AJ6X2', 'Anderson');




-- =========================================================
-- ✅ VERIFICACIÓN
-- =========================================================
SELECT 'users' AS tabla, COUNT(*) FROM users
UNION ALL
SELECT 'conversations', COUNT(*) FROM conversations
UNION ALL
SELECT 'messages', COUNT(*) FROM messages
UNION ALL
SELECT 'message_embeddings', COUNT(*) FROM message_embeddings;