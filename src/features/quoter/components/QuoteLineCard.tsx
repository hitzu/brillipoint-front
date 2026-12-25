import { useState } from "react";
import { Button, Card, Col, Form, Row } from "react-bootstrap";

import { ComponentsField } from "../../catalog/components/ComponentsField";
import type { CatalogProduct } from "../../catalog/types";
import { formatPrice } from "../../catalog/utils";
import {
  DraftLine,
  isMoneyOrEmpty,
  isPositiveInteger,
  isWholeOrEmpty,
} from "../quoteModel";
import type { QuoteLineResult, QuoteWarning } from "../types";
import { AdjustmentsField } from "./AdjustmentsField";

export const warningText: Record<QuoteWarning["code"], string> = {
  PRICE_MISSING: "Falta el precio de venta.",
  GIFT_CAPPED: "Las unidades de regalo superan la cantidad.",
  DISCOUNT_CAPPED:
    "El descuento supera el importe; se aplica solo lo disponible.",
};

interface Props {
  line: DraftLine;
  products: CatalogProduct[];
  result: QuoteLineResult | undefined;
  warnings: QuoteWarning[];
  /** A template keeps products and quantities, never the negotiation. */
  forTemplate?: boolean;
  /** Lists what is included and opens its controls on demand. */
  compactIncluded?: boolean;
  /** Gifts and discounts come from promotions and the summary. */
  negotiatedElsewhere?: boolean;
  onChange: (line: DraftLine) => void;
  onRemove: () => void;
}

