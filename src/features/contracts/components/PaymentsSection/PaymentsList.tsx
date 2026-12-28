import React from "react";
import { Button } from "react-bootstrap";
import type { Payment, PaymentMethod } from "../../../../interfaces";
import { PAYMENT_METHOD_LABELS } from "./types";

interface PaymentsListProps {
  payments: Payment[];
  cancelledSale?: boolean;
  onEdit: (payment: Payment) => void;
  onDelete: (payment: Payment) => void;
}

const METHOD_BADGE_COLOR: Record<PaymentMethod, string> = {
  cash: "success",
  transfer: "info",
  card: "primary",
};

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleDateString("es-MX", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatAmount(value: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(value);
}

export function PaymentsList({
  payments,
  cancelledSale,
  onEdit,
  onDelete,
}: PaymentsListProps) {
  if (payments.length === 0) {
    return (
      <p className="text-muted text-center py-4 mb-0">
        No hay pagos registrados todavía.
      </p>
    );
  }

  return (
    <ul className="list-unstyled mb-0">
      {payments.map((payment) => (
        <li key={payment.id} className="border-top py-2">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <span>{formatDate(payment.receivedAt)}</span>
            <span
              className={`badge bg-light-${
                METHOD_BADGE_COLOR[payment.method] ?? "secondary"
              } rounded-pill`}
            >
              {PAYMENT_METHOD_LABELS[payment.method] ?? payment.method}
            </span>
            {cancelledSale && (
              <span className="badge bg-secondary">Pago cancelado</span>
            )}
            <strong className="ms-auto">{formatAmount(payment.amount)}</strong>
          </div>
          {(payment.reference || payment.note) && (
            <div className="text-muted text-break">
              {payment.reference || payment.note}
            </div>
          )}
          <div className="d-flex flex-wrap justify-content-end">
            {payment.receiptUrl && (
              <a
                href={payment.receiptUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm btn-link"
              >
                Ver comprobante
              </a>
            )}
            <Button
              size="sm"
              variant="link"
              disabled={cancelledSale}
              onClick={() => onEdit(payment)}
            >
              Editar
            </Button>
            <Button
              size="sm"
              variant="link"
              className="text-danger"
              disabled={cancelledSale}
              onClick={() => onDelete(payment)}
            >
              Eliminar
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}
