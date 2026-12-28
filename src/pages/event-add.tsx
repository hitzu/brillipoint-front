import Layout from "@layout/index";
import React, { ReactElement, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/router";
import BreadcrumbItem from "@common/BreadcrumbItem";
import { getContracts } from "../api/services/contractService";
import { getEvents } from "../api/services/eventsService";
import { getEventThemes } from "../api/services/eventThemesService";
import { getEventTypes } from "../api/services/eventTypesService";
import { toYMD } from "../features/booking-agenda/utils/businessDate";
import {
  EventCreateForm,
  type CreatedEvent,
} from "../features/events/components/EventCreateForm";
import { EventCreated } from "../features/events/components/EventCreated";
import styles from "../features/events/eventCreate.module.css";
import {
  buildContractOptions,
  type ContractOption,
} from "../features/events/utils/contractOptions";
import { EventThemes, GetEventTypesResponse } from "../interfaces";

interface FormData {
  options: ContractOption[];
  eventTypes: GetEventTypesResponse[];
  themes: EventThemes[];
  events: { id: number; key: string }[] | null;
}

const EventAdd = () => {
  const router = useRouter();
  const [data, setData] = useState<FormData | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [created, setCreated] = useState<CreatedEvent | null>(null);
  // Remounts an empty form for each new event.
  const [round, setRound] = useState(0);

  const load = useCallback(async () => {
    setLoadFailed(false);
    try {
      const [contracts, eventTypes, themes, events] = await Promise.all([
        getContracts({ includeFinalized: false, excludeWithEvents: true }),
        getEventTypes(),
        getEventThemes(),
        // Only used to suggest a free key: without it the form still works.
        getEvents().catch(() => null),
      ]);
      setData({
        options: buildContractOptions(contracts, toYMD(new Date())),
        eventTypes,
        themes,
        events,
      });
    } catch (error) {
      console.error("Error fetching form data:", error);
      setLoadFailed(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreated = (result: CreatedEvent) => {
    setData(
      (current) =>
        current && {
          ...current,
          options: current.options.filter(({ id }) => id !== result.contract.id),
          events: current.events && [...current.events, result.event],
        },
    );
    setCreated(result);
  };

  const linkedContractId =
    round === 0 && Number(router.query.contractId)
      ? Number(router.query.contractId)
      : null;

  return (
    <React.Fragment>
      <BreadcrumbItem mainTitle="Eventos" subTitle="Agregar evento" />
      <div className={styles.page}>
        {created ? (
          <EventCreated
            created={created}
            onCreateAnother={() => {
              setCreated(null);
              setRound((current) => current + 1);
            }}
          />
        ) : loadFailed ? (
          <div className={styles.card} role="alert">
            <p>
              No pudimos cargar los datos para crear el evento. Revisa tu
              conexión e intenta de nuevo.
            </p>
            <button type="button" className={styles.button} onClick={load}>
              Reintentar
            </button>
          </div>
        ) : data && router.isReady ? (
          <EventCreateForm
            key={round}
            {...data}
            linkedContractId={linkedContractId}
            focusSearch={round > 0}
            onCreated={handleCreated}
          />
        ) : (
          <p role="status">Cargando contratos…</p>
        )}
      </div>
    </React.Fragment>
  );
};

EventAdd.getLayout = (page: ReactElement) => {
  return <Layout>{page}</Layout>;
};

export default EventAdd;
