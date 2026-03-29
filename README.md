# Reimbursement App

A expense reimbursement tool. Employees submit expenses, managers approve them, and admins control everything.

Built with Next.js, Prisma, PostgreSQL, NextAuth, Tailwind CSS, Zod validation.

---

## What it does

- Company and admin account are created together on signup
- Admin creates employees and managers, sets who reports to whom
- Admin defines approval rules — who approves what, in what order
- Employees submit expense claims in any currency
- Amounts are auto-converted to the company's base currency
- Managers see pending approvals in their dashboard and can approve or reject with a comment
- Employees can upload a photo of a receipt and the form fills itself out using OCR
- Everyone can change their own password

---


## Roles

**Admin** — full access. Creates users, sets roles, configures approval rules, sees all expenses, can approve anything.

**Manager** — approves and rejects expenses assigned to them. Can also submit their own expenses, which go to the admin or another assigned approver.

**Employee** — submits expenses, tracks status, views approval history.

---


Clone the repo and install dependencies.
```bash
git clone https://github.com/yourusername/reimbursement-app.git
cd reimbursement-app
npm install
```

Copy the example env file and fill in your values.
```bash
cp .env.example .env
```

Run the database migrations.
```bash
npx prisma migrate dev --name init
npx prisma generate
```

Start the dev server.
```bash
npm run dev
```

Go to `http://localhost:3000/signup` to create your company and admin account.

---

## Project structure
```
app/
  api/          — all backend route handlers
  admin/        — admin pages (users, approval rules, expenses)
  approvals/    — manager approval queue
  expenses/     — employee expense submission and history
  login/
  signup/
components/
  ui/           — Badge, Card, StatCard
  Navbar.tsx
  Providers.tsx
lib/
  auth.ts
  prisma.ts
  session.ts
prisma/
  schema.prisma
types/
  next-auth.d.ts
middleware.ts
```

---
