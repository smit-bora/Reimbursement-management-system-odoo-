import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { z } from "zod";

const createExpenseSchema = z.object({
  description: z.string().min(1),
  category: z.string().min(1),
  date: z.string(),
  paidBy: z.string().min(1),
  remarks: z.string().optional(),
  amount: z.number().positive(),
  currency: z.string().min(1),
});

async function convertCurrency(
  amount: number,
  fromCurrency: string,
  toCurrency: string
): Promise<{ convertedAmount: number; rate: number }> {
  // If same currency, no conversion needed
  if (fromCurrency === toCurrency) {
    return { convertedAmount: amount, rate: 1 };
  }

  try {
    // Fetch rate with FROM currency as base
    // e.g. if employee paid in USD and company is INR:
    // fetch /v4/latest/USD → rates.INR gives us USD→INR rate
    const res = await fetch(
      `https://api.exchangerate-api.com/v4/latest/${fromCurrency.toUpperCase()}`,
      { next: { revalidate: 3600 } } // cache for 1 hour
    );

    if (!res.ok) throw new Error(`Rate fetch failed: ${res.status}`);

    const data = await res.json();
    const rate = data.rates?.[toCurrency.toUpperCase()];

    if (!rate || typeof rate !== "number" || rate <= 0) {
      throw new Error(`No rate found for ${fromCurrency} -> ${toCurrency}`);
    }

    const convertedAmount = parseFloat((amount * rate).toFixed(2));
    return { convertedAmount, rate };
  } catch (err) {
    console.error("Currency conversion error:", err);
    // Return null-like signal so we can handle it
    throw err;
  }
}

export async function GET() {
  const session = await getSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let expenses;

  if (session.user.role === "EMPLOYEE") {
    expenses = await prisma.expense.findMany({
      where: { submittedById: session.user.id },
      include: {
        submittedBy: { select: { id: true, name: true } },
        approvals: {
          include: { approver: { select: { id: true, name: true } } },
          orderBy: { sequence: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  } else if (session.user.role === "MANAGER") {
    expenses = await prisma.expense.findMany({
      where: {
        companyId: session.user.companyId,
        approvals: { some: { approverId: session.user.id } },
      },
      include: {
        submittedBy: { select: { id: true, name: true } },
        approvals: {
          include: { approver: { select: { id: true, name: true } } },
          orderBy: { sequence: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  } else {
    expenses = await prisma.expense.findMany({
      where: { companyId: session.user.companyId },
      include: {
        submittedBy: { select: { id: true, name: true } },
        approvals: {
          include: { approver: { select: { id: true, name: true } } },
          orderBy: { sequence: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  return NextResponse.json(expenses);
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const data = createExpenseSchema.parse(body);

  const company = await prisma.company.findUnique({
    where: { id: session.user.companyId },
  });

  if (!company)
    return NextResponse.json({ error: "Company not found" }, { status: 404 });

  let convertedAmount: number;
  let conversionError = false;

  try {
    const result = await convertCurrency(
      data.amount,
      data.currency,
      company.currency
    );
    convertedAmount = result.convertedAmount;
  } catch {
    // Conversion failed — store original amount and flag it
    // Don't silently use wrong value
    convertedAmount = data.amount;
    conversionError = true;
    console.error(
      `Could not convert ${data.currency} to ${company.currency}, storing original amount`
    );
  }

  const expense = await prisma.expense.create({
    data: {
      description: data.description,
      category: data.category,
      date: new Date(data.date),
      paidBy: data.paidBy,
      remarks: data.remarks,
      amount: data.amount,
      currency: data.currency,
      convertedAmount,
      status: "DRAFT",
      submittedById: session.user.id,
      companyId: session.user.companyId,
    },
  });

  return NextResponse.json({
    ...expense,
    conversionError,
    companyCurrency: company.currency,
  });
}