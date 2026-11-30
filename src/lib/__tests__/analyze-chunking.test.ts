import { describe, expect, it } from "vitest";

// Test the chunking logic directly
function splitIntoChunks(text: string, chunkSize = 25_000): string[] {
  if (text.length <= chunkSize) return [text];

  const chunks: string[] = [];
  let start = 0;

  while (start < text.length) {
    let end = start + chunkSize;

    if (end < text.length) {
      const paragraphBreak = text.lastIndexOf("\n\n", end);
      if (paragraphBreak > start + chunkSize * 0.5) {
        end = paragraphBreak;
      } else {
        const sentenceBreak = text.lastIndexOf(". ", end);
        if (sentenceBreak > start + chunkSize * 0.5) {
          end = sentenceBreak + 1;
        }
      }
    } else {
      end = text.length;
    }

    chunks.push(text.slice(start, end).trim());
    start = end;
  }

  return chunks.filter((c) => c.length > 0);
}

describe("splitIntoChunks", () => {
  it("should return single chunk for short text", () => {
    const text = "Short text";
    expect(splitIntoChunks(text)).toEqual(["Short text"]);
  });

  it("should split long text into multiple chunks", () => {
    const text = "a".repeat(60_000);
    const chunks = splitIntoChunks(text);
    expect(chunks.length).toBeGreaterThan(1);
    // All text should be preserved
    expect(chunks.join("").length).toBe(60_000);
  });

  it("should prefer paragraph boundaries", () => {
    const paragraph1 = "a".repeat(20_000);
    const paragraph2 = "b".repeat(20_000);
    const text = `${paragraph1}\n\n${paragraph2}`;
    const chunks = splitIntoChunks(text);
    expect(chunks.length).toBe(2);
    expect(chunks[0]).toBe(paragraph1);
  });

  it("should handle text just under chunk size", () => {
    const text = "a".repeat(24_999);
    const chunks = splitIntoChunks(text);
    expect(chunks).toHaveLength(1);
  });

  it("should handle text exactly at chunk size", () => {
    const text = "a".repeat(25_000);
    const chunks = splitIntoChunks(text);
    expect(chunks).toHaveLength(1);
  });
});
