import dotenv from "dotenv";
import path from "node:path";
import { readFile, rm } from "node:fs/promises";

dotenv.config({ path: path.join(process.cwd(), ".env") });

const logFileRelativePath = path.posix.join("var", `runtime-verify-${Date.now()}.log`);
const logFileAbsolutePath = path.join(process.cwd(), logFileRelativePath);

process.env.SMTP_HOST = "";
process.env.SMTP_PORT = "";
process.env.SMTP_SECURE = "";
process.env.SMTP_USER = "";
process.env.SMTP_PASSWORD = "";
process.env.MAIL_FROM = "";
process.env.MAIL_LOG_PATH = logFileRelativePath;

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

async function clearMailLog() {
  await rm(logFileAbsolutePath, { force: true });
}

async function readMailLog() {
  return readFile(logFileAbsolutePath, "utf8");
}

function extractVerificationCode(content: string) {
  const match = content.match(/\b(\d{6})\b/);
  assert(match, "verification code was not found in the mail log");
  return match[1];
}

function extractResetToken(content: string) {
  const match = content.match(/reset-password\?token=([a-f0-9]{64})/i);
  assert(match, "reset token was not found in the mail log");
  return match[1];
}

function hasSuspiciousMojibake(content: string) {
  return /锛|銆|鍚|楠岃瘉|閲嶇疆|鐢ㄦ埛|閭欢|浣犲ソ/.test(content);
}

