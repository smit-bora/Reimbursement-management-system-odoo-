import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { z } from "zod";

const schema = z.object({
  action: z.enum(["APPROVED", "REJECTED"]),
  comment: z.string().optional(),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { action, comment } = schema.parse(body);

  const expense = await prisma.expense.findUnique({
    where: { id },
    include: { approvals: { orderBy: { sequence: "asc" } } },
  });

  if (!expense)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  const myApproval = expense.approvals.find(
    (a) => a.approverId === session.user.id && a.status === "PENDING"
  );

  if (!myApproval)
    return NextResponse.json({ error: "No pending approval for you" }, { status: 400 });

  const rule = await prisma.approvalRule.findFirst({
    where: {
      companyId: session.user.companyId,
      userId: expense.submittedById,
    },
  });

  await prisma.$transaction(async (tx) => {
    await tx.expenseApproval.update({
      where: { id: myApproval.id },
      data: { status: action, comment: comment || null, decidedAt: new Date() },
    });

    if (action === "REJECTED") {
      if (myApproval.isRequired || rule?.isSequential) {
        await tx.expense.update({
          where: { id: expense.id },
          data: { status: "REJECTED" },
        });
        await tx.expenseApproval.updateMany({
          where: { expenseId: expense.id, status: "PENDING" },
          data: { status: "SKIPPED" },
        });
        return;
      }

      const allApprovals = await tx.expenseApproval.findMany({
        where: { expenseId: expense.id },
      });
      const totalApprovers = allApprovals.length;
      const approvedCount = allApprovals.filter(a => a.status === "APPROVED").length;
      const pendingCount = allApprovals.filter(a => a.status === "PENDING").length;

      if (rule?.minApprovalPercentage) {
        const maxPossiblePct = ((approvedCount + pendingCount) / totalApprovers) * 100;
        if (maxPossiblePct < rule.minApprovalPercentage) {
          await tx.expense.update({
            where: { id: expense.id },
            data: { status: "REJECTED" },
          });
        }
      } else if (pendingCount === 0) {
        const anyRejected = allApprovals.some(a => a.status === "REJECTED");
        if (anyRejected) {
          await tx.expense.update({
            where: { id: expense.id },
            data: { status: "REJECTED" },
          });
        }
      }
      return;
    }

    // APPROVED path
    const allApprovals = await tx.expenseApproval.findMany({
      where: { expenseId: expense.id },
      orderBy: { sequence: "asc" },
    });
    const totalApprovers = allApprovals.length;
    const approvedCount = allApprovals.filter(a => a.status === "APPROVED").length;
    const pendingApprovals = allApprovals.filter(a => a.status === "PENDING");

    if (myApproval.isRequired) {
      await tx.expense.update({ where: { id: expense.id }, data: { status: "APPROVED" } });
      await tx.expenseApproval.updateMany({
        where: { expenseId: expense.id, status: "PENDING" },
        data: { status: "SKIPPED" },
      });
      return;
    }

    if (rule?.minApprovalPercentage) {
      const percentage = (approvedCount / totalApprovers) * 100;
      if (percentage >= rule.minApprovalPercentage) {
        await tx.expense.update({ where: { id: expense.id }, data: { status: "APPROVED" } });
        await tx.expenseApproval.updateMany({
          where: { expenseId: expense.id, status: "PENDING" },
          data: { status: "SKIPPED" },
        });
        return;
      }
    }

    if (rule?.isSequential) {
      const nextSkipped = allApprovals.find(a => a.status === "SKIPPED");
      if (nextSkipped) {
        await tx.expenseApproval.update({
          where: { id: nextSkipped.id },
          data: { status: "PENDING" },
        });
      } else if (pendingApprovals.length === 0) {
        await tx.expense.update({ where: { id: expense.id }, data: { status: "APPROVED" } });
      }
      return;
    }

    if (pendingApprovals.length === 0) {
      const anyRejected = allApprovals.some(a => a.status === "REJECTED");
      await tx.expense.update({
        where: { id: expense.id },
        data: { status: anyRejected ? "REJECTED" : "APPROVED" },
      });
    }
  });

  return NextResponse.json({ success: true });
}  