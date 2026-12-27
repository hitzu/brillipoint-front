import { Col, Row } from "react-bootstrap";
import styles from "@assets/css/contract-public.module.css";
import { Contract, Payment } from "../../../interfaces";
import { translatePaymentMethod } from "../../../shared/constants/paymentMethods";
import { formatContractAmount } from "../../../shared/utils/formatContractAmount";
import {
  formatPaymentDate,
  getReservationFinance,
  PRICES_NOTE,
} from "../utils/reservationFinance";
import { ReservationTotals } from "./ReservationTotals";
import {
  RESERVATION_ACTIONS,
  trackReservationAction,
} from "../tracking/reservationTracker";

export const ReservationFinanceSection = ({
  contract,
  payments,
  paidAmount,
  balanceDue,
  cancelled = false,
}: {
  contract: Contract;
  payments: Payment[];
  paidAmount: number;
  /** Server-computed balance (total + quoted transport - payments). */
  balanceDue?: number;
  /** Payments stay as history but no longer count as money. */
  cancelled?: boolean;
}) => {
  const formatMoney = (amount: number) => formatContractAmount(amount, contract.origin);
  const {
    payments: paymentsSorted,
    paid,
    transportStatus,
    transportAmount,
    transportNote,
    balance,
    isSettled,
  } = getReservationFinance({ contract, payments, paidAmount, balanceDue });

  return (
    <Row className={`mb-4 ${styles["center-information-content"]}`}>
      <Col xs={12} md={10}>
        <section className={styles.card}>
          <h2 className={styles.sectionTitle}>Total y pagos</h2>
          <div
            className={styles.sectionBody}
            style={{ display: "grid", gap: "0.75rem" }}
          >
            <ReservationTotals
              subtotal={contract.subtotal}
              discountTotal={contract.discountTotal}
              total={contract.total}
              origin={contract.origin}
            />

            <div className={styles.financeRow}>
              <span>{cancelled ? "Pagos cancelados" : "Pagos recibidos"}</span>
              <span translate="no" className={styles.financePaid}>
                {cancelled ? formatMoney(paid) : `–${formatMoney(paid)}`}
              </span>
            </div>

            {transportStatus === "quoted" && (
              <div className={styles.financeRow}>
                <span>Traslado</span>
                <span translate="no" className={styles.financeValue}>
                  +{formatMoney(transportAmount)}
                </span>
              </div>
            )}

            <div className={styles.divider} />

            {cancelled ? null : isSettled ? (
              <div className={styles.financeRow}>
                <span>Estado</span>
                <span className={[styles.badge, styles.badgeSuccess].join(" ")}>
                  ✓ Pagado en su totalidad
                </span>
              </div>
            ) : (
              <div className={styles.totalRow}>
                <div className={styles.totalLabel}>
                  Saldo a pagar el día del evento
                </div>
                <div translate="no" className={styles.balanceValue}>
                  {formatMoney(balance)}
                  <span className={styles.moveValueText}> MXN</span>
                  {transportStatus === "pending_quote" && (
                    <span className={styles.moveValueText}>
                      {" "}
                      + traslado por confirmar
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className={styles.emptySubText}>{PRICES_NOTE}</div>

            {transportNote && (
              <div className={styles.emptySubText}>{transportNote}</div>
            )}

            {paymentsSorted.length > 0 && (
              <details className={styles.paymentsAccordion}>
                <summary>Ver histórico de pagos</summary>
                <div style={{ display: "grid", gap: "0.5rem", marginTop: "0.75rem" }}>
                  {paymentsSorted.map((p, idx) => (
                    <div key={p.id ?? idx}>
                      <div className={styles.financeRow}>
                        <span>
                          Pago {idx + 1} · {formatPaymentDate(p.receivedAt ?? "")}
                        </span>
                        <span translate="no" className={styles.financeValue}>
                          {formatMoney(p.amount ?? 0)}
                        </span>
                      </div>
                      <div className={styles.paymentReference}>
                        {translatePaymentMethod(p.method)}
                        {p.reference ? ` · Referencia: ${p.reference}` : ""}
                        {p.receiptUrl && (
                          <>
                            {" · "}
                            <a
                              href={p.receiptUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={styles.paymentReceiptLink}
                              onClick={() =>
                                trackReservationAction(
                                  RESERVATION_ACTIONS.RECEIPT_OPENED,
                                )
                              }
                            >
                              Ver comprobante
                            </a>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </details>
            )}
          </div>
        </section>
      </Col>
    </Row>
  );
};
