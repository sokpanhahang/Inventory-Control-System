import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { materialsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

// Increase body size limit for base64 images is handled at app level

router.get("/materials", async (_req, res) => {
  try {
    const materials = await db.select().from(materialsTable).orderBy(materialsTable.name);
    res.json(materials.map(formatMaterial));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch materials" });
  }
});

router.get("/materials/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return void res.status(400).json({ error: "Invalid id" });
  try {
    const [material] = await db.select().from(materialsTable).where(eq(materialsTable.id, id));
    if (!material) return void res.status(404).json({ error: "Not found" });
    res.json(formatMaterial(material));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch material" });
  }
});

const createSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  unit: z.string().min(1),
  currentStock: z.number().min(0),
  minStock: z.number().min(0),
  category: z.string().optional(),
  imageBase64: z.string().optional(),
});

router.post("/materials", async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return void res.status(400).json({ error: parsed.error.message });
  const data = parsed.data;
  try {
    const [material] = await db.insert(materialsTable).values({
      name: data.name,
      description: data.description,
      unit: data.unit,
      currentStock: String(data.currentStock),
      minStock: String(data.minStock),
      category: data.category,
      imageBase64: data.imageBase64,
    }).returning();
    res.status(201).json(formatMaterial(material));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create material" });
  }
});

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  unit: z.string().min(1).optional(),
  currentStock: z.number().min(0).optional(),
  minStock: z.number().min(0).optional(),
  category: z.string().optional(),
  imageBase64: z.string().nullable().optional(),
});

router.put("/materials/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return void res.status(400).json({ error: "Invalid id" });
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return void res.status(400).json({ error: parsed.error.message });
  const data = parsed.data;
  try {
    const updateData: Partial<typeof materialsTable.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (data.name !== undefined) updateData.name = data.name;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.unit !== undefined) updateData.unit = data.unit;
    if (data.currentStock !== undefined) updateData.currentStock = String(data.currentStock);
    if (data.minStock !== undefined) updateData.minStock = String(data.minStock);
    if (data.category !== undefined) updateData.category = data.category;
    if ("imageBase64" in data) updateData.imageBase64 = data.imageBase64 ?? null;

    const [material] = await db.update(materialsTable).set(updateData).where(eq(materialsTable.id, id)).returning();
    if (!material) return void res.status(404).json({ error: "Not found" });
    res.json(formatMaterial(material));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update material" });
  }
});

router.delete("/materials/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return void res.status(400).json({ error: "Invalid id" });
  try {
    await db.delete(materialsTable).where(eq(materialsTable.id, id));
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete material" });
  }
});

function formatMaterial(m: typeof materialsTable.$inferSelect) {
  return {
    id: m.id,
    name: m.name,
    description: m.description ?? undefined,
    unit: m.unit,
    currentStock: parseFloat(m.currentStock ?? "0"),
    minStock: parseFloat(m.minStock ?? "0"),
    category: m.category ?? undefined,
    imageBase64: m.imageBase64 ?? undefined,
    createdAt: m.createdAt.toISOString(),
    updatedAt: m.updatedAt.toISOString(),
  };
}

export default router;
