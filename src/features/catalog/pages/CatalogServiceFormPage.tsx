import { useFormik } from "formik";
import { useRouter } from "next/router";
import { useState } from "react";
import { Alert, Form } from "react-bootstrap";
import * as Yup from "yup";

import {
  createCatalogService,
  getCatalogProducts,
  getCatalogService,
  updateCatalogService,
} from "../../../api/services/catalogService";
import { BaseFields } from "../components/BaseFields";
import { ComponentRow, ComponentsField, detailRow, detailsFirst } from "../components/ComponentsField";
import { FormActions } from "../components/FormActions";
import { RecordFormPage } from "../components/RecordFormPage";
import type { CatalogService } from "../types";
import { useCatalogList } from "../useCatalogList";
import { baseSchema, toPrice } from "../utils";

const LIST = "/catalog-services";

const QUANTITY_ERROR = "Las cantidades deben ser números enteros mayores a cero.";

const schema = Yup.object({
  ...baseSchema,
  components: Yup.array()
    .of(Yup.mixed<ComponentRow>().required())
    .test("quantities", QUANTITY_ERROR, (rows = []) =>
      rows.every(
        (row) =>
          row.productId === null ||
          (Number.isInteger(Number(row.quantity)) && Number(row.quantity) > 0)
      )
    )
    .test("details", "Los detalles no pueden quedar vacíos.", (rows = []) =>
      rows.every((row) => row.productId !== null || row.text.trim() !== "")
    ),
});

const toValues = (service: CatalogService | null) => ({
  name: service?.name ?? "",
  description: service?.description ?? "",
  suggestedPrice: service?.suggestedPrice ?? ("" as string | number),
  components: detailsFirst(
    (service?.components ?? []).map((component) => ({
      productId: component.productId,
      name: component.product?.name ?? "",
      quantity: component.quantity ?? "",
      text: component.text ?? "",
    }))
  ),
  pendingDetail: "",
});

const ServiceForm = ({ service }: { service: CatalogService | null }) => {
  const router = useRouter();
  const products = useCatalogList(getCatalogProducts, "No se pudieron cargar los productos.");
  const [error, setError] = useState("");

  const formik = useFormik({
    initialValues: toValues(service),
    validationSchema: schema,
    onSubmit: async (values) => {
      const payload = {
        name: values.name.trim(),
        description: values.description.trim(),
        suggestedPrice: toPrice(values.suggestedPrice),
        components: detailsFirst([
          ...values.components,
          ...(values.pendingDetail.trim() ? [detailRow(values.pendingDetail)] : []),
        ]).map((row) =>
          row.productId !== null
            ? { productId: row.productId, quantity: Number(row.quantity) }
            : { text: row.text.trim() }
        ),
      };
      setError("");
      try {
        if (service) await updateCatalogService(service.id, payload);
        else await createCatalogService(payload);
      } catch {
        setError("No se pudo guardar el servicio.");
        return;
      }
      await router.push(LIST);
    },
  });

  return (
    <Form noValidate onSubmit={formik.handleSubmit}>
      {products.error && <Alert variant="danger">{products.error}</Alert>}
      <BaseFields formik={formik} />
      <ComponentsField
        grouped
        rows={formik.values.components}
        products={products.items ?? []}
        onChange={(rows) => formik.setFieldValue("components", rows)}
        detail={formik.values.pendingDetail}
        onDetailChange={(detail) => formik.setFieldValue("pendingDetail", detail)}
      />
      {formik.submitCount > 0 && typeof formik.errors.components === "string" && (
        <Alert variant="danger">{formik.errors.components}</Alert>
      )}
      {error && <Alert variant="danger">{error}</Alert>}
      <FormActions
        submitLabel={service ? "Guardar cambios" : "Crear servicio"}
        disabled={formik.isSubmitting}
        cancelHref={LIST}
      />
    </Form>
  );
};

export const CatalogServiceFormPage = ({ id }: { id: number | null }) => (
  <RecordFormPage
    id={id}
    load={getCatalogService}
    section="Catálogo"
    title={id === null ? "Nuevo servicio" : "Editar servicio"}
    listHref={LIST}
    listLabel="Servicios"
    notFound="Este servicio no existe."
    loadError="No se pudo cargar el servicio."
  >
    {(service) => <ServiceForm service={service} />}
  </RecordFormPage>
);
