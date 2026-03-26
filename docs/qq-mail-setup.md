# QQ 邮箱发信配置

## 适用范围
- 站内通知同步邮件
- 邮箱注册验证码
- 已登录用户邮箱验证验证码
- 忘记密码邮件
- 测试邮件

## 环境变量示例
```env
SMTP_HOST="smtp.qq.com"
SMTP_PORT="465"
SMTP_SECURE="true"
SMTP_USER="your_account@qq.com"
SMTP_PASSWORD="replace_with_qq_smtp_authorization_code"
MAIL_FROM="Campus Hub <your_account@qq.com>"
MAIL_TEST_TO="your_gmail@gmail.com"
EMAIL_VERIFICATION_EXPIRES_MINUTES="10"
PASSWORD_RESET_EXPIRES_MINUTES="30"
```

## 配置说明
- `SMTP_USER`：你的 QQ 邮箱地址。
- `SMTP_PASSWORD`：不是 QQ 登录密码，应填写 QQ 邮箱 SMTP 授权码。
- `MAIL_FROM`：建议使用 `Campus Hub <你的QQ邮箱>` 格式，便于收件人识别。
- `MAIL_TEST_TO`：可选，建议填写你自己的 Gmail 或其他外部邮箱，便于做真实外发联调。
- `SMTP_PORT=465` 时，`SMTP_SECURE` 应设为 `true`。

## 验收步骤
1. 先执行 `npm run mail:test`，确认 QQ 邮箱可以向外部邮箱真实发信。
2. 启动项目并登录任意已绑定邮箱的账号。
3. 打开 `/settings/notifications`。
4. 点击“发送测试邮件”，确认站内触发的邮件也能正常到达。
5. 对未验证邮箱点击“发送邮箱验证码”，输入验证码后完成验证。
6. 新注册账号时走“发送验证码 -> 完成注册”流程。

## 常见问题
- 如果没有配置 SMTP，系统不会真的发信，而是把邮件写入 `var/email-outbox.log`。
- 如果 QQ 邮箱配置错误，测试邮件和验证码接口会直接返回错误信息。
- 如果切换到真实 SMTP，建议先发送测试邮件，再演示注册和找回密码。
