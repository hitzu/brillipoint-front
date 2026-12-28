import type { ThemeTokens } from "../features/party/types/themeContract";

export interface EventThemes {
  id: number,
  key: string,
  name: string,
  /** Missing tokens inherit the system default. */
  tokens?: Partial<ThemeTokens> | null,
}
