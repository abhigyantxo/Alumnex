import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      isVerified: true,
      isActive: true,
      department: { select: { id: true, name: true, code: true } },
      institution: { select: { id: true, name: true, code: true } },
      _count: {
        select: {
          notifications: { where: { isRead: false } },
        },
      },
    },
  });

  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  return NextResponse.json({
    user: {
      ...user,
      unreadNotifications: user._count.notifications,
    },
  });
}
