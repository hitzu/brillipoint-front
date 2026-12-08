// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getEventGalleryV2 } from "../api/services/partyPublicService";
import { useFiestaSessionGallery } from "../features/party/hooks/useFiestaSessionGallery";

vi.mock("../api/services/partyPublicService", () => ({
  getEventGalleryV2: vi.fn(),
}));

const page = (sessions: Array<{ sessionToken: string }>, nextCursor: string | null, hasMore: boolean) => ({
  event: { honoreesNames: "Celebration", date: "2026-12-07" },
  sessions,
  nextCursor,
  hasMore,
});

describe("useFiestaSessionGallery", () => {
  afterEach(() => vi.clearAllMocks());

  it("requests the next 16 sessions, appends only unseen sessions, and advances the cursor", async () => {
    vi.mocked(getEventGalleryV2).mockResolvedValueOnce(
      page([{ sessionToken: "session-2" }, { sessionToken: "session-3" }], "cursor-2", true) as never,
    );
    const onPage = vi.fn();
    const { result } = renderHook(() =>
      useFiestaSessionGallery("event-a", {
        pageToken: "event-a",
        hasMore: true,
        nextCursor: "cursor-1",
        existingSessionTokens: ["session-2"],
        onPage,
      }),
    );

    await act(async () => result.current.loadMore());

    expect(getEventGalleryV2).toHaveBeenCalledWith("event-a", {
      limit: 16,
      cursor: "cursor-1",
    });
    expect(onPage).toHaveBeenCalledWith(
      expect.objectContaining({
        sessions: [{ sessionToken: "session-3" }],
        nextCursor: "cursor-2",
        hasMore: true,
      }),
    );
    expect(result.current.hasMore).toBe(true);
  });

  it("does not overlap page requests and exposes a retry after failure", async () => {
    let resolvePage!: (value: never) => void;
    vi.mocked(getEventGalleryV2)
      .mockRejectedValueOnce(new Error("offline"))
      .mockImplementationOnce(() => new Promise((resolve) => (resolvePage = resolve)) as never);
    const onPage = vi.fn();
    const { result } = renderHook(() =>
      useFiestaSessionGallery("event-a", {
        pageToken: "event-a",
        hasMore: true,
        nextCursor: "cursor-1",
        existingSessionTokens: [],
        onPage,
      }),
    );

    await act(async () => result.current.loadMore());
    expect(result.current.error).toBe(true);
    expect(getEventGalleryV2).toHaveBeenCalledTimes(1);

    let first!: Promise<void>;
    let duplicate!: Promise<void>;
    act(() => {
      first = result.current.loadMore();
      duplicate = result.current.loadMore();
    });
    expect(getEventGalleryV2).toHaveBeenCalledTimes(2);
    await act(async () => {
      resolvePage(page([{ sessionToken: "session-4" }], null, false) as never);
      await Promise.all([first, duplicate]);
    });
    expect(onPage).toHaveBeenCalledTimes(1);
    expect(result.current.hasMore).toBe(false);
    expect(result.current.error).toBe(false);
  });

  it("ignores a page that resolves after the event token changes", async () => {
    let resolvePage!: (value: never) => void;
    vi.mocked(getEventGalleryV2).mockImplementation(
      () => new Promise((resolve) => (resolvePage = resolve)) as never,
    );
    const onPage = vi.fn();
    const { result, rerender } = renderHook(
      ({ token }) =>
        useFiestaSessionGallery(token, {
          pageToken: "event-a",
          hasMore: true,
          nextCursor: "cursor-1",
          existingSessionTokens: [],
          onPage,
        }),
      { initialProps: { token: "event-a" } },
    );

    act(() => void result.current.loadMore());
    rerender({ token: "event-b" });
    await act(async () => {
      resolvePage(page([{ sessionToken: "old-session" }], null, false) as never);
      await waitFor(() => expect(onPage).not.toHaveBeenCalled());
    });
    expect(result.current.error).toBe(false);
    expect(result.current.hasMore).toBe(false);
  });

  it("does not send the previous event cursor while the new event's first page is pending", async () => {
    vi.mocked(getEventGalleryV2).mockResolvedValueOnce(
      page([{ sessionToken: "b-session" }], null, false) as never,
    );
    const onPage = vi.fn();
    const { result, rerender } = renderHook(
      ({ token, pageToken, cursor }) =>
        useFiestaSessionGallery(token, {
          pageToken,
          hasMore: true,
          nextCursor: cursor,
          existingSessionTokens: [],
          onPage,
        }),
      { initialProps: { token: "event-a", pageToken: "event-a", cursor: "cursor-a" } },
    );
    const staleEventCallback = result.current.loadMore;

    rerender({ token: "event-b", pageToken: "event-a", cursor: "cursor-a" });
    await act(async () => result.current.loadMore());
    await act(async () => staleEventCallback());
    expect(getEventGalleryV2).not.toHaveBeenCalled();

    rerender({ token: "event-b", pageToken: "event-b", cursor: "cursor-b" });
    await act(async () => result.current.loadMore());
    expect(getEventGalleryV2).toHaveBeenCalledWith("event-b", {
      limit: 16,
      cursor: "cursor-b",
    });
    expect(result.current.error).toBe(false);
    expect(onPage).toHaveBeenCalledTimes(1);
  });
});
