import { afterEach, describe, expect, it } from "vitest";
import type { AnalysisResult } from "../../types/analysis";
import {
  addToHistory,
  clearHistory,
  getHistory,
  removeFromHistory,
} from "../history";

const mockResult: AnalysisResult = {
  document: {
    fileName: "test.pdf",
    pages: 2,
    language: "pl",
    type: "raport",
    title: "Test Report",
    date: "2024-01-01",
  },
  summary: "Test summary",
  keyPoints: ["Point 1", "Point 2", "Point 3"],
  entities: { organizations: ["Org1"], people: ["Person1"] },
  amounts: [{ value: 100, currency: "PLN", context: "test" }],
  dates: [{ date: "2024-01-01", context: "test" }],
  keywords: ["test", "report"],
};

afterEach(() => {
  clearHistory();
});

describe("history", () => {
  it("should return empty array when no history", () => {
    expect(getHistory()).toEqual([]);
  });

  it("should add entry to history", () => {
    const entry = addToHistory(mockResult);
    expect(entry.fileName).toBe("test.pdf");
    expect(entry.result).toEqual(mockResult);
    expect(entry.id).toBeDefined();
    expect(entry.analyzedAt).toBeDefined();

    const history = getHistory();
    expect(history).toHaveLength(1);
    expect(history[0]?.id).toBe(entry.id);
  });

  it("should prepend new entries (most recent first)", () => {
    addToHistory(mockResult);
    const second = addToHistory({
      ...mockResult,
      document: { ...mockResult.document, fileName: "second.pdf" },
    });

    const history = getHistory();
    expect(history).toHaveLength(2);
    expect(history[0]?.fileName).toBe("second.pdf");
    expect(history[0]?.id).toBe(second.id);
  });

  it("should remove entry by id", () => {
    const entry = addToHistory(mockResult);
    expect(getHistory()).toHaveLength(1);

    removeFromHistory(entry.id);
    expect(getHistory()).toHaveLength(0);
  });

  it("should clear all history", () => {
    addToHistory(mockResult);
    addToHistory(mockResult);
    expect(getHistory()).toHaveLength(2);

    clearHistory();
    expect(getHistory()).toHaveLength(0);
  });

  it("should limit to 20 entries", () => {
    for (let i = 0; i < 25; i++) {
      addToHistory({
        ...mockResult,
        document: { ...mockResult.document, fileName: `file-${i}.pdf` },
      });
    }

    const history = getHistory();
    expect(history.length).toBeLessThanOrEqual(20);
    // Most recent should be first
    expect(history[0]?.fileName).toBe("file-24.pdf");
  });
});
