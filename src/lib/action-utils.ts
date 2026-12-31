import { AuthError } from "./auth";

export interface ActionResult<T = never> {
  success: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  data?: T;
}

export function handleActionError<T = never>(
  error: unknown,
  scope: string,
  context: string
): ActionResult<T> {
  if (error instanceof AuthError) {
    return { success: false, error: error.message };
  }
  console.error(`[${scope}] ${context}:`, error);
  return {
    success: false,
    error: "Terjadi gangguan pada server. Silakan coba lagi.",
  };
}
