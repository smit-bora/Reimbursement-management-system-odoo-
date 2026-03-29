import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import bcrypt from "bcryptjs";
import { z } from "zod";

const createUserSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  role: z.enum(["EMPLOYEE", "MANAGER", "ADMIN"]),
  managerId: z.string().optional().nullable(),
});

export async function GET() {
  const session = await getSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const users = await prisma.user.findMany({
    where: { companyId: session.user.companyId },
    select: {
      id: true, name: true, email: true, role: true,
      managerId: true,
      manager: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json(users);
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const data = createUserSchema.parse(body);

  const rawPassword = Math.random().toString(36).slice(-8) + "A1!";
  const hashed = await bcrypt.hash(rawPassword, 10);

  const user = await prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      password: hashed,
      role: data.role,
      companyId: session.user.companyId,
      managerId: data.managerId || null,
    },
  });

  return NextResponse.json({ ...user, rawPassword });
}