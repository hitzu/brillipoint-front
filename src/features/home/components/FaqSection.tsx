import styles from "../home.module.css";

const QUESTIONS = [
  {
    question: "No encuentro mis fotos, ¿qué hago?",
    answer:
      "Revisa que el código esté escrito igual que en la pantalla del photobooth. Si no aparecen, mándanos por WhatsApp el nombre y la fecha del evento y te ayudamos.",
  },
  {
    question: "¿Cuánto tiempo están disponibles las fotos?",
    answer: "La galería queda en línea 30 días después del evento. Te recomendamos descargar tus favoritas antes.",
  },
  {
    question: "¿Puedo contratar Photobooth y Glitter Bar juntos?",
    answer:
      "Sí. Cuéntanos la fecha, el lugar y cuántos invitados esperas, y te armamos una propuesta con los dos.",
  },
];

export const FaqSection = () => (
  <section id="preguntas" className={styles.section} aria-labelledby="home-faq-title">
    <div className={`${styles.container} ${styles.narrow}`}>
      <h2 id="home-faq-title">Preguntas frecuentes</h2>
      {QUESTIONS.map((item, index) => (
        <details key={item.question} className={styles.faq} open={index === 0}>
          <summary>{item.question}</summary>
          <p>{item.answer}</p>
        </details>
      ))}
    </div>
  </section>
);
