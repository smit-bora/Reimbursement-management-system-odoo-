import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { z } from "zod";

const updateSchema = z.object({
  role: z.enum(["EMPLOYEE", "MANAGER", "ADMIN"]).optional(),
  managerId: z.string().optional().nullable(),
  name: z.string().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getSession();
  if (!session || session.user.role !== "ADMIN")
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const data = updateSchema.parse(body);

  const user = await prisma.user.update({
    where: { id },
    data,
  });

  return NextResponse.json(user);
}