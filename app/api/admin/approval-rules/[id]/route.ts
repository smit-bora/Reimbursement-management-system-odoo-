import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getSession();
  if (!session || session.user.role !== "ADMIN")
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await prisma.approvalRuleApprover.deleteMany({
    where: { approvalRuleId: id },
  });

  await prisma.approvalRule.delete({
    where: { id },
  });

  return NextResponse.json({ success: true });
}