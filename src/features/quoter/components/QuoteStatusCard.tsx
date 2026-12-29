import { useState } from "react";
import { Badge, Button, Card, Form, InputGroup } from "react-bootstrap";

import {
  cancelQuote,
  reactivateQuote,
  renewQuote,
} from "../../../api/services/quoterService";
import {
  expiryDay,
  formatDay,
  publicQuotePath,
  quoteStatus,
} from "../quoteStatus";
import type { SavedQuote } from "../types";
import { ConfirmModal } from "./ConfirmModal";
import {
  EMPTY_FOLLOW_UP,
  FollowUpFields,
  readFollowUp,
} from "./FollowUpFields";
import { QuoteLink } from "./QuoteLink";
import { DEFAULT_DAYS, INVALID_DAYS, isValidDays } from "./QuoteSave";

const CANCEL_ID = "cancel-quote";

interface Props {
  quote: SavedQuote;
  onChange: (quote: SavedQuote) => void;
}

export const QuoteStatusCard = ({ quote, onChange }: Props) => {
  const [days, setDays] = useState(DEFAULT_DAYS);
  const [confirming, setConfirming] = useState(false);
  // Kept when cancelling fails, so nothing has to be written again.
  const [cancellation, setCancellation] = useState(EMPTY_FOLLOW_UP);
  const [triedCancel, setTriedCancel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const cancelled = quote.status === "cancelled";
  const converted = quote.contractId !== null;
  const { label, variant } = converted
    ? { label: "Convertida en contrato", variant: "primary" }
    : quoteStatus(quote);

  const run = async (action: () => Promise<SavedQuote>) => {
    setConfirming(false);
    setBusy(true);
    setFailed(false);
    try {
      onChange(await action());
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const cancel = () => {
    const followUp = readFollowUp(cancellation, CANCEL_ID);
    setTriedCancel(!followUp);
    if (!followUp) return;
    run(async () => {
      const result = await cancelQuote(quote.id, followUp);
      setCancellation(EMPTY_FOLLOW_UP);
      return result;
    });
  };

  return (
    <Card role="region" aria-label="Vigencia y enlace" className="mb-3">
      <Card.Body>
        <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
          <Badge bg={variant}>{label}</Badge>
          {!cancelled && !converted && (
            <span>Precios válidos hasta el {formatDay(quote.validUntil)}.</span>
          )}
        </div>
        <div className="mb-3">
          <QuoteLink token={quote.token}>
            <a
              href={publicQuotePath(quote.token)}
              target="_blank"
              rel="noreferrer"
            >
              {converted ? "Ver reserva del cliente" : "Ver como cliente"}
            </a>
          </QuoteLink>
        </div>
        {!converted && (
          <div className="d-flex flex-wrap align-items-center gap-2">
            <InputGroup className="w-auto">
              <Form.Control
                type="number"
                min={0}
                max={365}
                aria-label="Días de vigencia"
                isInvalid={!isValidDays(days)}
                value={days}
                onChange={(event) => setDays(event.target.value)}
              />
              <Button
                disabled={busy || !isValidDays(days)}
                onClick={() =>
                  run(() =>
                    (cancelled ? reactivateQuote : renewQuote)(
                      quote.id,
                      Number(days)
                    )
                  )
                }
              >
                {cancelled ? "Reactivar" : "Renovar"}
              </Button>
            </InputGroup>
            <span className="small text-muted">
              {isValidDays(days)
                ? `Días desde hoy: vencerá el ${formatDay(expiryDay(Number(days)))}.`
                : INVALID_DAYS}
            </span>
            {!cancelled && (
              <Button
                className="ms-auto"
                variant="outline-danger"
                disabled={busy}
                onClick={() => {
                  setTriedCancel(false);
                  setConfirming(true);
                }}
              >
                Cancelar cotización
              </Button>
            )}
          </div>
        )}
        {failed && (
          <div className="small text-danger mt-2" role="alert">
            No se pudo actualizar la cotización.
          </div>
        )}
      </Card.Body>
      {confirming && (
        <ConfirmModal
          title="Cancelar cotización"
          message="El enlace dejará de mostrar precios. Podrás reactivarla."
          confirmLabel="Sí, cancelar"
          onConfirm={cancel}
          onCancel={() => setConfirming(false)}
        >
          <FollowUpFields
            id={CANCEL_ID}
            label="Motivo de la cancelación"
            draft={cancellation}
            tried={triedCancel}
            onChange={setCancellation}
          />
        </ConfirmModal>
      )}
    </Card>
  );
};
