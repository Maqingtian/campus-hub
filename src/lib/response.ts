import { NextResponse } from "next/server";
import { toAppError } from "@/lib/errors";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status });
}

export function fail(code: string, message: string, status = 400) {
  return NextResponse.json({ ok: false, error: { code, message } }, { status });
}

// 统一错误出口，确保响应结构始终一致。
export function fromError(error: unknown) {
  const appError = toAppError(error);
  return fail(appError.code, appError.message, appError.status);
}
