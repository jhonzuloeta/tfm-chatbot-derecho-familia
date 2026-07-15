// src/middlewares/authMiddleware.js
import jwt from 'jsonwebtoken';

/**
 * Middleware de autenticación JWT.
 * Verifica el access token en el header Authorization.
 */
export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Token de acceso requerido' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default_secret');
    req.user = decoded; // Adjuntar usuario al request
    next();
  } catch (err) {
    console.error('Error verificando token:', err);
    return res.status(403).json({ error: 'Token inválido o expirado' });
  }
};

/**
 * Middleware opcional para verificar roles.
 * @param {string[]} allowedRoles - Roles permitidos.
 */
export const authorizeRoles = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Acceso denegado: rol insuficiente' });
    }
    next();
  };
};