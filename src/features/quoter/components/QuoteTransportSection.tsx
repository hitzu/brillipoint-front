import { Col, Row } from "react-bootstrap";
import styles from "@assets/css/contract-public.module.css";
import { quoteTransportText } from "../../booking/utils/publicNotices";
import type { QuoteTransport } from "../types";

/** Only shown once the transport is known; until then the totals say so. */
export const QuoteTransportSection = ({ quote }: { quote: QuoteTransport }) => {
  const text = quoteTransportText(quote);
  if (!text) return null;
  return (
    <Row className={`mb-4 ${styles["center-information-content"]}`}>
      <Col xs={12} md={10}>
        <section className={styles.card}>
          <h2 className={styles.sectionTitle}>Traslado</h2>
          <div className={styles.sectionBody}>{text}</div>
        </section>
      </Col>
    </Row>
  );
};
