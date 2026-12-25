import Link from "next/link";
import { Form } from "react-bootstrap";

interface Props {
  newHref: string;
  newLabel: string;
  search?: { label: string; value: string; onChange: (value: string) => void };
}

export const ListToolbar = ({ newHref, newLabel, search }: Props) => (
  <div className="d-flex flex-wrap gap-2 mb-3">
    {search && (
      <Form.Control
        className="w-auto flex-grow-1"
        type="search"
        aria-label={search.label}
        placeholder={search.label}
        value={search.value}
        onChange={(event) => search.onChange(event.target.value)}
      />
    )}
    <Link href={newHref} className="btn btn-primary ms-auto">
      {newLabel}
    </Link>
  </div>
);

interface EmptyProps {
  total: number | undefined;
  visible: number;
  emptyText: string;
}

/** Tells an empty list from a search without results; nothing while it loads. */
export const ListEmptyText = ({ total, visible, emptyText }: EmptyProps) => {
  if (total === undefined || visible > 0) return null;
  return <p>{total === 0 ? emptyText : "Ningún resultado coincide con la búsqueda."}</p>;
};
