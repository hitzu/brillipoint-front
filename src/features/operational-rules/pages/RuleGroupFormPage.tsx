import { useRouter } from "next/router";
import { FormEvent, useEffect, useRef, useState } from "react";
import { Alert, Form } from "react-bootstrap";

import {
  createRuleGroup,
  getOperationalRules,
  getRuleGroup,
  updateRuleGroup,
} from "../../../api/services/operationalRulesService";
import { FormActions } from "../../catalog/components/FormActions";
import { RecordFormPage } from "../../catalog/components/RecordFormPage";
import { useCatalogList } from "../../catalog/useCatalogList";
import { CheckList } from "../components/CheckList";
import { groupByCategory } from "../components/groupRules";
import type { RuleGroup } from "../types";

const LIST = "/rule-groups";

const GroupForm = ({ group }: { group: RuleGroup | null }) => {
  const router = useRouter();
  const rules = useCatalogList(getOperationalRules, "No se pudieron cargar las reglas.");
  const [name, setName] = useState(group?.name ?? "");
  const [ruleIds, setRuleIds] = useState(group?.ruleIds ?? []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const rulesField = useRef<HTMLFieldSetElement>(null);

  useEffect(() => {
    if (window.location.hash === "#reglas") rulesField.current?.focus();
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const payload = { name: name.trim(), ruleIds: [...ruleIds].sort((a, b) => a - b) };
    if (!payload.name || saving) return;
    setError("");
    setSaving(true);
    try {
      if (group) await updateRuleGroup(group.id, payload);
      else await createRuleGroup(payload);
    } catch {
      setError("No se pudo guardar el grupo.");
      setSaving(false);
      return;
    }
    await router.push(LIST);
  };

  return (
    <Form onSubmit={submit}>
      {rules.error && <Alert variant="danger">{rules.error}</Alert>}
      <Form.Group className="mb-3" controlId="group-name">
        <Form.Label>Nombre</Form.Label>
        <Form.Control value={name} onChange={(event) => setName(event.target.value)} />
      </Form.Group>
      <CheckList
        id="group-rule"
        legend="Reglas"
        options={[]}
        sections={groupByCategory(rules.items ?? []).map((section) => ({
          key: section.key,
          label: section.name,
          options: section.rules.map((rule) => ({ id: rule.id, label: rule.title })),
        }))}
        fieldsetRef={rulesField}
        selected={ruleIds}
        onChange={setRuleIds}
      />
      {error && <Alert variant="danger">{error}</Alert>}
      <FormActions
        submitLabel={group ? "Guardar cambios" : "Crear grupo"}
        disabled={!name.trim() || saving}
        cancelHref={LIST}
      />
    </Form>
  );
};

export const RuleGroupFormPage = ({ id }: { id: number | null }) => (
  <RecordFormPage
    id={id}
    load={getRuleGroup}
    section="Catálogo"
    title={id === null ? "Nuevo grupo" : "Editar grupo"}
    listHref={LIST}
    listLabel="Grupos de reglas"
    notFound="Este grupo no existe."
    loadError="No se pudo cargar el grupo."
  >
    {(group) => <GroupForm group={group} />}
  </RecordFormPage>
);
