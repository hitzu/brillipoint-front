import type { ReactNode } from "react";
import { Button, Modal } from "react-bootstrap";

interface Props {
  title: string;
  message: string;
  /** What the person must fill in before confirming. */
  children?: ReactNode;
  confirmLabel: string;
  alternative?: { label: string; onClick: () => void };
  /** Closing the dialog is then the only way out without choosing. */
  noCancel?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal = ({
  title,
  message,
  children,
  confirmLabel,
  alternative,
  noCancel,
  onConfirm,
  onCancel,
}: Props) => (
  <Modal show onHide={onCancel} centered animation={false}>
    <Modal.Header closeButton>
      <Modal.Title as="h5">{title}</Modal.Title>
    </Modal.Header>
    <Modal.Body>
      {message}
      {children && <div className="mt-3">{children}</div>}
    </Modal.Body>
    <Modal.Footer>
      {!noCancel && (
        <Button variant="light" onClick={onCancel}>
          Cancelar
        </Button>
      )}
      {alternative && (
        <Button variant="outline-primary" onClick={alternative.onClick}>
          {alternative.label}
        </Button>
      )}
      <Button onClick={onConfirm}>{confirmLabel}</Button>
    </Modal.Footer>
  </Modal>
);
