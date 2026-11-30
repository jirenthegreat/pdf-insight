import { useState } from "react";
import type { AnalysisResult } from "../types/analysis";

interface AnalysisResultsProps {
  result: AnalysisResult;
  onReset: () => void;
}

type Tab = "summary" | "json";

export function AnalysisResults({ result, onReset }: AnalysisResultsProps) {
  const [activeTab, setActiveTab] = useState<Tab>("summary");

  const jsonString = JSON.stringify(result, null, 2);

  const handleExport = () => {
    const blob = new Blob([jsonString], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${result.document.fileName.replace(".pdf", "")}_analysis.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const docTypeLabels: Record<string, string> = {
    faktura: "Faktura",
    umowa: "Umowa",
    oferta: "Oferta",
    raport: "Raport",
    inne: "Inne",
  };

  return (
    <div className="results">
      <div className="results-header">
        <h2>Wyniki analizy</h2>
        <div className="results-actions">
          <button
            className="btn btn-export"
            onClick={handleExport}
            type="button"
          >
            Pobierz JSON
          </button>
          <button className="btn btn-secondary" onClick={onReset} type="button">
            Nowa analiza
          </button>
        </div>
      </div>

      <div className="tabs" role="tablist">
        <button
          role="tab"
          aria-selected={activeTab === "summary"}
          className={`tab ${activeTab === "summary" ? "active" : ""}`}
          onClick={() => setActiveTab("summary")}
          type="button"
        >
          Podsumowanie
        </button>
        <button
          role="tab"
          aria-selected={activeTab === "json"}
          className={`tab ${activeTab === "json" ? "active" : ""}`}
          onClick={() => setActiveTab("json")}
          type="button"
        >
          JSON
        </button>
      </div>

      {activeTab === "summary" && (
        <div className="tab-content" role="tabpanel">
          <section className="result-section">
            <h3>Dokument</h3>
            <div className="meta-grid">
              <div className="meta-item">
                <span className="meta-label">Tytuł</span>
                <span className="meta-value">{result.document.title}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">Typ</span>
                <span className="meta-value badge">
                  {docTypeLabels[result.document.type] || result.document.type}
                </span>
              </div>
              <div className="meta-item">
                <span className="meta-label">Strony</span>
                <span className="meta-value">{result.document.pages}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">Język</span>
                <span className="meta-value">{result.document.language}</span>
              </div>
              {result.document.date && (
                <div className="meta-item">
                  <span className="meta-label">Data</span>
                  <span className="meta-value">{result.document.date}</span>
                </div>
              )}
            </div>
          </section>

          <section className="result-section">
            <h3>Podsumowanie</h3>
            <p className="summary-text">{result.summary}</p>
          </section>

          <section className="result-section">
            <h3>Kluczowe punkty</h3>
            <ul className="key-points">
              {result.keyPoints.map((point, i) => (
                <li key={i}>{point}</li>
              ))}
            </ul>
          </section>

          {(result.entities.organizations.length > 0 ||
            result.entities.people.length > 0) && (
            <section className="result-section">
              <h3>Podmioty</h3>
              {result.entities.organizations.length > 0 && (
                <div className="entity-group">
                  <h4>Organizacje</h4>
                  <div className="tags">
                    {result.entities.organizations.map((org, i) => (
                      <span key={i} className="tag">
                        {org}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {result.entities.people.length > 0 && (
                <div className="entity-group">
                  <h4>Osoby</h4>
                  <div className="tags">
                    {result.entities.people.map((person, i) => (
                      <span key={i} className="tag">
                        {person}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {result.amounts.length > 0 && (
            <section className="result-section">
              <h3>Kwoty</h3>
              <div className="amounts-list">
                {result.amounts.map((amount, i) => (
                  <div key={i} className="amount-item">
                    <span className="amount-value">
                      {amount.value.toLocaleString("pl-PL")} {amount.currency}
                    </span>
                    <span className="amount-context">{amount.context}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {result.dates.length > 0 && (
            <section className="result-section">
              <h3>Daty</h3>
              <div className="dates-list">
                {result.dates.map((dateEntry, i) => (
                  <div key={i} className="date-item">
                    <span className="date-value">{dateEntry.date}</span>
                    <span className="date-context">{dateEntry.context}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {result.keywords.length > 0 && (
            <section className="result-section">
              <h3>Słowa kluczowe</h3>
              <div className="tags">
                {result.keywords.map((kw, i) => (
                  <span key={i} className="tag tag-keyword">
                    {kw}
                  </span>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {activeTab === "json" && (
        <div className="tab-content" role="tabpanel">
          <pre className="json-preview">
            <code>{jsonString}</code>
          </pre>
        </div>
      )}
    </div>
  );
}
