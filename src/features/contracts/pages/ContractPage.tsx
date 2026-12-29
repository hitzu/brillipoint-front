import { useState } from "react";
import Link from "next/link";
import { Alert, Button, Col, Row, Spinner } from "react-bootstrap";
import BreadcrumbItem from "@common/BreadcrumbItem";
import { toYMD } from "../../booking-agenda/utils/businessDate";
import { ContractFolio } from "../components/ContractFolio";
import { ContractStatusSection } from "../components/ContractStatusSection";
import { EventSection } from "../components/EventSection";
import { NotesSection } from "../components/NotesSection";
import { PaymentsSection } from "../components/PaymentsSection";
import { PrepProfileSection } from "../components/PrepProfileSection";
import { ScheduleBookingModal } from "../components/ScheduleBookingModal";
import { SummarySection } from "../components/SummarySection";
import { useContractDetail } from "../hooks/useContractDetail";

const BackToList = () => (
  <Link href="/contracts" className="d-inline-block mb-3">
    ← Volver a contratos
  </Link>
);

export const ContractNotFound = () => (
  <>
    <BreadcrumbItem mainTitle="Contratos" subTitle="Contrato" />
    <BackToList />
    <p>No encontramos este contrato.</p>
  </>
);

export const ContractPage = ({ contractId }: { contractId: number }) => {
  const { detail, failure, reload } = useContractDetail(contractId);
  const [scheduling, setScheduling] = useState(false);

  if (failure === "not-found") return <ContractNotFound />;

  if (!detail) {
    return (
      <>
        <BreadcrumbItem mainTitle="Contratos" subTitle="Contrato" />
        <BackToList />
        {failure ? (
          <Alert variant="danger">
            <p className="mb-2">No se pudo cargar el contrato.</p>
            <Button size="sm" variant="outline-danger" onClick={reload}>
              Reintentar
            </Button>
          </Alert>
        ) : (
          <div>
            <Spinner animation="border" role="status">
              <span className="visually-hidden">Cargando...</span>
            </Spinner>
          </div>
        )}
      </>
    );
  }

  const { contract } = detail;

  return (
    <>
      {/* Quoter folios are one long word, wider than a phone. */}
      <div className="text-break">
        <BreadcrumbItem
          mainTitle="Contratos"
          subTitle={`${contract.clientName} · ${contract.sku}`}
        />
      </div>
      <BackToList />
      {failure && (
        <Alert variant="warning">
          <p className="mb-2">
            No se pudieron actualizar los datos. Lo que ves puede estar
            desactualizado.
          </p>
          <Button size="sm" variant="outline-dark" onClick={reload}>
            Actualizar
          </Button>
        </Alert>
      )}
      <div className="d-flex align-items-baseline gap-1 mb-3">
        <span>Folio:</span>
        <ContractFolio sku={contract.sku} token={contract.token} />
      </div>
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        {contract.status === "cancelled" && (
          <span className="badge bg-light-danger">Cancelado</span>
        )}
        {contract.status === "finalized" && (
          <span className="badge bg-light-success">Finalizado</span>
        )}
        <Button onClick={() => setScheduling(true)}>Agendar</Button>
      </div>

      <Row>
        <Col xl={8}>
          <SummarySection detail={detail} />
          <PaymentsSection detail={detail} onChanged={reload} />
        </Col>
        <Col xl={4}>
          <EventSection contract={contract} />
          <NotesSection contractId={contractId} />
          <PrepProfileSection contractId={contractId} />
        </Col>
      </Row>
      <ContractStatusSection contract={contract} onChanged={reload} />

      <ScheduleBookingModal
        show={scheduling}
        contract={contract}
        initialDate={toYMD(new Date())}
        handleClose={() => setScheduling(false)}
        onCreated={reload}
      />
    </>
  );
};
