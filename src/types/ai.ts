export type AiChatHistoryItem = {
  role: "user" | "assistant";
  content: string;
};

export type AiStatus = {
  enabled: boolean;
  provider: "deepseek";
  model: string;
  configured: string[];
};

export type AiChatResponse = {
  reply: string;
  suggestions: string[];
  contextDigest: {
    questionCount: number;
    activityCount: number;
    partnerCount: number;
    mapPlaceCount: number;
  };
};

export type QuestionDraftPayload = {
  mode: "question";
  title: string;
  content: string;
  tags: string[];
  tips: string[];
};

export type ActivityDraftPayload = {
  mode: "activity";
  title: string;
  content: string;
  location: string;
  tips: string[];
};

export type PartnerDraftPayload = {
  mode: "partner";
  title: string;
  content: string;
  meetingPoint: string;
  scheduleText: string;
  contactNote: string;
  tips: string[];
};

export type AiDraftResponse = QuestionDraftPayload | ActivityDraftPayload | PartnerDraftPayload;

export type AiCommunityBriefResponse = {
  headline: string;
  summary: string;
  highlights: string[];
  actions: string[];
};

export type AiAdminReportResponse = {
  headline: string;
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  summary: string;
  highlights: string[];
  actions: string[];
};

export type AiMapPlaceSummaryResponse = {
  headline: string;
  summary: string;
  positives: string[];
  cautions: string[];
  fitFor: string[];
};

export type AiQuestionSummaryResponse = {
  headline: string;
  summary: string;
  consensus: string[];
  pendingPoints: string[];
  suggestedActions: string[];
};

export type AiAnswerDraftResponse = {
  content: string;
  highlights: string[];
  tips: string[];
};

export type AiNotificationDigestResponse = {
  headline: string;
  summary: string;
  priorities: string[];
  actions: string[];
};

export type AiWorkspaceBriefResponse = {
  headline: string;
  summary: string;
  priorities: string[];
  actions: string[];
};

export type AiPartnerApplicationDraftResponse = {
  message: string;
  highlights: string[];
  tips: string[];
};
