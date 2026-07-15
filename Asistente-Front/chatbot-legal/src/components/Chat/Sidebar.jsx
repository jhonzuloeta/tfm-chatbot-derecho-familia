import React from "react";
import "./styles.css";

export default function Sidebar({
  conversations,
  activeConversationId,
  onSelectConversation,
  onCreateConversation,
  loading,
}) {
  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <div>
          <h2>Conversaciones</h2>
          <p className="sidebar-subtitle">Historial de chats</p>
        </div>
        <button className="sidebar-new-button" onClick={onCreateConversation} disabled={loading}>
          + Nueva conversación
        </button>
      </div>

      <div className="conversation-list">
        {conversations.length === 0 ? (
          <div className="sidebar-empty">Crea una nueva conversación para comenzar.</div>
        ) : (
          conversations.map((conv) => (
            <button
              key={conv.id}
              className={`conversation-item ${conv.id === activeConversationId ? "active" : ""}`}
              onClick={() => onSelectConversation(conv.id)}
            >
              <div className="conversation-title">{conv.title}</div>
              <div className="conversation-snippet">
                {conv.last_message ? `${conv.last_message.slice(0, 40)}${conv.last_message.length > 40 ? "..." : ""}` : "Sin mensajes todavía."}
              </div>
            </button>
          ))
        )}
      </div>
    </aside>
  );
}
