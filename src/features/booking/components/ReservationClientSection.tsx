import { Col, Container, Row } from "react-bootstrap";
import styles from "@assets/css/contract-public.module.css";

export const ReservationClientSection = ({
  name,
  token,
  email,
  phone,
}: {
  name: string | null;
  token?: string;
  /** Left out where contact data must not be exposed, as in a quote. */
  email?: string | null;
  phone?: string | null;
}) => {
  return (
    <Row className={`mb-4 ${styles["center-information-content"]}`}>
      <Col xs={12} md={10}>
        <section className={styles.card}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Datos del cliente</h2>
            {token && (
              <div className={styles.folio}>
                <span className={styles.folioLabel}>Folio</span>
                <span className={styles.folioValue}>
                  {token.slice(0, 4).toUpperCase()}
                </span>
              </div>
            )}
          </div>
          <div className={styles.sectionBody}>
            <Container fluid className={styles.noPad}>
              <Row className={styles.gutterMd}>
                <Col xs={12} md={4}>
                  <div className={styles.kv}>
                    <div className={styles.kvLabel}>Nombre</div>
                    <div className={styles.kvValue}>
                      {name ?? "—"}
                    </div>
                  </div>
                </Col>

                {email !== undefined && (
                  <Col xs={12} md={4}>
                    <div className={styles.kv}>
                      <div className={styles.kvLabel}>Email</div>
                      <div className={styles.kvValue}>{email ?? "—"}</div>
                    </div>
                  </Col>
                )}

                {phone !== undefined && (
                  <Col xs={12} md={4}>
                    <div className={styles.kv}>
                      <div className={styles.kvLabel}>Teléfono</div>
                      <div className={styles.kvValue}>{phone ?? "—"}</div>
                    </div>
                  </Col>
                )}
              </Row>
            </Container>
          </div>
        </section>
      </Col>
    </Row>
  );
};
