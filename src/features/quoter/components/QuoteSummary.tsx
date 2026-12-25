import { useState } from "react";
import {
  Alert,
  Button,
  Card,
  Form,
  InputGroup,
  Spinner,
} from "react-bootstrap";

import { formatPrice } from "../../catalog/utils";
import { DraftAdjustment, nextKey } from "../quoteModel";
import type { QuoteResult } from "../types";
import { AdjustmentsField } from "./AdjustmentsField";
import { warningText } from "./QuoteLineCard";

interface Props {
  /** Expo keeps the final price open and every row of the breakdown. */
  atExpo?: boolean;
  empty: boolean;
  invalid: boolean;
  result: QuoteResult | null;
  lastResult: QuoteResult | null;
  failed: boolean;
  onRetry: () => void;
  discounts: DraftAdjustment[];
  onChange: (discounts: DraftAdjustment[]) => void;
}

const sum = (values: number[]) =>
  values.reduce((total, value) => total + Math.round(value * 100), 0) / 100;

export const QuoteSummary = ({
  atExpo = false,
  empty,
  invalid,
  result,
  lastResult,
  failed,
  onRetry,
  discounts,
  onChange,
}: Props) => {
  const [changesFinal, setChangesFinal] = useState(false);
  const [finalPrice, setFinalPrice] = useState("");
  const [finalError, setFinalError] = useState("");
  const shown = result ?? lastResult;

  const fixFinalPrice = () => {
    if (!result) return;
    if (
      finalPrice === "" ||
      Number(finalPrice) < 0 ||
      Number(finalPrice) >= result.total
    ) {
      setFinalError("El precio final debe ser menor que el total actual.");
      return;
    }
    const value = Math.round((result.total - Number(finalPrice)) * 100) / 100;
    onChange([
      ...discounts,
      { key: nextKey(), type: "amount", value: String(value) },
    ]);
    setFinalPrice("");
    setFinalError("");
  };

  const toggleFinalPrice = () => {
    setChangesFinal(!changesFinal);
    setFinalPrice("");
    setFinalError("");
  };

  const rows =
    shown &&
    [
      {
        label: "Cortesías",
        sign: "−",
        value: sum(shown.lines.map((line) => line.gift)),
      },
      {
        label: "Descuentos",
        sign: "−",
        value: sum([
          ...shown.lines.flatMap((line) => line.discounts),
          ...shown.discounts,
        ]),
      },
      { label: "Ahorro", sign: "", value: shown.savings },
    ].filter(({ value }) => atExpo || value > 0);

  return (
    <Card role="region" aria-label="Resumen">
      <Card.Body>
        <h5>Resumen</h5>
        {empty && (
          <p className="text-muted">
            Agrega productos o servicios para ver el total.
          </p>
        )}
        {invalid && (
          <Alert variant="warning">
            Corrige los campos marcados para calcular el total.
          </Alert>
        )}
        {failed && (
          <Alert variant="danger">
            <span className="me-2">No pudimos calcular el total.</span>
            <Button size="sm" variant="outline-danger" onClick={onRetry}>
              Reintentar
            </Button>
          </Alert>
        )}
        <AdjustmentsField
          label="Descuento al total"
          removeLabel="descuento al total"
          adjustments={discounts}
          amounts={result?.discounts}
          onChange={onChange}
        />
        {result?.warnings.some(
          (warning) =>
            warning.code === "DISCOUNT_CAPPED" && warning.line === undefined
        ) && (
          <div className="small text-warning" role="alert">
            {warningText.DISCOUNT_CAPPED}
          </div>
        )}
        {!atExpo && (
          <Form.Check
            id="change-final-price"
            className="mb-2"
            label="Alterar precio final"
            checked={changesFinal}
            onChange={toggleFinalPrice}
          />
        )}
        {(atExpo || changesFinal) && (
          <InputGroup className="mb-1">
            <Form.Control
              type="number"
              min={0}
              aria-label="Precio final"
              placeholder="Precio final"
              value={finalPrice}
              onChange={(event) => setFinalPrice(event.target.value)}
            />
            <Button
              variant="outline-primary"
              disabled={!result?.complete}
              onClick={fixFinalPrice}
            >
              Fijar precio
            </Button>
          </InputGroup>
        )}
        {finalError && (
          <div className="small text-danger mb-2">{finalError}</div>
        )}
        {rows && (
          <div className={result ? "mt-3" : "mt-3 opacity-50"}>
            <div className="d-flex justify-content-between">
              <span>{atExpo ? "Importe inicial" : "Importe"}</span>
              <span>{formatPrice(shown.initial)}</span>
            </div>
            {rows.map(({ label, sign, value }) => (
              <div className="d-flex justify-content-between" key={label}>
                <span>{label}</span>
                <span>
                  {sign}
                  {formatPrice(value)}
                </span>
              </div>
            ))}
            <div className="d-flex justify-content-between fs-4 fw-bold">
              <span>Total a pagar</span>
              <span data-testid="quote-total">{formatPrice(shown.total)}</span>
            </div>
            {!shown.complete && (
              <div className="text-danger">
                Total incompleto: falta capturar precios.
              </div>
            )}
          </div>
        )}
        {!empty && !invalid && !failed && !result && (
          <div role="status">
            <Spinner animation="border" size="sm" className="me-2" />
            Actualizando total…
          </div>
        )}
      </Card.Body>
    </Card>
  );
};
