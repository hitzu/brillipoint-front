import { useState } from "react";
import { Button, Modal, Toast } from "react-bootstrap";
import type {
  GetContractByIdResponse,
  Payment,
} from "../../../../interfaces";
import { formatContractAmount } from "../../../../shared/utils/formatContractAmount";
import { SectionCard } from "../SectionCard";
import { usePayments } from "./usePayments";
import { PaymentsList } from "./PaymentsList";
import { PaymentForm } from "./PaymentForm";
import { TransportSection } from "./TransportSection";
import type { PaymentFormPayload } from "./types";

interface PaymentsSectionProps {
  detail: GetContractByIdResponse;
  /** Reloads the contract; it never rejects. */
  onChanged: () => Promise<void>;
}

const toastStyles = {
  position: "fixed" as const,
  top: "20px",
  right: "20px",
  zIndex: 9999,
};

export function PaymentsSection({ detail, onChanged }: PaymentsSectionProps) {
  const { contract, payments, balanceDue } = detail;
  const contractId = contract.id;
  const cancelledSale =
    contract.origin === "quoter" && contract.status === "cancelled";
  const {
    toast,
    hideToast,
    addPayment,
    editPayment,
    removePayment,
    savingTransport,
    saveTransport,
  } = usePayments(onChanged);

  const [editing, setEditing] = useState<Payment | null>(null);
  const [deleting, setDeleting] = useState<Payment | null>(null);

  const handleSubmit = async (
    payload: PaymentFormPayload
  ): Promise<boolean> => {
    if (editing) {
      const ok = await editPayment(contractId, editing.id, payload);
      if (ok) setEditing(null);
      return ok;
    }
    return addPayment({
      contractId,
      ...payload,
      note: payload.note ?? undefined,
      reference: payload.reference ?? undefined,
    });
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    const target = deleting;
    setDeleting(null);
    if (editing?.id === target.id) setEditing(null);
    await removePayment(contractId, target.id);
  };

  return (
    <>
      <div style={toastStyles}>
        <Toast
          onClose={hideToast}
          show={toast.show}
          delay={4000}
          autohide
          bg={toast.variant}
        >
          <Toast.Header>
            <strong className="me-auto">
              {toast.variant === "success" ? "Éxito" : "Error"}
            </strong>
          </Toast.Header>
          <Toast.Body className="text-white">{toast.message}</Toast.Body>
        </Toast>
      </div>

      <SectionCard title="Pagos y traslado">
        <h6 className="mb-3">
          {cancelledSale ? "Historial de pagos" : "Pagos registrados"}
        </h6>
        {cancelledSale && (
          <p>
            Estos pagos no cuentan para el saldo mientras el contrato esté
            cancelado.
          </p>
        )}
        <PaymentsList
          cancelledSale={cancelledSale}
          payments={payments}
          onEdit={setEditing}
          onDelete={setDeleting}
        />

        <hr className="my-4" />

        <TransportSection
          status={contract.transportStatus ?? "pending_quote"}
          amount={contract.transportAmount ?? null}
          saving={savingTransport}
          onSave={(status, amount) =>
            saveTransport(contractId, status, amount)
          }
        />
        {!cancelledSale && balanceDue != null && (
          <p className="mt-3 mb-0">
            Saldo a pagar el día del evento:{" "}
            <strong>
              {formatContractAmount(balanceDue, contract.origin)}
            </strong>
          </p>
        )}

        {!cancelledSale && (
          <>
            <hr className="my-4" />
            <h6 className="mb-3">
              {editing ? "Editar pago" : "Agregar pago"}
            </h6>
            <PaymentForm
              key={editing?.id ?? "new"}
              contractId={contractId}
              payment={editing}
              onSubmit={handleSubmit}
              onCancel={editing ? () => setEditing(null) : undefined}
            />
          </>
        )}
      </SectionCard>

      <Modal
        show={deleting !== null}
        onHide={() => setDeleting(null)}
        dialogClassName="modal-dialog-centered"
      >
        <Modal.Header closeButton>
          <Modal.Title as="h5">Eliminar pago</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          ¿Seguro que quieres eliminar este pago? El saldo del contrato se
          recalculará.
        </Modal.Body>
        <Modal.Footer>
          <Button variant="light" onClick={() => setDeleting(null)}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={confirmDelete}>
            Eliminar
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
}
