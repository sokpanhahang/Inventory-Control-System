import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { transactionsTable, materialsTable } from "@workspace/db/schema";
import { eq, desc, sql } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

router.get("/transactions", async (req, res) => {
  try {
    const materialId = req.query.materialId ? parseInt(req.query.materialId as string) : undefined;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;

    let query = db
      .select({
        id: transactionsTable.id,
        materialId: transactionsTable.materialId,
        materialName: materialsTable.name,
        type: transactionsTable.type,
        quantity: transactionsTable.quantity,
        note: transactionsTable.note,
        createdAt: transactionsTable.createdAt,
      })
      .from(transactionsTable)
      .leftJoin(materialsTable, eq(transactionsTable.materialId, materialsTable.id))
      .orderBy(desc(transactionsTable.createdAt))
      .limit(limit);

    if (materialId && !isNaN(materialId)) {
      query = query.where(eq(transactionsTable.materialId, materialId)) as typeof query;
    }

    const rows = await query;
    res.json(rows.map(formatTransaction));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch transactions" });
  }
});

const createSchema = z.object({
  materialId: z.number().int().positive(),
  type: z.enum(["in", "out"]),
  quantity: z.number().positive(),
  note: z.string().optional(),
});

router.post("/transactions", async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return void res.status(400).json({ error: parsed.error.message });
  const data = parsed.data;

  try {
    const [material] = await db.select().from(materialsTable).where(eq(materialsTable.id, data.materialId));
    if (!material) return void res.status(404).json({ error: "Material not found" });

    const currentStock = parseFloat(material.currentStock ?? "0");
    const newStock =
      data.type === "in"
        ? currentStock + data.quantity
        : currentStock - data.quantity;

    if (newStock < 0) {
      return void res.status(400).json({ error: "Insufficient stock" });
    }

    const [transaction] = await db.transaction(async (tx) => {
      const [newTx] = await tx
        .insert(transactionsTable)
        .values({
          materialId: data.materialId,
          type: data.type,
          quantity: String(data.quantity),
          note: data.note,
        })
        .returning();

      await tx
        .update(materialsTable)
        .set({
          currentStock: String(newStock),
          updatedAt: new Date(),
        })
        .where(eq(materialsTable.id, data.materialId));

      return [newTx];
    });

    res.status(201).json(formatTransaction({
      ...transaction,
      materialName: material.name,
    }));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create transaction" });
  }
});

function formatTransaction(t: {
  id: number;
  materialId: number;
  materialName: string | null;
  type: string;
  quantity: string;
  note: string | null;
  createdAt: Date;
}) {
  return {
    id: t.id,
    materialId: t.materialId,
    materialName: t.materialName ?? "Unknown",
    type: t.type,
    quantity: parseFloat(t.quantity),
    note: t.note ?? undefined,
    createdAt: t.createdAt.toISOString(),
  };
}

export default router;
