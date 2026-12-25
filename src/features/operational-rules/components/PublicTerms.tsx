import type { Ref } from "react";
import styles from "@assets/css/contract-public.module.css";

import type { PublicRule } from "../types";

const preLine = { whiteSpace: "pre-line" } as const;

/** Client-facing terms, shared by the public quote and the contract. */
export const PublicTerms = ({
  rules,
  listRef,
}: {
  rules: PublicRule[];
  listRef?: Ref<HTMLOListElement>;
}) => (
  <div className={styles.card}>
    <h2 className={styles.sectionTitle}>Términos y condiciones</h2>
    {rules.length === 0 ? (
      <p className={styles.termsIntro}>
        No hay términos y condiciones que mostrar.
      </p>
    ) : (
      <ol ref={listRef} className={styles.termsList}>
        {rules.map((rule) => (
          <li key={rule.number} className={styles.termsItem}>
            <h3 className={`h6 mb-1 ${styles.termTitle}`}>
              {rule.number}. {rule.title}
            </h3>
            <div style={preLine}>{rule.content}</div>
            {rule.example && (
              <div className="small text-muted mt-1" style={preLine}>
                <strong>Ejemplo:</strong> {rule.example}
              </div>
            )}
            {rule.summary && (
              <div className="small text-muted mt-1" style={preLine}>
                <strong>En pocas palabras:</strong> {rule.summary}
              </div>
            )}
          </li>
        ))}
      </ol>
    )}
  </div>
);
