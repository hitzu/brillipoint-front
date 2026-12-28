import { useEffect, useRef, useState, type FormEvent } from "react";
import { createEvent } from "../../../api/services/eventsService";
import type {
  EventGalleryVisibility,
  EventThemes,
  EventV2,
  GetEventTypesResponse,
} from "../../../interfaces";
import { normalize } from "../../catalog/utils";
import type { ContractOption } from "../utils/contractOptions";
import { getEventApiProblem, keyTakenMessage } from "../utils/eventErrors";
import { isKeyTaken, slugifyKey, suggestKey } from "../utils/eventKey";
import { buildCreateEventPayload } from "../utils/eventPayload";
import { ChoiceGroup } from "./ChoiceGroup";
import { ContractPicker } from "./ContractPicker";
import styles from "../eventCreate.module.css";

export interface CreatedEvent {
  event: EventV2;
  contract: ContractOption;
  photoCount: string;
  galleryVisibility: EventGalleryVisibility;
}

interface EventCreateFormProps {
  options: ContractOption[];
  eventTypes: GetEventTypesResponse[];
  themes: EventThemes[];
  /** `null` when they could not be loaded: the API still rejects a taken key. */
  events: { id: number; key: string }[] | null;
  linkedContractId: number | null;
  focusSearch: boolean;
  onCreated: (created: CreatedEvent) => void;
}

type Field = "contract" | "eventType" | "names" | "key";

const DEFAULT_THEME_COLORS = { background: "#fbf8f3", text: "#111010" };
const PHOTO_COUNTS = ["1", "2", "3", "4", "5"];
const VISIBILITIES: Record<
  EventGalleryVisibility,
  { label: string; help: string }
> = {
  private: {
    label: "Privada",
    help: "Para fiestas donde los invitados se conocen: desde «Mis Fotos» pueden abrir la galería de la fiesta.",
  },
  public: {
    label: "Pública",
    help: "Para expos o eventos abiertos: desde «Mis Fotos» cada quien ve solo sus fotos.",
  },
};

const isCompanyType = (name = "") => /empresa|corporativ/.test(normalize(name));

const themeLabel = (name: string, tokens?: EventThemes["tokens"]) => (
  <>
    <span
      className={styles.swatch}
      aria-hidden="true"
      style={{
        background: tokens?.background ?? DEFAULT_THEME_COLORS.background,
        color: tokens?.text ?? DEFAULT_THEME_COLORS.text,
      }}
    >
      Aa
    </span>
    {name}
  </>
);

const Optional = () => <span className={styles.optional}>(opcional)</span>;

