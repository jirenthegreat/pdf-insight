import { AnalysisResultSchema, type AnalysisResult } from "../types/analysis";

const API_URL = import.meta.env.VITE_API_URL || "/api/analyze";

const MAX_TEXT_LENGTH = 30_000;
const MAX_RETRIES = 1;

function truncateText(text: string): string {
  if (text.length <= MAX_TEXT_LENGTH) return text;
  return text.slice(0, MAX_TEXT_LENGTH) + "\n\n[...tekst skrócony...]";
}

async function callApi(
  truncatedText: string,
  fileName: string,
  pageCount: number,
): Promise<AnalysisResult> {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text: truncatedText,
      fileName,
      pageCount,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text().catch(() => "");
    throw new Error(
      `Błąd API: ${response.status} ${response.statusText}${errorBody ? ` — ${errorBody}` : ""}`,
    );
  }

  const data: unknown = await response.json();
  const parsed = AnalysisResultSchema.safeParse(data);

  if (!parsed.success) {
    throw new Error(
      `Nieprawidłowa odpowiedź AI: ${parsed.error.issues.map((i) => i.message).join(", ")}`,
    );
  }

  return parsed.data;
}

export async function analyzeDocument(
  text: string,
  fileName: string,
  pageCount: number,
): Promise<AnalysisResult> {
  const truncatedText = truncateText(text);

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      return await callApi(truncatedText, fileName, pageCount);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error("Nieznany błąd");

      if (attempt < MAX_RETRIES) {
        // Wait briefly before retry
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }
  }

  throw lastError ?? new Error("Analiza nie powiodła się po ponownej próbie.");
}
