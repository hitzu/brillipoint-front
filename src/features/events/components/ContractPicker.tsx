import { useState, type RefObject } from "react";
import {
  matchesContractSearch,
  type ContractOption,
} from "../utils/contractOptions";
import styles from "../eventCreate.module.css";

interface ContractPickerProps {
  options: ContractOption[];
  chosen: ContractOption | null;
  error: string | null;
  searchRef: RefObject<HTMLInputElement>;
  changeRef: RefObject<HTMLButtonElement>;
  onChoose: (id: number) => void;
  onChange: () => void;
}

const ContractSummary = ({ option }: { option: ContractOption }) => (
  <>
    <span className={styles.date}>
      <b>{option.day ?? "–"}</b>{" "}
      {option.eventDate ? `${option.month} ${option.year}` : "sin fecha"}
    </span>
    <span className={styles.contractText}>
      <strong>{option.clientName}</strong>{" "}
      <small>
        {[
          option.sku,
          option.schedule,
          option.venueName ?? (option.eventDate ? "Lugar por definir" : null),
        ]
          .filter(Boolean)
          .join(" · ")}
      </small>
    </span>
  </>
);

export const ContractPicker = ({
  options,
  chosen,
  error,
  searchRef,
  changeRef,
  onChoose,
  onChange,
}: ContractPickerProps) => {
  const [search, setSearch] = useState("");
  const matches = options.filter((option) =>
    matchesContractSearch(option, search),
  );

  return (
    <section className={styles.card} aria-labelledby="event-contract-title">
      <header>
        <h3 id="event-contract-title">1. Contrato</h3>
        <p>Solo aparecen contratos activos que todavía no tienen evento.</p>
      </header>
      {chosen ? (
        <>
          <div className={`${styles.contract} ${styles.chosen}`}>
            <ContractSummary option={chosen} />
            <button
              ref={changeRef}
              type="button"
              className={styles.link}
              aria-label="Cambiar contrato"
              aria-describedby={error ? "event-contract-error" : undefined}
              onClick={onChange}
            >
              Cambiar
            </button>
          </div>
          {chosen.eventDate ? null : (
            <p className={styles.warning} role="status">
              Este contrato no tiene fecha de evento. Puedes crear el evento,
              pero su galería aparecerá como finalizada hasta que registres la
              fecha en la agenda.
            </p>
          )}
        </>
      ) : (
        <>
          <label htmlFor="event-contract-search">
            Buscar por cliente, folio, fecha o lugar
          </label>
          <input
            ref={searchRef}
            id="event-contract-search"
            className={styles.input}
            type="search"
            autoComplete="off"
            placeholder="Ej.: Mariana, C-1042, 16 ene"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              // Enter must not submit the form while searching.
              if (event.key === "Enter") event.preventDefault();
            }}
            aria-invalid={error !== null}
            aria-describedby={error ? "event-contract-error" : undefined}
          />
          <div className={styles.contracts}>
            {matches.map((option) => (
              <button
                key={option.id}
                type="button"
                className={styles.contract}
                onClick={() => {
                  setSearch("");
                  onChoose(option.id);
                }}
              >
                <ContractSummary option={option} />
                {option.eventDate ? null : (
                  <span className={styles.tag}>Sin fecha</span>
                )}
              </button>
            ))}
          </div>
          <p className={styles.help} role="status">
            {matches.length === 0
              ? "Ningún contrato coincide. Si ya tiene evento, búscalo en el listado de eventos."
              : `${matches.length} ${matches.length === 1 ? "contrato" : "contratos"}`}
          </p>
        </>
      )}
      {error ? (
        <p id="event-contract-error" className={styles.error}>
          {error}
        </p>
      ) : null}
    </section>
  );
};
