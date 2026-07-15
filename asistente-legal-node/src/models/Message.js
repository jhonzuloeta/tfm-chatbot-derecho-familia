import pool from '../config/db.js';

export const createMessage = async (messageData) => {
  const { conversation_id, role, content } = messageData;
  const result = await pool.query(
    'INSERT INTO messages (conversation_id, role, content) VALUES ($1, $2, $3) RETURNING id, conversation_id, role, content, created_at',
    [conversation_id, role, content]
  );
  return result.rows[0];
};

export const findMessagesByConversation = async (conversation_id) => {
  const result = await pool.query(
    'SELECT id, role, content, created_at FROM messages WHERE conversation_id = $1 ORDER BY created_at ASC',
    [conversation_id]
  );
  return result.rows;
};