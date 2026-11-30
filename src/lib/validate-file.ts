const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const ALLOWED_TYPE = "application/pdf";

export interface ValidationError {
  message: string;
}

export function validatePdfFile(file: File): ValidationError | null {
  if (file.type !== ALLOWED_TYPE) {
    return { message: "Dozwolone są tylko pliki PDF." };
  }

  if (file.size > MAX_FILE_SIZE) {
    const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
    return {
      message: `Plik jest za duży (${sizeMB} MB). Maksymalny rozmiar to 10 MB.`,
    };
  }

  return null;
}
