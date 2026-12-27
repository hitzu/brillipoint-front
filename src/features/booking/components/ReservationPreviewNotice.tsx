import { Col, Row } from "react-bootstrap";
import styles from "@assets/css/contract-public.module.css";
import { QUOTE_NOTICE_TITLE, quoteNoticeText } from "../utils/publicNotices";

/** The only thing that tells a quote apart from its contract. */
export const ReservationPreviewNotice = (props: {
  validUntil: string | null;
  expired: boolean;
}) => (
  <Row className={`mb-4 ${styles["center-information-content"]}`}>
    <Col xs={12} md={10}>
      <section
        role="status"
        className={`${styles.card} ${styles.previewNotice}`}
      >
        <h2 className={styles.sectionTitle}>{QUOTE_NOTICE_TITLE}</h2>
        <p className={`${styles.previewNoticeText} mb-0`}>
          {quoteNoticeText(props)}
        </p>
      </section>
    </Col>
  </Row>
);