function buildJsonRequest(body: unknown) {
  return new Request("http://localhost", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

async function readJson(response: Response) {
  return response.json() as Promise<{
    ok: boolean;
    data?: Record<string, unknown>;
    error?: {
      code: string;
      message: string;
    };
  }>;
}

async function main() {
  const {
    prisma,
  } = await import("@/lib/prisma");
  const {
    GET: getAiStatusRoute,
  } = await import("@/app/api/ai/status/route");
  const {
    GET: getQuestionsRoute,
  } = await import("@/app/api/questions/route");
  const {
    GET: getMapCategoriesRoute,
  } = await import("@/app/api/map/categories/route");
  const {
    GET: getMapPlacesRoute,
  } = await import("@/app/api/map/places/route");
  const {
    POST: requestRegisterCodeRoute,
  } = await import("@/app/api/auth/register/code/route");
  const {
    POST: registerRoute,
  } = await import("@/app/api/auth/register/route");
  const {
    POST: forgotPasswordRoute,
  } = await import("@/app/api/auth/forgot-password/route");
  const {
    POST: resetPasswordRoute,
  } = await import("@/app/api/auth/reset-password/route");
  const {
    changeUserPassword,
    getUserSettings,
    sendCurrentUserEmailVerificationCode,
    sendCurrentUserTestEmail,
    updateUserSettings,
    verifyCurrentUserEmailCode,
    verifyEmailPasswordUser,
  } = await import("@/lib/services/users");
  const {
    generateCommunityBrief,
    generateDraftWithAi,
    getAiStatus,
  } = await import("@/lib/services/ai");
  const {
    listActivities,
  } = await import("@/lib/services/activities");
  const {
    listPartnerPosts,
  } = await import("@/lib/services/partners");

  const email = `campus-hub-e2e-${Date.now()}@example.com`;
  const initialPassword = "Pass123456";
  const resetPassword = "Reset123456";
  const finalPassword = "Final123456";

  let createdUserId: string | null = null;

  try {
    await prisma.$queryRaw`SELECT 1`;

    const publicChecks = [
      {
        name: "aiStatus",
        mode: "route" as const,
        response: await getAiStatusRoute(),
      },
      {
        name: "questions",
        mode: "route" as const,
        response: await getQuestionsRoute(new Request("http://localhost/api/questions?page=1&pageSize=5")),
      },
      {
        name: "mapCategories",
        mode: "route" as const,
        response: await getMapCategoriesRoute(),
      },
      {
        name: "mapPlaces",
        mode: "route" as const,
        response: await getMapPlacesRoute(new Request("http://localhost/api/map/places?page=1&pageSize=5")),
      },
      {
        name: "activities",
        mode: "service" as const,
        response: await listActivities({
          page: 1,
          pageSize: 5,
          includeHidden: false,
          userId: undefined,
        }),
      },
      {
        name: "partners",
        mode: "service" as const,
        response: await listPartnerPosts({
          page: 1,
          pageSize: 5,
          userId: undefined,
        }),
      },
    ];

    const publicRouteResults: Record<string, unknown> = {};
    for (const item of publicChecks) {
      if (item.mode === "route") {
        const json = await readJson(item.response);
        assert(json.ok, `${item.name} route returned a failure envelope`);
        publicRouteResults[item.name] = {
          mode: "route",
          status: item.response.status,
          ok: json.ok,
        };
        continue;
      }

      assert(item.response, `${item.name} service returned an empty payload`);
      publicRouteResults[item.name] = {
        mode: "service",
        ok: true,
      };
    }

    await clearMailLog();
    const registerCodeResponse = await requestRegisterCodeRoute(
      buildJsonRequest({
        email,
      }),
    );
    const registerCodeJson = await readJson(registerCodeResponse);
    assert(registerCodeResponse.status === 200, "register code route did not return 200");
    assert(registerCodeJson.ok, "register code route returned an error");

    const registrationMail = await readMailLog();
    const registrationCode = extractVerificationCode(registrationMail);

    const registerResponse = await registerRoute(
      buildJsonRequest({
        name: "Runtime Verify User",
        email,
        password: initialPassword,
        code: registrationCode,
      }),
    );
    const registerJson = await readJson(registerResponse);
    assert(registerResponse.status === 201, "register route did not return 201");
    assert(registerJson.ok, "register route returned an error");
    assert(typeof registerJson.data?.id === "string", "register route did not return a user id");
    createdUserId = registerJson.data.id;

    const initialLogin = await verifyEmailPasswordUser(email, initialPassword);
    assert(initialLogin, "initial password login verification failed");

    await clearMailLog();
    const forgotPasswordResponse = await forgotPasswordRoute(
      buildJsonRequest({
        email,
      }),
    );
    const forgotPasswordJson = await readJson(forgotPasswordResponse);
    assert(forgotPasswordResponse.status === 200, "forgot-password route did not return 200");
    assert(forgotPasswordJson.ok, "forgot-password route returned an error");

    const resetMail = await readMailLog();
    const resetToken = extractResetToken(resetMail);

    const resetPasswordResponse = await resetPasswordRoute(
      buildJsonRequest({
        token: resetToken,
        password: resetPassword,
      }),
    );
    const resetPasswordJson = await readJson(resetPasswordResponse);
    assert(resetPasswordResponse.status === 200, "reset-password route did not return 200");
    assert(resetPasswordJson.ok, "reset-password route returned an error");

    const loginWithOldPassword = await verifyEmailPasswordUser(email, initialPassword);
    const loginWithResetPassword = await verifyEmailPasswordUser(email, resetPassword);
    assert(!loginWithOldPassword, "old password still worked after reset");
    assert(loginWithResetPassword, "reset password login verification failed");

    const settingsAfterRegister = await getUserSettings(createdUserId);
    assert(Boolean(settingsAfterRegister.emailVerifiedAt), "registered user was not marked as verified");

    const updatedSettings = await updateUserSettings({
      userId: createdUserId,
      emailNotificationsEnabled: false,
      questionEmailNotificationsEnabled: false,
      activityEmailNotificationsEnabled: false,
      partnerEmailNotificationsEnabled: false,
      mapEmailNotificationsEnabled: false,
      systemEmailNotificationsEnabled: false,
    });
    assert(updatedSettings.emailNotificationsEnabled === false, "settings update did not persist");

    await clearMailLog();
    const testEmailResult = await sendCurrentUserTestEmail(createdUserId);
    assert(testEmailResult.sent, "current-user test email did not report success");
    const currentUserTestMail = await readMailLog();

    await prisma.user.update({
      where: { id: createdUserId },
      data: {
        emailVerifiedAt: null,
      },
    });

    await clearMailLog();
    const verificationSendResult = await sendCurrentUserEmailVerificationCode(createdUserId);
    assert(verificationSendResult.accepted, "current-user verification code send did not report success");
    const verifyMail = await readMailLog();
    const verifyCode = extractVerificationCode(verifyMail);
    const verifyResult = await verifyCurrentUserEmailCode(createdUserId, verifyCode);
    assert(verifyResult.verified, "current-user email verification did not complete");

    await clearMailLog();
    const passwordChangeResult = await changeUserPassword({
      userId: createdUserId,
      currentPassword: resetPassword,
      newPassword: finalPassword,
    });
    assert(passwordChangeResult.hasPasswordLogin, "password change did not preserve password login");

    const loginWithFinalPassword = await verifyEmailPasswordUser(email, finalPassword);
    assert(loginWithFinalPassword, "final password login verification failed");

    const aiStatus = getAiStatus();
    assert(aiStatus.enabled, "AI status reported disabled");

    const questionDraft = await generateDraftWithAi({
      mode: "question",
      prompt: "帮我写一条关于图书馆自习室占座现象的校园问答，语气自然一点。",
    });
    assert(Boolean(questionDraft.title), "AI draft did not return a title");
    assert(Boolean(questionDraft.content), "AI draft did not return content");

    const communityBrief = await generateCommunityBrief(createdUserId);
    assert(Boolean(communityBrief.headline), "AI community brief did not return a headline");
    assert(Boolean(communityBrief.summary), "AI community brief did not return a summary");

    const finalSettings = await getUserSettings(createdUserId);

    console.log(
      JSON.stringify(
        {
          ok: true,
          db: "reachable",
          mailMode: "forced-log-for-e2e",
          publicRoutes: publicRouteResults,
          authFlow: {
            registerCodeRequested: true,
            registered: true,
            passwordResetRequested: true,
            passwordResetCompleted: true,
            passwordChangedInSettings: true,
            finalPasswordLoginVerified: true,
          },
          userSettings: {
            emailNotificationsEnabled: finalSettings.emailNotificationsEnabled,
            emailVerifiedAt: finalSettings.emailVerifiedAt,
          },
          mailChecks: {
            registerMailHasCode: Boolean(registrationCode),
            resetMailHasToken: Boolean(resetToken),
            currentUserTestMailLogged: testEmailResult.deliveryMode === "log",
            suspiciousMojibakeDetected: {
              registerMail: hasSuspiciousMojibake(registrationMail),
              resetMail: hasSuspiciousMojibake(resetMail),
              currentUserTestMail: hasSuspiciousMojibake(currentUserTestMail),
              verifyMail: hasSuspiciousMojibake(verifyMail),
            },
          },
          ai: {
            status: aiStatus,
            draftTitleLength: questionDraft.title?.length ?? 0,
            draftContentLength: questionDraft.content?.length ?? 0,
            communityBriefHeadline: communityBrief.headline,
            communityBriefSummaryLength: communityBrief.summary.length,
          },
        },
        null,
        2,
      ),
    );
  } finally {
    if (createdUserId) {
      await prisma.passwordResetToken.deleteMany({
        where: { userId: createdUserId },
      });
      await prisma.emailVerificationCode.deleteMany({
        where: {
          OR: [{ userId: createdUserId }, { email }],
        },
      });
      await prisma.localCredential.deleteMany({
        where: { userId: createdUserId },
      });
      await prisma.notification.deleteMany({
        where: { userId: createdUserId },
      });
      await prisma.user.deleteMany({
        where: { id: createdUserId },
      });
    }

    await prisma.$disconnect();
    await clearMailLog();
  }
}

main().catch((error) => {
  console.error(
    JSON.stringify(
      {
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      },
      null,
      2,
    ),
  );
  process.exit(1);
});
