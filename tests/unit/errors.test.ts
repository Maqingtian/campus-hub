import assert from "node:assert/strict";
import test from "node:test";
import { z } from "zod";
import { AppError, toAppError } from "../../src/lib/errors";

// 验证业务异常能够保持原始错误信息。
test("toAppError 应透传 AppError", () => {
  const source = new AppError("无权限", "FORBIDDEN", 403);
  const result = toAppError(source);

  assert.equal(result, source);
  assert.equal(result.code, "FORBIDDEN");
  assert.equal(result.status, 403);
});

// 验证 Zod 校验错误会转换为统一错误结构。
test("toAppError 应转换 ZodError", () => {
  const schema = z.object({
    title: z.string().min(3, "标题至少 3 个字符"),
  });

  try {
    schema.parse({ title: "ab" });
    assert.fail("预期应抛出 ZodError");
  } catch (error) {
    const result = toAppError(error);
    assert.equal(result.code, "VALIDATION_ERROR");
    assert.equal(result.status, 400);
    assert.match(result.message, /标题至少 3 个字符/);
  }
});

// 验证未知异常会统一转换为内部错误。
test("toAppError 应转换普通 Error", () => {
  const result = toAppError(new Error("数据库超时"));

  assert.equal(result.code, "INTERNAL_ERROR");
  assert.equal(result.status, 500);
  assert.equal(result.message, "数据库超时");
});
