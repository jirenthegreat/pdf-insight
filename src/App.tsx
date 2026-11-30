import { useCallback, useRef, useState } from "react";
import "./App.css";
import { AnalysisHistory } from "./components/AnalysisHistory";
import { AnalysisResults } from "./components/AnalysisResults";
import { ErrorState } from "./components/ErrorState";
import { FileUpload } from "./components/FileUpload";
import { LoadingState } from "./components/LoadingState";
import { analyzeDocument } from "./lib/analyze";
import { addToHistory } from "./lib/history";
import { extractTextFromPdf } from "./lib/pdf-extract";
import type { AnalysisResult } from "./types/analysis";

type AppState =
  | { status: "idle" }
  | { status: "loading"; fileName: string; progress?: string }
  | { status: "error"; message: string }
  | { status: "success"; result: AnalysisResult };

export default function App() {
  const [state, setState] = useState<AppState>({ status: "idle" });
  const lastFileRef = useRef<File | null>(null);

  const processFile = useCallback(async (file: File) => {
    lastFileRef.current = file;
    setState({ status: "loading", fileName: file.name });

    try {
      const { text, pageCount, usedOcr } = await extractTextFromPdf(
        file,
        (_page, _total) => {
          setState((prev) =>
            prev.status === "loading"
              ? { ...prev, progress: "Rozpoznawanie tekstu (OCR)..." }
              : prev,
          );
        },
      );

      if (!text.trim()) {
        throw new Error(
          "Nie udało się wyodrębnić tekstu z PDF. Plik może zawierać zeskanowane obrazy bez warstwy tekstowej.",
        );
      }

      if (usedOcr) {
        setState((prev) =>
          prev.status === "loading"
            ? { ...prev, progress: "Tekst rozpoznany przez OCR. Analizuję..." }
            : prev,
        );
      }

      const result = await analyzeDocument(
        text,
        file.name,
        pageCount,
        (current, total) => {
          setState((prev) =>
            prev.status === "loading"
              ? {
                  ...prev,
                  progress: `Analizuję fragment ${current} z ${total}...`,
                }
              : prev,
          );
        },
      );

      // Save to history
      addToHistory(result);

      setState({ status: "success", result });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Nieznany błąd. Spróbuj ponownie.";
      setState({ status: "error", message });
    }
  }, []);

  const handleRetry = useCallback(() => {
    const file = lastFileRef.current;
    if (file) {
      void processFile(file);
    } else {
      setState({ status: "idle" });
    }
  }, [processFile]);

  const handleReset = useCallback(() => {
    lastFileRef.current = null;
    setState({ status: "idle" });
  }, []);

  const handleHistorySelect = useCallback((result: AnalysisResult) => {
    setState({ status: "success", result });
  }, []);

  return (
    <div className="app">
      <header className="app-header">
        <h1>
          <svg
            width="32"
            height="32"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
            <polyline points="10 9 9 9 8 9" />
          </svg>
          PDF Insight
        </h1>
        <p className="app-subtitle">
          Inteligentna analiza dokumentów PDF z&nbsp;wykorzystaniem AI
        </p>
      </header>

      <main className="app-main">
        {state.status === "idle" && (
          <>
            <FileUpload onFileSelect={processFile} disabled={false} />
            <AnalysisHistory onSelect={handleHistorySelect} />
          </>
        )}
        {state.status === "loading" && (
          <LoadingState
            fileName={state.fileName}
            progress={state.progress}
          />
        )}
        {state.status === "error" && (
          <ErrorState message={state.message} onRetry={handleRetry} />
        )}
        {state.status === "success" && (
          <AnalysisResults result={state.result} onReset={handleReset} />
        )}
      </main>

      <footer className="app-footer">
        <p>PDF Insight — Zadanie rekrutacyjne Vibe Coder | Greywolf Group</p>
      </footer>
    </div>
  );
}
