import { useEffect, useState } from "react";
import { Spinner } from "react-bootstrap";
import { getStaffPrepProfile } from "../../../../api/services/prepProfileService";
import { PrepProfileStaffResponse } from "../../../../interfaces";
import { SectionCard } from "../SectionCard";
import { PrepProfileAnswersView } from "./PrepProfileAnswersView";
import { TattoosView, hasSavedTattoos } from "./TattoosView";

function LoadError({ children }: { children: string }) {
  return (
    <div role="alert" className="text-danger">
      {children}
    </div>
  );
}

/** The client's answers and tattoos: two cards fed by one request. */
export function PrepProfileSection({ contractId }: { contractId: number }) {
  const [profile, setProfile] = useState<PrepProfileStaffResponse | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setProfile(null);
    setFailed(false);
    const load = async () => {
      try {
        const loaded = await getStaffPrepProfile(contractId);
        if (!cancelled) setProfile(loaded);
      } catch {
        if (!cancelled) setFailed(true);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [contractId]);

  const answers = profile?.answers ?? {};
  const showTattoos =
    profile !== null &&
    (profile.includesTattooDesigns || hasSavedTattoos(answers));

  return (
    <>
      {failed ? (
        <SectionCard title="Tatuajes">
          <LoadError>No se pudieron cargar los tatuajes.</LoadError>
        </SectionCard>
      ) : showTattoos ? (
        <SectionCard title="Tatuajes">
          <TattoosView answers={answers} />
        </SectionCard>
      ) : null}

      <SectionCard title="Cuestionario">
        {failed ? (
          <LoadError>No se pudieron cargar las respuestas.</LoadError>
        ) : profile === null ? (
          <Spinner animation="border" size="sm" role="status">
            <span className="visually-hidden">Cargando...</span>
          </Spinner>
        ) : (
          <PrepProfileAnswersView answers={answers} />
        )}
      </SectionCard>
    </>
  );
}
