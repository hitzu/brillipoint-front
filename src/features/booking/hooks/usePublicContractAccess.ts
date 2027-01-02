import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PrepProfilePublicResponse } from "../../../interfaces";
import { getPublicPrepProfile } from "../../../api/services/prepProfileService";
import { normalizeContactInput, toPublicContact } from "../utils/contractContact";

const WRONG_CONTACT_MESSAGE =
  "Celular o correo incorrecto o no autorizado para este contrato.";

type Params = {
  contractToken?: string;
  /** Clears the section when the contract changes. */
  onReset: () => void;
  /** Receives the profile that confirmed the contact, to show it right away. */
  onAuthorized: (profile: PrepProfilePublicResponse) => void;
};

const readStored = (storageKey: string | null): string | null => {
  if (!storageKey || typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(storageKey) || null;
  } catch {
    // Ignore storage access errors (e.g., private mode restrictions).
    return null;
  }
};

const writeStored = (storageKey: string | null, value: string | null) => {
  if (!storageKey || typeof window === "undefined") return;
  try {
    if (value === null) window.localStorage.removeItem(storageKey);
    else window.localStorage.setItem(storageKey, value);
  } catch {
    // Without storage the client only has to confirm again next time.
  }
};

/**
 * Access to the protected sections of a public contract, with the phone or the
 * email registered in it. Every section shares the remembered contact, so
 * confirming in one opens the others.
 */
export function usePublicContractAccess({
  contractToken,
  onReset,
  onAuthorized,
}: Params) {
  // The key says "phone" because it predates the email; renaming it would ask
  // again whoever already confirmed.
  const storageKey = contractToken ? `prep-profile:phone:${contractToken}` : null;

  const [authError, setAuthError] = useState<string | null>(null);
  const [contactInput, setContactInput] = useState("");
  const [isAuthorizing, setIsAuthorizing] = useState(false);
  const [verified, setVerified] = useState<string | null>(() =>
    readStored(storageKey),
  );

  // Avoid making the caller memoize its callbacks just for dependency stability.
  const callbacksRef = useRef({ onReset, onAuthorized });
  useEffect(() => {
    callbacksRef.current = { onReset, onAuthorized };
  });

  useEffect(() => {
    // Reset when navigating between contracts/tokens.
    callbacksRef.current.onReset();
    setAuthError(null);
    setContactInput("");
    setVerified(readStored(storageKey));
  }, [storageKey]);

  const contact = useMemo(
    () => (verified ? toPublicContact(verified) : null),
    [verified],
  );

  /** The remembered contact no longer opens this contract: ask again. */
  const rejectContact = useCallback(() => {
    writeStored(storageKey, null);
    setVerified(null);
    setAuthError(WRONG_CONTACT_MESSAGE);
  }, [storageKey]);

  const canContinue = normalizeContactInput(contactInput) !== null;

  const authorize = async () => {
    const value = normalizeContactInput(contactInput);
    if (!contractToken || !value || isAuthorizing) return;
    try {
      setIsAuthorizing(true);
      setAuthError(null);
      const profile = await getPublicPrepProfile({
        contractToken,
        ...toPublicContact(value),
      });
      writeStored(storageKey, value);
      setVerified(value);
      callbacksRef.current.onAuthorized(profile);
    } catch {
      setVerified(null);
      setAuthError(WRONG_CONTACT_MESSAGE);
    } finally {
      setIsAuthorizing(false);
    }
  };

  return {
    /** Confirmed contact, or null while the section stays closed. */
    contact,
    rejectContact,
    /** Props for `ContractAccessForm`. */
    form: {
      value: contactInput,
      onChange: setContactInput,
      onSubmit: () => void authorize(),
      canContinue,
      isAuthorizing,
      error: authError,
    },
  };
}
