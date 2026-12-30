import { Col, Row } from "react-bootstrap";
import styles from "@assets/css/contract-public.module.css";
import { ReservationTotals } from "../../booking/components/ReservationTotals";
import {
  QUOTE_TRANSPORT_NOTE,
  quoteTransportText,
} from "../../booking/utils/publicNotices";
import { PRICES_NOTE } from "../../booking/utils/reservationFinance";
import type { PublicQuoteOffer } from "../types";

export const QuoteTotalsSection = ({ quote }: { quote: PublicQuoteOffer }) => (
  <Row className={`mb-4 ${styles["center-information-content"]}`}>
    <Col xs={12} md={10}>
      <section className={styles.card}>
        <h2 className={styles.sectionTitle}>Total y pagos</h2>
        <div
          className={styles.sectionBody}
          style={{ display: "grid", gap: "0.75rem" }}
        >
          <ReservationTotals
            subtotal={quote.initial}
            discountTotal={quote.savings}
            total={quote.total}
            origin="quoter"
          />
          <div className={styles.divider} />
          <div className={styles.emptySubText}>{PRICES_NOTE}</div>
          {!quoteTransportText(quote) && (
            <div className={styles.emptySubText}>{QUOTE_TRANSPORT_NOTE}</div>
          )}
        </div>
      </section>
    </Col>
  </Row>
);
