import { AnalysisResultSchema, type AnalysisResult } from "../types/analysis";

const API_URL = import.meta.env.VITE_API_URL || "/api/analyze";

const CHUNK_SIZE = 25_000;
const MAX_RETRIES = 1;

function splitIntoChunks(text: string): string[] {
  if (text.length <= CHUNK_SIZE) return [text];

  const chunks: string[] = [];
  let start = 0;

  while (start < text.length) {
    let end = start + CHUNK_SIZE;

    if (end < text.length) {
      // Try to split at paragraph boundary
      const paragraphBreak = text.lastIndexOf("\n\n", end);
      if (paragraphBreak > start + CHUNK_SIZE * 0.5) {
        end = paragraphBreak;
      } else {
        // Fall back to sentence boundary
        const sentenceBreak = text.lastIndexOf(". ", end);
        if (sentenceBreak > start + CHUNK_SIZE * 0.5) {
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

function mergeResults(
  results: AnalysisResult[],
  fileName: string,
  pageCount: number,
): AnalysisResult {
  if (results.length === 1) return results[0]!;

  const first = results[0]!;

  // Merge keyPoints — unique, max 7
  const allKeyPoints = results.flatMap((r) => r.keyPoints);
  const uniqueKeyPoints = [...new Set(allKeyPoints)].slice(0, 7);

  // Merge entities — unique
  const allOrgs = [
    ...new Set(results.flatMap((r) => r.entities.organizations)),
  ];
  const allPeople = [...new Set(results.flatMap((r) => r.entities.people))];

  // Merge amounts — deduplicate by value+currency+context
  const amountKeys = new Set<string>();
  const allAmounts = results
    .flatMap((r) => r.amounts)
    .filter((a) => {
      const key = `${a.value}-${a.currency}-${a.context}`;
      if (amountKeys.has(key)) return false;
      amountKeys.add(key);
      return true;
    });

  // Merge dates — deduplicate by date+context
  const dateKeys = new Set<string>();
  const allDates = results
    .flatMap((r) => r.dates)
    .filter((d) => {
      const key = `${d.date}-${d.context}`;
      if (dateKeys.has(key)) return false;
      dateKeys.add(key);
      return true;
    });

  // Merge keywords — unique
  const allKeywords = [...new Set(results.flatMap((r) => r.keywords))];

  // Use first chunk's summary as base, combine if multiple
  const summaries = results.map((r) => r.summary);
  const combinedSummary =
    summaries.length <= 1
      ? summaries[0] || ""
      : summaries.slice(0, 2).join(" ");

  return {
    document: {
      ...first.document,
      fileName,
      pages: pageCount,
    },
    summary: combinedSummary,
    keyPoints:
      uniqueKeyPoints.length >= 3 ? uniqueKeyPoints : allKeyPoints.slice(0, 3),
    entities: {
      organizations: allOrgs,
      people: allPeople,
    },
    amounts: allAmounts,
    dates: allDates,
    keywords: allKeywords,
  };
}

async function callApi(
  text: string,
  fileName: string,
  pageCount: number,
  chunkInfo?: { current: number; total: number },
): Promise<AnalysisResult> {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text,
      fileName,
      pageCount,
      ...(chunkInfo && { chunkInfo }),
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

async function callWithRetry(
  text: string,
  fileName: string,
  pageCount: number,
  chunkInfo?: { current: number; total: number },
): Promise<AnalysisResult> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      return await callApi(text, fileName, pageCount, chunkInfo);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error("Nieznany błąd");
      if (attempt < MAX_RETRIES) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }
  }

  throw lastError ?? new Error("Analiza nie powiodła się po ponownej próbie.");
}

export async function analyzeDocument(
  text: string,
  fileName: string,
  pageCount: number,
  onProgress?: (current: number, total: number) => void,
): Promise<AnalysisResult> {
  const chunks = splitIntoChunks(text);

  if (chunks.length === 1) {
    return callWithRetry(chunks[0]!, fileName, pageCount);
  }

  // Process chunks sequentially to respect rate limits
  const results: AnalysisResult[] = [];

  for (let i = 0; i < chunks.length; i++) {
    onProgress?.(i + 1, chunks.length);
    const result = await callWithRetry(chunks[i]!, fileName, pageCount, {
      current: i + 1,
      total: chunks.length,
    });
    results.push(result);
  }

  return mergeResults(results, fileName, pageCount);
}
