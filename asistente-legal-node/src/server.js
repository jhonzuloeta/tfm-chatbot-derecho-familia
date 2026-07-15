import express from "express";
import cors from "cors";
import morgan from "morgan";
import dotenv from "dotenv";
import "express-async-errors"; // Manejo de errores en async/await
import { consultarIA,generateEmbedding } from "./services/iaService.js";
import { prompts } from "./prompts.js";
import authRoutes from "./routes/authRoutes.js";
import { authenticateToken } from "./middlewares/authMiddleware.js";
import pool from "./config/db.js";

dotenv.config();
const app = express();

app.use(
  cors({
    origin: ["http://localhost:5173"], // dominio del frontend Vite
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  }),
);
app.use(express.json());
app.use(morgan("dev"));

// Rutas de autenticación
app.use("/api/auth", authRoutes);

const PORT = process.env.PORT || 4000;

// 🔹 Endpoint raíz
app.get("/", (req, res) => {
  res.json({ message: "Asistente Legal API - Node.js" });
});

// =======================================================
// 🧠 Nuevo bloque: detección automática del tipo de norma
// =======================================================

const temas = {
  niif: [
    "niif",
    "ifrs",
    "activo",
    "pasivo",
    "valor razonable",
    "ingresos",
    "arrendamiento",
  ],
  nia: [
    "auditoría",
    "nia",
    "riesgo de auditoría",
    "evidencia",
    "opinión",
    "control interno",
  ],
  nicsp: ["sector público", "gobierno", "nicsp", "ipsas", "entidad pública"],
  pyme: ["pyme", "pymes", "niif para pymes", "microempresa", "pequeña empresa"],
};

function detectarTema(pregunta = "") {
  const texto = pregunta.toLowerCase();
  for (const [tema, palabras] of Object.entries(temas)) {
    if (palabras.some((p) => texto.includes(p))) return tema;
  }
  return "general";
}

// 🔹 Endpoint para consulta IA (protegido)
app.post("/api/consultar", authenticateToken, async (req, res) => {
  const startTime = Date.now();
  console.time('🔥 Total consulta IA');

  try {
    const { pregunta, conversation_id,use_memory = true } = req.body;

    if (!pregunta) {
      return res.status(400).json({ error: "Falta el campo 'pregunta'" });
    }

    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Usuario no autenticado" });
    }

    // 🥇 1. Usar conversación activa o crear la más reciente
    let conversationId = conversation_id;

    if (conversationId) {
      const validConv = await pool.query(
        "SELECT id FROM conversations WHERE id = $1 AND user_id = $2",
        [conversationId, userId]
      );
      if (validConv.rows.length === 0) {
        return res.status(404).json({ error: "Conversación no encontrada" });
      }
    } else {
      const convResult = await pool.query(
        "SELECT id FROM conversations WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1",
        [userId]
      );

      if (convResult.rows.length > 0) {
        conversationId = convResult.rows[0].id;
      } else {
        const newConv = await pool.query(
          "INSERT INTO conversations (user_id) VALUES ($1) RETURNING id",
          [userId]
        );
        conversationId = newConv.rows[0].id;
      }
    }

    // 🥈 2. Guardar la pregunta del usuario primero
    const userMessageResult = await pool.query(
      "INSERT INTO messages (conversation_id, role, content) VALUES ($1, $2, $3) RETURNING id",
      [conversationId, "user", pregunta]
    );
    const userMessageId = userMessageResult.rows[0].id;


    // 🥉 3. Obtener SOLO los últimos 3 mensajes relevantes (usuario + asistente)
    console.time('📝 Obtener historial');
    // OPTIMIZACIÓN: En lugar de 500 mensajes, solo los últimos 6 para obtener 3 pares conversación
    const historyResult = await pool.query(
      `SELECT role, content, created_at
       FROM messages
       WHERE conversation_id = $1
       ORDER BY created_at DESC
       LIMIT 6`,  // Solo últimos 6 mensajes (3 pares usuario-asistente)
      [conversationId]
    );

    // OPTIMIZACIÓN: Procesar solo mensajes relevantes y mantener orden cronológico
    const recentMessages = historyResult.rows.reverse(); // Ordenar cronológicamente
    const historyContext = recentMessages
      .map((msg) => {
        if (msg.role === "user") return `Usuario: ${msg.content}`;
        if (msg.role === "assistant") return `Asistente: ${msg.content}`;
        return `${msg.role}: ${msg.content}`;
      })
      .join("\n");

    console.log(`📝 Historial optimizado: ${recentMessages.length} mensajes procesados`);
    console.timeEnd('📝 Obtener historial');

    // 🧠 4. Detectar tema
    console.time('🎯 Detección tema');
    const tema = detectarTema(pregunta);
    const promptBase = prompts[tema] || prompts.general;
    console.timeEnd('🎯 Detección tema');

    // 🤖 5. Llamar IA
    console.time('🤖 Consulta IA');
    const respuesta = await consultarIA(pregunta, historyContext, promptBase,use_memory,userId);
    console.timeEnd('🤖 Consulta IA');


    // 🥉 6. Guardar respuesta
    console.time('💾 Guardar respuesta');
    const assistantMessageResult = await pool.query(
      "INSERT INTO messages (conversation_id, role, content) VALUES ($1, $2, $3) RETURNING id",
      [conversationId, "assistant", respuesta]
    );
    const assistantMessageId = assistantMessageResult.rows[0].id;
    console.timeEnd('💾 Guardar respuesta');




    // 🔥 Generar embedding para el mensaje del usuario
    console.time('🧠 Embedding usuario');
    try {
      console.log("🧠 Generando embedding para mensaje del usuario...");
      await generateEmbedding(userMessageId, pregunta);
      console.log("✅ Embedding del usuario generado");
    } catch (embedErr) {
      console.error("⚠️ Error generando embedding del usuario:", embedErr.message);
      // No romper el flujo
    }
    console.timeEnd('🧠 Embedding usuario');



    // ✅ 7. Respuesta final
    const totalTime = Date.now() - startTime;
    console.timeEnd('🔥 Total consulta IA');
    console.log(`⏱️ Tiempo total: ${totalTime}ms`);

    res.json({
      temaDetectado: tema,
      respuesta,
      conversationId,
      performance: {
        totalTime: `${totalTime}ms`
      }
    });

  } catch (err) {
    console.error("❌ Error en /api/consultar:", err);
    res.status(500).json({ error: "Error interno del servidor" });
  }
});

