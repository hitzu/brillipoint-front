import React, { useId } from "react";
import styles from "@assets/css/contract-public.module.css";
import { emailHint, phoneHint } from "../utils/contractContact";

type Props = {
  /** What the client gets after confirming, in the section's own words. */
  description: string;
  /** Contacts registered in the contract, as masked by the API. */
  phone?: string;
  email?: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  canContinue: boolean;
  isAuthorizing: boolean;
  error: string | null;
};

const mutedText = { color: "var(--bp-brown-2)", fontSize: 13 };

/** The same door for every protected section of the public contract. */
export function ContractAccessForm({
  description,
  phone,
  email,
  value,
  onChange,
  onSubmit,
  canContinue,
  isAuthorizing,
  error,
}: Props) {
  const inputId = useId();
  const maskedPhone = phoneHint(phone);
  const maskedEmail = emailHint(email);

  return (
    <section className={styles.card} style={{ marginBottom: "1rem" }}>
      <div style={{ display: "grid", gap: "0.75rem" }}>
        <h2
          style={{
            margin: 0,
            color: "var(--bp-brown-1)",
            fontWeight: 900,
            fontSize: 18,
          }}
        >
          Confirma tu celular o correo
        </h2>
        <div style={mutedText}>{description}</div>
        <label
          htmlFor={inputId}
          style={{ color: "var(--bp-brown-1)", fontWeight: 800, fontSize: 14 }}
        >
          Celular o correo del contrato
        </label>
        <input
          id={inputId}
          className="form-control"
          type="text"
          inputMode="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Ej: 2222232323 o nombre@correo.com"
          value={value}
          disabled={isAuthorizing}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && canContinue) onSubmit();
          }}
        />
        {maskedPhone ? (
          <div style={mutedText}>
            Celular registrado en el contrato: {maskedPhone}
          </div>
        ) : null}
        {maskedEmail ? (
          <div style={mutedText}>
            Correo registrado en el contrato: {maskedEmail}
          </div>
        ) : null}
        {error ? (
          <div role="alert" style={{ color: "#b3261e", fontWeight: 800 }}>
            {error}
          </div>
        ) : null}
        <button
          type="button"
          className={styles.btnPrimary}
          onClick={onSubmit}
          disabled={isAuthorizing || !canContinue}
        >
          {isAuthorizing ? "Validando..." : "Continuar"}
        </button>
        <div style={mutedText}>
          ¿Ya no tienes ese celular o correo? Escríbenos por WhatsApp y lo
          actualizamos.
        </div>
      </div>
    </section>
  );
}
