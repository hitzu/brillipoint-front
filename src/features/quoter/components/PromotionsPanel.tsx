import { useState } from "react";
import { Button, Card, Form, InputGroup } from "react-bootstrap";

import { blockedReason, DraftLine, isPositiveInteger } from "../quoteModel";
import { benefitText } from "../promotionText";
import type { QuoterPromotion } from "../types";

interface Props {
  promotions: QuoterPromotion[];
  /** Expo sells directly, without a quote. */
  atExpo?: boolean;
  /** Lines a discount can be aimed at. */
  lines: DraftLine[];
  /** A null key aims the discount at the total. */
  onDiscount: (promotion: QuoterPromotion, lineKey: number | null) => void;
  onGift: (promotion: QuoterPromotion, units: string) => void;
}

export const PromotionsPanel = ({
  promotions,
  atExpo = false,
  lines,
  onDiscount,
  onGift,
}: Props) => {
  const [targets, setTargets] = useState<Record<number, string>>({});
  const [units, setUnits] = useState<Record<number, string>>({});

  // Offering something extra goes before lowering the price.
  const offered = [
    ...promotions.filter((item) => item.active && item.type === "gift"),
    ...promotions.filter((item) => item.active && item.type !== "gift"),
  ];
  if (!offered.length) return null;

  return (
    <Card role="region" aria-label="Promociones" className="mb-3">
      <Card.Body>
        <h5>Promociones</h5>
        {offered.map((promotion) => {
          const reason = blockedReason(promotion.unavailableReasons);
          const gift = promotion.type === "gift";
          const quantity = units[promotion.id] ?? "1";
          const target = lines.some(
            (line) => String(line.key) === targets[promotion.id]
          )
            ? targets[promotion.id]
            : "";
          return (
            <div className="mb-2" key={promotion.id}>
              <div className="d-flex justify-content-between gap-2">
                <strong>{promotion.name}</strong>
                <span className="small text-muted">
                  {benefitText(promotion)}
                </span>
              </div>
              {reason && <div className="small text-danger">{reason}</div>}
              <InputGroup size="sm">
                {gift ? (
                  <Form.Control
                    type="number"
                    min={1}
                    step={1}
                    aria-label={`Unidades de ${promotion.name}`}
                    disabled={!!reason}
                    isInvalid={!isPositiveInteger(quantity)}
                    value={quantity}
                    onChange={(event) =>
                      setUnits({
                        ...units,
                        [promotion.id]: event.target.value,
                      })
                    }
                  />
                ) : (
                  <Form.Select
                    aria-label={`Aplicar ${promotion.name} a`}
                    value={target}
                    onChange={(event) =>
                      setTargets({
                        ...targets,
                        [promotion.id]: event.target.value,
                      })
                    }
                  >
                    <option value="">
                      Aplicar a toda la {atExpo ? "venta" : "cotización"}
                    </option>
                    {lines.map((line, index) => (
                      <option key={line.key} value={line.key}>
                        {index + 1}. {line.name}
                      </option>
                    ))}
                  </Form.Select>
                )}
                <Button
                  variant={gift ? "primary" : "outline-primary"}
                  aria-label={`Aplicar ${promotion.name}`}
                  disabled={!!reason || (gift && !isPositiveInteger(quantity))}
                  onClick={() =>
                    gift
                      ? onGift(promotion, quantity)
                      : onDiscount(promotion, target ? Number(target) : null)
                  }
                >
                  Aplicar
                </Button>
              </InputGroup>
            </div>
          );
        })}
      </Card.Body>
    </Card>
  );
};
