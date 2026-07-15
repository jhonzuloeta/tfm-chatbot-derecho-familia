import { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import { motion } from "framer-motion";
import "./styles.css";

export default function ChatWindow({
  activeConversation,
  messages,
  onSend,
  loading,
}) {
  const [input, setInput] = useState("");
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    onSend(text);
  };

  return (
    <div className="chat-panel">
      <div className="chat-panel-header">
        <div>
          <h3>{activeConversation?.title || "Nueva conversación"}</h3>
          <p>{activeConversation ? "Historial cargado" : "Selecciona una conversación o crea una nueva"}</p>
        </div>
      </div>

      <div className="chat-body">
        {messages.length === 0 ? (
          <div className="empty-chat">Comienza escribiendo una consulta legal.</div>
        ) : (
          messages.map((msg) => {
            const text = msg.text || msg.content || "";
            return (
              <motion.div
                key={msg.id || `${msg.role}-${text}-${Math.random()}`}
                className={`chat-bubble ${msg.role === "user" ? "user" : "bot"}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                <ReactMarkdown>{text}</ReactMarkdown>
              </motion.div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          placeholder="Escribe tu consulta legal..."
        />
        <button onClick={handleSend} disabled={loading || !input.trim()}>
          {loading ? "Enviando..." : "Enviar"}
        </button>
      </div>
    </div>
  );
}
