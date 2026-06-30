const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const config = require('../config');
const usersRepository = require('../repositories/users.repository');
const AppError = require('../utils/AppError');
const { assertEmail, assertPassword, assertRequiredString } = require('../utils/validators');

function signToken(user) {
  return jwt.sign(
    {
      email: user.email,
    },
    config.jwt.secret,
    {
      subject: String(user.id),
      expiresIn: config.jwt.expiresIn,
    }
  );
}

async function register(req, res) {
  const name = assertRequiredString(req.body.name, 'name');
  const email = assertEmail(req.body.email);
  const password = assertPassword(req.body.password);

  const existing = usersRepository.findByEmail(email);
  if (existing) {
    throw new AppError('El email ya está registrado', 409, 'EMAIL_ALREADY_REGISTERED');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = usersRepository.createUser({ name, email, passwordHash });
  const publicUser = usersRepository.toPublicUser(user);

  res.status(201).json({
    token: signToken(publicUser),
    user: publicUser,
  });
}

async function login(req, res) {
  const email = assertEmail(req.body.email);
  const password = assertRequiredString(req.body.password, 'password');

  const user = usersRepository.findByEmail(email);
  if (!user) {
    throw new AppError('Credenciales inválidas', 401, 'INVALID_CREDENTIALS');
  }

  const matches = await bcrypt.compare(password, user.password_hash);
  if (!matches) {
    throw new AppError('Credenciales inválidas', 401, 'INVALID_CREDENTIALS');
  }

  const publicUser = usersRepository.toPublicUser(user);
  res.json({
    token: signToken(publicUser),
    user: publicUser,
  });
}

function me(req, res) {
  res.json({ user: req.user });
}

module.exports = {
  login,
  me,
  register,
};
