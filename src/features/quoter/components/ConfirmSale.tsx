import { AxiosError } from "axios";
import { FormEvent, Fragment, useEffect, useState } from "react";
import { Alert, Button, Card, Col, Form, Row } from "react-bootstrap";

import { confirmContract } from "../../../api/services/contractService";
import { getUsers } from "../../../api/services/usersService";
import type { Contract, UserInfo } from "../../../interfaces";
import type { PaymentMethod } from "../../../interfaces/payments";
import { bookingConflictMessage } from "../../../shared/scheduling/bookingConflict";
import { formatPrice } from "../../catalog/utils";
import { limitPhoneInput } from "../../expo-bebe/utils/contactValidation";
import {
  expiredConfirmationKey,
  expiredConfirmationMessage,
} from "../confirmationNotice";
import type { ContractConfirmation } from "../types";

interface Props {
  /** Where an attempt with an unknown result survives a reload. */
  storageKey: string;
  sale: Pick<
    ContractConfirmation,
    "quoteId" | "offer" | "eventDate" | "startTime" | "endTime"
  >;
  /** Data already captured; only what is missing here is asked. */
  known: {
    clientName?: string | null;
    clientPhone?: string | null;
    clientEmail?: string | null;
    eventDate?: string | null;
    startTime?: string | null;
    endTime?: string | null;
  };
  total: number;
  blockedReason?: string;
  /** Adds a summary to check with the customer before confirming. */
  schedule?: { date: string; time: string };
  onConfirmed: (contract: Contract) => void;
}

const REJECTIONS: Record<number, string> = {
  66: "Esta cotización ya se convirtió en contrato. Recarga la página.",
  67: "Extiende la cotización antes de confirmar.",
  68: "La cotización está cancelada. Reactívala antes de confirmar.",
  73: "La fecha u horario no coinciden con la cotización. Recarga la página.",
};

const CONVERTED = 66;

const isPhone = (value?: string | null) =>
  /^(521?)?\d{10}$/.test(value?.replace(/\D/g, "") ?? "");

const rejectionMessage = (error: AxiosError, deposit: number) => {
  const code = (error.response?.data as { code?: number })?.code ?? 0;
  const reason =
    REJECTIONS[code] ?? bookingConflictMessage(error) ?? "Revisa los datos.";
  // A converted quote does have a sale, registered by someone else.
  return code === CONVERTED
    ? reason
    : `${reason} La venta no quedó registrada. No cobres otra vez el anticipo de ${formatPrice(deposit)}: corrige y vuelve a confirmar.`;
};

/** Refills the form after a reload, so a rejected retry loses nothing. */
const captured = ({ deposit, userId, ...sent }: ContractConfirmation) => ({
  clientName: sent.clientName ?? "",
  clientPhone: sent.clientPhone ?? "",
  clientEmail: sent.clientEmail ?? "",
  eventDate: sent.eventDate ?? "",
  startTime: sent.startTime ?? "",
  endTime: sent.endTime ?? "",
  userId: String(userId),
  amount: String(deposit.amount),
  method: deposit.method,
});

