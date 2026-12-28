import { type FormEvent, useCallback, useEffect, useState } from "react";
import { Alert, Button, Form, Spinner } from "react-bootstrap";
import {
  createNote,
  getContractNotes,
} from "../../../../api/services/notesService";
import type { Note } from "../../../../interfaces";
import { SectionCard } from "../SectionCard";

export function NotesSection({ contractId }: { contractId: number }) {
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [content, setContent] = useState("");
  const [visibleToClient, setVisibleToClient] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<"saved" | "failed" | null>(null);

  const load = useCallback(async () => {
    setLoadFailed(false);
    try {
      setNotes(await getContractNotes(contractId));
    } catch (error) {
      console.error("Error fetching contract notes:", error);
      setLoadFailed(true);
    }
  }, [contractId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting || !content.trim()) return;
    setSubmitting(true);
    setResult(null);
    try {
      const saved = await createNote({
        scope: "contract",
        targetId: contractId,
        kind: visibleToClient ? "public" : "internal",
        content: content.trim(),
      });
      if (notes) setNotes([...notes, saved]);
      else void load();
      setContent("");
      setVisibleToClient(false);
      setResult("saved");
    } catch (error) {
      console.error("Error creating note:", error);
      setResult("failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SectionCard title="Notas">
      {loadFailed ? (
        <Alert variant="danger">
          <p className="mb-2">No se pudieron cargar las notas.</p>
          <Button size="sm" variant="outline-danger" onClick={load}>
            Volver a cargar las notas
          </Button>
        </Alert>
      ) : notes === null ? (
        <Spinner animation="border" size="sm" role="status">
          <span className="visually-hidden">Cargando...</span>
        </Spinner>
      ) : notes.length === 0 ? (
        <p className="text-muted">Sin notas todavía.</p>
      ) : (
        <ul className="list-group list-group-flush mb-3">
          {notes.map((note) => (
            <li key={note.id} className="list-group-item px-0">
              <span
                className={`badge mb-1 ${
                  note.kind === "public" ? "bg-light-info" : "bg-light-secondary"
                }`}
              >
                {note.kind === "public" ? "La ve el cliente" : "Solo interna"}
              </span>
              <p className="mb-0 text-break">{note.content}</p>
            </li>
          ))}
        </ul>
      )}

      <Form onSubmit={handleSubmit}>
        <Form.Group controlId="noteContent">
          <Form.Label>Nueva nota</Form.Label>
          <Form.Control
            as="textarea"
            rows={3}
            value={content}
            disabled={submitting}
            onChange={(e) => setContent(e.target.value)}
          />
        </Form.Group>
        <Form.Check
          type="switch"
          id="noteVisibleToClient"
          className="mt-3"
          label="Mostrar al cliente"
          aria-describedby="noteVisibility"
          checked={visibleToClient}
          disabled={submitting}
          onChange={(e) => setVisibleToClient(e.target.checked)}
        />
        <p id="noteVisibility" className="small text-muted" aria-live="polite">
          {visibleToClient
            ? "El cliente la verá en su página y en su contrato."
            : "Solo la verá el equipo."}
        </p>
        <Button type="submit" disabled={submitting || !content.trim()}>
          {visibleToClient
            ? "Guardar nota para el cliente"
            : "Guardar nota interna"}
        </Button>
        {result === "saved" && (
          <p role="status" className="text-success mt-2 mb-0">
            Nota creada exitosamente
          </p>
        )}
        {result === "failed" && (
          <p role="alert" className="text-danger mt-2 mb-0">
            Error al crear la nota
          </p>
        )}
      </Form>
    </SectionCard>
  );
}
