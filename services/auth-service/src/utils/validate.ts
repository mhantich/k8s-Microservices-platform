import ApiError from "./ApiError.js";

const text = (value: unknown, name: string, min: number, max: number) => {
  if (typeof value !== "string" || value.length < min || value.length > max) {
    throw ApiError.badRequest(`${name} must be ${min}-${max} characters`);
  }
  return value;
};

const emailOf = (value: unknown) => {
  const email = text(value, "email", 3, 254).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw ApiError.badRequest("Invalid email");
  return email;
};

// bcrypt only reads the first 72 bytes of a password.
export const validateRegister = (body: any) => ({
  username: text(body?.username, "username", 3, 30).trim(),
  email: emailOf(body?.email),
  password: text(body?.password, "password", 8, 72),
});

export const validateLogin = (body: any) => ({
  email: emailOf(body?.email),
  password: text(body?.password, "password", 1, 72),
});
