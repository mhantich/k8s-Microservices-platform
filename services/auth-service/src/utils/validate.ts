
import ApiError from "./ApiError.js";

// ---------------- Constants & Types ----------------




type ValidationError = {
  field: string;
  message: string;
};

type RequestBody = Record<string, unknown>;

interface RegisterData {
  username: string;
  email: string;
  password: string;
}

interface LoginData {
  email: string;
  password: string;
}



// ---------------- Helpers ----------------

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const fail = (errors: ValidationError[]): never => {
  throw ApiError.badRequest("Validation failed", errors);
};

const isString = (v: unknown): v is string => {
  return typeof v === "string";
};


// ---------------- Auth ----------------

export const validateRegister = (
  body: RequestBody = {}
): RegisterData => {
  const errors: ValidationError[] = [];

  const rawName = body.username ?? body.name;

  const username = isString(rawName) ? rawName.trim() : "";
  const email = isString(body.email)
    ? body.email.trim().toLowerCase()
    : "";
  const password = isString(body.password) ? body.password : "";

  if (username.length < 2 || username.length > 50) {
    errors.push({
      field: "username",
      message: "Username must be 2-50 characters",
    });
  }

  if (!EMAIL_RE.test(email) || email.length > 254) {
    errors.push({
      field: "email",
      message: "A valid email is required",
    });
  }

  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    errors.push({
      field: "password",
      message: "Password must be 8-72 characters",
    });
  }

  if (errors.length) fail(errors);

  return { username, email, password };
};

export const validateLogin = (
  body: RequestBody = {}
): LoginData => {
  const errors: ValidationError[] = [];

  const email = isString(body.email)
    ? body.email.trim().toLowerCase()
    : "";

  const password = isString(body.password) ? body.password : "";

  if (!EMAIL_RE.test(email)) {
    errors.push({
      field: "email",
      message: "A valid email is required",
    });
  }

  if (!password) {
    errors.push({
      field: "password",
      message: "Password is required",
    });
  }

  if (errors.length) fail(errors);

  return { email, password };
};

