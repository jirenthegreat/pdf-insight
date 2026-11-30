import { useCallback, useState } from "react";
import type { AnalysisResult } from "../types/analysis";
import {
  clearHistory,
  getHistory,
  type HistoryEntry,
  removeFromHistory,
} from "../lib/history";

interface AnalysisHistoryProps {
  onSelect: (result: AnalysisResult) => void;
}

export function AnalysisHistory({ onSelect }: AnalysisHistoryProps) {
  const [entries, setEntries] = useState<HistoryEntry[]>(() => getHistory());
  const [expanded, setExpanded] = useState(false);

  const handleRemove = useCallback(
    (e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      removeFromHistory(id);
      setEntries(getHistory());
    },
    [],
  );

  const handleClear = useCallback(() => {
    clearHistory();
    setEntries([]);
  }, []);

  if (entries.length === 0) return null;

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString("pl-PL", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const truncateType = (type: string) => {
    const labels: Record<string, string> = {
      faktura: "Faktura",
      umowa: "Umowa",
      oferta: "Oferta",
      raport: "Raport",
      inne: "Inne",
    };
    return labels[type] || type;
  };

  return (
    <section className="history-panel">
      <button
        type="button"
        className="history-toggle"
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
        <span>Historia analiz ({entries.length})</span>
        <svg
          className={`history-chevron ${expanded ? "expanded" : ""}`}
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {expanded && (
        <div className="history-list">
          {entries.map((entry) => (
            <button
              type="button"
              key={entry.id}
              className="history-item"
              onClick={() => onSelect(entry.result)}
            >
              <div className="history-item-info">
                <span className="history-item-name">{entry.fileName}</span>
                <span className="history-item-meta">
                  {truncateType(entry.result.document.type)} &middot;{" "}
                  {entry.result.document.pages}{" "}
                  {entry.result.document.pages === 1 ? "strona" : "stron"} &middot;{" "}
                  {formatDate(entry.analyzedAt)}
                </span>
              </div>
              <button
                type="button"
                className="history-item-remove"
                onClick={(e) => handleRemove(e, entry.id)}
                aria-label={`Usuń ${entry.fileName} z historii`}
                title="Usuń z historii"
              >
                &times;
              </button>
            </button>
          ))}

          <button
            type="button"
            className="history-clear"
            onClick={handleClear}
          >
            Wyczyść historię
          </button>
        </div>
      )}
    </section>
  );
}
