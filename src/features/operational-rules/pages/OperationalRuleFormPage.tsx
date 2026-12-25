import { useFormik } from "formik";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import { Alert, Form } from "react-bootstrap";
import * as Yup from "yup";

import { getBrands } from "../../../api/services/brandService";
import { getCatalogProducts, getCatalogServices } from "../../../api/services/catalogService";
import {
  createOperationalRule,
  getOperationalRule,
  getRuleCategories,
  getRuleGroups,
  updateOperationalRule,
  updateRuleGroup,
} from "../../../api/services/operationalRulesService";
import { FormActions } from "../../catalog/components/FormActions";
import { RecordFormPage } from "../../catalog/components/RecordFormPage";
import { useCatalogList } from "../../catalog/useCatalogList";
import { CheckList } from "../components/CheckList";
import { SentLinksNotice } from "../components/SentLinksNotice";
import type { OperationalRule, RuleGroup, RuleModality } from "../types";

const LIST = "/operational-rules";

const emptyValues = {
  title: "",
  content: "",
  example: "",
  summary: "",
  categoryId: "" as string | number,
  modality: "specific" as RuleModality,
  brandIds: [] as number[],
  serviceIds: [] as number[],
  productIds: [] as number[],
  groupIds: [] as number[],
};

const schema = Yup.object({
  title: Yup.string().trim().required("El título es obligatorio."),
  content: Yup.string().trim().required("El contenido es obligatorio."),
  categoryId: Yup.string().required("La categoría es obligatoria."),
  brandIds: Yup.array().test(
    "assigned",
    "Elige al menos una marca, servicio o producto.",
    function () {
      const { modality, brandIds, serviceIds, productIds } = this.parent;
      return (
        modality === "global" || brandIds.length + serviceIds.length + productIds.length > 0
      );
    }
  ),
});

const toValues = (rule: OperationalRule, groupIds: number[]) => ({
  title: rule.title,
  content: rule.content,
  example: rule.example ?? "",
  summary: rule.summary ?? "",
  categoryId: rule.category.id as string | number,
  modality: rule.modality,
  brandIds: rule.brandIds,
  serviceIds: rule.serviceIds,
  productIds: rule.productIds,
  groupIds,
});

const toOptions = (items: { id: number; name: string }[] | null) =>
  (items ?? []).map((item) => ({ id: item.id, label: item.name }));

const TEXT_FIELDS = [
  { name: "title", label: "Título", rows: 1 },
  { name: "content", label: "Contenido", rows: 3 },
  { name: "example", label: "Ejemplo (opcional)", rows: 2 },
  { name: "summary", label: "En pocas palabras (opcional)", rows: 2 },
] as const;

/** What a client can notice: the texts and where the rule applies. */
const clientView = (values: typeof emptyValues) => {
  const specific = values.modality === "specific";
  const ids = (list: number[]) => (specific ? [...list].sort((a, b) => a - b) : []);
  return JSON.stringify([
    values.title.trim(),
    values.content.trim(),
    values.example.trim(),
    values.summary.trim(),
    values.modality,
    ids(values.brandIds),
    ids(values.serviceIds),
    ids(values.productIds),
  ]);
};

interface RuleFormProps {
  rule: OperationalRule | null;
  groups: { items: RuleGroup[] | null; error: string };
}

