import type { Contract } from "../../interfaces";

const pesos = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  maximumFractionDigits: 0,
});
const cents = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
});

/** Keep the original whole-peso presentation on previously issued contracts. */
export const formatContractAmount = (
  amount: number,
  origin: Contract["origin"]
) => {
  const value = Number.isFinite(amount) ? amount : 0;
  return (
    origin === "quoter" && !Number.isInteger(value) ? cents : pesos
  ).format(value);
};
