// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import FotoBoothCarousel from "../features/party/experiences/fotobooth/Carousel";
import { LocaleProvider } from "../features/party/i18n/LocaleProvider";

vi.mock("next/router", () => ({
  useRouter: () => ({ push: vi.fn(), query: {}, pathname: "/", asPath: "/" }),
}));
vi.mock("../api/services/eventAnalyticsService", () => ({
  trackEvent: vi.fn(),
}));

const photos = [
  {
    url: "https://img.test/one.jpg",
    minimizedUrl: "https://img.test/one-small.jpg",
    position: 0,
  },
];

const renderCarousel = (
  locale: "es" | "en",
  sessionNumber?: number | null,
) =>
  render(
    <LocaleProvider locale={locale}>
      <FotoBoothCarousel
        photos={photos}
        sessionToken="session-a"
        sessionNumber={sessionNumber}
        eventData={{ honoreesNames: "Ana", date: "", eventToken: "event-a" }}
      />
    </LocaleProvider>,
  );

class IntersectionObserverStub {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}

describe("session number in the gallery header", () => {
  beforeEach(() =>
    vi.stubGlobal("IntersectionObserver", IntersectionObserverStub),
  );
  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it("shows the session number in Spanish next to the photo counter", () => {
    renderCarousel("es", 23);

    expect(screen.getByText("Sesión 23")).toBeTruthy();
    expect(screen.getByText("1 / 1")).toBeTruthy();
  });

  it("shows it in English when the page language is English", () => {
    renderCarousel("en", 23);

    expect(screen.getByText("Session 23")).toBeTruthy();
  });

  it("shows nothing for a session without a number", () => {
    renderCarousel("es", null);

    expect(screen.queryByText(/Sesión/)).toBeNull();
  });

  it("shows nothing when the prop is absent", () => {
    renderCarousel("es");

    expect(screen.queryByText(/Sesión/)).toBeNull();
  });
});
