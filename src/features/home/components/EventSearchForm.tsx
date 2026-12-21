import { useRouter } from "next/router";
import { useId, useRef, useState, type FormEvent } from "react";
import { lookupEvent } from "../../../api/services/partyPublicService";
import { appendSourceToPath } from "../../party/utils/sourceTracking";
import styles from "../home.module.css";

const MESSAGES = {
  keyRequired: "Escribe el código del evento.",
  sessionInvalid: "El número de sesión debe ser un número mayor que 0.",
  keyNotFound:
    "No encontramos ese código. Revisa la foto que tomaste en el evento y escríbelo de nuevo.",
  sessionNotFound:
    "No encontramos esa sesión en este evento. Puedes buscar tu foto en la galería.",
  failed: "No pudimos hacer la búsqueda. Revisa tu conexión e inténtalo de nuevo.",
} as const;

type Problem =
  | { field: "key" | "session"; message: string }
  | { field: "form"; message: string }
  | { field: "gallery"; message: string; eventToken: string };

const galleryPath = (eventToken: string) =>
  appendSourceToPath(`/fiesta/${encodeURIComponent(eventToken)}`, "home_search");

const isNotFound = (error: unknown) =>
  (error as { response?: { status?: number } } | null)?.response?.status === 404;

export const EventSearchForm = () => {
  const router = useRouter();
  const [key, setKey] = useState("");
  const [session, setSession] = useState("");
  const [searching, setSearching] = useState(false);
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
    setSearching(true);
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
      setProblem({
        field: "form",
        message: isNotFound(error) ? MESSAGES.keyNotFound : MESSAGES.failed,
      });
    } finally {
      if (!navigating) {
        inFlight.current = false;
        setSearching(false);
      }
    }
  };

  const keyError = problem?.field === "key" || problem?.field === "form";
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

      {problem ? (
        <div id={messageId} role="alert" className={styles.problem}>
          <p>{problem.message}</p>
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

      <button
        type="submit"
        className={styles.primary}
        disabled={searching}
        aria-busy={searching}
      >
        {searching ? "Buscando…" : "Ver mis fotos"}
      </button>
    </form>
  );
};
