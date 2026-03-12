import type { Express, Request, Response } from "express";
import { createServer, type Server } from "node:http";
import { db } from "./db";
import { payments } from "@shared/schema";
import { eq } from "drizzle-orm";

export async function registerRoutes(app: Express): Promise<Server> {

  // GET all payments (admin)
  app.get("/api/payments", async (_req: Request, res: Response) => {
    try {
      const all = await db.select().from(payments).orderBy(payments.createdAt);
      res.json(all);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // GET pending payments (admin)
  app.get("/api/payments/pending", async (_req: Request, res: Response) => {
    try {
      const pending = await db.select().from(payments).where(eq(payments.status, "pending"));
      res.json(pending);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // POST submit payment proof (student)
  app.post("/api/payments", async (req: Request, res: Response) => {
    try {
      const { studentId, studentName, courseId, courseName, amount, paymentType, screenshotUrl } = req.body;
      if (!studentId || !courseId || !amount || !paymentType) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      const [payment] = await db.insert(payments).values({
        studentId,
        studentName: studentName || "Unknown",
        courseId,
        courseName: courseName || "Unknown",
        amount: parseInt(amount),
        paymentType,
        screenshotUrl: screenshotUrl || null,
        status: "pending",
      }).returning();
      res.status(201).json(payment);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // PATCH approve or reject payment (admin)
  app.patch("/api/payments/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { status, notes } = req.body;
      if (!["approved", "rejected"].includes(status)) {
        return res.status(400).json({ error: "Status must be approved or rejected" });
      }
      const [updated] = await db.update(payments)
        .set({ status, notes: notes || null })
        .where(eq(payments.id, id))
        .returning();
      if (!updated) return res.status(404).json({ error: "Payment not found" });
      res.json(updated);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
