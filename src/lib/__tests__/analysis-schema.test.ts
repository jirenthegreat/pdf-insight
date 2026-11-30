import { describe, expect, it } from "vitest";
import { AnalysisResultSchema } from "../../types/analysis";

const validResult = {
  document: {
    fileName: "umowa.pdf",
    pages: 4,
    language: "pl",
    type: "umowa" as const,
    title: "Umowa serwisowa",
    date: "2026-09-01",
  },
  summary:
    "Umowa określa zasady świadczenia usług serwisowych. Obejmuje okres 12 miesięcy. Wynagrodzenie wynosi 12 500 PLN miesięcznie.",
  keyPoints: [
    "Okres umowy: 12 miesięcy",
    "Wynagrodzenie: 12 500 PLN/mies.",
    "SLA: 99.9% dostępności",
  ],
  entities: {
    organizations: ["Przykład sp. z o.o.", "Tech Solutions S.A."],
    people: ["Jan Kowalski"],
  },
  amounts: [
    { value: 12500.0, currency: "PLN", context: "wynagrodzenie miesięczne" },
  ],
  dates: [{ date: "2026-10-01", context: "termin płatności" }],
  keywords: ["serwis", "SLA", "umowa", "usługi"],
};

describe("AnalysisResultSchema", () => {
  it("accepts a valid analysis result", () => {
    const parsed = AnalysisResultSchema.safeParse(validResult);
    expect(parsed.success).toBe(true);
  });

  it("accepts null date in document", () => {
    const withNullDate = {
      ...validResult,
      document: { ...validResult.document, date: null },
    };
    const parsed = AnalysisResultSchema.safeParse(withNullDate);
    expect(parsed.success).toBe(true);
  });

  it("rejects invalid document type", () => {
    const badType = {
      ...validResult,
      document: { ...validResult.document, type: "email" },
    };
    const parsed = AnalysisResultSchema.safeParse(badType);
    expect(parsed.success).toBe(false);
  });

  it("rejects fewer than 3 key points", () => {
    const tooFew = {
      ...validResult,
      keyPoints: ["Punkt 1", "Punkt 2"],
    };
    const parsed = AnalysisResultSchema.safeParse(tooFew);
    expect(parsed.success).toBe(false);
  });

  it("rejects more than 7 key points", () => {
    const tooMany = {
      ...validResult,
      keyPoints: Array.from({ length: 8 }, (_, i) => `Punkt ${i + 1}`),
    };
    const parsed = AnalysisResultSchema.safeParse(tooMany);
    expect(parsed.success).toBe(false);
  });

  it("rejects negative page count", () => {
    const badPages = {
      ...validResult,
      document: { ...validResult.document, pages: -1 },
    };
    const parsed = AnalysisResultSchema.safeParse(badPages);
    expect(parsed.success).toBe(false);
  });

  it("rejects missing required fields", () => {
    const noSummary = { ...validResult, summary: undefined };
    const parsed = AnalysisResultSchema.safeParse(noSummary);
    expect(parsed.success).toBe(false);
  });

  it("accepts empty arrays for amounts and dates", () => {
    const empty = { ...validResult, amounts: [], dates: [] };
    const parsed = AnalysisResultSchema.safeParse(empty);
    expect(parsed.success).toBe(true);
  });

  it("validates amount structure", () => {
    const badAmount = {
      ...validResult,
      amounts: [{ value: "abc", currency: "PLN", context: "test" }],
    };
    const parsed = AnalysisResultSchema.safeParse(badAmount);
    expect(parsed.success).toBe(false);
  });

  it("accepts all valid document types", () => {
    const types = ["faktura", "umowa", "oferta", "raport", "inne"] as const;
    for (const type of types) {
      const result = {
        ...validResult,
        document: { ...validResult.document, type },
      };
      const parsed = AnalysisResultSchema.safeParse(result);
      expect(parsed.success).toBe(true);
    }
  });
});
