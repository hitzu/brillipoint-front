import type { FormikProps } from "formik";
import { Form } from "react-bootstrap";

export interface BaseValues {
  name: string;
  description: string;
  suggestedPrice: string | number;
}

const FIELDS = [
  { key: "name", label: "Nombre", type: "text" },
  { key: "description", label: "Descripción", type: "text" },
  { key: "suggestedPrice", label: "Precio sugerido", type: "number" },
] as const;

export const BaseFields = <T extends BaseValues>({ formik }: { formik: FormikProps<T> }) => (
  <>
    {FIELDS.map(({ key, label, type }) => (
      <Form.Group key={key} controlId={`catalog-${key}`} className="mb-3">
        <Form.Label>{label}</Form.Label>
        <Form.Control
          name={key}
          type={type}
          min={type === "number" ? 0 : undefined}
          value={formik.values[key]}
          onChange={formik.handleChange}
          isInvalid={formik.submitCount > 0 && !!formik.errors[key]}
        />
        <Form.Control.Feedback type="invalid">
          {formik.errors[key] as string}
        </Form.Control.Feedback>
      </Form.Group>
    ))}
  </>
);
