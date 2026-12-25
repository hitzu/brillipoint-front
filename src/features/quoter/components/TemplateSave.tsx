import { useState } from "react";
import { Button, Card, Form } from "react-bootstrap";

import {
  createQuoteTemplate,
  updateQuoteTemplate,
} from "../../../api/services/quoterService";
import {
  canSaveAsTemplate,
  DraftLine,
  isPositiveInteger,
  toTemplateItems,
} from "../quoteModel";
import type { QuoterPromotion, QuoteTemplate } from "../types";
import { ConfirmModal } from "./ConfirmModal";

/** The Expo promotion being edited, as typed. */
export interface ExpoPromotion {
  promotionId: string;
  units: string;
}

interface Props {
  lines: DraftLine[];
  name: string;
  loaded: QuoteTemplate | undefined;
  promotions: QuoterPromotion[];
  expo: ExpoPromotion;
  onNameChange: (name: string) => void;
  onExpoChange: (expo: ExpoPromotion) => void;
  onSaved: (template: QuoteTemplate) => void;
}

export const TemplateSave = ({
  lines,
  name,
  loaded,
  promotions,
  expo,
  onNameChange,
  onExpoChange,
  onSaved,
}: Props) => {
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [outcome, setOutcome] = useState<"saved" | "failed" | null>(null);
  const trimmed = name.trim();
  const chosen = promotions.find(
    (promotion) => String(promotion.id) === expo.promotionId
  );
  const isGift = chosen?.type === "gift";
  const validUnits =
    isPositiveInteger(expo.units) && Number(expo.units) <= 100000;
  const disabled =
    saving ||
    !trimmed ||
    !canSaveAsTemplate(lines) ||
    (isGift && !validUnits);
  // A stored promotion that did not load is left as it is on the server.
  const expoFields =
    expo.promotionId && !chosen
      ? {}
      : {
          expoPromotionId: chosen?.id ?? null,
          expoGiftUnits: isGift ? Number(expo.units) : null,
        };

  const save = async (id?: number) => {
    setConfirming(false);
    setSaving(true);
    setOutcome(null);
    try {
      const payload = {
        name: trimmed,
        items: toTemplateItems(lines),
        ...expoFields,
      };
      onSaved(
        id === undefined
          ? await createQuoteTemplate(payload)
          : await updateQuoteTemplate(id, payload)
      );
      setOutcome("saved");
    } catch {
      setOutcome("failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card role="region" aria-label="Guardar plantilla" className="mb-3">
      <Card.Body>
        <Form.Group controlId="template-name" className="mb-2">
          <Form.Label>Nombre de la plantilla</Form.Label>
          <Form.Control
            value={name}
            onChange={(event) => onNameChange(event.target.value)}
          />
        </Form.Group>
        <Form.Group controlId="template-expo-promotion" className="mb-2">
          <Form.Label>Promoción en Expo</Form.Label>
          <Form.Select
            value={expo.promotionId}
            onChange={(event) =>
              onExpoChange({ promotionId: event.target.value, units: "" })
            }
          >
            <option value="">Sin promoción</option>
            {expo.promotionId && !chosen && (
              <option value={expo.promotionId}>Promoción guardada</option>
            )}
            {promotions
              .filter((promotion) => promotion.active || promotion === chosen)
              .map((promotion) => (
                <option key={promotion.id} value={promotion.id}>
                  {promotion.name}
                  {!promotion.active && " (desactivada)"}
                </option>
              ))}
          </Form.Select>
        </Form.Group>
        {isGift && (
          <Form.Group controlId="template-expo-units" className="mb-2">
            <Form.Label>Unidades de regalo en Expo</Form.Label>
            <Form.Control
              type="number"
              inputMode="numeric"
              min={1}
              max={100000}
              value={expo.units}
              onChange={(event) =>
                onExpoChange({ ...expo, units: event.target.value })
              }
            />
            <Form.Text>Escribe cuántas unidades se regalan.</Form.Text>
          </Form.Group>
        )}
        <div className="d-flex flex-wrap gap-2">
          {loaded && (
            <Button disabled={disabled} onClick={() => setConfirming(true)}>
              Actualizar plantilla
            </Button>
          )}
          <Button
            variant="outline-primary"
            disabled={disabled}
            onClick={() => save()}
          >
            Guardar como nueva
          </Button>
        </div>
        {outcome === "saved" && (
          <div className="small text-success mt-2" role="status">
            Plantilla guardada.
          </div>
        )}
        {outcome === "failed" && (
          <div className="small text-danger mt-2" role="alert">
            No se pudo guardar la plantilla.
          </div>
        )}
      </Card.Body>
      {confirming && loaded && (
        <ConfirmModal
          title="Actualizar plantilla"
          message={`¿Sobrescribir la plantilla «${loaded.name}»?`}
          confirmLabel="Sobrescribir"
          onConfirm={() => save(loaded.id)}
          onCancel={() => setConfirming(false)}
        />
      )}
    </Card>
  );
};
