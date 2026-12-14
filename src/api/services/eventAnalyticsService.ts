import { AnalyticsAction } from "../../interfaces";
import { hasBrillipointSession } from "../../lib/brillipointSession";
import {
  axiosInstanceWithToken,
  axiosInstanceWithoutToken,
} from "../config/axiosConfig";

type TrackEventOptions = {
  sessionId?: string | null;
  source?: string | null;
  surface?: string | null;
  metadata?: Record<string, unknown>;
};

const readStringField = (
  metadata: Record<string, unknown> | undefined,
  key: string,
): string | null =>
  typeof metadata?.[key] === "string" ? (metadata[key] as string) : null;

export const trackEvent = async (
  action: AnalyticsAction,
  eventToken: string,
  options: TrackEventOptions = {},
): Promise<void> => {
  // Devices with a Brillipoint session never record analytics.
  if (hasBrillipointSession()) return;

  const source = options.source ?? readStringField(options.metadata, "source");
  const surface =
    options.surface ?? readStringField(options.metadata, "surface");

  // surface and source are first-class fields, never nested in metadata
  const metadata = { ...(options.metadata ?? {}) };
  delete metadata.surface;
  delete metadata.source;
  const hasMetadata = Object.keys(metadata).length > 0;

  try {
    await axiosInstanceWithoutToken.post("/event-analytics/track", {
      action,
      eventToken,
      sessionId: options.sessionId ?? null,
      ...(source ? { source } : {}),
      ...(surface ? { surface } : {}),
      ...(hasMetadata ? { metadata } : {}),
    });
  } catch {
    // fire-and-forget — never block the UI
  }
};

export type EventBehaviorCaptureRow = {
  action: string;
  source: string | null;
  surface: string | null;
  count: number;
  firstAt: string;
  lastAt: string;
};

export type EventBehaviorResponse = {
  eventToken: string;
  includesStaffVisits: boolean;
  capture: { rows: EventBehaviorCaptureRow[]; missingActions: string[] };
  sessionsOpened: {
    completed: number;
    opened: number;
    openedWithoutCompleted: number;
    rate: number | null;
  };
  sessionActions: {
    openedSessions: number;
    actions: {
      action: string;
      total: number;
      sessions: number;
      rate: number | null;
    }[];
  };
  reservationVisits: {
    eventDate: string | null;
    days: { day: string; visits: number }[];
  };
};

export const getEventBehavior = async (
  eventToken: string,
): Promise<EventBehaviorResponse> => {
  const response = await axiosInstanceWithToken.get<EventBehaviorResponse>(
    `/event-analytics/${encodeURIComponent(eventToken)}/behavior`,
  );
  return response.data;
};

export type EventAnalyticsRawRow = {
  id: number;
  action: string;
  source: string | null;
  surface: string | null;
  sessionId: string | null;
  createdAt: string;
};

export const getEventAnalyticsRows = async (
  eventToken: string,
  limit = 50,
): Promise<EventAnalyticsRawRow[]> => {
  const response = await axiosInstanceWithToken.get<{
    data: EventAnalyticsRawRow[];
  }>(`/event-analytics/${encodeURIComponent(eventToken)}/actions`, {
    params: { page: 1, limit },
  });
  return response.data.data;
};
