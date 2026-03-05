import assert from "node:assert/strict";
import test from "node:test";
import { resolveRoleByEmail } from "../../src/lib/services/users";

// 验证管理员邮箱匹配逻辑（大小写不敏感）。
test("resolveRoleByEmail 应正确解析管理员邮箱", () => {
  const previous = process.env.ADMIN_EMAILS;
  process.env.ADMIN_EMAILS = "admin@example.com,teacher@example.com";

  assert.equal(resolveRoleByEmail("admin@example.com"), "ADMIN");
  assert.equal(resolveRoleByEmail("Teacher@Example.Com"), "ADMIN");
  assert.equal(resolveRoleByEmail("student@example.com"), "USER");

  process.env.ADMIN_EMAILS = previous;
});

// 验证空邮箱默认返回普通用户。
test("resolveRoleByEmail 对空邮箱返回 USER", () => {
  const previous = process.env.ADMIN_EMAILS;
  process.env.ADMIN_EMAILS = "admin@example.com";

  assert.equal(resolveRoleByEmail(undefined), "USER");
  assert.equal(resolveRoleByEmail(null), "USER");

  process.env.ADMIN_EMAILS = previous;
});
