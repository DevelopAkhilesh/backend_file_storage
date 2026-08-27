import { registerSchema, loginSchema } from './auth.schema.js';
import { createUser, validateCredentials, issueTokens } from './auth.service.js';
import { verifyRefreshToken } from '../../utils/tokens.js';
import { env } from '../../config/env.js';

const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
};

function setAuthCookies(res, { accessToken, refreshToken }) {
  res.cookie('access_token', accessToken, { ...cookieOptions, maxAge: 15 * 60 * 1000 });
  res.cookie('refresh_token', refreshToken, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });
}
// register user logic
export async function register(req, res, next) {
  try {
    const data = registerSchema.parse(req.body);
    const user = await createUser(data);
    const tokens = issueTokens(user);
    setAuthCookies(res, tokens);
    res.status(201).json({ user });
  } catch (err) {
    if (err.name === 'ZodError') {
      err.status = 400;
      err.code = 'VALIDATION_ERROR';
      err.message = err.errors.map((e) => e.message).join(', ');
    }
    next(err);
  }
}
// login the user 
export async function login(req, res, next) {
  try {
    const data = loginSchema.parse(req.body);
    const user = await validateCredentials(data);
    const tokens = issueTokens(user);
    setAuthCookies(res, tokens);
    res.json({ user });
  } catch (err) {
    if (err.name === 'ZodError') {
      err.status = 400;
      err.code = 'VALIDATION_ERROR';
      err.message = err.errors.map((e) => e.message).join(', ');
    }
    next(err);
  }
}
// logout the user
export function logout(req, res) {
  res.clearCookie('access_token', cookieOptions);
  res.clearCookie('refresh_token', cookieOptions);
  res.status(204).send();
}
// token refresh
export async function refresh(req, res, next) {
  try {
    const token = req.cookies.refresh_token;
    if (!token) {
      const err = new Error('No refresh token provided');
      err.status = 401;
      err.code = 'NO_REFRESH_TOKEN';
      throw err;
    }
    const payload = verifyRefreshToken(token);
    const tokens = issueTokens({ id: payload.sub, email: payload.email });
    setAuthCookies(res, tokens);
    res.status(200).json({ ok: true });
  } catch (err) {
    err.status = 401;
    err.code = 'INVALID_REFRESH_TOKEN';
    next(err);
  }
}
// retutn the user data
export function me(req, res) {
  res.json({ user: req.user });
}