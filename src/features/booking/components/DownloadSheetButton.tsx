import { useState } from "react";
import { Col, Row } from "react-bootstrap";
import styles from "@assets/css/contract-public.module.css";
import type { ReservationSheet } from "../pdf/reservationSheet";

export const DownloadSheetButton = ({
  getSheet,
}: {
  /** Reads the current data; null when there is nothing to download anymore. */
  getSheet: () => Promise<ReservationSheet | null>;
}) => {
  const [status, setStatus] = useState<"idle" | "busy" | "failed">("idle");

  const download = async () => {
    setStatus("busy");
    try {
      const [sheet, { downloadReservationSheet }] = await Promise.all([
        getSheet(),
        import("../pdf/downloadReservationSheet"),
      ]);
      if (sheet) await downloadReservationSheet(sheet);
      setStatus("idle");
    } catch (error) {
      console.error("Error generating the PDF:", error);
      setStatus("failed");
    }
  };

  return (
    <Row className={`mb-4 ${styles["center-information-content"]}`}>
      <Col xs={12} md={10}>
        <button
          type="button"
          className={styles.btnSecondary}
          disabled={status === "busy"}
          onClick={download}
        >
          {status === "busy" ? "Preparando PDF…" : "Descargar PDF"}
        </button>
        {status === "failed" && (
          <p role="alert" className="small text-danger mt-2 mb-0">
            No pudimos generar el PDF. Intenta de nuevo.
          </p>
        )}
      </Col>
    </Row>
  );
};
