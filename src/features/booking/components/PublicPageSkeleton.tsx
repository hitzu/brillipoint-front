import { Col, Container, Row } from "react-bootstrap";
import styles from "@assets/css/contract-public.module.css";

/** The same placeholder for the quote and the contract, so neither one jumps. */
export const PublicPageSkeleton = () => (
  <div className={styles.contentMax}>
    <div style={{ display: "grid", gap: "1rem" }}>
      <section className={styles.card}>
        <div className={styles.skeletonLineMd} style={{ margin: 0 }} />
        <div className={styles.sectionBody}>
          <Container fluid className={styles.noPad}>
            <Row className={styles.gutterMd}>
              <Col xs={12} md={6}>
                <div className={styles.skeletonBox} />
              </Col>
              <Col xs={12} md={6}>
                <div className={styles.skeletonBox} />
              </Col>
              <Col xs={12} md={6}>
                <div className={styles.skeletonBox} />
              </Col>
              <Col xs={12} md={6}>
                <div className={styles.skeletonBox} />
              </Col>
            </Row>
          </Container>
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.skeletonLineMd} style={{ margin: 0 }} />
        <div className={styles.sectionBody}>
          <div style={{ display: "grid", gap: "0.75rem" }}>
            <div className={styles.skeletonBox} />
            <div className={styles.skeletonBox} />
          </div>
        </div>
      </section>
    </div>
  </div>
);
