import { useState } from "react";
import { Button, Card, Form, InputGroup, ListGroup } from "react-bootstrap";

import {
  deleteQuoteTemplate,
  updateQuoteTemplate,
} from "../../../api/services/quoterService";
import type { QuoteTemplate } from "../types";
import { ConfirmModal } from "./ConfirmModal";

interface Props {
  templates: QuoteTemplate[];
  onEdit: (id: number) => void;
  onChanged: () => void;
  onRenamed: (id: number, name: string) => void;
  onDeleted: (id: number) => void;
}

export const TemplateList = ({
  templates,
  onEdit,
  onChanged,
  onRenamed,
  onDeleted,
}: Props) => {
  const [renaming, setRenaming] = useState<{ id: number; name: string } | null>(
    null
  );
  const [failed, setFailed] = useState(false);
  const [deleting, setDeleting] = useState<QuoteTemplate | null>(null);
  const [deleteFailed, setDeleteFailed] = useState(false);

  const remove = async (template: QuoteTemplate) => {
    setDeleting(null);
    setDeleteFailed(false);
    try {
      await deleteQuoteTemplate(template.id);
    } catch {
      setDeleteFailed(true);
      return;
    }
    onDeleted(template.id);
    onChanged();
  };

  const change = async (
    id: number,
    payload: { name?: string; active?: boolean }
  ) => {
    setFailed(false);
    try {
      await updateQuoteTemplate(id, payload);
      setRenaming(null);
      if (payload.name) onRenamed(id, payload.name);
      onChanged();
    } catch {
      setFailed(true);
    }
  };

  return (
    <Card role="region" aria-label="Plantillas guardadas" className="mb-3">
      <Card.Body>
        <h6>Plantillas guardadas</h6>
        {failed && (
          <div className="small text-danger mb-2" role="alert">
            No se pudo cambiar la plantilla.
          </div>
        )}
        {deleteFailed && (
          <div className="small text-danger mb-2" role="alert">
            No se pudo eliminar la plantilla.
          </div>
        )}
        {!templates.length && (
          <p className="text-muted mb-0">Todavía no hay plantillas.</p>
        )}
        <ListGroup variant="flush">
          {templates.map((template) => (
            <ListGroup.Item key={template.id} className="px-0">
              {renaming?.id === template.id ? (
                <InputGroup size="sm">
                  <Form.Control
                    aria-label={`Nuevo nombre de ${template.name}`}
                    value={renaming.name}
                    onChange={(event) =>
                      setRenaming({ id: template.id, name: event.target.value })
                    }
                  />
                  <Button
                    disabled={!renaming.name.trim()}
                    onClick={() =>
                      change(template.id, { name: renaming.name.trim() })
                    }
                  >
                    Guardar nombre
                  </Button>
                  <Button variant="light" onClick={() => setRenaming(null)}>
                    Cancelar
                  </Button>
                </InputGroup>
              ) : (
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <span>
                    {template.name}
                    {!template.active && (
                      <span className="text-muted"> (desactivada)</span>
                    )}
                  </span>
                  <div className="d-flex gap-2">
                    {template.active && (
                      <Button
                        size="sm"
                        variant="outline-primary"
                        aria-label={`Editar ${template.name}`}
                        onClick={() => onEdit(template.id)}
                      >
                        Editar
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline-secondary"
                      aria-label={`Renombrar ${template.name}`}
                      onClick={() =>
                        setRenaming({ id: template.id, name: template.name })
                      }
                    >
                      Renombrar
                    </Button>
                    <Button
                      size="sm"
                      variant="outline-secondary"
                      aria-label={`${template.active ? "Desactivar" : "Reactivar"} ${
                        template.name
                      }`}
                      onClick={() =>
                        change(template.id, { active: !template.active })
                      }
                    >
                      {template.active ? "Desactivar" : "Reactivar"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline-danger"
                      aria-label={`Eliminar ${template.name}`}
                      onClick={() => setDeleting(template)}
                    >
                      Eliminar
                    </Button>
                  </div>
                </div>
              )}
            </ListGroup.Item>
          ))}
        </ListGroup>
      </Card.Body>
      {deleting && (
        <ConfirmModal
          title="Eliminar plantilla"
          message={`Se eliminará «${deleting.name}» con todo lo que incluye. Las cotizaciones ya guardadas no cambian. Esta acción no se puede deshacer.`}
          confirmLabel="Sí, eliminar"
          onConfirm={() => remove(deleting)}
          onCancel={() => setDeleting(null)}
        />
      )}
    </Card>
  );
};
