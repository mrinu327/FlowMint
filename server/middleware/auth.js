import jwt from 'jsonwebtoken';
import { db } from '../db.js';

const isProduction = process.env.NODE_ENV === 'production';

let jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  if (isProduction) {
    console.error('[SECURITY ERROR] JWT_SECRET environment variable is missing in production mode. Process cannot start.');
    process.exit(1);
  } else {
    // Safe fallback strictly for local development and non-production testing
    jwtSecret = 'flowmint-development-local-only-jwt-secret-do-not-use-in-production';
  }
}

const JWT_SECRET = jwtSecret;

export function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      role: user.role
    },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
}

export function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  let token = null;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else if (req.query && req.query.token) {
    // Allow token query parameter for secure browser downloads (e.g. PDF generation)
    token = req.query.token;
  }

  if (!token) {
    return res.status(401).json({ error: 'Authentication token required' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Validate that the user actually exists in the database
    let dbUser = db.prepare('SELECT id, username, full_name, role, phone FROM users WHERE id = ?').get(decoded.id);
    
    // If user ID drifted due to reseed, re-align by username if possible
    if (!dbUser && decoded.username) {
      dbUser = db.prepare('SELECT id, username, full_name, role, phone FROM users WHERE username = ?').get(decoded.username);
    }

    if (!dbUser) {
      return res.status(401).json({ error: 'User session invalid or user not found. Please log in again.' });
    }

    req.user = dbUser;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ 
        error: `Access denied. Role '${req.user.role}' lacks permission for this action.` 
      });
    }
    next();
  };
}
