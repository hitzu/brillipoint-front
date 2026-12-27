import { formatPrice } from "../../catalog/utils";
import type { PublicQuoteLine, QuoteDiscount } from "../types";

export const Discounts = ({
  discounts,
  amounts,
}: {
  discounts: QuoteDiscount[];
  amounts: number[];
}) => (
  <>
    {discounts.map((discount, index) => (
      <div className="d-flex justify-content-between small" key={index}>
        <span>
          {discount.label ||
            (discount.type === "percent"
              ? `Descuento ${discount.value}%`
              : "Descuento")}
        </span>
        <span>−{formatPrice(amounts[index] ?? 0)}</span>
      </div>
    ))}
  </>
);

export const Line = ({ line }: { line: PublicQuoteLine }) => (
  <li className="list-group-item bg-transparent px-0">
    <div className="d-flex justify-content-between gap-3">
      <strong>{line.name}</strong>
      <span className="text-nowrap">
        {line.total < line.initial && (
          <s className="text-muted me-2">{formatPrice(line.initial)}</s>
        )}
        {formatPrice(line.total)}
      </span>
    </div>
    <div className="small text-muted">
      {line.quantity} × {formatPrice(line.unitPrice)}
    </div>
    {line.giftUnits > 0 && (
      <div className="small text-success">
        {line.giftUnits} de cortesía (−{formatPrice(line.gift)})
      </div>
    )}
    <Discounts discounts={line.discounts} amounts={line.discountAmounts} />
    {line.components.length > 0 && (
      <ul className="small mb-0 mt-1">
        {line.components.map((component, index) => (
          <li key={index}>
            {component.name
              ? `${component.quantity} ${component.name}`
              : component.text}
          </li>
        ))}
      </ul>
    )}
  </li>
);
