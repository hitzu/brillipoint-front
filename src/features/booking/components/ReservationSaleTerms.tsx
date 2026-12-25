import { useRef } from "react";
import { Col, Row } from "react-bootstrap";
import styles from "@assets/css/contract-public.module.css";
import { ContractSale } from "../../../interfaces";
import { PublicTerms } from "../../operational-rules/components/PublicTerms";
import { countWords } from "../tracking/reservationTracker";
import { useTermsProgress } from "../tracking/useTermsProgress";

export const ReservationSaleTerms = ({
  rules,
}: {
  rules: ContractSale["rules"];
}) => {
  const listRef = useRef<HTMLOListElement>(null);
  const wordCount = rules.reduce(
    (sum, { title, content, example, summary }) =>
      sum +
      countWords(`${title} ${content} ${example ?? ""} ${summary ?? ""}`),
    0,
  );
  useTermsProgress(listRef, wordCount);

  return (
    <Row className={`mb-4 ${styles["center-information-content"]}`}>
      <Col xs={12} md={10}>
        <PublicTerms rules={rules} listRef={listRef} />
      </Col>
    </Row>
  );
};
