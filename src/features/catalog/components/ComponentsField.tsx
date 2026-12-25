import { useRef, useState } from "react";
import { Button, Form, InputGroup } from "react-bootstrap";

import type { CatalogProduct } from "../types";

export interface ComponentRow {
  productId: number | null;
  name: string;
  quantity: string | number;
  text: string;
}

export const detailRow = (text: string): ComponentRow => ({
  productId: null,
  name: "",
  quantity: "",
  text,
});

/** What the service itself includes goes before its catalogue products. */
export const detailsFirst = (rows: ComponentRow[]) => [
  ...rows.filter((row) => row.productId === null),
  ...rows.filter((row) => row.productId !== null),
];

/** Lines left after typing `text` over the selection of the input. */
const linesWith = (input: HTMLInputElement, text: string) => {
  const start = input.selectionStart ?? input.value.length;
  const end = input.selectionEnd ?? start;
  return `${input.value.slice(0, start)}${text}${input.value.slice(end)}`
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
};

interface Props {
  rows: ComponentRow[];
  products: CatalogProduct[];
  onChange: (rows: ComponentRow[]) => void;
  detail?: string;
  /** Without it no new details are offered, only the existing ones. */
  onDetailChange?: (detail: string) => void;
  addProductLabel?: string;
  /** Puts each button under its field, for narrow places. */
  stacked?: boolean;
  /** Shows details and products apart; expects and returns the rows details first. */
  grouped?: boolean;
}

export const ComponentsField = ({
  rows,
  products,
  onChange: onRowsChange,
  detail = "",
  onDetailChange,
  addProductLabel = "Agregar producto",
  stacked = false,
  grouped = false,
}: Props) => {
  const onChange = (next: ComponentRow[]) => onRowsChange(grouped ? detailsFirst(next) : next);
  const Group = stacked ? "div" : InputGroup;
  const groupClass = stacked ? "mb-2 d-grid gap-1" : "mb-2";
  const [productId, setProductId] = useState("");

  const update = (index: number, patch: Partial<ComponentRow>) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const addProduct = () => {
    const product = products.find((item) => item.id === Number(productId));
    if (!product) return;
    onChange([...rows, { productId: product.id, name: product.name, quantity: 1, text: "" }]);
    setProductId("");
  };

  const newDetail = useRef<HTMLInputElement>(null);
  const focusNext = useRef<number | null>(null);

  const addDetail = () => {
    if (!detail.trim()) return;
    onChange([...rows, detailRow(detail.trim())]);
    onDetailChange?.("");
  };

  /** Each line of a detail is its own option. */
  const split = (index: number, lines: string[]) => {
    focusNext.current = index + lines.length - 1;
    onChange([...rows.slice(0, index), ...lines.map(detailRow), ...rows.slice(index + 1)]);
  };

  const renderRow = (row: ComponentRow, index: number) => (
    <Group className={groupClass} key={index}>
      {row.productId !== null ? (
        <>
          {stacked ? (
            <span className="fw-semibold">{row.name}</span>
          ) : (
            <InputGroup.Text className="flex-grow-1">{row.name}</InputGroup.Text>
          )}
          <Form.Control
            type="number"
            min={1}
            step={1}
            aria-label={`Cantidad de ${row.name}`}
            value={row.quantity}
            onChange={(event) => update(index, { quantity: event.target.value })}
          />
        </>
      ) : (
        <Form.Control
          aria-label={`Detalle ${index + 1}`}
          value={row.text}
          ref={(input: HTMLInputElement | null) => {
            if (!input || focusNext.current !== index) return;
            focusNext.current = null;
            input.focus();
            input.setSelectionRange(0, 0);
          }}
          onChange={(event) => update(index, { text: event.target.value })}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            const lines = linesWith(event.currentTarget as HTMLInputElement, "\n");
            if (lines.length > 1) split(index, lines);
            else newDetail.current?.focus();
          }}
          onPaste={(event) => {
            const text = event.clipboardData.getData("text");
            const lines = linesWith(event.currentTarget as HTMLInputElement, text);
            if (lines.length < 2) return;
            event.preventDefault();
            split(index, lines);
          }}
        />
      )}
      <Button
        variant="outline-secondary"
        aria-label={`Quitar ${row.productId !== null ? row.name : `detalle ${index + 1}`}`}
        onClick={() => onChange(rows.filter((_, i) => i !== index))}
      >
        Quitar
      </Button>
    </Group>
  );

  const productPicker = (
    <Group className={groupClass}>
      <Form.Select
        aria-label="Producto a incluir"
        value={productId}
        onChange={(event) => setProductId(event.target.value)}
      >
        <option value="">Elige un producto</option>
        {products
          .filter((product) => product.active)
          .map((product) => (
            <option key={product.id} value={product.id}>
              {product.name}
            </option>
          ))}
      </Form.Select>
      <Button variant="outline-primary" onClick={addProduct}>
        {addProductLabel}
      </Button>
    </Group>
  );

  const newDetailField = onDetailChange && (
    <Group className={stacked ? "d-grid gap-1" : undefined}>
      <Form.Control
        ref={newDetail}
        aria-label="Detalle descriptivo"
        placeholder="Ej. 1 persona atendiendo"
        value={detail}
        onChange={(event) => onDetailChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          addDetail();
        }}
        onPaste={(event) => {
          const text = event.clipboardData.getData("text");
          const lines = linesWith(event.currentTarget as HTMLInputElement, text);
          if (lines.length < 2) return;
          event.preventDefault();
          onChange([...rows, ...lines.map(detailRow)]);
          onDetailChange("");
        }}
      />
      <Button variant="outline-primary" onClick={addDetail}>
        Agregar detalle
      </Button>
    </Group>
  );

  if (grouped) {
    const details = rows.filter((row) => row.productId === null).length;
    return (
      <>
        <fieldset className="mb-4">
          <legend className="fs-6 mb-1">Detalles del servicio</legend>
          <p className="small text-muted mb-2">
            Lo que siempre va con el servicio. Cada detalle se muestra como una opción separada en
            la cotización y la reserva. Presiona Enter dentro de un detalle para dividirlo en dos.
          </p>
          {rows.slice(0, details).map(renderRow)}
          {newDetailField}
        </fieldset>
        <fieldset className="mb-3">
          <legend className="fs-6 mb-1">Productos incluidos</legend>
          <p className="small text-muted mb-2">
            Extras del catálogo que entregas con el servicio. Ya van dentro de su precio.
          </p>
          {rows.slice(details).map((row, index) => renderRow(row, details + index))}
          {productPicker}
        </fieldset>
      </>
    );
  }

  return (
    <fieldset className="mb-3">
      <legend className="fs-6">Qué incluye</legend>
      {rows.map(renderRow)}
      {productPicker}
      {newDetailField}
    </fieldset>
  );
};
