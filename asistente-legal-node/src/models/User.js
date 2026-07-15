import pool from '../config/db.js';

export const findUserByEmail = async (email) => {
  const result = await pool.query(
    'SELECT id, email, password, name FROM users WHERE email = $1',
    [email]
  );
  return result.rows[0] || null;
};

export const findUserById = async (id) => {
  const result = await pool.query(
    'SELECT id, email, name FROM users WHERE id = $1',
    [id]
  );
  return result.rows[0] || null;
};

export const createUser = async (userData) => {
  const { email, password, name, role = 'user' } = userData;
  const result = await pool.query(
    'INSERT INTO users (email, password, name, role) VALUES ($1, $2, $3, $4) RETURNING id, email, name, role',
    [email, password, name, role]
  );
  return result.rows[0];
};

export const closePool = async () => {
  await pool.end();
};