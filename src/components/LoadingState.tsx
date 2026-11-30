interface LoadingStateProps {
  fileName: string;
  progress?: string;
}

export function LoadingState({ fileName, progress }: LoadingStateProps) {
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <div className="spinner" aria-hidden="true" />
      <p className="loading-text">
        {progress || "Analizuję dokument..."}
      </p>
      <p className="loading-file">{fileName}</p>
      <p className="loading-hint">To może potrwać kilka sekund</p>
    </div>
  );
}
