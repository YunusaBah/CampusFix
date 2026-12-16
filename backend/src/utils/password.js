import bcrypt from "bcryptjs";

const SALT_ROUNDS = 12;
const MIN_PASSWORD_LENGTH = 8;
const MAX_BCRYPT_BYTES = 72;

/**
 * Hash a user's plain-text password before it is stored.
 * bcrypt only uses the first 72 bytes, so reject longer UTF-8 input rather
 * than silently allowing two different passwords to become equivalent.
 */
export const hashPassword = async (plainTextPassword) => {
  if (typeof plainTextPassword !== "string" || plainTextPassword.length < MIN_PASSWORD_LENGTH) {
    throw new TypeError(`Password must contain at least ${MIN_PASSWORD_LENGTH} characters`);
  }

  if (Buffer.byteLength(plainTextPassword, "utf8") > MAX_BCRYPT_BYTES) {
    throw new TypeError(`Password must not exceed ${MAX_BCRYPT_BYTES} UTF-8 bytes`);
  }

  return bcrypt.hash(plainTextPassword, SALT_ROUNDS);
};

/**
 * Compare a candidate password with a bcrypt hash without exposing the hash.
 */
export const comparePassword = async (plainTextPassword, passwordHash) => {
  if (typeof plainTextPassword !== "string" || typeof passwordHash !== "string") {
    return false;
  }

  return bcrypt.compare(plainTextPassword, passwordHash);
};

export const passwordPolicy = Object.freeze({
  minLength: MIN_PASSWORD_LENGTH,
  maxBcryptBytes: MAX_BCRYPT_BYTES,
});
