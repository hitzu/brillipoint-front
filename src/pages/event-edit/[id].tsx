import Layout from "@layout/index";
import Link from "next/link";
import { useRouter } from "next/router";
import React, {
  ReactElement,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import BreadcrumbItem from "@common/BreadcrumbItem";
import { Alert, Card, Col, Form, Row, Toast, Button } from "react-bootstrap";
import { useFormik } from "formik";
import {
  EventV2,
  EventThemes,
  EVENT_GALLERY_STATUSES,
  EVENT_GALLERY_VISIBILITIES,
  EventGalleryStatus,
  EventGalleryVisibility,
  GetEventTypesResponse,
} from "../../interfaces";
import {
  getEventById,
  getEvents,
  updateEventById,
} from "../../api/services/eventsService";
import { getContractById } from "../../api/services/contractService";
import { getEventTypes } from "../../api/services/eventTypesService";
import { getEventThemes } from "../../api/services/eventThemesService";
import { buildUpdateEventPayload } from "../../features/events/utils/eventPayload";
import EventThemeSection from "../../features/events/theme/EventThemeSection";
import {
  getEventApiProblem,
  keyTakenMessage,
} from "../../features/events/utils/eventErrors";
import { isKeyTaken } from "../../features/events/utils/eventKey";
import * as yup from "yup";

interface EventFormValues {
  key: string;
  eventType: string;
  eventThemeId: string;
  honoreesNames: string;
  albumPhrase: string;
  delegateName: string;
  photoCount: string;
  galleryStatus: EventGalleryStatus;
  galleryVisibility: EventGalleryVisibility;
}

const PHOTO_COUNT_OPTIONS = ["1", "2", "3", "4", "5"];

const GALLERY_STATUS_LABELS: Record<EventGalleryStatus, string> = {
  auto: "Automático (vence a los 30 días)",
  demo: "Demo de ventas (visible aunque esté vencida)",
};

const GALLERY_VISIBILITY_LABELS: Record<EventGalleryVisibility, string> = {
  private: "Privado",
  public: "Público",
};

const validationSchema = yup.object().shape({
  key: yup.string().trim().required("La clave del evento es requerida"),
  eventType: yup.string().required("El tipo de evento es requerido"),
  eventThemeId: yup.string().optional(),
  honoreesNames: yup
    .string()
    .required("Los nombres de los festejados son requeridos"),
  albumPhrase: yup.string().optional(),
  delegateName: yup.string().optional(),
  photoCount: yup.number().integer().min(1).max(5).optional(),
  galleryStatus: yup
    .mixed<EventGalleryStatus>()
    .oneOf([...EVENT_GALLERY_STATUSES])
    .required("El estado de la galería es requerido"),
  galleryVisibility: yup
    .mixed<EventGalleryVisibility>()
    .oneOf([...EVENT_GALLERY_VISIBILITIES])
    .required("La visibilidad de la galería es requerida"),
});

const EventEdit = () => {
  const router = useRouter();
  const { id } = router.query;

  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastVariant, setToastVariant] = useState<"success" | "danger">(
    "success"
  );
  const [eventTypes, setEventTypes] = useState<GetEventTypesResponse[]>([]);
  const [eventThemes, setEventThemes] = useState<EventThemes[]>([]);

  const [contractLabel, setContractLabel] = useState("");
  const [optionsFailed, setOptionsFailed] = useState(false);
  // Includes keys the API rejected, so the message stays until the key changes.
  const [knownEvents, setKnownEvents] = useState<
    { id: number; key: string }[]
  >([]);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  // A ref blocks a second submit before state re-renders the disabled button.
  const inFlight = useRef(false);
  const keyInput = useRef<HTMLInputElement>(null);
  const [loadedEvent, setLoadedEvent] = useState<EventV2 | null>(null);

  const formik = useFormik<EventFormValues>({
    initialValues: {
      key: "",
      eventType: "",
      eventThemeId: "",
      honoreesNames: "",
      albumPhrase: "",
      delegateName: "",
      photoCount: "2",
      galleryStatus: "auto",
      galleryVisibility: "private",
    },
    validationSchema,
    onSubmit: async (values) => {
      if (inFlight.current) return;
      if (takenMessage) {
        keyInput.current?.focus();
        return;
      }
      inFlight.current = true;
      setSaving(true);
      setSaveFailed(false);
      try {
        await updateEventById(Number(id), buildUpdateEventPayload(values));
        setLoadedEvent((event) => event && { ...event, key: values.key.trim() });
        setToastMessage("Cambios guardados");
        setToastVariant("success");
        setShowToast(true);
      } catch (error) {
        console.error("Error updating event:", error);
        if (getEventApiProblem(error) === "keyTaken") {
          setKnownEvents((known) => [...known, { id: 0, key: values.key }]);
          keyInput.current?.focus();
        } else {
          setSaveFailed(true);
        }
      } finally {
        inFlight.current = false;
        setSaving(false);
      }
    },
  });

  const { key } = formik.values;
  const keyChanged =
    loadedEvent !== null && key.trim() !== loadedEvent.key.trim();
  const takenMessage =
    keyChanged && isKeyTaken(knownEvents, key, loadedEvent.id)
      ? keyTakenMessage(knownEvents, key, loadedEvent.id)
      : null;
  const keyError =
    takenMessage ?? (formik.touched.key ? formik.errors.key : undefined);

  useEffect(() => {
    if (id && typeof id === "string") {
      const fetchEvent = async () => {
        try {
          const event = await getEventById(Number(id));
          setLoadedEvent(event);
          formik.setValues({
            key: event.key || "",
            eventType: String(event.eventTypeId || ""),
            eventThemeId:
              event.eventThemeId != null ? String(event.eventThemeId) : "",
            honoreesNames: event.honoreesNames || "",
            albumPhrase: event.albumPhrase || "",
            delegateName: event.delegateName || "",
            photoCount:
              event.photoCount != null ? String(event.photoCount) : "2",
            galleryStatus: event.galleryStatus ?? "auto",
            galleryVisibility: event.galleryVisibility ?? "private",
          });
          setContractLabel(`#${event.contractId}`);
          getContractById(event.contractId)
            .then(({ contract }) =>
              setContractLabel(`#${contract.sku} - ${contract.clientName}`),
            )
            .catch((error) => console.error("Error fetching contract:", error));
        } catch (error) {
          console.error("Error fetching event:", error);
          setToastMessage("Error al cargar el evento");
          setToastVariant("danger");
          setShowToast(true);
        }
      };
      fetchEvent();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const loadOptions = useCallback(async () => {
    setOptionsFailed(false);
    try {
      const [types, themes] = await Promise.all([
        getEventTypes(),
        getEventThemes(),
      ]);
      setEventTypes(types);
      setEventThemes(themes);
    } catch (error) {
      console.error("Error fetching event options:", error);
      setOptionsFailed(true);
    }
  }, []);

  useEffect(() => {
    loadOptions();
    // Only used to spot repeated keys early: the API still checks them on save.
    getEvents()
      .then((events) => setKnownEvents((known) => [...known, ...events]))
      .catch((error) => console.error("Error fetching events:", error));
  }, [loadOptions]);

  return (
    <React.Fragment>
      <BreadcrumbItem mainTitle="Eventos" subTitle="Editar evento" />

      <div
        style={{
          position: "fixed",
          top: "20px",
          right: "20px",
          zIndex: 9999,
        }}
      >
        <Toast
          onClose={() => setShowToast(false)}
          show={showToast}
          delay={4000}
          autohide
          bg={toastVariant}
        >
          <Toast.Header>
            <strong className="me-auto">
              {toastVariant === "success" ? "Éxito" : "Error"}
            </strong>
          </Toast.Header>
          <Toast.Body className="text-white">{toastMessage}</Toast.Body>
        </Toast>
      </div>

      <Row>
        <Col sm={12}>
          <Link href="/event-list" className="btn btn-link px-0 mb-3">
            <i className="ti ti-arrow-left" aria-hidden="true"></i> Volver al
            listado
          </Link>

          {optionsFailed && (
            <Alert variant="danger">
              <p>No pudimos cargar los tipos y temas de evento.</p>
              <Button variant="outline-danger" onClick={loadOptions}>
                Reintentar
              </Button>
            </Alert>
          )}

          <Card>
            <Card.Header>
              <h5>Información del evento</h5>
            </Card.Header>
            <Card.Body>
              <Form onSubmit={formik.handleSubmit}>
                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3" controlId="event-contract">
                      <Form.Label>Contrato</Form.Label>
                      <Form.Control type="text" value={contractLabel} disabled />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group className="mb-3" controlId="event-type">
                      <Form.Label>Tipo de evento</Form.Label>
                      <Form.Select
                        name="eventType"
                        value={formik.values.eventType}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur("eventType")}
                        isInvalid={
                          formik.touched.eventType && !!formik.errors.eventType
                        }
                      >
                        <option value="">Seleccionar tipo...</option>
                        {eventTypes.map((et) => (
                          <option key={et.id} value={et.id}>
                            {et.name}
                          </option>
                        ))}
                      </Form.Select>
                      <Form.Control.Feedback type="invalid">
                        {formik.errors.eventType}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group className="mb-3" controlId="event-theme">
                      <Form.Label>Tema del evento</Form.Label>
                      <Form.Select
                        name="eventThemeId"
                        value={formik.values.eventThemeId}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur("eventThemeId")}
                      >
                        <option value="">Sin tema...</option>
                        {eventThemes.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group className="mb-3" controlId="event-photo-count">
                      <Form.Label>Número de fotos</Form.Label>
                      <Form.Select
                        name="photoCount"
                        value={formik.values.photoCount}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur("photoCount")}
                        isInvalid={
                          formik.touched.photoCount &&
                          !!formik.errors.photoCount
                        }
                      >
                        {PHOTO_COUNT_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </Form.Select>
                      <Form.Control.Feedback type="invalid">
                        {formik.errors.photoCount}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group className="mb-3" controlId="event-key">
                      <Form.Label>Clave del evento</Form.Label>
                      <Form.Control
                        type="text"
                        placeholder="Ej: mariana-y-luis"
                        ref={keyInput}
                        name="key"
                        value={formik.values.key}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur("key")}
                        isInvalid={!!keyError}
                        aria-describedby="event-key-error event-key-warning"
                      />
                      <Form.Control.Feedback type="invalid" id="event-key-error">
                        {keyError}
                      </Form.Control.Feedback>
                      <div id="event-key-warning" role="status">
                        {keyChanged && (
                          <Alert variant="warning" className="mt-2 mb-0 py-2">
                            Si el evento ya está cargado en el iPad, vuelve a
                            cargarlo con la clave nueva. Mientras tanto, los
                            invitados verán el código anterior, que ya no
                            funcionará.
                          </Alert>
                        )}
                      </div>
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group className="mb-3" controlId="event-honorees">
                      <Form.Label>Nombres de festejados</Form.Label>
                      <Form.Control
                        type="text"
                        placeholder="Ej: Sinai y Eduardo"
                        name="honoreesNames"
                        value={formik.values.honoreesNames}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur("honoreesNames")}
                        isInvalid={
                          formik.touched.honoreesNames &&
                          !!formik.errors.honoreesNames
                        }
                      />
                      <Form.Control.Feedback type="invalid">
                        {formik.errors.honoreesNames}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group className="mb-3" controlId="event-phrase">
                      <Form.Label>Frase del álbum</Form.Label>
                      <Form.Control
                        type="text"
                        placeholder="Ej: Nuestro para siempre comienza hoy"
                        name="albumPhrase"
                        value={formik.values.albumPhrase}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur("albumPhrase")}
                        isInvalid={
                          formik.touched.albumPhrase &&
                          !!formik.errors.albumPhrase
                        }
                      />
                      <Form.Control.Feedback type="invalid">
                        {formik.errors.albumPhrase}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group className="mb-3" controlId="event-delegate">
                      <Form.Label>Nombre del contacto/delegado</Form.Label>
                      <Form.Control
                        type="text"
                        placeholder="Contacto principal del evento"
                        name="delegateName"
                        value={formik.values.delegateName}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur("delegateName")}
                        isInvalid={
                          formik.touched.delegateName &&
                          !!formik.errors.delegateName
                        }
                      />
                      <Form.Control.Feedback type="invalid">
                        {formik.errors.delegateName}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>
                  <Col md={12}>
                    <Form.Group className="mb-3" controlId="event-gallery-status">
                      <Form.Label>Estado de la galería</Form.Label>
                      <Form.Select
                        name="galleryStatus"
                        value={formik.values.galleryStatus}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur("galleryStatus")}
                        isInvalid={
                          formik.touched.galleryStatus &&
                          !!formik.errors.galleryStatus
                        }
                      >
                        {EVENT_GALLERY_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {GALLERY_STATUS_LABELS[status]}
                          </option>
                        ))}
                      </Form.Select>
                      <Form.Control.Feedback type="invalid">
                        {formik.errors.galleryStatus}
                      </Form.Control.Feedback>
                      <Form.Text className="text-muted">
                        Fotos activas: {loadedEvent?.activePhotoCount ?? 0}
                      </Form.Text>
                      {loadedEvent && loadedEvent.activePhotoCount === 0 && (
                        <Alert variant="warning" className="mt-2 mb-0 py-2">
                          Este evento no tiene fotos activas, así que el modo
                          demo no mostrará nada.
                        </Alert>
                      )}
                    </Form.Group>
                  </Col>
                  <Col md={12}>
                    <Form.Group className="mb-3" controlId="event-gallery-visibility">
                      <Form.Label>Visibilidad de la galería</Form.Label>
                      <Form.Text className="text-muted d-block mb-1">
                        Público: para eventos donde los invitados no se
                        conocen (expos, tianguis). /mis-fotos deja de ofrecer
                        la galería del evento.
                      </Form.Text>
                      <Form.Select
                        name="galleryVisibility"
                        value={formik.values.galleryVisibility}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur("galleryVisibility")}
                        isInvalid={
                          formik.touched.galleryVisibility &&
                          !!formik.errors.galleryVisibility
                        }
                      >
                        {EVENT_GALLERY_VISIBILITIES.map((visibility) => (
                          <option key={visibility} value={visibility}>
                            {GALLERY_VISIBILITY_LABELS[visibility]}
                          </option>
                        ))}
                      </Form.Select>
                      <Form.Control.Feedback type="invalid">
                        {formik.errors.galleryVisibility}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>
                </Row>

                {saveFailed && (
                  <Alert variant="danger">
                    No pudimos guardar los cambios. Revisa tu conexión e intenta
                    de nuevo.
                  </Alert>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  className="btn-page w-100 mt-2"
                  disabled={saving}
                  aria-busy={saving}
                >
                  {saving ? "Guardando…" : "Guardar cambios"}
                </Button>
              </Form>
            </Card.Body>
          </Card>

          {loadedEvent && (
            <EventThemeSection
              eventId={loadedEvent.id}
              initialThemeOverrides={loadedEvent.themeOverrides}
              token={loadedEvent.token}
              honoreesNames={loadedEvent.honoreesNames}
            />
          )}
        </Col>
      </Row>
    </React.Fragment>
  );
};

EventEdit.getLayout = (page: ReactElement) => {
  return <Layout>{page}</Layout>;
};

export default EventEdit;
