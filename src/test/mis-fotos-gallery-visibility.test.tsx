// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import FotoBoothCarousel from "../features/party/experiences/fotobooth/Carousel";
import { LocaleProvider } from "../features/party/i18n/LocaleProvider";
import type { SessionEventData } from "../interfaces/eventGallery";

vi.mock("next/router", () => ({
  useRouter: () => ({ push: vi.fn(), query: {}, pathname: "/", asPath: "/" }),
}));
vi.mock("../api/services/eventAnalyticsService", () => ({
  trackEvent: vi.fn(),
}));

const HEADER_LINK = "Ver galería";
const BOTTOM_BUTTON = "Ver todas las fotos de la fiesta";

const photos = [
  {
    url: "https://img.test/one.jpg",
    minimizedUrl: "https://img.test/one-small.jpg",
    position: 0,
  },
];

const renderCarousel = (eventData: Partial<SessionEventData>) =>
  render(
    <LocaleProvider locale="es">
      <FotoBoothCarousel
        photos={photos}
        sessionToken="session-a"
        eventData={{
          honoreesNames: "Expo Centro",
          date: "",
          eventToken: "event-a",
          ...eventData,
        }}
      />
    </LocaleProvider>,
  );

class IntersectionObserverStub {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}

describe("/mis-fotos gallery access", () => {
  beforeEach(() => vi.stubGlobal("IntersectionObserver", IntersectionObserverStub));
  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it("shows both gallery accesses when the gallery is private", () => {
    renderCarousel({ galleryVisibility: "private" });

    expect(screen.getByRole("button", { name: HEADER_LINK })).toBeTruthy();
    expect(screen.getByRole("button", { name: BOTTOM_BUTTON })).toBeTruthy();
  });

  it("hides the header link when the gallery is public", () => {
    renderCarousel({ galleryVisibility: "public" });

    expect(screen.queryByRole("button", { name: HEADER_LINK })).toBeNull();
  });

  it("hides the bottom button when the gallery is public", () => {
    renderCarousel({ galleryVisibility: "public" });

    expect(screen.queryByRole("button", { name: BOTTOM_BUTTON })).toBeNull();
  });

  it("keeps the photo counter in the header when the gallery is public", () => {
    renderCarousel({ galleryVisibility: "public" });

    expect(screen.getByText("1 / 1")).toBeTruthy();
  });

  it("keeps both accesses when the event does not report a visibility", () => {
    renderCarousel({});

    expect(screen.getByRole("button", { name: HEADER_LINK })).toBeTruthy();
    expect(screen.getByRole("button", { name: BOTTOM_BUTTON })).toBeTruthy();
  });
});