const RuleForm = ({ rule, groups }: RuleFormProps) => {
  const router = useRouter();
  const categories = useCatalogList(getRuleCategories, "No se pudieron cargar las categorías.");
  const brands = useCatalogList(getBrands, "No se pudieron cargar las marcas.");
  const services = useCatalogList(getCatalogServices, "No se pudieron cargar los servicios.");
  const products = useCatalogList(getCatalogProducts, "No se pudieron cargar los productos.");
  // Set once saved, so a retry after its groups fail does not create the rule twice.
  const [savedId, setSavedId] = useState(rule?.id ?? null);
  const [error, setError] = useState("");
  const [groupWarning, setGroupWarning] = useState("");
  const groupsLoaded = groups.items !== null;

  const assignments = [
    { field: "brandIds", legend: "Marcas", options: toOptions(brands.items) },
    { field: "serviceIds", legend: "Servicios", options: toOptions(services.items) },
    { field: "productIds", legend: "Productos", options: toOptions(products.items) },
  ] as const;

  const syncGroups = async (ruleId: number, wanted: number[]) => {
    const stale = groups.items ?? [];
    let current: typeof stale;
    try {
      current = await getRuleGroups();
    } catch {
      return stale
        .filter((item) => item.ruleIds.includes(ruleId) !== wanted.includes(item.id))
        .map((item) => item.name);
    }
    const failed: string[] = [];
    for (const item of current) {
      const has = item.ruleIds.includes(ruleId);
      if (has === wanted.includes(item.id)) continue;
      const ruleIds = has
        ? item.ruleIds.filter((id) => id !== ruleId)
        : [...item.ruleIds, ruleId];
      try {
        await updateRuleGroup(item.id, { ruleIds });
      } catch {
        failed.push(item.name);
      }
    }
    return failed;
  };

  const formik = useFormik({
    initialValues: rule
      ? toValues(
          rule,
          (groups.items ?? []).filter((item) => item.ruleIds.includes(rule.id)).map((item) => item.id)
        )
      : emptyValues,
    validationSchema: schema,
    onSubmit: async (values) => {
      const specific = values.modality === "specific";
      const payload = {
        title: values.title.trim(),
        content: values.content.trim(),
        example: values.example.trim() || null,
        summary: values.summary.trim() || null,
        categoryId: Number(values.categoryId),
        modality: values.modality,
        brandIds: specific ? values.brandIds : [],
        serviceIds: specific ? values.serviceIds : [],
        productIds: specific ? values.productIds : [],
      };
      setError("");
      setGroupWarning("");
      let ruleId = savedId;
      try {
        if (ruleId) await updateOperationalRule(ruleId, payload);
        else ruleId = (await createOperationalRule(payload)).id;
      } catch {
        setError("No se pudo guardar la regla.");
        return;
      }
      setSavedId(ruleId);
      if (groupsLoaded) {
        const failed = await syncGroups(ruleId, values.groupIds);
        if (failed.length > 0) {
          setGroupWarning(
            `La regla se guardó, pero no se pudieron actualizar estos grupos: ${failed.join(", ")}. Tu selección sigue aquí; vuelve a guardar para reintentar.`
          );
          return;
        }
      }
      await router.push(LIST);
    },
  });

  const { modality, brandIds, serviceIds, productIds } = formik.values;
  const reachesClients = rule
    ? rule.active && clientView(formik.values) !== clientView(formik.initialValues)
    : modality === "global" || brandIds.length + serviceIds.length + productIds.length > 0;

  const loadError =
    categories.error || brands.error || services.error || products.error;
  const errors = formik.submitCount > 0 ? Object.values(formik.errors).map(String) : [];

  return (
    <Form noValidate onSubmit={formik.handleSubmit}>
      {loadError && <Alert variant="danger">{loadError}</Alert>}
      {TEXT_FIELDS.map((field) => (
        <Form.Group key={field.name} className="mb-3" controlId={`rule-${field.name}`}>
          <Form.Label>{field.label}</Form.Label>
          <Form.Control
            {...(field.rows > 1 ? { as: "textarea" as const, rows: field.rows } : {})}
            {...formik.getFieldProps(field.name)}
          />
        </Form.Group>
      ))}
      <Form.Group className="mb-3" controlId="rule-category">
        <Form.Label>Categoría</Form.Label>
        <Form.Select {...formik.getFieldProps("categoryId")}>
          <option value="">Selecciona una categoría</option>
          {(categories.items ?? [])
            .filter((item) => item.active || item.id === rule?.category.id)
            .map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
        </Form.Select>
      </Form.Group>
      <Form.Group className="mb-3" controlId="rule-modality">
        <Form.Label>Alcance</Form.Label>
        <Form.Select {...formik.getFieldProps("modality")}>
          <option value="specific">Específica</option>
          <option value="global">Global</option>
        </Form.Select>
      </Form.Group>
      {formik.values.modality === "specific" &&
        assignments.map(({ field, legend, options }) => (
          <CheckList
            key={field}
            id={`rule-${field}`}
            legend={legend}
            options={options}
            selected={formik.values[field]}
            onChange={(selected) => formik.setFieldValue(field, selected)}
          />
        ))}
      {!groupsLoaded ? (
        groups.error && (
          <p className="text-muted">
            No se pudieron cargar los grupos. Puedes guardar la regla; no se modificará ningún
            grupo.
          </p>
        )
      ) : groups.items?.length === 0 ? (
        <p className="text-muted">
          Aún no hay grupos. <Link href="/rule-groups">Crear grupos</Link>
        </p>
      ) : (
        <CheckList
          id="rule-groupIds"
          legend="Grupos"
          options={(groups.items ?? []).map((item) => ({
            id: item.id,
            label: item.active ? item.name : `${item.name} (desactivado)`,
          }))}
          selected={formik.values.groupIds}
          onChange={(selected) => formik.setFieldValue("groupIds", selected)}
        />
      )}
      {reachesClients && <SentLinksNotice />}
      {errors.length > 0 && <Alert variant="danger">{errors.join(" ")}</Alert>}
      {groupWarning && <Alert variant="warning">{groupWarning}</Alert>}
      {error && <Alert variant="danger">{error}</Alert>}
      <FormActions
        submitLabel={savedId ? "Guardar cambios" : "Crear regla"}
        disabled={formik.isSubmitting}
        cancelHref={LIST}
      />
    </Form>
  );
};

export const OperationalRuleFormPage = ({ id }: { id: number | null }) => {
  const groups = useCatalogList(getRuleGroups, "No se pudieron cargar los grupos.");

  return (
    <RecordFormPage
      id={id}
      load={getOperationalRule}
      section="Catálogo"
      title={id === null ? "Nueva regla" : "Editar regla"}
      listHref={LIST}
      listLabel="Reglas"
      notFound="Esta regla no existe."
      loadError="No se pudo cargar la regla."
    >
      {(rule) =>
        // The form starts with the groups of the rule, so it waits for them.
        groups.items === null && !groups.error ? (
          <p>Cargando…</p>
        ) : (
          <RuleForm rule={rule} groups={groups} />
        )
      }
    </RecordFormPage>
  );
};
