import React from "react";
import styles from "@assets/css/fotobooth.module.css";
import { useT } from "../../../../i18n/LocaleProvider";

type SessionNumberNoteProps = {
  sessionNumber?: number | null;
};

// Quiet note at the very end of mis-fotos: the guest rarely needs it, but
// staff find it there when a guest hands over their phone to reprint a photo.
// Renders nothing for a session that has no number.
const SessionNumberNote = ({ sessionNumber }: SessionNumberNoteProps) => {
  const { t } = useT();
  if (sessionNumber == null) return null;

  return (
    <p className={styles.sessionNumberNote}>
      {t("common.sessionNumber", { number: sessionNumber })}
    </p>
  );
};

export default SessionNumberNote;