export const QuoteLineCard = ({
  line,
  products,
  result,
  warnings,
  forTemplate = false,
  compactIncluded = false,
  negotiatedElsewhere = false,
  onChange,
  onRemove,
}: Props) => {
  const patch = (changes: Partial<DraftLine>) =>
    onChange({ ...line, ...changes });
  const units = isPositiveInteger(line.quantity) ? Number(line.quantity) : 0;
  const negotiable = !forTemplate && !line.blocked;
  const giftUnits = Number(line.giftUnits);
  // A courtesy is given away whole, whatever its quantity.
  const courtesy = !!line.promotional && line.giftUnits === line.quantity;
  const field = (name: string) => `line-${line.key}-${name}`;
  const [editingIncluded, setEditingIncluded] = useState(false);

  return (
    <Card role="region" aria-label={line.name} className="mb-3">
      <Card.Body>
        <div className="d-flex justify-content-between gap-2 mb-2">
          <h6 className="mb-0">{line.name}</h6>
          <Button
            size="sm"
            variant="outline-danger"
            aria-label={`Quitar renglón ${line.name}`}
            onClick={onRemove}
          >
            Quitar
          </Button>
        </div>
        <Row className="g-2 mb-2">
          <Col xs={4}>
            <Form.Group controlId={field("quantity")}>
              <Form.Label>Cantidad</Form.Label>
              <Form.Control
                type="number"
                min={1}
                step={1}
                isInvalid={!isPositiveInteger(line.quantity)}
                value={line.quantity}
                onChange={(event) =>
                  patch({
                    quantity: event.target.value,
                    ...(negotiatedElsewhere &&
                      courtesy && { giftUnits: event.target.value }),
                  })
                }
              />
              <Form.Control.Feedback type="invalid">
                Escribe un entero mayor que cero.
              </Form.Control.Feedback>
            </Form.Group>
          </Col>
          {negotiable && (
            <>
              <Col xs={4}>
                <Form.Group controlId={field("price")}>
                  <Form.Label>Precio de venta</Form.Label>
                  <Form.Control
                    type="number"
                    min={0}
                    isInvalid={!isMoneyOrEmpty(line.unitPrice)}
                    value={line.unitPrice}
                    onChange={(event) =>
                      patch({ unitPrice: event.target.value })
                    }
                  />
                  {line.unitPrice === "" && (
                    <Form.Text className="text-danger">
                      Captura el precio de venta.
                    </Form.Text>
                  )}
                </Form.Group>
              </Col>
              {!negotiatedElsewhere && (
                <Col xs={4}>
                  <Form.Group controlId={field("gift")}>
                    <Form.Label>Unidades de regalo</Form.Label>
                    <Form.Control
                      type="number"
                      min={0}
                      step={1}
                      isInvalid={!isWholeOrEmpty(line.giftUnits)}
                      value={line.giftUnits}
                      onChange={(event) =>
                        patch({ giftUnits: event.target.value })
                      }
                    />
                  </Form.Group>
                </Col>
              )}
            </>
          )}
        </Row>
        {line.blocked && (
          <div className="small text-danger mb-2">
            No se puede vender. {line.blocked}
          </div>
        )}
        {negotiable && (
          <>
            {negotiatedElsewhere && giftUnits > 0 && (
              <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
                <span>
                  {line.promotionName && `${line.promotionName} · `}
                  {giftUnits} de regalo
                </span>
                {!courtesy && (
                  <Button
                    size="sm"
                    variant="outline-secondary"
                    onClick={() =>
                      patch({
                        giftUnits: "",
                        promotional: false,
                        promotionName: undefined,
                      })
                    }
                  >
                    Quitar regalo
                  </Button>
                )}
              </div>
            )}
            <AdjustmentsField
              label="Descuento al concepto"
              removeLabel="descuento"
              adjustments={line.discounts}
              amounts={result?.discounts}
              appliedOnly={negotiatedElsewhere}
              onChange={(discounts) => patch({ discounts })}
            />
            {warnings.map((warning, index) =>
              warning.code === "PRICE_MISSING" ? null : (
                <div className="small text-warning" role="alert" key={index}>
                  {warningText[warning.code]}
                </div>
              )
            )}
            <div className="d-flex justify-content-end gap-3 my-2">
              {result && result.gift > 0 && (
                <span>Cortesía −{formatPrice(result.gift)}</span>
              )}
              <strong>Importe: {formatPrice(result?.total ?? null)}</strong>
            </div>
          </>
        )}
        {line.serviceId !== null && (
          <>
            <p className="small text-muted mb-1">
              Incluido sin cargo, por cada unidad. Cambiarlo no modifica el
              precio.
            </p>
            {compactIncluded ? (
              <>
                <ul aria-label="Incluido sin cargo" className="mb-2">
                  {line.components.map((row, index) => (
                    <li key={index}>
                      {row.productId !== null
                        ? `${row.quantity} × ${row.name}`
                        : row.text}
                    </li>
                  ))}
                  {!line.components.length && (
                    <li className="text-muted list-unstyled">
                      No incluye nada.
                    </li>
                  )}
                </ul>
                <Button
                  size="sm"
                  variant="outline-secondary"
                  className="mb-2"
                  aria-expanded={editingIncluded}
                  aria-controls={field("included")}
                  onClick={() => setEditingIncluded(!editingIncluded)}
                >
                  Editar lo incluido
                </Button>
                <div id={field("included")} hidden={!editingIncluded}>
                  {editingIncluded && (
                    <>
                      <ComponentsField
                        rows={line.components}
                        products={products}
                        addProductLabel="Agregar incluido"
                        stacked
                        onChange={(components) =>
                          patch({ components, customized: true })
                        }
                      />
                      <p className="small text-muted">
                        ¿Se cobra? Agrégalo desde el buscador
                      </p>
                    </>
                  )}
                </div>
              </>
            ) : (
              <ComponentsField
                rows={line.components}
                products={products}
                addProductLabel="Agregar incluido"
                onChange={(components) =>
                  patch({ components, customized: true })
                }
                detail={line.detail}
                onDetailChange={(detail) => patch({ detail })}
              />
            )}
            {units > 1 && (
              <>
                <p className="mb-1">Entrega en total ({units} unidades)</p>
                <ul aria-label="Entrega en total">
                  {line.components.map((row, index) => (
                    <li key={index}>
                      {row.productId !== null
                        ? `${units * Number(row.quantity)} × ${row.name}`
                        : `${units} × ${row.text}`}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </Card.Body>
    </Card>
  );
};
