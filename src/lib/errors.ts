import { Prisma } from "@prisma/client";
import { ZodError } from "zod";

export class AppError extends Error {
  code: string;
  status: number;

  constructor(message: string, code = "BAD_REQUEST", status = 400) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
  }
}

// 将未知异常统一转换为可返回给客户端的业务异常。
export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }

  if (error instanceof ZodError) {
    const issue = error.issues[0];
    return new AppError(issue?.message ?? "请求参数不合法", "VALIDATION_ERROR", 400);
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return new AppError("数据唯一性冲突", "CONFLICT", 409);
    }

    return new AppError("数据库操作失败", "DB_ERROR", 500);
  }

  if (error instanceof Error) {
    return new AppError(error.message, "INTERNAL_ERROR", 500);
  }

  return new AppError("服务器内部错误", "INTERNAL_ERROR", 500);
}
