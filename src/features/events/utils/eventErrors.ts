import { suggestKey, slugifyKey } from "./eventKey";

const API_ERROR_CODES = { keyTaken: 32, contractHasEvent: 34 } as const;

export type EventApiProblem = keyof typeof API_ERROR_CODES | "unknown";

export const getEventApiProblem = (error: unknown): EventApiProblem => {
  const code = (error as { response?: { data?: { code?: number } } } | null)
    ?.response?.data?.code;
  if (code === API_ERROR_CODES.keyTaken) return "keyTaken";
  if (code === API_ERROR_CODES.contractHasEvent) return "contractHasEvent";
  return "unknown";
};

export const keyTakenMessage = (
  events: { id: number; key: string }[],
  key: string,
  ownId?: number,
) =>
  `La clave «${key.trim()}» ya la usa otro evento. Prueba con «${suggestKey(
    events,
    slugifyKey(key) || "evento",
    ownId,
  )}».`;
