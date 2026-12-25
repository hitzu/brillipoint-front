import Link from "next/link";
import { Button } from "react-bootstrap";

interface Props {
  submitLabel: string;
  disabled: boolean;
  cancelHref: string;
}

export const FormActions = ({ submitLabel, disabled, cancelHref }: Props) => (
  <>
    <Button type="submit" disabled={disabled}>
      {submitLabel}
    </Button>
    <Link href={cancelHref} className="btn btn-link">
      Cancelar
    </Link>
  </>
);
