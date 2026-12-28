import { useRouter } from "next/router";
import { useId, useRef, useState, type FormEvent } from "react";
import { lookupEvent } from "../../../api/services/partyPublicService";
import { appendSourceToPath } from "../../party/utils/sourceTracking";
import { HOME_WHATSAPP_LINKS } from "../constants";
import styles from "../home.module.css";

const MESSAGES = {
  keyRequired: "Escribe el código del evento para ver tus fotos.",
  sessionInvalid: "El número de sesión debe ser un número mayor que 0.",
  keyNotFound:
    "No encontramos ese código. Revisa que esté igual que en la pantalla del photobooth o en la foto que le tomaste.",
  sessionNotFound:
    "No encontramos esa sesión en este evento. Puedes buscar tu foto en la galería.",
  tooManySearches: "Hiciste muchas búsquedas seguidas. Espera un minuto e intenta de nuevo.",
  failed: "No pudimos buscar tus fotos. Revisa tu conexión e intenta de nuevo.",
} as const;

type Problem =
  | { field: "key" | "session"; message: string; help?: boolean }
  | { field: "form"; message: string }
  | { field: "gallery"; message: string; eventToken: string };

const galleryPath = (eventToken: string) =>
  appendSourceToPath(`/fiesta/${encodeURIComponent(eventToken)}`, "home_search");

const statusOf = (error: unknown) =>
  (error as { response?: { status?: number } } | null)?.response?.status;

const problemFor = (error: unknown): Problem => {
  switch (statusOf(error)) {
    case 404:
      return { field: "key", message: MESSAGES.keyNotFound, help: true };
    case 429:
      return { field: "form", message: MESSAGES.tooManySearches };
    default:
      return { field: "form", message: MESSAGES.failed };
  }
};

export const EventSearchForm = () => {
  const router = useRouter();
  const [key, setKey] = useState("");
  const [session, setSession] = useState("");
  // The code being looked up, or null while idle.
  const [searching, setSearching] = useState<string | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  // A ref blocks a second submit in the same tick, before state re-renders the disabled button.
  const inFlight = useRef(false);
  const messageId = useId();

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inFlight.current) return;

    const trimmedKey = key.trim();
    const trimmedSession = session.trim();
    if (!trimmedKey) {
      setProblem({ field: "key", message: MESSAGES.keyRequired });
      return;
    }
    let sessionNumber: number | undefined;
    if (trimmedSession) {
      sessionNumber = /^\d+$/.test(trimmedSession) ? Number(trimmedSession) : 0;
      if (!Number.isSafeInteger(sessionNumber) || sessionNumber < 1) {
        setProblem({ field: "session", message: MESSAGES.sessionInvalid });
        return;
      }
    }

    inFlight.current = true;
    setSearching(trimmedKey);
    setProblem(null);
    // Once we navigate, keep the button disabled until the page changes.
    let navigating = false;
    try {
      const result = await lookupEvent(trimmedKey, sessionNumber);
      if (result.session === "found" && result.sessionToken) {
        navigating = true;
        await router.push(
          appendSourceToPath(
            `/mis-fotos/${encodeURIComponent(result.sessionToken)}`,
            "home_search",
          ),
        );
      } else if (result.session === "not_found") {
        setProblem({
          field: "gallery",
          message: MESSAGES.sessionNotFound,
          eventToken: result.eventToken,
        });
      } else {
        navigating = true;
        await router.push(galleryPath(result.eventToken));
      }
    } catch (error) {
      navigating = false;
      setProblem(problemFor(error));
    } finally {
      if (!navigating) {
        inFlight.current = false;
        setSearching(null);
      }
    }
  };

  const keyError = problem?.field === "key";
  const sessionError = problem?.field === "session";

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <div className={styles.field}>
        <label htmlFor="home-event-key">Código del evento</label>
        <input
          id="home-event-key"
          name="key"
          type="text"
          required
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          value={key}
          onChange={(event) => setKey(event.target.value)}
          aria-invalid={keyError}
          aria-describedby={keyError ? messageId : undefined}
        />
      </div>
      <div className={styles.field}>
        <label htmlFor="home-session-number">Número de sesión (opcional)</label>
        <input
          id="home-session-number"
          name="session"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={session}
          onChange={(event) => setSession(event.target.value)}
          aria-invalid={sessionError}
          aria-describedby={sessionError ? messageId : undefined}
        />
      </div>

      <button
        type="submit"
        className={styles.primary}
        disabled={searching !== null}
        aria-busy={searching !== null}
      >
        {searching !== null ? "Buscando…" : "Ver mis fotos"}
      </button>

      <p role="status" className={styles.status}>
        {searching !== null ? `Buscando el evento ${searching}…` : ""}
      </p>

      {problem ? (
        <div id={messageId} role="alert" className={styles.problem}>
          <p>{problem.message}</p>
          {problem.field === "key" && problem.help ? (
            <a
              className={styles.helpLink}
              href={HOME_WHATSAPP_LINKS.missingPhotos}
              target="_blank"
              rel="noopener noreferrer"
            >
              Escríbenos por WhatsApp para ayudarte
            </a>
          ) : null}
          {problem.field === "gallery" ? (
            <button
              type="button"
              className={styles.secondary}
              onClick={() => void router.push(galleryPath(problem.eventToken))}
            >
              Ver la galería del evento
            </button>
          ) : null}
        </div>
      ) : null}
    </form>
  );
};
