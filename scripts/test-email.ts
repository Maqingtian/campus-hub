import dotenv from "dotenv";
import path from "node:path";
import { sendEmail } from "@/lib/services/emails";

dotenv.config({ path: path.join(process.cwd(), ".env") });

function resolveRecipient() {
  const configuredRecipient = (process.env.MAIL_TEST_TO ?? process.env.testemail ?? "").trim();

  if (!configuredRecipient) {
    throw new Error("缺少测试收件地址，请在 .env 中配置 MAIL_TEST_TO。");
  }

  return configuredRecipient;
}

async function main() {
  const recipient = resolveRecipient();
  const result = await sendEmail({
    to: recipient,
    subject: "[Campus Hub] SMTP 联调测试",
    text: "这是一封来自 Campus Hub 的 SMTP 联调测试邮件，用于确认项目可以向外部邮箱发送邮件。",
    html: `
      <div style="font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif; color: #16324f; line-height: 1.75;">
        <p>这是一封来自 <strong>Campus Hub</strong> 的 SMTP 联调测试邮件。</p>
        <p>如果你收到了这封邮件，说明项目的邮件发送链路已经打通。</p>
      </div>
    `,
  });

  console.log(
    JSON.stringify(
      {
        ok: true,
        to: recipient,
        deliveryMode: result.mode,
        logPath: result.targetPath,
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(
    JSON.stringify(
      {
        ok: false,
        error: {
          message: error instanceof Error ? error.message : "邮件测试失败",
        },
      },
      null,
      2,
    ),
  );
  process.exit(1);
});
