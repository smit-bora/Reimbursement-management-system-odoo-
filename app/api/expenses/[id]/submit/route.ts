import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const expense = await prisma.expense.findUnique({
    where: { id },
    include: { submittedBy: true },
  });

  if (!expense)
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (expense.submittedById !== session.user.id)
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (expense.status !== "DRAFT")
    return NextResponse.json({ error: "Already submitted" }, { status: 400 });

  const rule = await prisma.approvalRule.findFirst({
    where: { userId: session.user.id, companyId: session.user.companyId },
    include: {
      approvers: { include: { user: true }, orderBy: { sequence: "asc" } },
    },
  });

  const approvalEntries: {
    expenseId: string;
    approverId: string;
    sequence: number;
    isRequired: boolean;
    status: "PENDING" | "APPROVED" | "REJECTED" | "SKIPPED";
  }[] = [];

  let sequence = 0;

  if (rule?.isManagerApprover && expense.submittedBy.managerId) {
    approvalEntries.push({
      expenseId: expense.id,
      approverId: expense.submittedBy.managerId,
      sequence: sequence++,
      isRequired: false,
      status: "PENDING",
    });
  }

  if (rule && rule.approvers.length > 0) {
    for (const approver of rule.approvers) {
      const isFirst = approvalEntries.length === 0;
      approvalEntries.push({
        expenseId: expense.id,
        approverId: approver.userId,
        sequence: sequence++,
        isRequired: approver.isRequired,
        status: rule.isSequential && !isFirst ? "SKIPPED" : "PENDING",
      });
    }
  }

  if (approvalEntries.length === 0 && expense.submittedBy.managerId) {
    approvalEntries.push({
      expenseId: expense.id,
      approverId: expense.submittedBy.managerId,
      sequence: sequence++,
      isRequired: false,
      status: "PENDING",
    });
  }

  if (approvalEntries.length === 0) {
    const admin = await prisma.user.findFirst({
      where: {
        companyId: session.user.companyId,
        role: "ADMIN",
        NOT: { id: session.user.id },
      },
    });
    if (admin) {
      approvalEntries.push({
        expenseId: expense.id,
        approverId: admin.id,
        sequence: 0,
        isRequired: false,
        status: "PENDING",
      });
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.expense.update({
      where: { id: expense.id },
      data: { status: "PENDING" },
    });
    if (approvalEntries.length > 0) {
      await tx.expenseApproval.createMany({ data: approvalEntries });
    }
  });

  return NextResponse.json({ success: true });
}