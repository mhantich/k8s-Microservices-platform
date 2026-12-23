
import ApiError from "./ApiError.js";

// ---------------- Constants & Types ----------------

export const TODO_STATUSES = [
  "PENDING",
  "IN_PROGRESS",
  "COMPLETED",
] as const;

export const TODO_PRIORITIES = [
  "LOW",
  "MEDIUM",
  "HIGH",
] as const;

export type TodoStatus = (typeof TODO_STATUSES)[number];
export type TodoPriority = (typeof TODO_PRIORITIES)[number];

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

interface CreateTodoData {
  title: string;
  description?: string;
  status?: TodoStatus;
  priority?: TodoPriority;
  dueDate?: Date;
}

interface UpdateTodoData {
  title?: string;
  description?: string | null;
  status?: TodoStatus;
  priority?: TodoPriority;
  dueDate?: Date | null;
}

interface TodoListFilters {
  page: number;
  limit: number;
  status?: TodoStatus;
  priority?: TodoPriority;
  search?: string;
}

// ---------------- Helpers ----------------

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const fail = (errors: ValidationError[]): never => {
  throw ApiError.badRequest("Validation failed", errors);
};

const isString = (v: unknown): v is string => {
  return typeof v === "string";
};

const isTodoStatus = (value: unknown): value is TodoStatus => {
  return TODO_STATUSES.includes(value as TodoStatus);
};

const isTodoPriority = (value: unknown): value is TodoPriority => {
  return TODO_PRIORITIES.includes(value as TodoPriority);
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

// ---------------- Todos ----------------

const parseDueDate = (
  value: unknown,
  errors: ValidationError[]
): Date | undefined => {
  const date = new Date(value as string);

  if (isString(value) && !Number.isNaN(date.getTime())) {
    return date;
  }

  errors.push({
    field: "dueDate",
    message: "dueDate must be a valid ISO date string",
  });

  return undefined;
};

export const validateCreateTodo = (
  body: RequestBody = {}
): CreateTodoData => {
  const errors: ValidationError[] = [];
  const data: CreateTodoData = {};

  const title = isString(body.title) ? body.title.trim() : "";

  if (title.length < 1 || title.length > 200) {
    errors.push({
      field: "title",
      message: "Title is required (max 200 characters)",
    });
  } else {
    data.title = title;
  }

  if (body.description !== undefined && body.description !== null) {
    if (!isString(body.description) || body.description.length > 2000) {
      errors.push({
        field: "description",
        message: "Description must be a string (max 2000 characters)",
      });
    } else {
      data.description = body.description;
    }
  }

  if (body.status !== undefined) {
    if (!isTodoStatus(body.status)) {
      errors.push({
        field: "status",
        message: `Status must be one of: ${TODO_STATUSES.join(", ")}`,
      });
    } else {
      data.status = body.status;
    }
  }

  if (body.priority !== undefined) {
    if (!isTodoPriority(body.priority)) {
      errors.push({
        field: "priority",
        message: `Priority must be one of: ${TODO_PRIORITIES.join(", ")}`,
      });
    } else {
      data.priority = body.priority;
    }
  }

  if (body.dueDate !== undefined && body.dueDate !== null) {
    const due = parseDueDate(body.dueDate, errors);

    if (due) data.dueDate = due;
  }

  if (errors.length) fail(errors);

  return data;
};

export const validateUpdateTodo = (
  body: RequestBody = {}
): UpdateTodoData => {
  const errors: ValidationError[] = [];
  const data: UpdateTodoData = {};

  if (body.title !== undefined) {
    const title = isString(body.title) ? body.title.trim() : "";

    if (title.length < 1 || title.length > 200) {
      errors.push({
        field: "title",
        message: "Title must be 1-200 characters",
      });
    } else {
      data.title = title;
    }
  }

  if (body.description !== undefined) {
    if (body.description === null) {
      data.description = null;
    } else if (
      !isString(body.description) ||
      body.description.length > 2000
    ) {
      errors.push({
        field: "description",
        message: "Description must be a string (max 2000 characters) or null",
      });
    } else {
      data.description = body.description;
    }
  }

  if (body.status !== undefined) {
    if (!isTodoStatus(body.status)) {
      errors.push({
        field: "status",
        message: `Status must be one of: ${TODO_STATUSES.join(", ")}`,
      });
    } else {
      data.status = body.status;
    }
  }

  if (body.priority !== undefined) {
    if (!isTodoPriority(body.priority)) {
      errors.push({
        field: "priority",
        message: `Priority must be one of: ${TODO_PRIORITIES.join(", ")}`,
      });
    } else {
      data.priority = body.priority;
    }
  }

  if (body.dueDate !== undefined) {
    if (body.dueDate === null) {
      data.dueDate = null;
    } else {
      const due = parseDueDate(body.dueDate, errors);

      if (due) data.dueDate = due;
    }
  }

  if (errors.length) fail(errors);

  if (Object.keys(data).length === 0) {
    fail([
      {
        field: "body",
        message: "Provide at least one field to update",
      },
    ]);
  }

  return data;
};

// ---------------- Todo List Query ----------------

export const parseTodoListQuery = (
  query: RequestBody = {}
): TodoListFilters => {
  const errors: ValidationError[] = [];

  const page = query.page === undefined ? 1 : Number(query.page);
  const limit = query.limit === undefined ? 10 : Number(query.limit);

  if (!Number.isInteger(page) || page < 1) {
    errors.push({
      field: "page",
      message: "page must be a positive integer",
    });
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    errors.push({
      field: "limit",
      message: "limit must be an integer between 1 and 100",
    });
  }

  const filters: TodoListFilters = { page, limit };

  if (query.status !== undefined) {
    if (!isTodoStatus(query.status)) {
      errors.push({
        field: "status",
        message: `status must be one of: ${TODO_STATUSES.join(", ")}`,
      });
    } else {
      filters.status = query.status;
    }
  }

  if (query.priority !== undefined) {
    if (!isTodoPriority(query.priority)) {
      errors.push({
        field: "priority",
        message: `priority must be one of: ${TODO_PRIORITIES.join(", ")}`,
      });
    } else {
      filters.priority = query.priority;
    }
  }

  if (query.search !== undefined) {
    if (!isString(query.search)) {
      errors.push({
        field: "search",
        message: "search must be a string",
      });
    } else if (query.search.trim()) {
      filters.search = query.search.trim().slice(0, 100);
    }
  }

  if (errors.length) fail(errors);

  return filters;
};
