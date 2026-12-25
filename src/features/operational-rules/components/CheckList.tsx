import { Ref } from "react";
import { Form } from "react-bootstrap";

interface Option {
  id: number;
  label: string;
}

interface Props {
  id: string;
  legend: string;
  options: Option[];
  sections?: { key: string; label: string; options: Option[] }[];
  selected: number[];
  disabled?: boolean;
  emptyText?: string;
  fieldsetRef?: Ref<HTMLFieldSetElement>;
  onChange: (selected: number[]) => void;
}

export const CheckList = ({
  id,
  legend,
  options,
  sections,
  selected,
  disabled,
  emptyText = "Sin opciones.",
  fieldsetRef,
  onChange,
}: Props) => {
  const renderOption = (option: Option) => (
    <Form.Check
      key={option.id}
      id={`${id}-${option.id}`}
      label={option.label}
      checked={selected.includes(option.id)}
      onChange={(event) =>
        onChange(
          event.target.checked
            ? [...selected, option.id]
            : selected.filter((value) => value !== option.id)
        )
      }
    />
  );

  return (
    <fieldset className="mb-3" disabled={disabled} ref={fieldsetRef} tabIndex={-1}>
      <legend className="fs-6">{legend}</legend>
      {(sections ? sections.length === 0 : options.length === 0) && (
        <p className="text-muted mb-0">{emptyText}</p>
      )}
      {sections
        ? sections.map((section) => (
            <fieldset key={section.key} className="mb-2">
              <legend className="fs-6 fw-semibold text-muted">{section.label}</legend>
              {section.options.map(renderOption)}
            </fieldset>
          ))
        : options.map(renderOption)}
    </fieldset>
  );
};
