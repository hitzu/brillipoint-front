import * as Yup from "yup";

export const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

export const matchesSearch = (name: string, search: string) =>
  normalize(name).includes(normalize(search.trim()));

export const toPrice = (value: string | number) =>
  value === "" ? null : Number(value);

export const formatPrice = (price: number | null) =>
  price === null
    ? "—"
    : price.toLocaleString("es-MX", { style: "currency", currency: "MXN" });

export const baseSchema = {
  name: Yup.string().trim().required("Escribe el nombre."),
  description: Yup.string().trim().required("Escribe la descripción."),
  suggestedPrice: Yup.number()
    .transform((value, original) => (original === "" ? undefined : value))
    .min(0, "El precio no puede ser negativo."),
};
