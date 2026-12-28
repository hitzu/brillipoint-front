import { useEffect, useState } from "react";
import { Spinner } from "react-bootstrap";
import { getStaffPrepProfile } from "../../../../api/services/prepProfileService";
import { PrepProfileAnswers } from "../../../../interfaces";
import { SectionCard } from "../SectionCard";
import { PrepProfileAnswersView } from "./PrepProfileAnswersView";

export function PrepProfileSection({ contractId }: { contractId: number }) {
  const [answers, setAnswers] = useState<PrepProfileAnswers | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setAnswers(null);
    setError(null);
    const load = async () => {
      try {
        const profile = await getStaffPrepProfile(contractId);
        if (!cancelled) setAnswers(profile.answers ?? {});
      } catch {
        if (!cancelled) setError("No se pudieron cargar las respuestas.");
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [contractId]);

  return (
    <SectionCard title="Cuestionario">
      {error ? (
        <div role="alert" className="text-danger">
          {error}
        </div>
      ) : answers === null ? (
        <Spinner animation="border" size="sm" role="status">
          <span className="visually-hidden">Cargando...</span>
        </Spinner>
      ) : (
        <PrepProfileAnswersView answers={answers} />
      )}
    </SectionCard>
  );
}
