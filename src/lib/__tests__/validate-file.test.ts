import { describe, expect, it } from "vitest";
import { validatePdfFile } from "../validate-file";

function createMockFile(name: string, size: number, type: string): File {
  const buffer = new ArrayBuffer(size);
  return new File([buffer], name, { type });
}

describe("validatePdfFile", () => {
  it("accepts a valid PDF file", () => {
    const file = createMockFile("test.pdf", 1024, "application/pdf");
    expect(validatePdfFile(file)).toBeNull();
  });

  it("rejects non-PDF files", () => {
    const file = createMockFile("test.txt", 1024, "text/plain");
    const error = validatePdfFile(file);
    expect(error).not.toBeNull();
    expect(error?.message).toContain("PDF");
  });

  it("rejects files larger than 10 MB", () => {
    const file = createMockFile("big.pdf", 11 * 1024 * 1024, "application/pdf");
    const error = validatePdfFile(file);
    expect(error).not.toBeNull();
    expect(error?.message).toContain("10 MB");
  });

  it("accepts files exactly 10 MB", () => {
    const file = createMockFile(
      "exact.pdf",
      10 * 1024 * 1024,
      "application/pdf",
    );
    expect(validatePdfFile(file)).toBeNull();
  });

  it("rejects image files", () => {
    const file = createMockFile("image.png", 1024, "image/png");
    const error = validatePdfFile(file);
    expect(error).not.toBeNull();
  });
});
