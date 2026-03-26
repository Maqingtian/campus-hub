import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import nodemailer from "nodemailer";

type SendEmailInput = {
  to: string;
  subject: string;
  text: string;
  html?: string;
};

let transporterPromise: Promise<nodemailer.Transporter> | null = null;

function readBooleanEnv(value: string | undefined, fallback: boolean) {
  if (!value) {
    return fallback;
  }

  const normalized = value.trim().toLowerCase();
  return normalized === "1" || normalized === "true" || normalized === "yes";
}

function readSmtpConfig() {
  return {
    host: (process.env.SMTP_HOST ?? "").trim(),
    port: Number(process.env.SMTP_PORT ?? "587"),
    secure: readBooleanEnv(process.env.SMTP_SECURE, false),
    user: (process.env.SMTP_USER ?? "").trim(),
    pass: process.env.SMTP_PASSWORD ?? "",
    from: (process.env.MAIL_FROM ?? "").trim(),
    logPath: (process.env.MAIL_LOG_PATH ?? "var/email-outbox.log").trim(),
  };
}

function isSmtpConfigured() {
  const config = readSmtpConfig();
  return Boolean(config.host && config.port && config.user && config.pass && config.from);
}

async function getTransporter() {
  if (!transporterPromise) {
    const config = readSmtpConfig();

    transporterPromise = Promise.resolve(
      nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.secure,
        auth: {
          user: config.user,
          pass: config.pass,
        },
      }),
    );
  }

  return transporterPromise;
}

async function writeEmailLog(input: SendEmailInput) {
  const config = readSmtpConfig();
  const targetPath = path.join(process.cwd(), config.logPath);

  await mkdir(path.dirname(targetPath), { recursive: true });
  await appendFile(
    targetPath,
    `${JSON.stringify(
      {
        createdAt: new Date().toISOString(),
        to: input.to,
        subject: input.subject,
        text: input.text,
      },
      null,
      2,
    )}\n`,
    "utf8",
  );

  return {
    mode: "log" as const,
    targetPath,
  };
}

// Fall back to a local log when SMTP is not configured so local demos still work.
export async function sendEmail(input: SendEmailInput) {
  if (!isSmtpConfigured()) {
    return writeEmailLog(input);
  }

  const config = readSmtpConfig();
  const transporter = await getTransporter();

  await transporter.sendMail({
    from: config.from,
    to: input.to,
    subject: input.subject,
    text: input.text,
    html: input.html,
  });

  return {
    mode: "smtp" as const,
    targetPath: null,
  };
}
