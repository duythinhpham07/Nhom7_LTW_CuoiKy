export type FieldErrors = Record<string, string>;

export class AppError extends Error {
  status: number;
  errors?: unknown;

  constructor(status: number, message: string, errors?: unknown) {
    super(message);
    this.status = status;
    this.errors = errors;
  }

  static badRequest = (message: string, errors?: unknown) => new AppError(400, message, errors);
  static unauthorized = (message = 'Bạn cần đăng nhập để tiếp tục') => new AppError(401, message);
  static forbidden = (message = 'Bạn không có quyền thực hiện thao tác này') => new AppError(403, message);
  static notFound = (message = 'Không tìm thấy dữ liệu') => new AppError(404, message);
  static conflict = (message: string, errors?: unknown) => new AppError(409, message, errors);
}
