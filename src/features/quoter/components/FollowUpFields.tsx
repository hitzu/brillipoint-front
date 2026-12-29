import { Form } from "react-bootstrap";

import { FOLLOW_UP_REASON_LABELS } from "../leadTracking";
import type { FollowUpInput, FollowUpReason } from "../types";

export interface FollowUpDraft {
  reason: FollowUpReason | "";
  comment: string;
}

export const EMPTY_FOLLOW_UP: FollowUpDraft = { reason: "", comment: "" };

/** What to send, or null after taking the seller to the missing reason. */
export const readFollowUp = (
  { reason, comment }: FollowUpDraft,
  id: string
): FollowUpInput | null => {
  if (!reason) {
    document.getElementById(`${id}-reason`)?.focus();
    return null;
  }
  return { reason, comment: comment.trim() || null };
};

interface Props {
  id: string;
  label: string;
  draft: FollowUpDraft;
  /** The seller already tried to send it. */
  tried: boolean;
  onChange: (draft: FollowUpDraft) => void;
}

export const FollowUpFields = ({
  id,
  label,
  draft,
  tried,
  onChange,
}: Props) => {
  const missing = tried && !draft.reason;
  return (
    <>
      <Form.Group controlId={`${id}-reason`} className="mb-2">
        <Form.Label>{label}</Form.Label>
        <Form.Select
          value={draft.reason}
          isInvalid={missing}
          aria-invalid={missing ? true : undefined}
          aria-describedby={missing ? `${id}-reason-error` : undefined}
          onChange={(event) =>
            onChange({
              ...draft,
              reason: event.target.value as FollowUpDraft["reason"],
            })
          }
        >
          <option value="">Elige el motivo</option>
          {Object.entries(FOLLOW_UP_REASON_LABELS).map(([reason, text]) => (
            <option key={reason} value={reason}>
              {text}
            </option>
          ))}
        </Form.Select>
        {missing && (
          <Form.Text id={`${id}-reason-error`} className="text-danger">
            Elige el motivo.
          </Form.Text>
        )}
      </Form.Group>
      <Form.Group controlId={`${id}-comment`}>
        <Form.Label>Comentario (opcional)</Form.Label>
        <Form.Control
          as="textarea"
          rows={2}
          maxLength={1000}
          value={draft.comment}
          onChange={(event) =>
            onChange({ ...draft, comment: event.target.value })
          }
        />
      </Form.Group>
    </>
  );
};
