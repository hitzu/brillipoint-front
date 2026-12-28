import type { ReactNode } from "react";
import { Card } from "react-bootstrap";

interface SectionCardProps {
  title: string;
  children: ReactNode;
}

/** Named region of the contract page. Not a `<section>`: the admin template pads those. */
export const SectionCard = ({ title, children }: SectionCardProps) => (
  <Card role="region" aria-label={title}>
    <Card.Header>
      <h5 className="mb-0">{title}</h5>
    </Card.Header>
    <Card.Body>{children}</Card.Body>
  </Card>
);
