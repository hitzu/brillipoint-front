import { useFormik } from "formik";
import { useRouter } from "next/router";
import { useState } from "react";
import { Alert, Form } from "react-bootstrap";
import * as Yup from "yup";

import {
  getCatalogProducts,
  getCatalogServices,
} from "../../../api/services/catalogService";
import {
  createQuotePromotion,
  getQuotePromotion,
  updateQuotePromotion,
} from "../../../api/services/quoterService";
import { FormActions } from "../../catalog/components/FormActions";
import { RecordFormPage } from "../../catalog/components/RecordFormPage";
import { useCatalogList } from "../../catalog/useCatalogList";
import type { PromotionInput, PromotionType, QuoterPromotion } from "../types";

const LIST = "/cotizador/promociones";

const emptyValues = {
  name: "",
  type: "percent" as PromotionType,
  value: "" as string | number,
  gift: "",
};

const schema = Yup.object({
  name: Yup.string().trim().required("Escribe un nombre."),
  value: Yup.number().when("type", ([type], field) => {
    if (type === "gift") return field.strip();
    const positive = field
      .typeError("Escribe un valor mayor que cero.")
      .required("Escribe un valor mayor que cero.")
      .positive("Escribe un valor mayor que cero.")
      .test("decimals", "Usa máximo dos decimales.", (value) =>
        /^\d+(\.\d{1,2})?$/.test(String(value))
      );
    return type === "percent"
      ? positive.max(100, "El porcentaje no puede pasar de 100.")
      : positive;
  }),
  gift: Yup.string().when("type", ([type], field) =>
    type === "gift" ? field.required("Elige el regalo.") : field
  ),
});

const toValues = (promotion: QuoterPromotion) => ({
  name: promotion.name,
  type: promotion.type,
  value: promotion.value ?? "",
  gift: promotion.giftServiceId
    ? `service-${promotion.giftServiceId}`
    : promotion.giftProductId
      ? `product-${promotion.giftProductId}`
      : "",
});

const toPayload = (values: typeof emptyValues): PromotionInput => {
  const base = { name: values.name.trim(), type: values.type };
  if (values.type !== "gift") return { ...base, value: Number(values.value) };
  const [kind, id] = values.gift.split("-");
  return kind === "service"
    ? { ...base, giftServiceId: Number(id) }
    : { ...base, giftProductId: Number(id) };
};

const loadGifts = async () => {
  const [services, products] = await Promise.all([
    getCatalogServices(),
    getCatalogProducts(),
  ]);
  return [
    ...services.map((item) => ({ ...item, key: `service-${item.id}` })),
    ...products.map((item) => ({ ...item, key: `product-${item.id}` })),
  ];
};

const PromotionForm = ({ promotion }: { promotion: QuoterPromotion | null }) => {
  const router = useRouter();
  const gifts = useCatalogList(loadGifts, "No se pudo cargar el catálogo.");
  const [error, setError] = useState("");

  const formik = useFormik({
    initialValues: promotion ? toValues(promotion) : emptyValues,
    validationSchema: schema,
    onSubmit: async (values) => {
      setError("");
      try {
        if (promotion) await updateQuotePromotion(promotion.id, toPayload(values));
        else await createQuotePromotion(toPayload(values));
      } catch {
        setError("No se pudo guardar la promoción.");
        return;
      }
      await router.push(LIST);
    },
  });

  const fieldError = (field: keyof typeof emptyValues) =>
    formik.touched[field] && formik.errors[field] ? (
      <Form.Text className="text-danger">{formik.errors[field]}</Form.Text>
    ) : null;

  return (
    <Form noValidate onSubmit={formik.handleSubmit}>
      {gifts.error && <Alert variant="danger">{gifts.error}</Alert>}
      <Form.Group className="mb-3" controlId="name">
        <Form.Label>Nombre</Form.Label>
        <Form.Control {...formik.getFieldProps("name")} />
        {fieldError("name")}
      </Form.Group>
      <Form.Group className="mb-3" controlId="type">
        <Form.Label>Beneficio</Form.Label>
        <Form.Select {...formik.getFieldProps("type")}>
          <option value="percent">Porcentaje de descuento</option>
          <option value="amount">Monto fijo de descuento</option>
          <option value="gift">Producto o servicio de regalo</option>
        </Form.Select>
      </Form.Group>
      {formik.values.type === "gift" ? (
        <Form.Group className="mb-3" controlId="gift">
          <Form.Label>Regalo</Form.Label>
          <Form.Select {...formik.getFieldProps("gift")}>
            <option value="">Elige uno</option>
            {(gifts.items ?? [])
              .filter(
                (item) =>
                  item.active || item.key === formik.values.gift
              )
              .map((item) => (
                <option key={item.key} value={item.key}>
                  {item.name}
                </option>
              ))}
          </Form.Select>
          {fieldError("gift")}
        </Form.Group>
      ) : (
        <Form.Group className="mb-3" controlId="value">
          <Form.Label>Valor</Form.Label>
          <Form.Control
            type="number"
            min={0}
            {...formik.getFieldProps("value")}
          />
          {fieldError("value")}
        </Form.Group>
      )}
      {error && <Alert variant="danger">{error}</Alert>}
      <FormActions
        submitLabel={promotion ? "Guardar cambios" : "Crear promoción"}
        disabled={formik.isSubmitting}
        cancelHref={LIST}
      />
    </Form>
  );
};

export const PromotionFormPage = ({ id }: { id: number | null }) => (
  <RecordFormPage
    id={id}
    load={getQuotePromotion}
    section="Cotizador"
    title={id === null ? "Nueva promoción" : "Editar promoción"}
    listHref={LIST}
    listLabel="Promociones"
    notFound="Esta promoción no existe."
    loadError="No se pudo cargar la promoción."
  >
    {(promotion) => <PromotionForm promotion={promotion} />}
  </RecordFormPage>
);
