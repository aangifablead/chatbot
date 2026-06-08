const jwt = require('jsonwebtoken');

// Ensure you have a long, complex secret in your .env file
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  console.error('FATAL ERROR: JWT_SECRET is not defined.');
  process.exit(1); // Crash to prevent running insecurely
}

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ message: 'No token provided' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: 'Invalid or expired token' });
    req.user = user;
    next();
  });
};

const socketAuthenticate = (socket, next) => {
  const token = socket.handshake.auth?.token;

  if (!token) return next(new Error('Authentication error: No token'));

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      console.error('JWT Verification failed:', err.message);
      return next(new Error('Authentication error: Invalid token'));
    }
    socket.userId = user.id || user._id;
    next();
  });
};

module.exports = { authMiddleware, socketAuthenticate };