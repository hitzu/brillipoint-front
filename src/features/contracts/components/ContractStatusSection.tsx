import { useState } from "react";
import { useRouter } from "next/router";
import { Alert, Button, Modal } from "react-bootstrap";
import {
  cancelContract,
  deleteContractById,
  finalizeContract,
  reopenContract,
} from "../../../api/services/contractService";
import type { Contract } from "../../../interfaces";
import { bookingConflictMessage } from "../../../shared/scheduling/bookingConflict";
import { SectionCard } from "./SectionCard";

type ActionName = "finalize" | "cancel" | "reopen" | "delete";

interface Action {
  label: string;
  variant: string;
  run: (id: number) => Promise<void>;
  success: string;
  failure: string;
  /** Without it the action runs right away. */
  confirm?: { title: string; body: string; button: string };
}

const ACTIONS: Record<ActionName, Action> = {
  finalize: {
    label: "Finalizar contrato",
    variant: "success",
    run: finalizeContract,
    success: "Contrato finalizado.",
    failure: "No se pudo finalizar el contrato. Intenta de nuevo.",
    confirm: {
      title: "¿El evento se realizó?",
      body: "¿Confirmas que el evento de este contrato ya se realizó? Esta acción marcará el contrato como finalizado.",
      button: "Sí, finalizar",
    },
  },
  cancel: {
    label: "Cancelar contrato",
    variant: "danger",
    run: cancelContract,
    success: "Contrato cancelado.",
    failure: "No se pudo cancelar el contrato. Intenta de nuevo.",
    confirm: {
      title: "¿Cancelar el contrato?",
      body: "La fecha quedará libre para otra venta y los pagos quedarán cancelados. El contrato se conserva como historial.",
      button: "Sí, cancelar contrato",
    },
  },
  reopen: {
    label: "Reabrir contrato",
    variant: "primary",
    run: reopenContract,
    success: "Contrato reabierto.",
    failure: "No se pudo reabrir el contrato. Intenta de nuevo.",
  },
  delete: {
    label: "Eliminar contrato",
    variant: "danger",
    run: deleteContractById,
    success: "Contrato eliminado.",
    failure: "No se pudo eliminar el contrato. Intenta de nuevo.",
    confirm: {
      title: "¿Eliminar el contrato?",
      body: "El contrato dejará de aparecer en la lista.",
      button: "Sí, eliminar contrato",
    },
  },
};

const actionsFor = ({ origin, status }: Contract): ActionName[] => {
  const closing: ActionName =
    origin !== "quoter"
      ? "delete"
      : status === "cancelled"
        ? "reopen"
        : "cancel";
  return status === "cancelled" || status === "finalized"
    ? [closing]
    : ["finalize", closing];
};

interface ContractStatusSectionProps {
  contract: Contract;
  /** Reloads the contract; it never rejects. */
  onChanged: () => Promise<void>;
}

export const ContractStatusSection = ({
  contract,
  onChanged,
}: ContractStatusSectionProps) => {
  const router = useRouter();
  const [confirming, setConfirming] = useState<ActionName | null>(null);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (name: ActionName) => {
    const action = ACTIONS[name];
    setConfirming(null);
    setSuccess(null);
    setError(null);
    setBusy(true);
    try {
      await action.run(contract.id);
    } catch (failure) {
      const reservesDate = name === "cancel" || name === "reopen";
      setError(
        (reservesDate && bookingConflictMessage(failure)) || action.failure,
      );
      setBusy(false);
      return;
    }
    if (name === "delete") {
      void router.push("/contracts");
      return;
    }
    await onChanged();
    setSuccess(action.success);
    setBusy(false);
  };

  const confirm = confirming && ACTIONS[confirming].confirm;

  return (
    <SectionCard title="Estado del contrato">
      {error && <Alert variant="danger">{error}</Alert>}
      {success && (
        <p role="status" className="text-success">
          {success}
        </p>
      )}
      <div className="d-flex flex-wrap gap-2">
        {actionsFor(contract).map((name) => (
          <Button
            key={name}
            variant={`outline-${ACTIONS[name].variant}`}
            disabled={busy}
            onClick={() =>
              ACTIONS[name].confirm ? setConfirming(name) : void run(name)
            }
          >
            {ACTIONS[name].label}
          </Button>
        ))}
      </div>

      {confirming && confirm && (
        <Modal
          show
          centered
          onHide={() => setConfirming(null)}
          aria-labelledby="contractActionTitle"
        >
          <Modal.Header closeButton closeLabel="Cerrar">
            <Modal.Title as="h5" id="contractActionTitle">
              {confirm.title}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <p className="fw-bold text-break">
              {contract.clientName} · {contract.sku}
            </p>
            <p className="mb-0">{confirm.body}</p>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="light" onClick={() => setConfirming(null)}>
              Volver
            </Button>
            <Button
              variant={ACTIONS[confirming].variant}
              onClick={() => void run(confirming)}
            >
              {confirm.button}
            </Button>
          </Modal.Footer>
        </Modal>
      )}
    </SectionCard>
  );
};
