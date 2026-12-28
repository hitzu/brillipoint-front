import {
  CreateEventPayload,
  EventGalleryStatus,
  EventGalleryVisibility,
  UpdateEventPayload,
} from "../../../interfaces";

export interface CreateEventFormValues {
  contractId: string;
  key: string;
  eventType: string;
  eventThemeId: string;
  honoreesNames: string;
  albumPhrase: string;
  delegateName: string;
  photoCount: string;
  galleryVisibility: EventGalleryVisibility;
}

export interface UpdateEventFormValues {
  key: string;
  eventType: string;
  eventThemeId: string;
  honoreesNames: string;
  albumPhrase: string;
  delegateName: string;
  photoCount: string;
  galleryStatus: EventGalleryStatus;
  galleryVisibility: EventGalleryVisibility;
}

export const buildCreateEventPayload = (
  values: CreateEventFormValues,
): CreateEventPayload => ({
  contractId: Number(values.contractId),
  key: values.key,
  eventTypeId: Number(values.eventType),
  ...(values.eventThemeId ? { eventThemeId: Number(values.eventThemeId) } : {}),
  honoreesNames: values.honoreesNames,
  albumPhrase: values.albumPhrase,
  ...(values.delegateName.trim() ? { delegateName: values.delegateName } : {}),
  ...(values.photoCount ? { photoCount: Number(values.photoCount) } : {}),
  galleryVisibility: values.galleryVisibility,
});

/** `null` clears the theme or the contact; the API keeps omitted fields. */
export const buildUpdateEventPayload = (
  values: UpdateEventFormValues,
): UpdateEventPayload => ({
  key: values.key,
  eventTypeId: Number(values.eventType),
  eventThemeId: values.eventThemeId ? Number(values.eventThemeId) : null,
  honoreesNames: values.honoreesNames,
  albumPhrase: values.albumPhrase,
  delegateName: values.delegateName.trim() ? values.delegateName : null,
  ...(values.photoCount ? { photoCount: Number(values.photoCount) } : {}),
  galleryStatus: values.galleryStatus,
  galleryVisibility: values.galleryVisibility,
});
