import { useRouter } from "next/router";
import { FormEvent, useEffect, useState } from "react";
import {
  Alert,
  Button,
  Col,
  Container,
  Form,
  Row,
  Spinner,
} from "react-bootstrap";

import styles from "@assets/css/expo-bebe.module.css";
import {
  blockById,
  BookingBlockId,
  BOOKING_BLOCKS,
  blockLabel,
} from "@shared/scheduling/bookingBlocks";
import { getBrands } from "../../../api/services/brandService";
import {
  getCatalogProducts,
  getCatalogServices,
} from "../../../api/services/catalogService";
import type { Contract } from "../../../interfaces";
import type { CatalogProduct, CatalogService } from "../../catalog/types";
import { ConfirmSale } from "../../quoter/components/ConfirmSale";
import { QuoteBuilder } from "../../quoter/components/QuoteBuilder";
import type { ContractConfirmation } from "../../quoter/types";
import { CalendarView } from "../components/CalendarView";

const STORAGE_KEY = "expo-confirmation";

interface Slot {
  date: string;
  blockId: BookingBlockId;
}

interface Catalog {
  products: CatalogProduct[];
  services: CatalogService[];
}

/** The sale whose result is still unknown after a reload, if any. */
const pendingAttempt = (): ContractConfirmation | null => {
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null");
  } catch {
    return null;
  }
};

const civilDate = (date: string) => date.split("-").reverse().join("/");

const ManualSlot = ({ onChoose }: { onChoose: (slot: Slot) => void }) => {
  const [date, setDate] = useState("");
  const [blockId, setBlockId] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onChoose({ date, blockId: blockId as BookingBlockId });
  };

  return (
    <Form onSubmit={submit} className="mt-2">
      <p className="mb-2">
        La disponibilidad se verifica al confirmar la venta.
      </p>
      <Form.Group controlId="expo-date" className="mb-2">
        <Form.Label>Fecha del evento</Form.Label>
        <Form.Control
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
        />
      </Form.Group>
      <Form.Group controlId="expo-block" className="mb-2">
        <Form.Label>Horario</Form.Label>
        <Form.Select
          value={blockId}
          onChange={(event) => setBlockId(event.target.value)}
        >
          <option value="">Elige</option>
          {BOOKING_BLOCKS.map((block) => (
            <option key={block.id} value={block.id}>
              {blockLabel(block)}
            </option>
          ))}
        </Form.Select>
      </Form.Group>
      <Button type="submit" disabled={!date || !blockId}>
        Continuar sin ver la agenda
      </Button>
    </Form>
  );
};

/** Looking at dates and building the sale registers nothing until confirmed. */
export const ExpoSalePage = () => {
  const router = useRouter();
  const [chosenBrand, setChosenBrand] = useState<number | null>(null);
  const [brands, setBrands] = useState<{ id: number; name: string }[]>([]);
  const [brandsFailed, setBrandsFailed] = useState(false);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [picking, setPicking] = useState(true);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [catalogFailed, setCatalogFailed] = useState(false);
  const [contract, setContract] = useState<Contract | null>(null);
  const [initialOffer, setInitialOffer] =
    useState<ContractConfirmation["offer"]>();

  const queryBrand = Number(
    [router.query.brandId ?? router.query.brand].flat()[0]
  );
  const brandId = chosenBrand ?? (queryBrand > 0 ? queryBrand : 0);

  const loadCatalog = async () => {
    setCatalogFailed(false);
    try {
      const [products, services] = await Promise.all([
        getCatalogProducts(),
        getCatalogServices(),
      ]);
      setCatalog({ products, services });
    } catch {
      setCatalogFailed(true);
    }
  };

  useEffect(() => {
    loadCatalog();
    getBrands()
      .then(setBrands)
      .catch(() => setBrandsFailed(true));

    const pending = pendingAttempt();
    const block = BOOKING_BLOCKS.find(
      (candidate) => candidate.startsAt === pending?.startTime
    );
    if (!pending?.eventDate || !block) return;
    setSlot({ date: pending.eventDate, blockId: block.id });
    setChosenBrand(pending.offer?.brandId ?? null);
    setInitialOffer(pending.offer);
    setPicking(false);
  }, []);

  const choose = (next: Slot) => {
    setSlot(next);
    setPicking(false);
  };

  const startOver = () => {
    setInitialOffer(undefined);
    setContract(null);
    setSlot(null);
    setPicking(true);
  };

  if (contract)
    return (
      <Container className="py-4">
        <Alert variant="success">
          Venta registrada: contrato #{contract.id}.
        </Alert>
        <a
          className="btn btn-outline-primary"
          href={`/reserva/${contract.token}`}
        >
          Ver reserva del cliente
        </a>{" "}
        <Button onClick={startOver}>Nueva venta</Button>
      </Container>
    );

  const block = slot && blockById(slot.blockId);

  return (
    <>
      {picking && (
        <div className={styles.page}>
          <div className={styles.scroll}>
            <div className={styles.content}>
              <CalendarView
                initialDate={slot?.date}
                onReserve={choose}
                errorActions={<ManualSlot onChoose={choose} />}
              />
            </div>
          </div>
        </div>
      )}
      {/* Hidden, not unmounted, so the sale survives a change of date. */}
      {slot && block && (
        <Container fluid className="py-3" hidden={picking}>
          <Row className="g-2 align-items-end mb-3">
            <Col md="auto">
              <strong>
                {civilDate(slot.date)} · {blockLabel(block)}
              </strong>
            </Col>
            <Col md="auto">
              <Button
                variant="outline-primary"
                size="sm"
                onClick={() => setPicking(true)}
              >
                Cambiar fecha
              </Button>
            </Col>
            <Col md={3} className="ms-auto">
              <Form.Group controlId="expo-brand">
                <Form.Label>Marca</Form.Label>
                <Form.Select
                  value={brandId || ""}
                  onChange={(event) =>
                    setChosenBrand(Number(event.target.value))
                  }
                >
                  <option value="">Elige</option>
                  {brands.map((brand) => (
                    <option key={brand.id} value={brand.id}>
                      {brand.name}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>
          </Row>
          {brandsFailed && (
            <Alert variant="danger">No pudimos cargar las marcas.</Alert>
          )}
          {catalogFailed && (
            <Alert variant="danger">
              <span className="me-2">No pudimos cargar el catálogo.</span>
              <Button size="sm" variant="outline-danger" onClick={loadCatalog}>
                Reintentar
              </Button>
            </Alert>
          )}
          {!catalog && !catalogFailed && (
            <Spinner animation="border" role="status" />
          )}
          {catalog && (
            <QuoteBuilder
              {...catalog}
              initialOffer={initialOffer}
              atExpo
              renderSale={({ offer, ready, total }) => {
                const when = {
                  eventDate: slot.date,
                  startTime: block.startsAt,
                  endTime: block.endsAt,
                };
                return (
                  <ConfirmSale
                    storageKey={STORAGE_KEY}
                    sale={{ offer: { brandId, ...offer }, ...when }}
                    known={when}
                    total={total}
                    schedule={{
                      date: civilDate(slot.date),
                      time: blockLabel(block),
                    }}
                    blockedReason={
                      !ready
                        ? "Termina de armar la venta antes de confirmar."
                        : !brandId
                          ? "Elige la marca antes de confirmar."
                          : undefined
                    }
                    onConfirmed={setContract}
                  />
                );
              }}
            />
          )}
        </Container>
      )}
    </>
  );
};
