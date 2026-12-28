import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { copyText } from "../../brand-manual/utils/clipboard";
import type { CreatedEvent } from "./EventCreateForm";
import styles from "../eventCreate.module.css";

interface EventCreatedProps {
  created: CreatedEvent;
  onCreateAnother: () => void;
}

export const EventCreated = ({ created, onCreateAnother }: EventCreatedProps) => {
  const { event, contract, photoCount, galleryVisibility } = created;
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [copyState, setCopyState] = useState("");

  useEffect(() => titleRef.current?.focus(), []);

  const details = [
    contract.eventDate
      ? `${contract.day} ${contract.month} ${contract.year}`
      : "Sin fecha de evento",
    contract.venueName,
    photoCount === "1" ? "1 foto por sesión" : `${photoCount} fotos por sesión`,
    galleryVisibility === "public" ? "Galería pública" : "Galería privada",
  ];

  return (
    <section className={`${styles.card} ${styles.done}`}>
      <h3 ref={titleRef} tabIndex={-1}>
        Evento creado
      </h3>
      <p className={styles.doneName}>{event.honoreesNames}</p>
      <p className={styles.help}>{details.filter(Boolean).join(" · ")}</p>
      <div className={styles.bigKey}>
        <div>
          Clave para el iPad
          <b>{event.key}</b>
        </div>
        <div>
          <button
            type="button"
            className={styles.button}
            onClick={async () =>
              setCopyState(
                (await copyText(event.key))
                  ? "Clave copiada"
                  : "Copia la clave a mano",
              )
            }
          >
            Copiar clave
          </button>
          <p role="status" className={styles.help}>
            {copyState}
          </p>
        </div>
      </div>
      <div className={styles.actions}>
        <Link
          href={`/event-edit/${event.id}`}
          className={`${styles.button} ${styles.primary}`}
        >
          Personalizar tema
        </Link>
        <Link
          href={`/fiesta/${event.token}?source=admin_page&cache=off`}
          className={styles.button}
          target="_blank"
        >
          Ver galería
        </Link>
        <button type="button" className={styles.button} onClick={onCreateAnother}>
          Crear otro evento
        </button>
      </div>
    </section>
  );
};
