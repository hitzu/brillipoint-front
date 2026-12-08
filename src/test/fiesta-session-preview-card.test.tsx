// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getEventGallerySessionPreview } from "../api/services/partyPublicService";
import SessionPreviewCard from "../features/party/experiences/fotobooth/SessionPreviewCard";

vi.mock("../api/services/partyPublicService", () => ({
  getEventGallerySessionPreview: vi.fn(),
}));

const session = {
  sessionToken: "session-a",
  coverPhoto: "https://img.test/cover.jpg",
  photoCount: 2,
};
const labels = {
  previous: "Previous photo",
  next: "Next photo",
  loading: "Loading photos",
  retry: "Retry photos",
  openSession: "Open session",
  photoPosition: (current: number, total: number) => `Photo ${current} of ${total}`,
};

describe("SessionPreviewCard", () => {
  afterEach(() => vi.clearAllMocks());

  it("loads a photo-only preview once on carousel activation and keeps a normal tap as session navigation", async () => {
    vi.mocked(getEventGallerySessionPreview).mockResolvedValue({
      photos: [
        { url: "https://img.test/cover.jpg", minimizedUrl: "https://img.test/cover-small.jpg", position: 0 },
        { url: "https://img.test/second.jpg", minimizedUrl: "https://img.test/second-small.jpg", position: 1 },
      ],
    } as never);
    const onSelect = vi.fn();
    const onActivate = vi.fn();
    const Harness = () => {
      const [active, setActive] = useState(false);
      return (
        <SessionPreviewCard
          session={session}
          eventToken="event-a"
          active={active}
          labels={labels}
          onActivate={(token) => { onActivate(token); setActive(true); }}
          onSelect={onSelect}
        />
      );
    };
    render(
      <Harness />,
    );

    expect(getEventGallerySessionPreview).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Next photo" }));
    await waitFor(() => expect(getEventGallerySessionPreview).toHaveBeenCalledTimes(1));
    expect(getEventGallerySessionPreview).toHaveBeenCalledWith("session-a");
    expect(onActivate).toHaveBeenCalledWith("session-a");
    expect((await screen.findByRole("img", { name: "Photo 2 of 2" })).getAttribute("src"))
      .toBe("https://img.test/second-small.jpg");
    expect(document.querySelector("video")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /Open session/i }));
    expect(onSelect).toHaveBeenCalledWith("session-a");
    expect(getEventGallerySessionPreview).toHaveBeenCalledTimes(1);
  });

  it("activates from a horizontal swipe without navigating away", async () => {
    vi.mocked(getEventGallerySessionPreview).mockResolvedValue({ photos: [] } as never);
    const onSelect = vi.fn();
    const onActivate = vi.fn();
    const Harness = () => {
      const [active, setActive] = useState(false);
      return (
        <SessionPreviewCard
          session={session}
          eventToken="event-a"
          active={active}
          labels={labels}
          onActivate={(token) => { onActivate(token); setActive(true); }}
          onSelect={onSelect}
        />
      );
    };
    const { container } = render(<Harness />);
    const card = container.querySelector("[data-session-preview]")!;
    fireEvent.pointerDown(card, { clientX: 150, clientY: 40 });
    fireEvent.pointerUp(card, { clientX: 60, clientY: 42 });

    await waitFor(() => expect(getEventGallerySessionPreview).toHaveBeenCalledTimes(1));
    expect(onActivate).toHaveBeenCalledWith("session-a");
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("shows an explicit retry after a preview failure without retrying automatically", async () => {
    vi.mocked(getEventGallerySessionPreview)
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce({ photos: [] } as never);
    const onSelect = vi.fn();
    const onActivate = vi.fn();
    render(
      <SessionPreviewCard
        session={session}
        eventToken="event-a"
        active
        labels={labels}
        onActivate={onActivate}
        onSelect={onSelect}
      />,
    );

    expect(await screen.findByRole("button", { name: "Retry photos" })).toBeTruthy();
    expect(getEventGallerySessionPreview).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Retry photos" }));
    await waitFor(() => expect(getEventGallerySessionPreview).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole("button", { name: "Retry photos" })).toBeNull();
  });
});
