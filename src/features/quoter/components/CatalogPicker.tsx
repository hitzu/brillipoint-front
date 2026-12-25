import { useRef, useState } from "react";
import { Button, Form, InputGroup, ListGroup } from "react-bootstrap";

import type { CatalogProduct, CatalogService } from "../../catalog/types";
import { formatPrice, matchesSearch } from "../../catalog/utils";
import styles from "./QuoteBuilder.module.css";
import {
  DraftLine,
  isPositiveInteger,
  productLine,
  serviceLine,
} from "../quoteModel";

const MIN_SEARCH = 3;

interface Props {
  products: CatalogProduct[];
  services: CatalogService[];
  /** Shows results over the page, only while searching. */
  searchOnly?: boolean;
  onAdd: (line: DraftLine) => void;
}

export const CatalogPicker = ({
  products,
  services,
  searchOnly,
  onAdd,
}: Props) => {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const [quantities, setQuantities] = useState<Record<string, string>>({});

  const items = [
    ...services
      .filter((service) => service.active)
      .map((service) => ({
        id: `service-${service.id}`,
        kind: "Servicio",
        item: service,
        blocked: !service.availableForSale,
        toLine: (quantity: string) => serviceLine(service, quantity),
      })),
    ...products
      .filter((product) => product.active)
      .map((product) => ({
        id: `product-${product.id}`,
        kind: "Producto",
        item: product,
        blocked: false,
        toLine: (quantity: string) => productLine(product, quantity),
      })),
  ].filter(({ item }) => matchesSearch(item.name, search.trim()));

  const add = (line: DraftLine) => {
    onAdd(line);
    if (!searchOnly) return;
    setSearch("");
    setAdded(line.name);
    inputRef.current?.focus();
  };

  const results = (
    <>
      {!items.length && (
        <p className="text-muted">Nada coincide con la búsqueda.</p>
      )}
      <ListGroup>
        {items.map(({ id, kind, item, blocked, toLine }) => {
          const quantity = quantities[id] ?? "1";
          return (
            <ListGroup.Item key={id}>
              <div className="d-flex justify-content-between gap-2">
                <strong>{item.name}</strong>
                <span>{formatPrice(item.suggestedPrice)}</span>
              </div>
              <div className="small text-muted">{kind}</div>
              <div className="small mb-2">{item.description}</div>
              {blocked && (
                <div className="small text-danger mb-2">
                  Tiene un producto incluido desactivado.
                </div>
              )}
              <InputGroup size="sm">
                <Form.Control
                  type="number"
                  min={1}
                  step={1}
                  aria-label={`Cantidad de ${item.name} para agregar`}
                  disabled={blocked}
                  isInvalid={!isPositiveInteger(quantity)}
                  value={quantity}
                  onChange={(event) =>
                    setQuantities({ ...quantities, [id]: event.target.value })
                  }
                />
                <Button
                  aria-label={`Agregar ${item.name}`}
                  disabled={blocked || !isPositiveInteger(quantity)}
                  onClick={() => {
                    add(toLine(quantity));
                    setQuantities({ ...quantities, [id]: "1" });
                  }}
                >
                  Agregar
                </Button>
              </InputGroup>
            </ListGroup.Item>
          );
        })}
      </ListGroup>
    </>
  );

  const input = (
    <Form.Control
      ref={inputRef}
      className={searchOnly ? undefined : "mb-3"}
      type="search"
      aria-label="Buscar producto o servicio"
      placeholder="Buscar producto o servicio"
      value={search}
      onChange={(event) => {
        setSearch(event.target.value);
        setOpen(true);
        setAdded("");
      }}
    />
  );

  if (!searchOnly)
    return (
      <>
        {input}
        {results}
      </>
    );

  const typed = search.trim().length;
  return (
    <div
      className="position-relative"
      onFocus={() => setOpen(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
      }}
    >
      {input}
      <div role="status" className="small text-muted">
        {added && `Se agregó «${added}».`}
        {open &&
          typed > 0 &&
          typed < MIN_SEARCH &&
          `Escribe al menos ${MIN_SEARCH} letras.`}
      </div>
      {open && typed >= MIN_SEARCH && (
        // Focusable so a click between results does not close them.
        <div className={styles.results} tabIndex={-1}>
          {results}
        </div>
      )}
    </div>
  );
};
