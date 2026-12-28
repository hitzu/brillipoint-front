import Link from "next/link";
import type { Contract } from "../../../interfaces";
import { canCreateEvent } from "../../events/utils/contractOptions";
import { SectionCard } from "./SectionCard";

export const EventSection = ({ contract }: { contract: Contract }) => (
  <SectionCard title="Evento">
    {contract.eventToken ? (
      <Link
        href={`/fiesta/${contract.eventToken}?source=admin_page&cache=off`}
        target="_blank"
        className="btn btn-outline-primary"
      >
        Abrir evento
      </Link>
    ) : canCreateEvent(contract) ? (
      <Link
        href={`/event-add?contractId=${contract.id}`}
        className="btn btn-primary"
      >
        Crear evento
      </Link>
    ) : (
      <p className="text-muted mb-0">
        Este contrato no tiene evento. Solo se puede crear en un contrato
        vigente.
      </p>
    )}
  </SectionCard>
);
