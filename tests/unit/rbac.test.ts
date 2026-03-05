import assert from "node:assert/strict";
import test from "node:test";
import { isAdmin, requireAdmin } from "../../src/lib/rbac";

// 验证管理员角色判断。
test("isAdmin 应正确识别角色", () => {
  assert.equal(isAdmin("ADMIN"), true);
  assert.equal(isAdmin("USER"), false);
  assert.equal(isAdmin(undefined), false);
});

// 验证 requireAdmin 在普通用户场景抛出异常。
test("requireAdmin 在非管理员场景抛错", () => {
  assert.throws(() => {
    requireAdmin("USER");
  });
});
