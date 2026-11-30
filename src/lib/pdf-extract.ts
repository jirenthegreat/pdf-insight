import * as pdfjsLib from "pdfjs-dist";

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

export interface ExtractionResult {
  text: string;
  pageCount: number;
  usedOcr: boolean;
}

async function extractTextFromPages(
  pdf: pdfjsLib.PDFDocumentProxy,
): Promise<string> {
  const textParts: string[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items
      .filter((item) => "str" in item)
      .map((item) => (item as { str: string }).str)
      .join(" ");
    textParts.push(pageText);
  }

  return textParts.join("\n\n");
}

async function ocrFromPdf(file: File): Promise<string> {
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("pol+eng");

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const textParts: string[] = [];

  // Render each page to canvas and OCR it
  const maxPages = Math.min(pdf.numPages, 20); // Limit OCR to 20 pages

  for (let i = 1; i <= maxPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 2.0 }); // Higher scale = better OCR

    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;

    const ctx = canvas.getContext("2d");
    if (!ctx) continue;

    await page.render({
      canvasContext: ctx,
      viewport,
      canvas,
    } as unknown as Parameters<typeof page.render>[0]).promise;

    const dataUrl = canvas.toDataURL("image/png");
    const {
      data: { text },
    } = await worker.recognize(dataUrl);
    textParts.push(text);
  }

  await worker.terminate();
  return textParts.join("\n\n");
}

function isTextMeaningful(text: string): boolean {
  // Check if extracted text has meaningful content
  const cleaned = text.replace(/\s+/g, " ").trim();
  // Less than 50 non-whitespace chars likely means no real text layer
  return cleaned.length >= 50;
}

export async function extractTextFromPdf(
  file: File,
  onOcrProgress?: (page: number, total: number) => void,
): Promise<ExtractionResult> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pageCount = pdf.numPages;

  // First try normal text extraction
  const text = await extractTextFromPages(pdf);

  if (isTextMeaningful(text)) {
    return { text, pageCount, usedOcr: false };
  }

  // Text layer is empty/minimal — fall back to OCR
  try {
    onOcrProgress?.(0, Math.min(pageCount, 20));
    const ocrText = await ocrFromPdf(file);

    if (!ocrText.trim()) {
      return {
        text: "",
        pageCount,
        usedOcr: true,
      };
    }

    return { text: ocrText, pageCount, usedOcr: true };
  } catch {
    // OCR failed — return whatever we have
    return { text, pageCount, usedOcr: false };
  }
}
