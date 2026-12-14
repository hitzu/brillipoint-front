import React, { ReactElement, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/router";
import { Card, Col, Row, Spinner, Table } from "react-bootstrap";
import Layout from "@layout/index";
import BreadcrumbItem from "@common/BreadcrumbItem";
import {
  EventAnalyticsRawRow,
  EventBehaviorResponse,
  getEventAnalyticsRows,
  getEventBehavior,
} from "../../api/services/eventAnalyticsService";

const ReactApexChart = dynamic(() => import("react-apexcharts"), {
  ssr: false,
});

const NO_DATA = "Sin datos para este evento";

const ES_LOCALE = {
  name: "es",
  options: {
    months: [
      "enero", "febrero", "marzo", "abril", "mayo", "junio",
      "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
    ],
    shortMonths: [
      "ene", "feb", "mar", "abr", "may", "jun",
      "jul", "ago", "sep", "oct", "nov", "dic",
    ],
    days: ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"],
    shortDays: ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"],
    toolbar: { download: "Descargar", exportToSVG: "Descargar SVG", exportToPNG: "Descargar PNG", exportToCSV: "Descargar CSV" },
  },
};

// Business wording for the Mis fotos actions (UX-02): internal names stay
// in the capture quality section only.
const SESSION_ACTION_LABELS: Record<string, string> = {
  download: "Descargaron sus fotos",
  session_social_clicked: "Compartieron en redes",
  session_whatsapp_clicked: "Compartieron por WhatsApp",
  share_confirm_executed: "Compartieron",
  reward_promo_opened: "Abrieron la promoción",
};

const percent = (rate: number | null) =>
  rate === null ? "-" : `${Math.round(rate * 100)}%`;

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString("es-MX");

const EmptyState = () => (
  <p className="text-muted text-center my-4">{NO_DATA}</p>
);

const SectionLoading = () => (
  <div className="text-center my-4">
    <Spinner animation="border" size="sm" className="me-2" />
    Cargando métricas...
  </div>
);

const EventAnalyticsPage = () => {
  const router = useRouter();
  const { token } = router.query;

  const [data, setData] = useState<EventBehaviorResponse | null>(null);
  const [rows, setRows] = useState<EventAnalyticsRawRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token || typeof token !== "string") return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const [behavior, raw] = await Promise.all([
          getEventBehavior(token),
          getEventAnalyticsRows(token),
        ]);
        if (cancelled) return;
        setData(behavior);
        setRows(raw);
      } catch (err: any) {
        if (cancelled) return;
        setData(null);
        setError(
          err?.response?.status === 404
            ? "Evento no encontrado"
            : "No se pudieron cargar las métricas",
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const sessions = data?.sessionsOpened;
  const sessionActions = data?.sessionActions;
  const visits = data?.reservationVisits;

  const actionsChart = {
    series: [
      {
        name: "Sesiones abiertas",
        data: (sessionActions?.actions ?? []).map((a) =>
          Math.round((a.rate ?? 0) * 100),
        ),
      },
    ],
    options: {
      chart: { type: "bar" as const, height: 280, toolbar: { show: false } },
      plotOptions: { bar: { horizontal: true, borderRadius: 4 } },
      dataLabels: { enabled: true, formatter: (v: number) => `${v}%` },
      colors: ["#04A9F5"],
      xaxis: {
        max: 100,
        categories: (sessionActions?.actions ?? []).map(
          (a) => SESSION_ACTION_LABELS[a.action] ?? a.action,
        ),
        labels: { formatter: (v: string) => `${v}%` },
      },
      yaxis: { labels: { maxWidth: 240 } },
    },
  };

  const visitDays = (visits?.days ?? []).map((d) => new Date(d.day).getTime());
  const eventTime = visits?.eventDate
    ? new Date(visits.eventDate).getTime()
    : null;
  const visitsRange =
    visitDays.length > 0
      ? {
          min: Math.min(...visitDays),
          max: Math.max(...visitDays, ...(eventTime ? [eventTime] : [])),
        }
      : null;

  const visitsChart = {
    series: [
      {
        name: "Visitas del cliente",
        data: (visits?.days ?? []).map((d) => ({ x: d.day, y: d.visits })),
      },
    ],
    options: {
      chart: {
        type: "line" as const,
        height: 300,
        zoom: { enabled: false },
        locales: [ES_LOCALE],
        defaultLocale: "es",
      },
      stroke: { curve: "straight" as const, width: 2 },
      markers: { size: 4 },
      colors: ["#04A9F5"],
      // The line runs up to the event date, so the marker is always in range.
      xaxis: {
        type: "datetime" as const,
        ...(visitsRange ? { min: visitsRange.min, max: visitsRange.max } : {}),
      },
      yaxis: {
        min: 0,
        stepSize: 1,
        labels: { formatter: (v: number) => `${Math.round(v)}` },
      },
      annotations: visits?.eventDate
        ? {
            xaxis: [
              {
                x: new Date(visits.eventDate).getTime(),
                borderColor: "#e91e63",
                label: {
                  text: "Fecha del evento",
                  orientation: "horizontal",
                  position: "top",
                  offsetX: -50,
                  style: { color: "#fff", background: "#e91e63" },
                },
              },
            ],
          }
        : {},
    },
  };

  return (
    <React.Fragment>
      <BreadcrumbItem mainTitle="Eventos" subTitle="Métricas del evento" />

      {error && (
        <div className="alert alert-warning" role="alert">
          {error}
        </div>
      )}

      {data?.includesStaffVisits && (
        <p className="text-muted small mb-3">Incluye visitas del staff</p>
      )}

      <Row>
        <Col xs={12}>
          <Card>
            <Card.Header>
              <h5 className="mb-0">Mis fotos</h5>
              <small className="text-muted">
                Cuenta sesiones del photobooth, no personas.
              </small>
            </Card.Header>
            <Card.Body>
              {loading ? (
                <SectionLoading />
              ) : !sessions || sessions.completed === 0 ? (
                <EmptyState />
              ) : (
                <>
                  <h2 className="mb-0">{percent(sessions.rate)}</h2>
                  <p className="text-muted">
                    de las sesiones del photobooth se abrieron en Mis fotos (
                    {sessions.opened} sesiones abiertas de {sessions.completed}{" "}
                    completadas)
                  </p>
                  {sessionActions && sessionActions.openedSessions > 0 ? (
                    <>
                      <h6 className="mt-4">
                        Qué hicieron en las {sessionActions.openedSessions}{" "}
                        sesiones abiertas
                      </h6>
                      <p className="text-muted small mb-0">
                        Porcentaje de sesiones abiertas que lo hicieron al
                        menos una vez.
                      </p>
                      <ReactApexChart
                        options={actionsChart.options}
                        series={actionsChart.series}
                        type="bar"
                        height={280}
                      />
                    </>
                  ) : (
                    <EmptyState />
                  )}
                </>
              )}
            </Card.Body>
          </Card>
        </Col>

        <Col xs={12}>
          <Card>
            <Card.Header>
              <h5 className="mb-0">Reserva</h5>
              <small className="text-muted">
                Visitas del cliente a su página de reserva.
              </small>
            </Card.Header>
            <Card.Body>
              {loading ? (
                <SectionLoading />
              ) : !visits || visits.days.length === 0 ? (
                <EmptyState />
              ) : (
                <>
                  <h2 className="mb-0">
                    {visits.days.reduce((sum, d) => sum + d.visits, 0)}
                  </h2>
                  <p className="text-muted">visitas del cliente en total</p>
                  <ReactApexChart
                    options={visitsChart.options}
                    series={visitsChart.series}
                    type="line"
                    height={300}
                  />
                </>
              )}
            </Card.Body>
          </Card>
        </Col>

        <Col xs={12}>
          <Card>
            <Card.Header>
              <h5 className="mb-0">Calidad de la captura</h5>
              <small className="text-muted">
                Para revisar que los datos se guardan bien. Aquí sí aparecen
                los nombres internos.
              </small>
            </Card.Header>
            <Card.Body>
              {loading ? (
                <SectionLoading />
              ) : !data || data.capture.rows.length === 0 ? (
                <EmptyState />
              ) : (
                <>
                  {sessions && sessions.openedWithoutCompleted > 0 && (
                    <div className="alert alert-warning" role="alert">
                      {sessions.openedWithoutCompleted === 1
                        ? "1 sesión abierta no tiene"
                        : `${sessions.openedWithoutCompleted} sesiones abiertas no tienen`}{" "}
                      su sesión completada del photobooth.
                    </div>
                  )}
                  <Table responsive size="sm" className="align-middle">
                    <thead>
                      <tr>
                        <th>Acción</th>
                        <th>Origen</th>
                        <th>Superficie</th>
                        <th className="text-end">Filas</th>
                        <th>Primera captura</th>
                        <th>Última captura</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.capture.rows.map((r) => (
                        <tr key={`${r.action}|${r.source}|${r.surface}`}>
                          <td>{r.action}</td>
                          <td>{r.source ?? "(sin origen)"}</td>
                          <td>{r.surface ?? "(sin superficie)"}</td>
                          <td className="text-end">{r.count}</td>
                          <td>{formatDateTime(r.firstAt)}</td>
                          <td>{formatDateTime(r.lastAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                  {data.capture.missingActions.length > 0 && (
                    <>
                      <h6 className="mt-3">Acciones sin ninguna fila (0)</h6>
                      <p className="text-muted small mb-0">
                        {data.capture.missingActions.join(", ")}
                      </p>
                    </>
                  )}
                </>
              )}
            </Card.Body>
          </Card>
        </Col>

        <Col xs={12}>
          <Card>
            <Card.Header>
              <h5 className="mb-0">Últimas filas capturadas</h5>
            </Card.Header>
            <Card.Body>
              {loading ? (
                <SectionLoading />
              ) : rows.length === 0 ? (
                <EmptyState />
              ) : (
                <Table responsive size="sm" className="align-middle">
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Acción</th>
                      <th>Origen</th>
                      <th>Superficie</th>
                      <th>Sesión</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id}>
                        <td>{formatDateTime(r.createdAt)}</td>
                        <td>{r.action}</td>
                        <td>{r.source ?? "-"}</td>
                        <td>{r.surface ?? "-"}</td>
                        <td>{r.sessionId ?? "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </React.Fragment>
  );
};

EventAnalyticsPage.getLayout = (page: ReactElement) => {
  return <Layout>{page}</Layout>;
};

export default EventAnalyticsPage;
