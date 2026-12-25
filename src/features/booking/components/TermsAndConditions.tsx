import { useRef } from "react";
import { Row, Col } from "react-bootstrap";
import styles from "@assets/css/contract-public.module.css";
import { GetTermsResponse } from "../../../interfaces";
import { countWords } from "../tracking/reservationTracker";
import { useTermsProgress } from "../tracking/useTermsProgress";

const TermsAndConditions = ({
  globalTerms,
  brandTerms,
  packageTerms,
}: {
  globalTerms: GetTermsResponse[];
  brandTerms: GetTermsResponse[];
  packageTerms: GetTermsResponse[];
}) => {
  const allTerms = [
    ...globalTerms.map((term) => ({ ...term, group: "global" })),
    ...brandTerms.map((term) => ({ ...term, group: "brand" })),
    ...packageTerms.map((term) => ({ ...term, group: "package" })),
  ];

  const listRef = useRef<HTMLUListElement>(null);
  const wordCount = allTerms.reduce(
    (sum, t) => sum + countWords(`${t.title ?? ""} ${t.content ?? ""}`),
    0,
  );

  useTermsProgress(listRef, wordCount);

  return (
    <div>
      <Row className={`mb-4 ${styles["center-information-content"]}`}>
        <Col xs={12} md={10}>
          <section className={styles.card}>
            <h2 className={styles.sectionTitle}>Consideraciones importantes</h2>
            {allTerms.length === 0 ? (
              <p className={styles.termsIntro}>
                No hay términos y condiciones vinculados a los servicios de este
                contrato.
              </p>
            ) : (
              <>
                <p className={styles.termsIntro}>
                  Estos son los términos y condiciones de los servicios
                  contratados.
                </p>

                <ul ref={listRef} className={styles.termsList}>
                  {allTerms.map((t) => (
                    <li key={`${t.group}-${t.id}`} className={styles.termsItem}>
                      <div className={styles.termTitle}>{t.title}</div>
                      <div
                        className={styles.termContent}
                        dangerouslySetInnerHTML={{ __html: t.content }}
                      />
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </Col>
      </Row>
    </div>
  );
};

export default TermsAndConditions;
