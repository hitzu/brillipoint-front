import { ReactNode } from "react";
import { Button } from "react-bootstrap";

import { publicQuoteUrl, useCopyQuoteLink } from "../useCopyQuoteLink";

interface Props {
  token: string;
  /** Extra links shown after the copy button. */
  children?: ReactNode;
}

/** The link the customer opens, in view, with a way to copy it. */
export const QuoteLink = ({ token, children }: Props) => {
  const { message, copy } = useCopyQuoteLink();

  return (
    <div className="d-flex flex-wrap align-items-center gap-2">
      <span className="text-break small">{publicQuoteUrl(token)}</span>
      <Button variant="outline-primary" onClick={() => copy(token)}>
        Copiar enlace
      </Button>
      {children}
      {message && (
        <span className="small" role="status">
          {message}
        </span>
      )}
    </div>
  );
};
