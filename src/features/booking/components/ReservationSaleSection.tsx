import { Col, Row } from "react-bootstrap";
import styles from "@assets/css/contract-public.module.css";
import { ContractSale } from "../../../interfaces";
import { Discounts, Line } from "../../quoter/components/OfferLines";

export const ReservationSaleSection = ({
  sale,
}: {
  sale: Pick<ContractSale, "items" | "discounts" | "discountAmounts">;
}) => (
  <Row className={`mb-4 ${styles["center-information-content"]}`}>
    <Col xs={12} md={10}>
      <section className={styles.card}>
        <h2 className={styles.sectionTitle}>Servicios</h2>
        <div className={styles.sectionBody}>
          <ul className="list-group list-group-flush">
            {sale.items.map((line, index) => (
              <Line key={index} line={line} />
            ))}
          </ul>
          <Discounts
            discounts={sale.discounts}
            amounts={sale.discountAmounts}
          />
        </div>
      </section>
    </Col>
  </Row>
);
