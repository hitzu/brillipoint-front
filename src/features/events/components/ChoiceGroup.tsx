import type { ReactNode } from "react";
import styles from "../eventCreate.module.css";

interface ChoiceGroupProps {
  legend: ReactNode;
  name: string;
  options: { value: string; label: ReactNode }[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
  error?: string | null;
  help?: string;
}

/** Radio buttons drawn as tiles; keyboard behavior stays native. */
export const ChoiceGroup = ({
  legend,
  name,
  options,
  value,
  onChange,
  className = styles.choices,
  error,
  help,
}: ChoiceGroupProps) => {
  const errorId = `event-${name}-error`;
  const helpId = `event-${name}-help`;
  const describedBy = [help && helpId, error && errorId].filter(Boolean);
  return (
    <fieldset
      className={styles.field}
      aria-describedby={describedBy.join(" ") || undefined}
    >
      <legend>{legend}</legend>
      <div className={className}>
        {options.map((option) => (
          <label key={option.value} className={styles.choice}>
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
      {help ? (
        <p id={helpId} className={styles.help}>
          {help}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      ) : null}
    </fieldset>
  );
};
