import { useState } from "react";
import { Button, Card } from "react-bootstrap";

import { addQuoteFollowUp } from "../../../api/services/quoterService";
import { FOLLOW_UP_REASON_LABELS } from "../leadTracking";
import { formatMoment } from "../quoteStatus";
import type { SavedQuote } from "../types";
import {
  EMPTY_FOLLOW_UP,
  FollowUpFields,
  readFollowUp,
} from "./FollowUpFields";

interface Props {
  quote: SavedQuote;
  onChange: (quote: SavedQuote) => void;
}

const FIELDS_ID = "follow-up";

export const QuoteFollowUps = ({ quote, onChange }: Props) => {
  const [draft, setDraft] = useState(EMPTY_FOLLOW_UP);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<"saved" | "failed" | null>(null);

  const save = async () => {
    setOutcome(null);
    const followUp = readFollowUp(draft, FIELDS_ID);
    setTried(!followUp);
    if (!followUp) return;
    setBusy(true);
    try {
      onChange(await addQuoteFollowUp(quote.id, followUp));
      setDraft(EMPTY_FOLLOW_UP);
      setOutcome("saved");
    } catch {
      setOutcome("failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card role="region" aria-label="Seguimiento" className="mb-3">
      <Card.Body>
        <h5>Seguimiento</h5>
        {quote.contractId === null && (
          <div className="mb-3">
            <FollowUpFields
              id={FIELDS_ID}
              label="¿Qué contestó el cliente?"
              draft={draft}
              tried={tried}
              onChange={setDraft}
            />
            <Button className="mt-2" disabled={busy} onClick={save}>
              Registrar seguimiento
            </Button>
            {outcome === "saved" && (
              <div className="small text-success mt-2" role="status">
                Seguimiento registrado.
              </div>
            )}
            {outcome === "failed" && (
              <div className="small text-danger mt-2" role="alert">
                No se pudo registrar el seguimiento.
              </div>
            )}
          </div>
        )}
        {quote.followUps.length ? (
          <ul className="list-unstyled mb-0">
            {quote.followUps.map((entry) => (
              <li key={entry.id} className="border-top py-2">
                <strong>{FOLLOW_UP_REASON_LABELS[entry.reason]}</strong>
                {entry.comment && (
                  <div className="text-break">{entry.comment}</div>
                )}
                <div className="small text-muted">
                  {formatMoment(entry.createdAt)} · {entry.author}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted mb-0">Sin seguimiento.</p>
        )}
      </Card.Body>
    </Card>
  );
};
