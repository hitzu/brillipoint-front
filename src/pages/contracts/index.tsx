import React, {
  ReactElement,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import Layout from "@layout/index";
import TableContainer from "@common/TableContainer";
import { canCreateEvent } from "../../features/events/utils/contractOptions";
import Link from "next/link";
import BreadcrumbItem from "@common/BreadcrumbItem";
import { Alert, Button, Card, Col, Form, Modal, Row } from "react-bootstrap";
import DeleteModal from "@common/DeleteModal";
import FinalizeModal from "@common/FinalizeModal";
import {
  CreateNoteModal,
  PrepProfileModal,
  PaymentsModal,
  ScheduleBookingModal,
} from "../../features/contracts";
import { toYMD } from "../../features/booking-agenda/utils/businessDate";
import type { ContractOption } from "../../features/booking-agenda/types";
import { bookingConflictMessage } from "@shared/scheduling/bookingConflict";
import {
  cancelContract,
  deleteContractById,
  finalizeContract,
  getContracts,
  reopenContract,
} from "../../api/services/contractService";
import { Contract } from "../../interfaces";

const ContractsListPage = () => {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const [deleteId, setDeleteId] = useState<number>(0);
  const [showFinalizeModal, setShowFinalizeModal] = useState<boolean>(false);
  const [finalizeId, setFinalizeId] = useState<number>(0);
  const [showPaymentsModal, setShowPaymentsModal] = useState<boolean>(false);
  const [paymentsContractId, setPaymentsContractId] = useState<number>(0);
  const [showNoteModal, setShowNoteModal] = useState<boolean>(false);
  const [noteContractId, setNoteContractId] = useState<number>(0);
  const [showPrepProfileModal, setShowPrepProfileModal] =
    useState<boolean>(false);
  const [prepProfileContractId, setPrepProfileContractId] = useState<number>(0);
  const [includeFinalized, setIncludeFinalized] = useState<boolean>(false);
  const [scheduleContract, setScheduleContract] =
    useState<ContractOption | null>(null);

  const [cancelId, setCancelId] = useState<number>(0);
  const [actionError, setActionError] = useState<string>("");

  const fetchContracts = useCallback(async () => {
    const response = (await getContracts({
      includeFinalized,
    })) as Contract[];
    setContracts(response);
  }, [includeFinalized]);

  useEffect(() => {
    fetchContracts();
  }, [fetchContracts]);

  const handleClose = () => {
    setShowDeleteModal(false);
    setDeleteId(0);
  };

  const handleDeleteId = async () => {
    if (deleteId) {
      try {
        await deleteContractById(deleteId);
        setContracts(contracts.filter((contract) => contract.id !== deleteId));
      } catch (error) {
        console.error("Error deleting contract:", error);
      }
    }
    handleClose();
  };

  const handleDelete = useCallback((id: number) => {
    setShowDeleteModal(true);
    setDeleteId(id);
  }, []);

  const changeStatus = useCallback(
    async (change: () => Promise<void>, failure: string) => {
      setActionError("");
      try {
        await change();
        await fetchContracts();
      } catch (error) {
        setActionError(bookingConflictMessage(error) ?? failure);
      }
    },
    [fetchContracts],
  );

  const handleCancelConfirm = async () => {
    const id = cancelId;
    setCancelId(0);
    await changeStatus(
      () => cancelContract(id),
      "No se pudo cancelar el contrato. Intenta de nuevo.",
    );
  };

  const handleReopen = useCallback(
    (id: number) =>
      changeStatus(
        () => reopenContract(id),
        "No se pudo reabrir el contrato. Intenta de nuevo.",
      ),
    [changeStatus],
  );

  const handleFinalizeClose = () => {
    setShowFinalizeModal(false);
    setFinalizeId(0);
  };

  const handleFinalizeConfirm = async () => {
    if (finalizeId) {
      try {
        await finalizeContract(finalizeId);
        await fetchContracts();
      } catch (error) {
        console.error("Error finalizing contract:", error);
      }
    }
    handleFinalizeClose();
  };

  const handleFinalize = useCallback((id: number) => {
    setShowFinalizeModal(true);
    setFinalizeId(id);
  }, []);

  const handlePayments = useCallback((id: number) => {
    setPaymentsContractId(id);
    setShowPaymentsModal(true);
  }, []);

  const handlePaymentsClose = () => {
    setShowPaymentsModal(false);
    setPaymentsContractId(0);
  };

  const handleSchedule = useCallback((contract: Contract) => {
    setScheduleContract({
      id: contract.id,
      sku: contract.sku ?? "",
      clientName: contract.clientName ?? "",
    });
  }, []);

  const handleScheduleClose = () => setScheduleContract(null);

  const handleCreateNote = useCallback((id: number) => {
    setNoteContractId(id);
    setShowNoteModal(true);
  }, []);

  const handlePrepProfile = useCallback((id: number) => {
    setPrepProfileContractId(id);
    setShowPrepProfileModal(true);
  }, []);

  const handlePrepProfileClose = () => {
    setShowPrepProfileModal(false);
    setPrepProfileContractId(0);
  };

  const handleNoteClose = () => {
    setShowNoteModal(false);
    setNoteContractId(0);
  };

  const columns = useMemo(
    () => [
      {
        header: "sku",
        accessorKey: "sku",
        enableColumnFilter: false,
      },
      {
        header: "Nombre del cliente",
        enableColumnFilter: false,
        accessorKey: "clientName",
        cell: (cellProps: any) => (
          <>
            <span>{cellProps.row.original.clientName}</span>
            {cellProps.row.original.status === "cancelled" && (
              <span className="badge bg-light-danger ms-2">Cancelado</span>
            )}
          </>
        ),
      },
      {
        header: "Telefono del cliente",
        enableColumnFilter: false,
        accessorKey: "clientPhone",
      },
      {
        header: "Traslado",
        enableColumnFilter: false,
        accessorKey: "transportStatus",
        cell: (cellProps: any) => {
          const status = cellProps.row.original.transportStatus;
          if (status === "pending_quote") {
            return <span className="badge bg-light-warning">Por cotizar</span>;
          }
          if (status === "quoted") {
            return <span className="badge bg-light-info">Cotizado</span>;
          }
          return <span className="badge bg-light-success">Incluido</span>;
        },
      },
      {
        header: "token",
        enableColumnFilter: false,
        accessorKey: "token",
        cell: (cellProps: any) => {
          return (
            <div>
              <Link
                href={`/reserva/${cellProps.row.original.token}`}
                target="_blank"
              >
                {cellProps.row.original.token}
              </Link>
            </div>
          );
        },
      },
      {
        header: "Acciones",
        enableColumnFilter: false,
        cell: (cellProps: any) => {
          return (
            <React.Fragment>
              <ul className="list-inline me-auto mb-0">
                <li
                  className="list-inline-item align-bottom"
                  data-bs-toggle="tooltip"
                  title="Agendar"
                >
                  <Link
                    href="#!"
                    className="avtar avtar-xs btn-link-info"
                    onClick={() => handleSchedule(cellProps.row.original)}
                    aria-label="Agendar evento del contrato"
                  >
                    <i className="ti ti-calendar-plus f-18"></i>
                  </Link>
                </li>
                {canCreateEvent(cellProps.row.original) && (
                  <li
                    className="list-inline-item align-bottom"
                    data-bs-toggle="tooltip"
                    title="Crear evento"
                  >
                    <Link
                      href={`/event-add?contractId=${cellProps.row.original.id}`}
                      className="avtar avtar-xs btn-link-success"
                      aria-label="Crear evento del contrato"
                    >
                      <i className="ti ti-confetti f-18"></i>
                    </Link>
                  </li>
                )}
                <li
                  className="list-inline-item align-bottom"
                  data-bs-toggle="tooltip"
                  title="Pagos"
                >
                  <Link
                    href="#!"
                    className="avtar avtar-xs btn-link-primary"
                    onClick={() => handlePayments(cellProps.row.original.id)}
                    aria-label="Pagos del contrato"
                  >
                    <i className="ti ti-cash f-18"></i>
                  </Link>
                </li>
                <li
                  className="list-inline-item align-bottom"
                  data-bs-toggle="tooltip"
                  title="Finalizar"
                >
                  <Link
                    href="#!"
                    className="avtar avtar-xs btn-link-success"
                    onClick={() => handleFinalize(cellProps.row.original.id)}
                    aria-label="Finalizar contrato"
                  >
                    <i className="ti ti-check f-18"></i>
                  </Link>
                </li>
                <li
                  className="list-inline-item align-bottom"
                  data-bs-toggle="tooltip"
                  title="Crear nota"
                >
                  <Link
                    href="#!"
                    className="avtar avtar-xs btn-link-warning"
                    onClick={() => handleCreateNote(cellProps.row.original.id)}
                    aria-label="Crear nota para el evento"
                  >
                    <i className="ti ti-note f-18"></i>
                  </Link>
                </li>
                <li
                  className="list-inline-item align-bottom"
                  data-bs-toggle="tooltip"
                  title="Respuestas"
                >
                  <Link
                    href="#!"
                    className="avtar avtar-xs btn-link-secondary"
                    onClick={() => handlePrepProfile(cellProps.row.original.id)}
                    aria-label="Ver respuestas del cliente"
                  >
                    <i className="ti ti-clipboard-list f-18"></i>
                  </Link>
                </li>
                {cellProps.row.original.origin !== "quoter" ? (
                  <li
                    className="list-inline-item align-bottom"
                    data-bs-toggle="tooltip"
                    title="Delete"
                  >
                    <Link
                      href="#!"
                      className="avtar avtar-xs btn-link-danger"
                      onClick={() => handleDelete(cellProps.row.original.id)}
                      aria-label="Eliminar contrato"
                    >
                      <i className="ti ti-trash f-18"></i>
                    </Link>
                  </li>
                ) : cellProps.row.original.status === "cancelled" ? (
                  <li className="list-inline-item align-bottom" title="Reabrir">
                    <button
                      type="button"
                      className="avtar avtar-xs btn-link-success border-0 bg-transparent"
                      onClick={() => handleReopen(cellProps.row.original.id)}
                      aria-label="Reabrir contrato"
                    >
                      <i className="ti ti-rotate f-18"></i>
                    </button>
                  </li>
                ) : (
                  <li className="list-inline-item align-bottom" title="Cancelar">
                    <button
                      type="button"
                      className="avtar avtar-xs btn-link-danger border-0 bg-transparent"
                      onClick={() => setCancelId(cellProps.row.original.id)}
                      aria-label="Cancelar contrato"
                    >
                      <i className="ti ti-ban f-18"></i>
                    </button>
                  </li>
                )}
              </ul>
            </React.Fragment>
          );
        },
      },
    ],
    [
      handleDelete,
      handleReopen,
      handleFinalize,
      handlePayments,
      handleCreateNote,
      handlePrepProfile,
      handleSchedule,
    ],
  );

  const paymentContract = contracts.find(({ id }) => id === paymentsContractId);

  return (
    <React.Fragment>
      <DeleteModal
        show={showDeleteModal}
        handleClose={handleClose}
        handleDeleteId={handleDeleteId}
      />
      <Modal show={cancelId !== 0} onHide={() => setCancelId(0)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Cancelar contrato</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          La fecha quedará libre para otra venta y los pagos quedarán
          cancelados. El contrato se conserva como historial.
        </Modal.Body>
        <Modal.Footer>
          <Button variant="light" onClick={() => setCancelId(0)}>
            Volver
          </Button>
          <Button variant="danger" onClick={handleCancelConfirm}>
            Sí, cancelar contrato
          </Button>
        </Modal.Footer>
      </Modal>
      <FinalizeModal
        show={showFinalizeModal}
        handleClose={handleFinalizeClose}
        handleConfirm={handleFinalizeConfirm}
      />
      <PaymentsModal
        show={showPaymentsModal}
        handleClose={handlePaymentsClose}
        contractId={paymentsContractId}
        contract={paymentContract}
      />
      <CreateNoteModal
        show={showNoteModal}
        handleClose={handleNoteClose}
        contractId={noteContractId}
      />
      <PrepProfileModal
        show={showPrepProfileModal}
        handleClose={handlePrepProfileClose}
        contractId={prepProfileContractId}
      />
      <ScheduleBookingModal
        show={scheduleContract !== null}
        contract={scheduleContract}
        initialDate={toYMD(new Date())}
        handleClose={handleScheduleClose}
      />

      <BreadcrumbItem mainTitle="Contratos" subTitle="Lista de contratos" />
      <Row>
        <Col sm={12}>
          {actionError && <Alert variant="danger">{actionError}</Alert>}
          <Card className="table-card">
            <Card.Body>
              <TableContainer
                columns={columns || []}
                data={contracts || []}
                isGlobalFilter={true}
                isBordered={false}
                customPageSize={50}
                tableClass="table table-hover tbl-product datatable-table"
                theadClass="table-light"
                isPagination={true}
                topRightContent={
                  <Form.Check
                    type="checkbox"
                    id="includeFinalized"
                    label="Incluir finalizados"
                    checked={includeFinalized}
                    onChange={(e) => setIncludeFinalized(e.target.checked)}
                    className="mb-0 ps-3"
                  />
                }
              />
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </React.Fragment>
  );
};

ContractsListPage.getLayout = (page: ReactElement) => {
  return <Layout>{page}</Layout>;
};

export default ContractsListPage;
