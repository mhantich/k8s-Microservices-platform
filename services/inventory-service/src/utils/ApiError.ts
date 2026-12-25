export default class ApiError extends Error {
  constructor(public statusCode: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
  static badRequest(m: string) { return new ApiError(400, m); }
  static unauthorized(m: string) { return new ApiError(401, m); }
  static notFound(m: string) { return new ApiError(404, m); }
  static conflict(m: string) { return new ApiError(409, m); }
}
