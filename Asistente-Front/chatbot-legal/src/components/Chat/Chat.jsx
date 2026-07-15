import { useState, useEffect } from "react";
import api from "../../services/api";
import Sidebar from "./Sidebar";
import ChatWindow from "./ChatWindow";
import "./styles.css";

export default function Chat() {
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingConversations, setLoadingConversations] = useState(false);
  const [useMemory, setUseMemory] = useState(true);

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    if (activeConversationId) {
      loadConversationMessages(activeConversationId);
    }
  }, [activeConversationId]);

  const loadConversations = async () => {
    setLoadingConversations(true);
    try {
      const response = await api.get("/conversations");
      const list = response.data.conversations || [];
      setConversations(list);
      if (list.length > 0) {
        const nextId = activeConversationId || list[0].id;
        setActiveConversationId(nextId);
      }
    } catch (error) {
      console.error("Error cargando conversaciones:", error);
    } finally {
      setLoadingConversations(false);
    }
  };

  const loadConversationMessages = async (conversationId) => {
    setLoading(true);
    try {
      const [conversationsResponse, messagesResponse] = await Promise.all([
        api.get("/conversations"),
        api.get(`/conversations/${conversationId}/messages`),
      ]);

      const list = conversationsResponse.data.conversations || [];
      setConversations(list);
      const selected = list.find((conv) => conv.id === conversationId) || null;
      setActiveConversation(selected);
      setMessages(messagesResponse.data.messages || []);
    } catch (error) {
      console.error("Error cargando mensajes:", error);
    } finally {
      setLoading(false);
    }
  };

  const createConversation = async () => {
    setLoading(true);
    try {
      const response = await api.post("/conversations", { title: "Nueva conversación" });
      const conversation = response.data.conversation;
      setConversations((prev) => [conversation, ...prev]);
      setActiveConversationId(conversation.id);
      setActiveConversation(conversation);
      setMessages([]);
      return conversation;
    } catch (error) {
      console.error("Error creando conversación:", error);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async (text) => {
    let conversationId = activeConversationId;
    if (!conversationId) {
      const newConversation = await createConversation();
      conversationId = newConversation?.id;
    }

    const localUserMessage = {
      id: `local-${Date.now()}`,
      role: "user",
      content: text,
      text,
    };
    setMessages((prev) => [...prev, localUserMessage]);
    setLoading(true);

    try {
      const response = await api.post("/consultar", {
        pregunta: text,
        conversation_id: conversationId,
        use_memory: useMemory,
      });

      const botText = response.data?.respuesta || "⚠️ No se obtuvo respuesta.";
      const botMessage = { id: `bot-${Date.now()}`, role: "assistant", content: botText, text: botText };
      setMessages((prev) => [...prev, botMessage]);

      if (response.data?.conversationId) {
        setActiveConversationId(response.data.conversationId);
      }

      loadConversations();
    } catch (error) {
      console.error("Error enviando mensaje:", error);
      const botMessage = {
        id: `bot-error-${Date.now()}`,
        role: "assistant",
        content:
          error.response?.status === 401 || error.response?.status === 403
            ? "🔒 Sesión expirada. Redirigiendo a login..."
            : "❌ Error conectando con el servidor.",
        text:
          error.response?.status === 401 || error.response?.status === 403
            ? "🔒 Sesión expirada. Redirigiendo a login..."
            : "❌ Error conectando con el servidor.",
      };
      setMessages((prev) => [...prev, botMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectConversation = (conversationId) => {
    setActiveConversationId(conversationId);
  };

  return (
    <div className="chat-page">
      <Sidebar
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={handleSelectConversation}
        onCreateConversation={createConversation}
        loading={loadingConversations}
      />


      <div className="chat-main">
        <div className="memory-selector">
          <span>Modo de evaluación:</span>

          <button
            type="button"
            className={!useMemory ? "active" : ""}
            onClick={() => setUseMemory(false)}
          >
            Sin memoria
          </button>

          <button
            type="button"
            className={useMemory ? "active" : ""}
            onClick={() => setUseMemory(true)}
          >
            Con memoria
          </button>
        </div>

        <ChatWindow
          activeConversation={activeConversation}
          messages={messages}
          onSend={handleSend}
          loading={loading}
        />
      </div>
    </div>
  );
}
