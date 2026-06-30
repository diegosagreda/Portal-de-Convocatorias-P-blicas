const jwt = require('jsonwebtoken');
const config = require('../config');
const AppError = require('../utils/AppError');
const usersRepository = require('../repositories/users.repository');

function authRequired(req, _res, next) {
  const authHeader = req.headers.authorization || '';
  const [scheme, token] = authHeader.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(new AppError('Token de autenticación requerido', 401, 'AUTH_REQUIRED'));
  }

  try {
    const payload = jwt.verify(token, config.jwt.secret);
    const user = usersRepository.findById(payload.sub);

    if (!user) {
      return next(new AppError('Usuario del token no existe', 401, 'INVALID_TOKEN'));
    }

    req.user = usersRepository.toPublicUser(user);
    return next();
  } catch (error) {
    return next(new AppError('Token inválido o expirado', 401, 'INVALID_TOKEN'));
  }
}

module.exports = authRequired;
