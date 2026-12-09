import { describe, expect, it } from "vitest";
import {
  buildCreateEventPayload,
  buildUpdateEventPayload,
} from "../eventPayload";

const DEPRECATED_KEYS = [
  "serviceTypeId",
  "serviceType",
  "serviceLocationUrl",
  "serviceStartsAt",
  "serviceEndsAt",
  "venueName",
  "printTemplate",
  "printTemplates",
  "decorativeIcon",
];

describe("buildCreateEventPayload", () => {
  it("maps form values to the slim create payload", () => {
    const payload = buildCreateEventPayload({
      contractId: "10",
      key: "20",
      eventType: "3",
      eventThemeId: "5",
      honoreesNames: "Ana y Luis",
      albumPhrase: "Nuestro para siempre",
      delegateName: "Maria",
      photoCount: "3",
    });

    expect(payload).toEqual({
      contractId: 10,
      key: "20",
      eventTypeId: 3,
      eventThemeId: 5,
      honoreesNames: "Ana y Luis",
      albumPhrase: "Nuestro para siempre",
      delegateName: "Maria",
      photoCount: 3,
    });
  });

  it("omits optional fields left blank", () => {
    const payload = buildCreateEventPayload({
      contractId: "10",
      key: "20",
      eventType: "3",
      eventThemeId: "",
      honoreesNames: "Ana y Luis",
      albumPhrase: "",
      delegateName: "",
      photoCount: "",
    });

    expect(payload).not.toHaveProperty("eventThemeId");
    expect(payload).not.toHaveProperty("delegateName");
    expect(payload).not.toHaveProperty("photoCount");
  });

  it("never includes deprecated fields", () => {
    const payload = buildCreateEventPayload({
      contractId: "10",
      key: "20",
      eventType: "3",
      eventThemeId: "5",
      honoreesNames: "Ana y Luis",
      albumPhrase: "Nuestro para siempre",
      delegateName: "Maria",
      photoCount: "3",
    });

    DEPRECATED_KEYS.forEach((deprecatedKey) => {
      expect(payload).not.toHaveProperty(deprecatedKey);
    });
  });

  it("does not send the gallery visibility when creating an event", () => {
    const payload = buildCreateEventPayload({
      contractId: "10",
      key: "20",
      eventType: "3",
      eventThemeId: "",
      honoreesNames: "Ana y Luis",
      albumPhrase: "",
      delegateName: "",
      photoCount: "",
    });

    expect(payload).not.toHaveProperty("galleryVisibility");
  });
});

describe("buildUpdateEventPayload", () => {
  it("maps form values to the slim update payload", () => {
    const payload = buildUpdateEventPayload({
      key: "20",
      eventType: "3",
      eventThemeId: "5",
      honoreesNames: "Ana y Luis",
      albumPhrase: "Nuestro para siempre",
      delegateName: "Maria",
      photoCount: "3",
      galleryStatus: "demo",
      galleryVisibility: "public",
    });

    expect(payload).toEqual({
      key: "20",
      eventTypeId: 3,
      eventThemeId: 5,
      honoreesNames: "Ana y Luis",
      albumPhrase: "Nuestro para siempre",
      delegateName: "Maria",
      photoCount: 3,
      galleryStatus: "demo",
      galleryVisibility: "public",
    });
  });

  it("always sends galleryStatus so it can be reset to auto", () => {
    const payload = buildUpdateEventPayload({
      key: "20",
      eventType: "3",
      eventThemeId: "",
      honoreesNames: "Ana y Luis",
      albumPhrase: "",
      delegateName: "",
      photoCount: "",
      galleryStatus: "auto",
      galleryVisibility: "private",
    });

    expect(payload.galleryStatus).toBe("auto");
  });

  it("always sends galleryVisibility so a public event can go back to private", () => {
    const payload = buildUpdateEventPayload({
      key: "20",
      eventType: "3",
      eventThemeId: "",
      honoreesNames: "Ana y Luis",
      albumPhrase: "",
      delegateName: "",
      photoCount: "",
      galleryStatus: "auto",
      galleryVisibility: "private",
    });

    expect(payload.galleryVisibility).toBe("private");
  });

  it("never includes deprecated fields", () => {
    const payload = buildUpdateEventPayload({
      key: "20",
      eventType: "3",
      eventThemeId: "",
      honoreesNames: "Ana y Luis",
      albumPhrase: "Nuestro para siempre",
      delegateName: "",
      photoCount: "",
      galleryStatus: "auto",
      galleryVisibility: "private",
    });

    DEPRECATED_KEYS.forEach((deprecatedKey) => {
      expect(payload).not.toHaveProperty(deprecatedKey);
    });
  });
});
