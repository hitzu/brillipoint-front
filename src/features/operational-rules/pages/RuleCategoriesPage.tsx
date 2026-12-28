import BreadcrumbItem from "@common/BreadcrumbItem";
import { FormEvent, useState } from "react";
import { Alert, Button, Card, Form, Table } from "react-bootstrap";

import {
  createRuleCategory,
  getRuleCategories,
  setRuleCategoryOrder,
  updateRuleCategory,
} from "../../../api/services/operationalRulesService";
import { useCatalogList } from "../../catalog/useCatalogList";
import { SentLinksNotice } from "../components/SentLinksNotice";
import type { RuleCategory } from "../types";

export const RuleCategoriesPage = () => {
  const { items, error, setError, reload } = useCatalogList(
    getRuleCategories,
    "No se pudieron cargar las categorías."
  );
  const [editing, setEditing] = useState<RuleCategory | null>(null);
  const [name, setName] = useState("");
  const [moving, setMoving] = useState(false);
  const [moved, setMoved] = useState(false);

  const run = async (action: () => Promise<unknown>) => {
    setError("");
    try {
      await action();
    } catch {
      setError("No se pudo guardar la categoría.");
      return false;
    }
    await reload();
    return true;
  };

  const move = async (index: number, step: 1 | -1) => {
    const ids = (items ?? []).map((category) => category.id);
    [ids[index], ids[index + step]] = [ids[index + step], ids[index]];
    setMoving(true);
    setMoved(false);
    setError("");
    let saved = true;
    try {
      await setRuleCategoryOrder(ids);
    } catch {
      saved = false;
    }
    // After a failure too: the list may have changed in another session.
    await reload();
    if (!saved) setError("No se pudo guardar el orden.");
    setMoved(saved);
    setMoving(false);
  };

  const reset = () => {
    setEditing(null);
    setName("");
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const payload = { name: name.trim() };
    if (!payload.name) return;
    const saved = await run(() =>
      editing ? updateRuleCategory(editing.id, payload) : createRuleCategory(payload)
    );
    if (saved) reset();
  };

  return (
    <>
      <BreadcrumbItem mainTitle="Catálogo" subTitle="Categorías de reglas" />
      {error && <Alert variant="danger">{error}</Alert>}
      {moved && <SentLinksNotice />}
      <Card>
        <Card.Body>
          <Form onSubmit={submit}>
            <Form.Group className="mb-3" controlId="category-name">
              <Form.Label>Nombre</Form.Label>
              <Form.Control value={name} onChange={(event) => setName(event.target.value)} />
            </Form.Group>
            <Button type="submit" disabled={!name.trim()}>
              {editing ? "Guardar cambios" : "Crear categoría"}
            </Button>
            {editing && (
              <Button variant="link" onClick={reset}>
                Cancelar
              </Button>
            )}
          </Form>
        </Card.Body>
      </Card>
      <Card>
        <Card.Body>
          {items?.length === 0 && <p>Aún no hay categorías.</p>}
          <Table responsive>
            <tbody>
              {(items ?? []).map((category, index, all) => (
                <tr key={category.id}>
                  <td>
                    {category.name}
                    {!category.active && " (desactivada)"}
                  </td>
                  <td className="text-end text-wrap">
                    <Button
                      size="sm"
                      variant="link"
                      aria-label={`Subir ${category.name}`}
                      disabled={moving || index === 0}
                      onClick={() => move(index, -1)}
                    >
                      <i className="ti ti-arrow-up" aria-hidden="true" />
                    </Button>
                    <Button
                      size="sm"
                      variant="link"
                      aria-label={`Bajar ${category.name}`}
                      disabled={moving || index === all.length - 1}
                      onClick={() => move(index, 1)}
                    >
                      <i className="ti ti-arrow-down" aria-hidden="true" />
                    </Button>
                    <Button
                      size="sm"
                      variant="link"
                      onClick={() => {
                        setEditing(category);
                        setName(category.name);
                      }}
                    >
                      Editar
                    </Button>
                    <Button
                      size="sm"
                      variant="link"
                      onClick={() =>
                        run(() => updateRuleCategory(category.id, { active: !category.active }))
                      }
                    >
                      {category.active ? "Desactivar" : "Reactivar"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card.Body>
      </Card>
    </>
  );
};