// 🔹 Listar conversaciones del usuario
app.get("/api/conversations", authenticateToken, async (req, res) => {
  try {
    const userId = req.user?.id;
    const result = await pool.query(
      `SELECT c.id, c.created_at,
              COALESCE(m.role, '') AS last_role,
              COALESCE(m.content, '') AS last_message
         FROM conversations c
         LEFT JOIN LATERAL (
           SELECT role, content
           FROM messages
           WHERE conversation_id = c.id
           ORDER BY created_at DESC
           LIMIT 1
         ) m ON true
        WHERE c.user_id = $1
        ORDER BY c.created_at DESC`,
      [userId]
    );

    const conversations = result.rows.map((row) => ({
      id: row.id,
      title: `Conversación ${row.id}`,
      created_at: row.created_at,
      last_message: row.last_message,
      last_role: row.last_role,
    }));

    res.json({ conversations });
  } catch (err) {
    console.error("❌ Error en GET /api/conversations:", err);
    res.status(500).json({ error: "Error interno del servidor" });
  }
});

// 🔹 Crear nueva conversación
app.post("/api/conversations", authenticateToken, async (req, res) => {
  try {
    const userId = req.user?.id;
    const result = await pool.query(
      "INSERT INTO conversations (user_id) VALUES ($1) RETURNING id, created_at",
      [userId]
    );

    const conversation = {
      id: result.rows[0].id,
      title: `Conversación ${result.rows[0].id}`,
      created_at: result.rows[0].created_at,
      last_message: "",
      last_role: "",
    };

    res.status(201).json({ conversation });
  } catch (err) {
    console.error("❌ Error en POST /api/conversations:", err);
    res.status(500).json({ error: "Error interno del servidor" });
  }
});

// 🔹 Obtener mensajes de una conversación
app.get("/api/conversations/:id/messages", authenticateToken, async (req, res) => {
  try {
    const userId = req.user?.id;
    const conversationId = Number(req.params.id);

    const convResult = await pool.query(
      "SELECT id FROM conversations WHERE id = $1 AND user_id = $2",
      [conversationId, userId]
    );

    if (convResult.rows.length === 0) {
      return res.status(404).json({ error: "Conversación no encontrada" });
    }

    const messagesResult = await pool.query(
      "SELECT id, role, content, created_at FROM messages WHERE conversation_id = $1 ORDER BY id ASC",
      [conversationId]
    );

    res.json({ messages: messagesResult.rows });
  } catch (err) {
    console.error("❌ Error en GET /api/conversations/:id/messages:", err);
    res.status(500).json({ error: "Error interno del servidor" });
  }
});

// =======================================================
// 🛡️ Middleware de manejo de errores global
// =======================================================
app.use((err, req, res, next) => {
  console.error("Error no manejado:", err);
  res.status(500).json({ error: "Error interno del servidor" });
});

app.listen(PORT, () =>
  console.log(`🚀 Servidor Node ejecutándose en puerto ${PORT}`),
);
