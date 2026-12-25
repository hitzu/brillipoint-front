import { useFormik } from "formik";
import { useRouter } from "next/router";
import { useState } from "react";
import { Alert, Form } from "react-bootstrap";
import * as Yup from "yup";

import {
  createCatalogProduct,
  getCatalogProduct,
  updateCatalogProduct,
} from "../../../api/services/catalogService";
import { BaseFields } from "../components/BaseFields";
import { FormActions } from "../components/FormActions";
import { RecordFormPage } from "../components/RecordFormPage";
import type { CatalogProduct } from "../types";
import { baseSchema, toPrice } from "../utils";

const LIST = "/catalog-products";
const schema = Yup.object(baseSchema);

const ProductForm = ({ product }: { product: CatalogProduct | null }) => {
  const router = useRouter();
  const [error, setError] = useState("");

  const formik = useFormik({
    initialValues: {
      name: product?.name ?? "",
      description: product?.description ?? "",
      suggestedPrice: product?.suggestedPrice ?? ("" as string | number),
    },
    validationSchema: schema,
    onSubmit: async (values) => {
      const payload = {
        name: values.name.trim(),
        description: values.description.trim(),
        suggestedPrice: toPrice(values.suggestedPrice),
      };
      setError("");
      try {
        if (product) await updateCatalogProduct(product.id, payload);
        else await createCatalogProduct(payload);
      } catch {
        setError("No se pudo guardar el producto.");
        return;
      }
      await router.push(LIST);
    },
  });

  return (
    <Form noValidate onSubmit={formik.handleSubmit}>
      <BaseFields formik={formik} />
      {error && <Alert variant="danger">{error}</Alert>}
      <FormActions
        submitLabel={product ? "Guardar cambios" : "Crear producto"}
        disabled={formik.isSubmitting}
        cancelHref={LIST}
      />
    </Form>
  );
};

export const CatalogProductFormPage = ({ id }: { id: number | null }) => (
  <RecordFormPage
    id={id}
    load={getCatalogProduct}
    section="Catálogo"
    title={id === null ? "Nuevo producto" : "Editar producto"}
    listHref={LIST}
    listLabel="Productos"
    notFound="Este producto no existe."
    loadError="No se pudo cargar el producto."
  >
    {(product) => <ProductForm product={product} />}
  </RecordFormPage>
);
