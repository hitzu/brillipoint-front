import { axiosInstanceWithToken } from "../config/axiosConfig";
import type {
  OperationalRule,
  RuleCategory,
  RuleGroup,
  RuleGroupPayload,
  RulePayload,
} from "../../features/operational-rules/types";

const BASE = "/operational-rules";

export const getRuleCategories = async (): Promise<RuleCategory[]> =>
  (await axiosInstanceWithToken.get(`${BASE}/categories`)).data;

export const createRuleCategory = async (data: { name: string }): Promise<RuleCategory> =>
  (await axiosInstanceWithToken.post(`${BASE}/categories`, data)).data;

export const updateRuleCategory = async (
  id: number,
  data: { name?: string; active?: boolean }
): Promise<RuleCategory> =>
  (await axiosInstanceWithToken.patch(`${BASE}/categories/${id}`, data)).data;

export const setRuleCategoryOrder = async (categoryIds: number[]): Promise<RuleCategory[]> =>
  (await axiosInstanceWithToken.put(`${BASE}/categories/order`, { categoryIds })).data;

export const getOperationalRules = async (): Promise<OperationalRule[]> =>
  (await axiosInstanceWithToken.get(`${BASE}/rules`)).data;

export const getOperationalRule = async (id: number): Promise<OperationalRule> =>
  (await axiosInstanceWithToken.get(`${BASE}/rules/${id}`)).data;

export const createOperationalRule = async (data: RulePayload): Promise<OperationalRule> =>
  (await axiosInstanceWithToken.post(`${BASE}/rules`, data)).data;

export const updateOperationalRule = async (
  id: number,
  data: Partial<RulePayload> & { active?: boolean }
): Promise<OperationalRule> =>
  (await axiosInstanceWithToken.patch(`${BASE}/rules/${id}`, data)).data;

export const getRuleGroups = async (): Promise<RuleGroup[]> =>
  (await axiosInstanceWithToken.get(`${BASE}/groups`)).data;

export const getRuleGroup = async (id: number): Promise<RuleGroup> =>
  (await axiosInstanceWithToken.get(`${BASE}/groups/${id}`)).data;

export const createRuleGroup = async (data: RuleGroupPayload): Promise<RuleGroup> =>
  (await axiosInstanceWithToken.post(`${BASE}/groups`, data)).data;

export const updateRuleGroup = async (
  id: number,
  data: Partial<RuleGroupPayload> & { active?: boolean }
): Promise<RuleGroup> => (await axiosInstanceWithToken.patch(`${BASE}/groups/${id}`, data)).data;
