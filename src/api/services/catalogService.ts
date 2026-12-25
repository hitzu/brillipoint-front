import { axiosInstanceWithToken } from "../config/axiosConfig";
import type {
  CatalogProduct,
  CatalogProductPayload,
  CatalogService,
  CatalogServicePayload,
} from "../../features/catalog/types";

export const getCatalogProducts = async (): Promise<CatalogProduct[]> => {
  const { data } = await axiosInstanceWithToken.get("/catalog/products");
  return data;
};

export const getCatalogProduct = async (id: number): Promise<CatalogProduct> => {
  const { data } = await axiosInstanceWithToken.get(`/catalog/products/${id}`);
  return data;
};

export const createCatalogProduct = async (
  payload: CatalogProductPayload
): Promise<CatalogProduct> => {
  const { data } = await axiosInstanceWithToken.post("/catalog/products", payload);
  return data;
};

export const updateCatalogProduct = async (
  id: number,
  payload: Partial<CatalogProductPayload> & { active?: boolean }
): Promise<CatalogProduct> => {
  const { data } = await axiosInstanceWithToken.patch(`/catalog/products/${id}`, payload);
  return data;
};

export const getCatalogServices = async (): Promise<CatalogService[]> => {
  const { data } = await axiosInstanceWithToken.get("/catalog/services");
  return data;
};

export const getCatalogService = async (id: number): Promise<CatalogService> => {
  const { data } = await axiosInstanceWithToken.get(`/catalog/services/${id}`);
  return data;
};

export const createCatalogService = async (
  payload: CatalogServicePayload
): Promise<CatalogService> => {
  const { data } = await axiosInstanceWithToken.post("/catalog/services", payload);
  return data;
};

export const updateCatalogService = async (
  id: number,
  payload: Partial<CatalogServicePayload> & { active?: boolean }
): Promise<CatalogService> => {
  const { data } = await axiosInstanceWithToken.patch(`/catalog/services/${id}`, payload);
  return data;
};
