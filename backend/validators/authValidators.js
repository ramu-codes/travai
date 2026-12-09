/**
 * File: validators/authValidators.js
 * Purpose: Normalizes and validates authentication/profile request bodies.
 * Used by: authController.js before database or password operations.
 */
const AppError = require('../utils/AppError');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validatePublicAccountBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new AppError(400, 'Invalid account data.');
  if (['role', 'isAdmin', 'accountStatus'].some((field) => Object.hasOwn(body, field))) {
    throw new AppError(400, 'Account access fields can only be changed by an administrator.');
  }
}

function cleanText(value, maxLength = 200) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function validateRegistration(body) {
  validatePublicAccountBody(body);
  const name = cleanText(body.name, 80);
  const email = cleanText(body.email, 254).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const mobile = cleanText(body.mobile || body.phone, 20);

  if (name.length < 2) throw new AppError(400, 'Please enter your full name.');
  if (!EMAIL_PATTERN.test(email)) throw new AppError(400, 'Please enter a valid email address.');
  if (password.length < 8 || password.length > 72) {
    throw new AppError(400, 'Password must contain 8 to 72 characters.');
  }

  return { name, email, password, mobile };
}

function validateLogin(body) {
  const email = cleanText(body.email, 254).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  if (!EMAIL_PATTERN.test(email) || !password) {
    throw new AppError(400, 'Email and password are required.');
  }
  return { email, password };
}

function validateProfile(body) {
  validatePublicAccountBody(body);
  const update = {};
  if (body.name !== undefined) {
    const name = cleanText(body.name, 80);
    if (name.length < 2) throw new AppError(400, 'Name must contain at least 2 characters.');
    update.name = name;
  }
  if (body.mobile !== undefined) update.mobile = cleanText(body.mobile, 20);
  if (body.bio !== undefined) {
    if (typeof body.bio !== 'string' || body.bio.length > 350) throw new AppError(400, 'Biography must be 350 characters or fewer.');
    update.bio = body.bio.trim();
  }
  if (body.avatarUrl !== undefined) {
    if (typeof body.avatarUrl !== 'string' || body.avatarUrl.length > 2048) throw new AppError(400, 'Invalid profile image URL.');
    const value = body.avatarUrl.trim();
    if (value) {
      try {
        const url = new URL(value);
        if (url.protocol !== 'https:' || url.username || url.password) throw new Error();
      } catch { throw new AppError(400, 'Use an HTTPS profile image URL.'); }
    }
    update.avatarUrl = value;
  }
  if (body.preferences && typeof body.preferences === 'object') {
    update.preferences = {
      travelStyle: cleanText(body.preferences.travelStyle, 30),
      budget: cleanText(body.preferences.budget, 30),
      interests: Array.isArray(body.preferences.interests)
        ? body.preferences.interests.map((item) => cleanText(item, 40)).filter(Boolean).slice(0, 12)
        : [],
    };
  }
  return update;
}

module.exports = { validateRegistration, validateLogin, validateProfile };
