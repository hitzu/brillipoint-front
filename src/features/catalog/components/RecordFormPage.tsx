import BreadcrumbItem from "@common/BreadcrumbItem";
import Link from "next/link";
import { ReactNode, useEffect, useState } from "react";
import { Alert, Card } from "react-bootstrap";

interface Props<T> {
  /** Null opens an empty form. */
  id: number | null;
  load: (id: number) => Promise<T>;
  section: string;
  title: string;
  listHref: string;
  listLabel: string;
  notFound: string;
  loadError: string;
  children: (record: T | null) => ReactNode;
}

type State<T> =
  | { status: "loading" | "missing" | "failed" }
  | { status: "ready"; record: T | null };

/** Full-width page of a create or edit form. The form mounts with its record already loaded. */
export const RecordFormPage = <T,>({
  id,
  load,
  section,
  title,
  listHref,
  listLabel,
  notFound,
  loadError,
  children,
}: Props<T>) => {
  const [state, setState] = useState<State<T>>(
    id === null ? { status: "ready", record: null } : { status: "loading" }
  );

  useEffect(() => {
    if (id === null) return;
    if (!Number.isInteger(id) || id <= 0) {
      setState({ status: "missing" });
      return;
    }
    let current = true;
    load(id)
      .then((record) => current && setState({ status: "ready", record }))
      .catch(
        (error) =>
          current &&
          setState({ status: error?.response?.status === 404 ? "missing" : "failed" })
      );
    return () => {
      current = false;
    };
  }, [id, load]);

  return (
    <>
      <BreadcrumbItem mainTitle={section} subTitle={title} />
      {state.status === "loading" && <p>Cargando…</p>}
      {(state.status === "missing" || state.status === "failed") && (
        <>
          <Alert variant={state.status === "missing" ? "warning" : "danger"}>
            {state.status === "missing" ? notFound : loadError}
          </Alert>
          <Link href={listHref}>Volver a {listLabel}</Link>
        </>
      )}
      {state.status === "ready" && (
        <Card>
          <Card.Body>{children(state.record)}</Card.Body>
        </Card>
      )}
    </>
  );
};
