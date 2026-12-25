import { useId, useState } from "react";

import { formatPrice } from "../../catalog/utils";
import { packagePrice, packagePromotion } from "../quoteModel";
import type { QuoterPromotion, QuoteTemplate } from "../types";
import styles from "./QuoteBuilder.module.css";

interface Props {
  templates: QuoteTemplate[];
  /** Given where a package applies its promotion. */
  promotions?: QuoterPromotion[];
  /** The seller can hide the cards; at the expo they stay in view. */
  collapsible?: boolean;
  onLoad: (id: number) => void;
}

export const TemplateLoader = ({
  templates,
  promotions,
  collapsible = false,
  onLoad,
}: Props) => {
  const [open, setOpen] = useState(true);
  const cardsId = useId();
  const active = templates.filter((template) => template.active);
  if (!active.length) return null;
  const shown = !collapsible || open;

  return (
    <>
      {collapsible && (
        <button
          type="button"
          className="btn btn-link px-0 mb-1"
          aria-expanded={open}
          aria-controls={cardsId}
          onClick={() => setOpen(!open)}
        >
          Paquetes
          <i
            aria-hidden="true"
            className={`ms-2 ph ${open ? "ph-caret-up" : "ph-caret-down"}`}
          />
        </button>
      )}
      <section
        id={cardsId}
        aria-label="Paquetes"
        hidden={!shown}
        className={`${styles.cards} py-0 mb-3`}
      >
        {active.map((template) => {
          const promotion =
            promotions && packagePromotion(template, promotions).promotion;
          return (
            <button
              key={template.id}
              type="button"
              className="btn btn-outline-primary text-start"
              onClick={() => onLoad(template.id)}
            >
              <span className="d-block fw-bold">{template.name}</span>
              <span className="d-block">
                {formatPrice(packagePrice(template))}
              </span>
              {promotion && (
                <span className="d-block small">{promotion.name}</span>
              )}
            </button>
          );
        })}
      </section>
    </>
  );
};
