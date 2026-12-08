import { afterEach, describe, expect, it, vi } from "vitest";
import { axiosInstanceWithoutToken } from "../api/config/axiosConfig";
import {
  getEventGallerySessionPreview,
  getEventGalleryV2,
} from "../api/services/partyPublicService";

vi.mock("../api/config/axiosConfig", () => ({
  axiosInstanceWithoutToken: { get: vi.fn() },
}));

describe("Fiesta session gallery API calls", () => {
  afterEach(() => vi.clearAllMocks());

  it("preserves the legacy gallery request and supports a bounded first page", async () => {
    vi.mocked(axiosInstanceWithoutToken.get).mockResolvedValue({
      data: { event: {}, sessions: [] },
    });

    await getEventGalleryV2("event token");
    expect(axiosInstanceWithoutToken.get).toHaveBeenLastCalledWith(
      "/sessions/gallery/event%20token",
    );

    await getEventGalleryV2("event token", { limit: 16 });
    expect(axiosInstanceWithoutToken.get).toHaveBeenLastCalledWith(
      "/sessions/gallery/event%20token",
      { params: { limit: 16 } },
    );
  });

  it("requests photo-only session previews from the dedicated endpoint", async () => {
    vi.mocked(axiosInstanceWithoutToken.get).mockResolvedValue({ data: { photos: [] } });

    await getEventGallerySessionPreview("session token");

    expect(axiosInstanceWithoutToken.get).toHaveBeenCalledWith(
      "/sessions/session%20token/preview",
    );
  });
});
