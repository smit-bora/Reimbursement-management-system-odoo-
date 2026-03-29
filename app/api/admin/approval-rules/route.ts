import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { z } from "zod";

const ruleSchema = z.object({
  userId: z.string(),
  description: z.string().min(1),
  managerId: z.string().optional().nullable(),
  isManagerApprover: z.boolean().default(false),
  isSequential: z.boolean().default(false),
  minApprovalPercentage: z.number().optional().nullable(),
  approvers: z.array(z.object({
    userId: z.string(),
    sequence: z.number(),
    isRequired: z.boolean().default(false),
  })),
});

export async function GET() {
  const session = await getSession();
  if (!session || session.user.role !== "ADMIN")
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rules = await prisma.approvalRule.findMany({
    where: { companyId: session.user.companyId },
    include: {
      approvers: {
        include: { user: { select: { id: true, name: true } } },
        orderBy: { sequence: "asc" },
      },
    },
  });

  return NextResponse.json(rules);
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.user.role !== "ADMIN")
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const data = ruleSchema.parse(body);

  const rule = await prisma.$transaction(async (tx) => {
    const created = await tx.approvalRule.create({
      data: {
        userId: data.userId,
        description: data.description,
        companyId: session.user.companyId,
        managerId: data.managerId || null,
        isManagerApprover: data.isManagerApprover,
        isSequential: data.isSequential,
        minApprovalPercentage: data.minApprovalPercentage || null,
      },
    });

    if (data.approvers.length > 0) {
      await tx.approvalRuleApprover.createMany({
        data: data.approvers.map((a) => ({
          approvalRuleId: created.id,
          userId: a.userId,
          sequence: a.sequence,
          isRequired: a.isRequired,
        })),
      });
    }

    return created;
  });

  return NextResponse.json(rule);
}