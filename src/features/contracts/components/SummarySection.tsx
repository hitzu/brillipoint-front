import type { ReactNode } from "react";
import { Col, Row } from "react-bootstrap";
import type {
  ContractExtra,
  ContractPackages,
  GetContractByIdResponse,
} from "../../../interfaces";
import { formatContractAmount } from "../../../shared/utils/formatContractAmount";
import { Discounts, Line } from "../../quoter/components/OfferLines";
import {
  eventDateOf,
  findEventBooking,
  formatEventDate,
} from "../utils/eventBooking";
import { SectionCard } from "./SectionCard";

const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="mb-2">
    <dt className="small text-muted fw-normal">{label}</dt>
    <dd className="mb-0 text-break">{children}</dd>
  </div>
);

const Amount = ({ label, value }: { label: string; value: string }) => (
  <div className="d-flex justify-content-between gap-3">
    <dt className="fw-normal">{label}</dt>
    <dd className="mb-0 fw-bold">{value}</dd>
  </div>
);

export const SummarySection = ({
  detail,
}: {
  detail: GetContractByIdResponse;
}) => {
  const { contract, sale, bookings, extras, paidAmount, balanceDue } = detail;
  const items = detail.items ?? detail.packages ?? [];
  const cancelledSale =
    contract.origin === "quoter" && contract.status === "cancelled";
  const money = (amount: number) =>
    formatContractAmount(amount, contract.origin);

  const soldLine = (line: ContractPackages | ContractExtra, key: string) => (
    <li key={key} className="list-group-item px-0">
      <div className="d-flex justify-content-between gap-3">
        <strong className="text-break">{line.nameSnapshot}</strong>
        <span className="text-nowrap">
          {"isGift" in line && line.isGift
            ? "Regalo"
            : line.finalPriceSnapshot != null &&
              money(line.finalPriceSnapshot)}
        </span>
      </div>
      <div className="small text-muted">Cantidad: {line.quantity}</div>
    </li>
  );

  return (
    <SectionCard title="Resumen">
      <Row>
        <Col md={5}>
          <dl>
            <Fact label="Cliente">{contract.clientName}</Fact>
            {contract.clientPhone && (
              <Fact label="Teléfono">
                <a href={`tel:${contract.clientPhone}`}>
                  {contract.clientPhone}
                </a>
              </Fact>
            )}
            {contract.clientEmail && (
              <Fact label="Correo">
                <a href={`mailto:${contract.clientEmail}`}>
                  {contract.clientEmail}
                </a>
              </Fact>
            )}
            <Fact label="Fecha del evento">
              {formatEventDate(eventDateOf(bookings), "long")}
            </Fact>
            <Fact label="Lugar">
              {findEventBooking(bookings)?.venueName || "Sin lugar"}
            </Fact>
          </dl>
        </Col>
        <Col md={7}>
          <h6>Lo contratado</h6>
          <ul className="list-group list-group-flush mb-3">
            {sale
              ? sale.items.map((line, index) => <Line key={index} line={line} />)
              : [
                  ...items.map((item) => soldLine(item, `item-${item.id}`)),
                  ...(extras ?? []).map((extra) =>
                    soldLine(extra, `extra-${extra.id}`),
                  ),
                ]}
          </ul>
          {sale && (
            <Discounts
              discounts={sale.discounts}
              amounts={sale.discountAmounts}
            />
          )}
          <dl className="mb-0">
            <Amount label="Total" value={money(contract.total)} />
            {contract.transportStatus === "quoted" &&
              contract.transportAmount != null && (
                <Amount
                  label="Traslado"
                  value={money(contract.transportAmount)}
                />
              )}
            {!cancelledSale && (
              <>
                <Amount label="Pagado" value={money(paidAmount)} />
                {balanceDue != null && (
                  <Amount label="Saldo" value={money(balanceDue)} />
                )}
              </>
            )}
          </dl>
        </Col>
      </Row>
    </SectionCard>
  );
};
