import styles from "@assets/css/contract-public.module.css";
import type { Contract } from "../../../interfaces";
import { formatContractAmount } from "../../../shared/utils/formatContractAmount";

/** Subtotal, discounts and total, read the same in a quote and its contract. */
export const ReservationTotals = ({
  subtotal,
  discountTotal,
  total,
  origin,
}: Pick<Contract, "subtotal" | "discountTotal" | "total" | "origin">) => (
  <>
    {discountTotal > 0 && (
      <>
        <div className={styles.financeRow}>
          <span>Subtotal</span>
          <span translate="no" className={styles.financeValue}>
            {formatContractAmount(subtotal, origin)}
          </span>
        </div>
        <div className={styles.financeRow}>
          <span>Descuentos</span>
          <span translate="no" className={styles.financeDiscount}>
            –{formatContractAmount(discountTotal, origin)}
          </span>
        </div>
      </>
    )}

    <div className={styles.financeRow}>
      <span>Total</span>
      <span translate="no" className={styles.financeValue}>
        {formatContractAmount(total, origin)}
        <span className={styles.moveValueText}> MXN</span>
      </span>
    </div>
  </>
);
