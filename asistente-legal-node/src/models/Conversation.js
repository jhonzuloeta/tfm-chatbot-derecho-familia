import pool from '../config/db.js';

export const createConversation = async (conversationData) => {
  const { user_id, title = 'Nueva conversación' } = conversationData;
  const result = await pool.query(
    'INSERT INTO conversations (user_id, title) VALUES ($1, $2) RETURNING id, user_id, title, created_at',
    [user_id, title]
  );
  return result.rows[0];
};

export const findConversationsByUser = async (user_id) => {
  const result = await pool.query(
    'SELECT id, title, created_at FROM conversations WHERE user_id = $1 ORDER BY created_at DESC',
    [user_id]
  );
  return result.rows;
};

export const findConversationById = async (id) => {
  const result = await pool.query(
    'SELECT id, user_id, title, created_at FROM conversations WHERE id = $1',
    [id]
  );
  return result.rows[0] || null;
};