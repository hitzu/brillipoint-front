import React, { ReactElement, useEffect, useState } from "react";
import Layout from "@layout/index";
import TableContainer from "@common/TableContainer";
import Link from "next/link";
import BreadcrumbItem from "@common/BreadcrumbItem";
import { Card, Col, Form, Row } from "react-bootstrap";
import {
  eventDateOf,
  formatEventDate,
} from "../../features/contracts/utils/eventBooking";
import { getContracts } from "../../api/services/contractService";
import { Contract } from "../../interfaces";

const SORT_MARKS: Record<string, string> = { asc: " ↑", desc: " ↓" };
const BY_EVENT_DATE = [{ id: "eventDate", desc: false }];

const columns = [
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
    id: "eventDate",
    header: ({ column }: any) =>
      `Fecha del evento${SORT_MARKS[column.getIsSorted() as string] ?? ""}`,
    enableColumnFilter: false,
    // Its digits would match searches by folio or phone.
    enableGlobalFilter: false,
    accessorFn: ({ bookings }: Contract) => eventDateOf(bookings),
    sortingFn: "basic",
    sortUndefined: "last",
    sortDescFirst: false,
    cell: (cellProps: any) => (
      <span className="text-nowrap">
        {formatEventDate(cellProps.getValue())}
      </span>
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
    cell: (cellProps: any) => (
      <Link
        href={`/contracts/${cellProps.row.original.id}`}
        className="btn btn-sm btn-outline-primary text-nowrap"
      >
        Ver contrato
      </Link>
    ),
  },
];

const ContractsListPage = () => {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [includeFinalized, setIncludeFinalized] = useState<boolean>(false);

  useEffect(() => {
    const fetchContracts = async () =>
      setContracts(await getContracts({ includeFinalized }));
    fetchContracts();
  }, [includeFinalized]);

  return (
    <React.Fragment>
      <BreadcrumbItem mainTitle="Contratos" subTitle="Lista de contratos" />
      <Row>
        <Col sm={12}>
          <Card className="table-card">
            <Card.Body>
              <TableContainer
                columns={columns}
                data={contracts}
                initialSorting={BY_EVENT_DATE}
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
