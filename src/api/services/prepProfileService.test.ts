import { beforeEach, describe, expect, it, vi } from "vitest";

const http = vi.hoisted(() => ({
  get: vi.fn(),
  patch: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
}));
vi.mock("../config/axiosConfig", () => ({
  axiosInstanceWithToken: {},
  axiosInstanceWithoutToken: http,
}));

import {
  createPublicPrepProfileUploadUrl,
  getPublicPrepProfile,
  patchPublicPrepProfileAnswer,
  patchPublicPrepProfileAnswers,
  setPublicPrepProfileTattooDesigns,
} from "./prepProfileService";

const contractToken = "tok";

beforeEach(() => {
  Object.values(http).forEach((fn) => fn.mockReset().mockResolvedValue({ data: {} }));
});

describe.each([
  ["phone", { phone: "2222232323" }, "phone=2222232323"],
  ["email", { email: "ana+1@example.com" }, "email=ana%2B1%40example.com"],
])("public prep profile requests with the %s", (_case, contact, query) => {
  it.each([
    ["read", "", () => getPublicPrepProfile({ contractToken, ...contact })],
    [
      "save answers",
      "/answers",
      () => patchPublicPrepProfileAnswers({ contractToken, ...contact, answers: [] }),
    ],
    [
      "save one answer",
      "/answer",
      () =>
        patchPublicPrepProfileAnswer({
          contractToken,
          ...contact,
          payload: { questionId: "q", value: "v" },
        }),
    ],
    [
      "ask for an upload URL",
      "/upload-url",
      () =>
        createPublicPrepProfileUploadUrl({
          contractToken,
          ...contact,
          payload: { questionId: "q", fileName: "a.png", mime: "image/png" },
        }),
    ],
    [
      "save tattoos",
      "/tattoo-designs",
      () => setPublicPrepProfileTattooDesigns({ contractToken, ...contact, assets: [] }),
    ],
  ])("%s", async (_action, path, request) => {
    await request();

    const urls = Object.values(http).flatMap((fn) => fn.mock.calls.map(([url]) => url));
    expect(urls).toEqual([`/contracts/public/tok/prep-profile${path}?${query}`]);
  });
});
