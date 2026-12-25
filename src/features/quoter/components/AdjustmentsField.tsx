import { useState } from "react";
import { Button, Form, InputGroup } from "react-bootstrap";

import { formatPrice } from "../../catalog/utils";
import { DraftAdjustment, nextKey } from "../quoteModel";
import type { AdjustmentType } from "../types";
import styles from "./QuoteBuilder.module.css";

interface Props {
  label: string;
  removeLabel: string;
  adjustments: DraftAdjustment[];
  amounts: number[] | undefined;
  /** Shows what was applied without offering another one. */
  appliedOnly?: boolean;
  onChange: (adjustments: DraftAdjustment[]) => void;
}

export const AdjustmentsField = ({
  label,
  removeLabel,
  adjustments,
  amounts,
  appliedOnly = false,
  onChange,
}: Props) => {
  const [type, setType] = useState<AdjustmentType>("amount");
  const [value, setValue] = useState("");

  const add = () => {
    if (value === "" || Number(value) < 0) return;
    onChange([...adjustments, { key: nextKey(), type, value }]);
    setValue("");
  };

  return (
    <div className="mb-2">
      {adjustments.map((adjustment, index) => (
        <InputGroup className="mb-2" key={adjustment.key}>
          <InputGroup.Text>
            {adjustment.label && `${adjustment.label} · `}
            {adjustment.type === "percent" ? "%" : "$"}
          </InputGroup.Text>
          <Form.Control
            type="number"
            min={0}
            className={styles.adjustmentValue}
            aria-label={`${removeLabel} ${index + 1}`}
            isInvalid={adjustment.value === "" || Number(adjustment.value) < 0}
            value={adjustment.value}
            onChange={(event) =>
              onChange(
                adjustments.map((item) =>
                  item.key === adjustment.key
                    ? { ...item, value: event.target.value }
                    : item
                )
              )
            }
          />
          {amounts && (
            <InputGroup.Text>
              −{formatPrice(amounts[index] ?? 0)}
            </InputGroup.Text>
          )}
          <Button
            variant="outline-secondary"
            aria-label={`Quitar ${removeLabel} ${index + 1}`}
            onClick={() =>
              onChange(
                adjustments.filter((item) => item.key !== adjustment.key)
              )
            }
          >
            Quitar
          </Button>
        </InputGroup>
      ))}
      {!appliedOnly && (
        <InputGroup>
          <Form.Select
            aria-label={`Tipo de ${label.toLowerCase()}`}
            value={type}
            onChange={(event) => setType(event.target.value as AdjustmentType)}
          >
            <option value="amount">Monto</option>
            <option value="percent">Porcentaje</option>
          </Form.Select>
          <Form.Control
            type="number"
            min={0}
            aria-label={label}
            placeholder={label}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              add();
            }}
          />
          <Button variant="outline-primary" onClick={add}>
            Descontar
          </Button>
        </InputGroup>
      )}
    </div>
  );
};
