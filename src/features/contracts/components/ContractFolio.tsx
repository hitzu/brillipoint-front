import { useState } from "react";
import Link from "next/link";
import { Button } from "react-bootstrap";
import { copyText } from "../../brand-manual/utils/clipboard";
import styles from "./ContractFolio.module.css";

type Props = { sku: string; token: string };

/** The folio opens the customer's reservation; the icon copies its link. */
export const ContractFolio = ({ sku, token }: Props) => {
  const [message, setMessage] = useState("");
  const path = `/reserva/${token}`;

  const copy = async () => {
    const url = `${window.location.origin}${path}`;
    setMessage(
      (await copyText(url))
        ? "Enlace copiado."
        : `No se pudo copiar el enlace: ${url}`,
    );
  };

  return (
    <div className={`${styles.folio} text-break text-wrap`}>
      <div className="d-flex align-items-center gap-1">
        <Link
          href={path}
          target="_blank"
          title="Abrir la reserva del cliente"
        >
          {sku}
        </Link>
        <Button
          variant="link"
          className="avtar flex-shrink-0 text-decoration-none"
          aria-label={`Copiar enlace de la reserva ${sku}`}
          title="Copiar enlace de la reserva"
          onClick={copy}
        >
          <i className="ti ti-copy f-20" aria-hidden="true" />
        </Button>
      </div>
      <p role="status" className="mb-0 small">
        {message}
      </p>
    </div>
  );
};
