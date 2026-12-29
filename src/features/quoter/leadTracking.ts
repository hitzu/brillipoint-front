import type { FollowUpReason, LeadSource } from "./types";

export const LEAD_SOURCE_LABELS: Record<LeadSource, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  bodas_com: "Bodas.com",
  referral: "Recomendación",
  past_event: "Evento pasado",
  expo: "Expo",
  other: "Otro",
};

export const NO_LEAD_SOURCE = "Sin registrar";

export const FOLLOW_UP_REASON_LABELS: Record<FollowUpReason, string> = {
  price: "Precio",
  other_service: "Prefiere otro servicio",
  date: "Fecha",
  comparing: "Comparando con otro proveedor",
  no_answer: "No contesta",
  other: "Otro",
};