export const EventCreateForm = ({
  options,
  eventTypes,
  themes,
  events,
  linkedContractId,
  focusSearch,
  onCreated,
}: EventCreateFormProps) => {
  // `undefined` until the person decides: the contract of the link applies.
  const [pickedId, setPickedId] = useState<number | null | undefined>();
  const [eventType, setEventType] = useState("");
  const [names, setNames] = useState("");
  const [albumPhrase, setAlbumPhrase] = useState("");
  const [delegateName, setDelegateName] = useState("");
  // `null` while the key follows the names.
  const [editedKey, setEditedKey] = useState<string | null>(null);
  const [photoCount, setPhotoCount] = useState("2");
  const [themeId, setThemeId] = useState("");
  const [visibility, setVisibility] =
    useState<EventGalleryVisibility>("private");
  const [showErrors, setShowErrors] = useState(false);
  const [creating, setCreating] = useState(false);
  const [failed, setFailed] = useState(false);
  const [rejectedKeys, setRejectedKeys] = useState<string[]>([]);
  const [rejectedContractId, setRejectedContractId] = useState<number | null>(
    null,
  );
  // A ref blocks a second submit in the same tick, before the button re-renders disabled.
  const inFlight = useRef(false);

  const searchRef = useRef<HTMLInputElement>(null);
  const changeRef = useRef<HTMLButtonElement>(null);
  const typesRef = useRef<HTMLDivElement>(null);
  const namesRef = useRef<HTMLInputElement>(null);
  const keyRef = useRef<HTMLInputElement>(null);
  // Focus moves after render, once the target exists and is enabled.
  const pendingFocus = useRef<Field | "search" | null>(
    focusSearch ? "search" : null,
  );

  const focusField = (field: Field | "search") => {
    if (field === "search") searchRef.current?.focus();
    if (field === "contract") (searchRef.current ?? changeRef.current)?.focus();
    if (field === "eventType")
      (typesRef.current?.querySelector("input") ?? namesRef.current)?.focus();
    if (field === "names") namesRef.current?.focus();
    if (field === "key") keyRef.current?.focus();
  };
  useEffect(() => {
    if (!pendingFocus.current) return;
    const field = pendingFocus.current;
    pendingFocus.current = null;
    focusField(field);
  });

  const contractId = pickedId === undefined ? linkedContractId : pickedId;
  const contract = options.find(({ id }) => id === contractId) ?? null;
  const linkUnavailable =
    pickedId === undefined && linkedContractId !== null && !contract;

  const knownEvents = [
    ...(events ?? []),
    ...rejectedKeys.map((key) => ({ id: 0, key })),
  ];
  const key = editedKey ?? suggestKey(knownEvents, slugifyKey(names));
  const keyTaken = isKeyTaken(knownEvents, key);
  const company = isCompanyType(
    eventTypes.find(({ id }) => String(id) === eventType)?.name,
  );

  const problems: Partial<Record<Field, string>> = {};
  if (!contract) problems.contract = "Elige un contrato para continuar.";
  else if (contract.id === rejectedContractId)
    problems.contract = "Este contrato ya tiene un evento. Elige otro.";
  if (!eventType) problems.eventType = "Elige el tipo de evento.";
  if (!names.trim())
    problems.names = company
      ? "Escribe el nombre de la empresa o del evento."
      : "Escribe el nombre de los festejados.";
  if (!key.trim()) problems.key = "Escribe una clave para el evento.";
  else if (keyTaken) problems.key = keyTakenMessage(knownEvents, key);

  // The sections below stay locked without a contract, so only that error helps.
  const errorOf = (field: Field) =>
    showErrors && (contract || field === "contract")
      ? (problems[field] ?? null)
      : null;
  const keyError = keyTaken ? (problems.key ?? null) : errorOf("key");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inFlight.current) return;
    setFailed(false);
    setShowErrors(true);
    const firstProblem = (["contract", "eventType", "names", "key"] as const)
      .find((field) => problems[field]);
    if (firstProblem || !contract) {
      focusField(firstProblem ?? "contract");
      return;
    }

    inFlight.current = true;
    setCreating(true);
    try {
      const created = await createEvent(
        buildCreateEventPayload({
          contractId: String(contract.id),
          key: key.trim(),
          eventType,
          eventThemeId: themeId,
          honoreesNames: names.trim(),
          albumPhrase,
          delegateName,
          photoCount,
          galleryVisibility: visibility,
        }),
      );
      onCreated({
        event: created,
        contract,
        photoCount,
        galleryVisibility: visibility,
      });
    } catch (error) {
      const problem = getEventApiProblem(error);
      if (problem === "keyTaken") {
        setEditedKey(key.trim());
        setRejectedKeys((keys) => [...keys, key.trim()]);
        pendingFocus.current = "key";
      } else if (problem === "contractHasEvent") {
        setRejectedContractId(contract.id);
        pendingFocus.current = "contract";
      } else {
        setFailed(true);
      }
      inFlight.current = false;
      setCreating(false);
    }
  };

  const hasVisibleProblems = showErrors && Object.keys(problems).length > 0;
  const summary: [string, string][] = [
    ["Contrato", contract ? `${contract.sku} · ${contract.clientName}` : "–"],
    [
      "Fecha",
      !contract
        ? "–"
        : contract.eventDate
          ? `${contract.day} ${contract.month} ${contract.year}`
          : "Sin fecha",
    ],
    ["Lugar", contract ? (contract.venueName ?? "Por definir") : "–"],
    ["Clave", key.trim() || "–"],
    ["Fotos por sesión", photoCount],
    ["Galería", VISIBILITIES[visibility].label],
  ];

  return (
    <form className={styles.grid} onSubmit={submit} noValidate>
      <div>
        {linkUnavailable ? (
          <p className={styles.warning} role="status">
            El contrato del enlace ya tiene evento o no está vigente. Elige
            otro.
          </p>
        ) : null}
        <ContractPicker
          options={options}
          chosen={contract}
          error={errorOf("contract")}
          searchRef={searchRef}
          changeRef={changeRef}
          onChoose={(id) => {
            setPickedId(id);
            setShowErrors(false);
            pendingFocus.current = "eventType";
          }}
          onChange={() => {
            setPickedId(null);
            setShowErrors(false);
            pendingFocus.current = "search";
          }}
        />

        <fieldset disabled={!contract}>
          <section
            className={`${styles.card} ${contract ? "" : styles.locked}`}
            aria-labelledby="event-party-title"
          >
            <header>
              <h3 id="event-party-title">2. La fiesta</h3>
              <p>Lo que verán los invitados.</p>
            </header>
            <div ref={typesRef} className={styles.field}>
              <ChoiceGroup
                legend="Tipo de evento"
                name="eventType"
                value={eventType}
                onChange={setEventType}
                options={eventTypes.map(({ id, name }) => ({
                  value: String(id),
                  label: name,
                }))}
                error={errorOf("eventType")}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="event-names">
                {company ? "Nombre de la empresa o del evento" : "Festejados"}
              </label>
              <input
                ref={namesRef}
                id="event-names"
                className={styles.input}
                type="text"
                autoComplete="off"
                placeholder={
                  company ? "Ej.: Empresa Ficticia" : "Ej.: Mariana y Luis"
                }
                value={names}
                onChange={(event) => setNames(event.target.value)}
                aria-invalid={errorOf("names") !== null}
                aria-describedby={
                  errorOf("names") ? "event-names-error" : undefined
                }
              />
              {errorOf("names") ? (
                <p id="event-names-error" className={styles.error}>
                  {errorOf("names")}
                </p>
              ) : null}
              {contract && names !== contract.clientName ? (
                <button
                  type="button"
                  className={styles.link}
                  onClick={() => {
                    setNames(contract.clientName);
                    // The button disappears: keep the focus in the field.
                    namesRef.current?.focus();
                  }}
                >
                  Usar el nombre del cliente: {contract.clientName}
                </button>
              ) : null}
            </div>
            <div className={styles.two}>
              <div className={styles.field}>
                <label htmlFor="event-phrase">
                  Frase del álbum <Optional />
                </label>
                <input
                  id="event-phrase"
                  className={styles.input}
                  type="text"
                  autoComplete="off"
                  value={albumPhrase}
                  onChange={(event) => setAlbumPhrase(event.target.value)}
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="event-delegate">
                  Contacto el día del evento <Optional />
                </label>
                <input
                  id="event-delegate"
                  className={styles.input}
                  type="text"
                  autoComplete="off"
                  value={delegateName}
                  onChange={(event) => setDelegateName(event.target.value)}
                />
              </div>
            </div>
          </section>

          <section
            className={`${styles.card} ${contract ? "" : styles.locked}`}
            aria-labelledby="event-booth-title"
          >
            <header>
              <h3 id="event-booth-title">3. Photobooth y galería</h3>
              <p>Lo que necesita el equipo para operar.</p>
            </header>
            <div className={styles.field}>
              <label htmlFor="event-key">Clave del evento</label>
              <input
                ref={keyRef}
                id="event-key"
                className={styles.input}
                type="text"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                value={key}
                onChange={(event) => setEditedKey(event.target.value)}
                onBlur={() => {
                  // A key left blank goes back to the suggestion.
                  if (!key.trim()) setEditedKey(null);
                }}
                aria-invalid={keyError !== null}
                aria-describedby="event-key-help event-key-state"
              />
              <p id="event-key-help" className={styles.help}>
                Se escribe en el iPad para cargar el evento. Los invitados
                también la usan en brillipoint.com.
              </p>
              <div id="event-key-state" role="status">
                {keyError ? (
                  <p className={styles.error}>{keyError}</p>
                ) : key.trim() && events ? (
                  <p className={styles.good}>Clave disponible</p>
                ) : null}
              </div>
            </div>
            <ChoiceGroup
              legend="Fotos por sesión"
              name="photoCount"
              value={photoCount}
              onChange={setPhotoCount}
              options={PHOTO_COUNTS.map((value) => ({ value, label: value }))}
            />
            <ChoiceGroup
              legend={
                <>
                  Tema <Optional />
                </>
              }
              name="eventTheme"
              className={styles.themes}
              value={themeId}
              onChange={setThemeId}
              options={[
                { value: "", label: themeLabel("Por defecto") },
                ...themes.map((theme) => ({
                  value: String(theme.id),
                  label: themeLabel(theme.name, theme.tokens),
                })),
              ]}
              help="Define los colores y la tipografía de la galería y del iPad."
            />
            <ChoiceGroup
              legend="Galería"
              name="galleryVisibility"
              value={visibility}
              onChange={(value) =>
                setVisibility(value as EventGalleryVisibility)
              }
              options={Object.entries(VISIBILITIES).map(
                ([value, { label }]) => ({ value, label }),
              )}
              help={VISIBILITIES[visibility].help}
            />
          </section>
        </fieldset>
      </div>

      <aside className={`${styles.card} ${styles.summary}`} aria-label="Resumen">
        <h3>Resumen</h3>
        <dl>
          {summary.map(([term, value]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <div role="alert">
          {hasVisibleProblems ? (
            <p className={styles.error}>
              Falta completar o corregir los datos marcados.
            </p>
          ) : failed ? (
            <p className={styles.error}>
              No pudimos crear el evento. Lo que escribiste sigue aquí: revisa
              tu conexión e intenta de nuevo.
            </p>
          ) : null}
        </div>
        <button
          type="submit"
          className={`${styles.button} ${styles.primary} ${styles.full}`}
          disabled={creating}
          aria-busy={creating}
        >
          {creating ? "Creando evento…" : "Crear evento"}
        </button>
      </aside>
    </form>
  );
};