const readAttempt = (key: string): ContractConfirmation | null => {
  try {
    return JSON.parse(window.localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
};

export const ConfirmSale = ({
  storageKey,
  sale,
  known,
  total,
  blockedReason,
  schedule,
  onConfirmed,
}: Props) => {
  const [values, setValues] = useState({
    clientName: "",
    clientPhone: "",
    clientEmail: "",
    eventDate: "",
    startTime: "",
    endTime: "",
    userId: "",
    amount: "",
    method: "",
  });
  const [sellers, setSellers] = useState<UserInfo[]>([]);
  const [sellersFailed, setSellersFailed] = useState(false);
  const [pending, setPending] = useState(() => readAttempt(storageKey));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getUsers()
      .then(setSellers)
      .catch(() => setSellersFailed(true));
  }, []);

  const askName = !known.clientName;
  const askContact = !isPhone(known.clientPhone) && !known.clientEmail;
  const askDate = !sale.eventDate && !known.eventDate;
  const askTime = !known.startTime || !known.endTime;

  const typed = (field: keyof typeof values) => values[field].trim();
  const badPhone =
    askContact && !!typed("clientPhone") && !isPhone(values.clientPhone);
  const complete =
    (!askName || typed("clientName")) &&
    (!askContact || typed("clientPhone") || typed("clientEmail")) &&
    !badPhone &&
    (!askDate || values.eventDate) &&
    (!askTime || (values.startTime && values.endTime)) &&
    values.userId &&
    Number(values.amount) > 0 &&
    values.method;

  const deposit = Number(values.amount) || 0;
  const balance =
    Math.max(0, Math.round(total * 100) - Math.round(deposit * 100)) / 100;

  const attempt = (): ContractConfirmation => ({
    confirmationKey: globalThis.crypto.randomUUID(),
    userId: Number(values.userId),
    ...sale,
    ...(askName && { clientName: typed("clientName") }),
    ...(askContact &&
      typed("clientPhone") && { clientPhone: typed("clientPhone") }),
    ...(askContact &&
      typed("clientEmail") && { clientEmail: typed("clientEmail") }),
    ...(askDate && { eventDate: values.eventDate }),
    ...(askTime && {
      startTime: values.startTime,
      endTime: values.endTime,
    }),
    deposit: {
      amount: Number(values.amount),
      method: values.method as PaymentMethod,
    },
  });

  const send = async (payload: ContractConfirmation) => {
    window.localStorage.setItem(storageKey, JSON.stringify(payload));
    setBusy(true);
    setError(null);
    try {
      const contract = await confirmContract(payload);
      window.localStorage.removeItem(storageKey);
      onConfirmed(contract);
    } catch (failure) {
      const status =
        failure instanceof AxiosError ? failure.response?.status : undefined;
      // Only these answers prove that nothing was registered.
      if (status === 400 || status === 409) {
        window.localStorage.removeItem(storageKey);
        setPending(null);
        setValues(captured(payload));
        setError(
          rejectionMessage(failure as AxiosError, payload.deposit.amount)
        );
      } else {
        if (status === 401) {
          window.sessionStorage.setItem(expiredConfirmationKey, "1");
          setError(expiredConfirmationMessage);
        }
        setPending(payload);
      }
    } finally {
      setBusy(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    send(attempt());
  };

  const input = (field: keyof typeof values, label: string, type = "text") => (
    <Col sm={6}>
      <Form.Group controlId={`confirm-${field}`}>
        <Form.Label>{label}</Form.Label>
        <Form.Control
          type={type}
          inputMode={field === "clientPhone" ? "numeric" : undefined}
          step={field === "amount" ? "0.01" : undefined}
          value={values[field]}
          onChange={(event) =>
            setValues({
              ...values,
              [field]:
                field === "clientPhone"
                  ? limitPhoneInput(event.target.value, values.clientPhone)
                  : event.target.value,
            })
          }
        />
      </Form.Group>
    </Col>
  );

  const select = (
    field: keyof typeof values,
    label: string,
    options: [string | number, string][]
  ) => (
    <Col sm={6}>
      <Form.Group controlId={`confirm-${field}`}>
        <Form.Label>{label}</Form.Label>
        <Form.Select
          value={values[field]}
          onChange={(event) =>
            setValues({ ...values, [field]: event.target.value })
          }
        >
          <option value="">Elige</option>
          {options.map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </Form.Select>
      </Form.Group>
    </Col>
  );

  return (
    <Card role="region" aria-label="Confirmar contrato" className="mt-3">
      <Card.Body>
        <h5>Confirmar contrato</h5>
        {pending ? (
          <>
            <Alert variant="warning">
              {error ??
                `No sabemos si la venta quedó registrada. Compruébalo antes de cobrar otra vez: anticipo capturado de ${formatPrice(pending.deposit.amount)}.`}
            </Alert>
            <Button disabled={busy} onClick={() => send(pending)}>
              Comprobar y reintentar
            </Button>
          </>
        ) : (
          <Form onSubmit={submit}>
            <p>
              {sale.offer
                ? `Total de la venta: ${formatPrice(total)}`
                : `Se vende la cotización guardada: ${formatPrice(total)}.`}
            </p>
            {blockedReason && <Alert variant="warning">{blockedReason}</Alert>}
            {error && <Alert variant="danger">{error}</Alert>}
            {sellersFailed && (
              <Alert variant="danger">No pudimos cargar los vendedores.</Alert>
            )}
            <Row className="g-2 mb-3">
              {askName && input("clientName", "Nombre")}
              {askContact && input("clientPhone", "Teléfono", "tel")}
              {askContact && input("clientEmail", "Correo", "email")}
              {askContact && (
                <Col xs={12}>
                  <Form.Text>Basta con teléfono o correo.</Form.Text>
                </Col>
              )}
              {askDate && input("eventDate", "Fecha del evento", "date")}
              {askTime && input("startTime", "Hora de inicio", "time")}
              {askTime && input("endTime", "Hora de término", "time")}
              {select(
                "userId",
                "Vendedor",
                sellers.map((seller) => [
                  seller.id,
                  seller.name ?? `#${seller.id}`,
                ])
              )}
              {input("amount", "Anticipo", "number")}
              {select("method", "Forma de pago", [
                ["cash", "Efectivo"],
                ["transfer", "Transferencia"],
                ["card", "Tarjeta"],
              ])}
            </Row>
            {!blockedReason && Number(values.amount) > total && (
              <Alert variant="warning">
                El anticipo supera el total de {formatPrice(total)}. Revisa el
                importe antes de confirmar.
              </Alert>
            )}
            {badPhone && (
              <p className="text-danger">El teléfono debe tener 10 dígitos.</p>
            )}
            {schedule && !blockedReason && (
              <section aria-label="Resumen antes de confirmar" className="py-0">
                <dl className="row mb-3">
                  {[
                    ["Fecha", schedule.date],
                    ["Horario", schedule.time],
                    ["Total", formatPrice(total)],
                    ["Anticipo", formatPrice(deposit)],
                    ["Saldo", formatPrice(balance)],
                  ].map(([term, value]) => (
                    <Fragment key={term}>
                      <dt className="col-4">{term}</dt>
                      <dd className="col-8 mb-1">{value}</dd>
                    </Fragment>
                  ))}
                </dl>
              </section>
            )}
            <Button
              type="submit"
              disabled={busy || !complete || !!blockedReason}
            >
              Confirmar y registrar anticipo
            </Button>
          </Form>
        )}
      </Card.Body>
    </Card>
  );
};
