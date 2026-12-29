import {
  axiosInstanceWithToken,
  axiosInstanceWithoutToken,
} from "../config/axiosConfig";
import type {
  CalculatePayload,
  FollowUpInput,
  LeadSource,
  PromotionInput,
  PublicQuote,
  QuoteInput,
  QuoterPromotion,
  QuoteResult,
  QuoteSummaryData,
  SavedQuote,
  QuoteTemplate,
  TemplateItemInput,
} from "../../features/quoter/types";

export const calculateQuote = async (
  payload: CalculatePayload
): Promise<QuoteResult> => {
  const { data } = await axiosInstanceWithToken.post(
    "/quoter/calculate",
    payload
  );
  return data;
};

export const getQuoteTemplates = async (): Promise<QuoteTemplate[]> => {
  const { data } = await axiosInstanceWithToken.get("/quoter/templates");
  return data;
};

export const getQuoteTemplate = async (id: number): Promise<QuoteTemplate> => {
  const { data } = await axiosInstanceWithToken.get(`/quoter/templates/${id}`);
  return data;
};

export const createQuoteTemplate = async (payload: {
  name: string;
  items: TemplateItemInput[];
  expoPromotionId?: number | null;
  expoGiftUnits?: number | null;
}): Promise<QuoteTemplate> => {
  const { data } = await axiosInstanceWithToken.post(
    "/quoter/templates",
    payload
  );
  return data;
};

export const updateQuoteTemplate = async (
  id: number,
  payload: {
    name?: string;
    active?: boolean;
    items?: TemplateItemInput[];
    expoPromotionId?: number | null;
    expoGiftUnits?: number | null;
  }
): Promise<QuoteTemplate> => {
  const { data } = await axiosInstanceWithToken.patch(
    `/quoter/templates/${id}`,
    payload
  );
  return data;
};

export const deleteQuoteTemplate = async (id: number): Promise<void> => {
  await axiosInstanceWithToken.delete(`/quoter/templates/${id}`);
};

export const getQuotePromotions = async (): Promise<QuoterPromotion[]> => {
  const { data } = await axiosInstanceWithToken.get("/quoter/promotions");
  return data;
};

export const getQuotePromotion = async (
  id: number
): Promise<QuoterPromotion> => {
  const { data } = await axiosInstanceWithToken.get(`/quoter/promotions/${id}`);
  return data;
};

export const createQuotePromotion = async (
  payload: PromotionInput
): Promise<QuoterPromotion> => {
  const { data } = await axiosInstanceWithToken.post(
    "/quoter/promotions",
    payload
  );
  return data;
};

export const updateQuotePromotion = async (
  id: number,
  payload: PromotionInput
): Promise<QuoterPromotion> => {
  const { data } = await axiosInstanceWithToken.patch(
    `/quoter/promotions/${id}`,
    payload
  );
  return data;
};

export const getQuotes = async (
  search: string
): Promise<QuoteSummaryData[]> => {
  const { data } = await axiosInstanceWithToken.get("/quoter/quotes", {
    params: search ? { search } : undefined,
  });
  return data;
};

export const getQuote = async (id: number): Promise<SavedQuote> => {
  const { data } = await axiosInstanceWithToken.get(`/quoter/quotes/${id}`);
  return data;
};

export const createQuote = async (
  payload: QuoteInput & { leadSource: LeadSource; days: number }
): Promise<SavedQuote> => {
  const { data } = await axiosInstanceWithToken.post("/quoter/quotes", payload);
  return data;
};

export const updateQuote = async (
  id: number,
  payload: QuoteInput
): Promise<SavedQuote> => {
  const { data } = await axiosInstanceWithToken.put(
    `/quoter/quotes/${id}`,
    payload
  );
  return data;
};

export const renewQuote = async (
  id: number,
  days: number
): Promise<SavedQuote> => {
  const { data } = await axiosInstanceWithToken.post(
    `/quoter/quotes/${id}/renew`,
    { days }
  );
  return data;
};

export const reactivateQuote = async (
  id: number,
  days: number
): Promise<SavedQuote> => {
  const { data } = await axiosInstanceWithToken.post(
    `/quoter/quotes/${id}/reactivate`,
    { days }
  );
  return data;
};

export const cancelQuote = async (
  id: number,
  followUp: FollowUpInput
): Promise<SavedQuote> => {
  const { data } = await axiosInstanceWithToken.post(
    `/quoter/quotes/${id}/cancel`,
    followUp
  );
  return data;
};

export const addQuoteFollowUp = async (
  id: number,
  followUp: FollowUpInput
): Promise<SavedQuote> => {
  const { data } = await axiosInstanceWithToken.post(
    `/quoter/quotes/${id}/follow-ups`,
    followUp
  );
  return data;
};

export const getPublicQuote = async (token: string): Promise<PublicQuote> => {
  const { data } = await axiosInstanceWithoutToken.get(
    `/quoter/quotes/public/${encodeURIComponent(token)}`
  );
  return data;
};
