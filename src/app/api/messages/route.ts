import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth";
import { sendMessageSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const conversations = await prisma.conversation.findMany({
    where: {
      OR: [{ userAId: auth.session.userId }, { userBId: auth.session.userId }],
    },
    include: {
      userA: { select: { id: true, fullName: true, role: true } },
      userB: { select: { id: true, fullName: true, role: true } },
      messages: { orderBy: { createdAt: "asc" }, take: 50 },
    },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json({ conversations });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const body = await req.json();
  const parsed = sendMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid message" },
      { status: 400 }
    );
  }

  if (parsed.data.recipientId === auth.session.userId) {
    return NextResponse.json({ error: "Cannot message yourself" }, { status: 400 });
  }

  const [userAId, userBId] = [auth.session.userId, parsed.data.recipientId].sort();
  let conversation = await prisma.conversation.findUnique({
    where: { userAId_userBId: { userAId, userBId } },
  });

  if (!conversation) {
    conversation = await prisma.conversation.create({
      data: { userAId, userBId },
    });
  }

  if (conversation.isBlocked) {
    return NextResponse.json({ error: "This conversation is blocked." }, { status: 403 });
  }

  const message = await prisma.message.create({
    data: {
      conversationId: conversation.id,
      senderId: auth.session.userId,
      content: parsed.data.content.trim(),
    },
  });

  await prisma.conversation.update({
    where: { id: conversation.id },
    data: { updatedAt: new Date() },
  });

  return NextResponse.json({ message, conversationId: conversation.id }, { status: 201 });
}
