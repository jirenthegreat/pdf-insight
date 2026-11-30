import { z } from "zod";

export const AmountSchema = z
  .object({
    value: z.number(),
    currency: z.string(),
    context: z.string(),
  })
  .passthrough();

export const DateEntrySchema = z
  .object({
    date: z.string(),
    context: z.string(),
  })
  .passthrough();

export const EntitiesSchema = z
  .object({
    organizations: z.array(z.string()),
    people: z.array(z.string()),
  })
  .passthrough();

export const DocumentMetaSchema = z
  .object({
    fileName: z.string(),
    pages: z.number().int().positive(),
    language: z.string(),
    type: z.enum(["faktura", "umowa", "oferta", "raport", "inne"]),
    title: z.string(),
    date: z.string().nullable(),
  })
  .passthrough();

export const AnalysisResultSchema = z
  .object({
    document: DocumentMetaSchema,
    summary: z.string(),
    keyPoints: z.array(z.string()).min(3).max(7),
    entities: EntitiesSchema,
    amounts: z.array(AmountSchema),
    dates: z.array(DateEntrySchema),
    keywords: z.array(z.string()),
  })
  .passthrough();

export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;
export type Amount = z.infer<typeof AmountSchema>;
export type DateEntry = z.infer<typeof DateEntrySchema>;
