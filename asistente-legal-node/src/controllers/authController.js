// src/controllers/authController.js
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Joi from 'joi';
import { findUserByEmail, findUserById } from '../models/User.js';

// Esquemas de validación
const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required()
});

const refreshTokenSchema = Joi.object({
  refreshToken: Joi.string().required()
});

/**
 * Genera tokens JWT.
 * @param {Object} user - Usuario.
 * @returns {Object} {accessToken, refreshToken}
 */
const generateTokens = (user) => {
  const accessToken = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET || 'default_secret',
    { expiresIn: '15m' } // Access token expira en 15 minutos
  );

  const refreshToken = jwt.sign(
    { id: user.id },
    process.env.JWT_REFRESH_SECRET || 'default_refresh_secret',
    { expiresIn: '7d' } // Refresh token expira en 7 días
  );

  return { accessToken, refreshToken };
};

/**
 * Controlador de login.
 * POST /api/auth/login
 */
export const login = async (req, res) => {
  try {
    // Validar input
    const { error, value } = loginSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: 'Datos de entrada inválidos',
        details: error.details[0].message
      });
    }

    const { email, password } = value;

    // Buscar usuario en PostgreSQL
    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    // Verificar contraseña
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    // Generar tokens
    const { accessToken, refreshToken } = generateTokens(user);

    res.json({
      message: 'Login exitoso',
      user: {
        id: user.id,
        email: user.email,
        name: user.name
      },
      accessToken,
      refreshToken
    });
  } catch (err) {
    console.error('Error en login:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

/**
 * Controlador para refrescar access token.
 * POST /api/auth/refresh
 */
export const refreshToken = async (req, res) => {
  try {
    // Validar input
    const { error, value } = refreshTokenSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: 'Token de refresh requerido',
        details: error.details[0].message
      });
    }

    const { refreshToken } = value;

    // Verificar refresh token
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET || 'default_refresh_secret');

    // Buscar usuario en PostgreSQL
    const user = await findUserById(decoded.id);
    if (!user) {
      return res.status(401).json({ error: 'Token inválido' });
    }

    // Generar nuevos tokens
    const tokens = generateTokens(user);

    res.json({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken
    });
  } catch (err) {
    console.error('Error en refresh token:', err);
    res.status(401).json({ error: 'Token inválido o expirado' });
  }
};

/**
 * Controlador para obtener perfil del usuario (requiere auth).
 * GET /api/auth/profile
 */
export const getProfile = async (req, res) => {
  try {
    // El usuario ya está disponible en req.user gracias al middleware
    const user = await findUserById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    res.json({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role
    });
  } catch (err) {
    console.error('Error obteniendo perfil:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};