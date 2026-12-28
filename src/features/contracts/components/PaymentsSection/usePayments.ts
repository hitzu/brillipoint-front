import { useCallback, useState } from "react";
import type {
  ContractTransportStatus,
  CreatePaymentPayload,
  UpdatePaymentPayload,
} from "../../../../interfaces";
import { updateContractTransport } from "../../../../api/services/contractService";
import {
  createPayment,
  deletePayment,
  updatePayment,
} from "../../../../api/services/paymentService";

type ToastVariant = "success" | "danger";

interface ToastState {
  show: boolean;
  message: string;
  variant: ToastVariant;
}

const initialToast: ToastState = {
  show: false,
  message: "",
  variant: "success",
};

/** `onChanged` must not reject: the change is already saved when it runs. */
export function usePayments(onChanged: () => Promise<void>) {
  const [savingTransport, setSavingTransport] = useState(false);
  const [toast, setToast] = useState<ToastState>(initialToast);

  const hideToast = useCallback(() => {
    setToast((prev) => ({ ...prev, show: false }));
  }, []);

  const run = async (
    change: () => Promise<unknown>,
    success: string,
    failure: string
  ): Promise<boolean> => {
    try {
      await change();
    } catch (error) {
      console.error(failure, error);
      setToast({ show: true, message: failure, variant: "danger" });
      return false;
    }
    await onChanged();
    setToast({ show: true, message: success, variant: "success" });
    return true;
  };

  const saveTransport = async (
    contractId: number,
    status: ContractTransportStatus,
    amount?: number
  ): Promise<boolean> => {
    setSavingTransport(true);
    const saved = await run(
      () => updateContractTransport(contractId, { status, amount }),
      "Traslado actualizado",
      "Error al actualizar el traslado"
    );
    setSavingTransport(false);
    return saved;
  };

  const addPayment = (payload: CreatePaymentPayload) =>
    run(
      () => createPayment(payload),
      "Pago registrado exitosamente",
      "Error al registrar el pago"
    );

  const editPayment = (
    contractId: number,
    paymentId: number,
    payload: UpdatePaymentPayload
  ) =>
    run(
      () => updatePayment(contractId, paymentId, payload),
      "Pago actualizado",
      "Error al actualizar el pago"
    );

  const removePayment = (contractId: number, paymentId: number) =>
    run(
      () => deletePayment(contractId, paymentId),
      "Pago eliminado",
      "Error al eliminar el pago"
    );

  return {
    toast,
    hideToast,
    addPayment,
    editPayment,
    removePayment,
    savingTransport,
    saveTransport,
  };
}
