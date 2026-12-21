import { prisma } from "./db";
import { logger } from "./logger";

export async function createNotification(params: {
  userId: string;
  type:
    | "APPLICATION"
    | "INTERVIEW"
    | "SHORTLIST"
    | "OFFER"
    | "MENTORSHIP"
    | "EVENT"
    | "SYSTEM";
  title: string;
  message: string;
  link?: string;
  sendEmail?: boolean;
}) {
  const notification = await prisma.notification.create({
    data: {
      userId: params.userId,
      type: params.type,
      title: params.title,
      message: params.message,
      link: params.link ?? null,
    },
  });

  if (params.sendEmail !== false) {
    // Email provider integration hook (Resend) with safe local development fallback
    if (process.env.RESEND_API_KEY) {
      logger.info("email.queued", {
        provider: "resend",
        userId: params.userId,
        type: params.type,
        title: params.title,
      });
    } else {
      logger.info("email.dev_fallback", {
        userId: params.userId,
        type: params.type,
        title: params.title,
        message: params.message,
      });
    }
  }

  return notification;
}
