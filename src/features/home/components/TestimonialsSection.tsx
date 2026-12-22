import { useRouter } from "next/router";
import { HOME_TESTIMONIALS } from "../constants";
import styles from "../home.module.css";

export const TestimonialsSection = () => {
  const { query } = useRouter();
  if (query?.testimonios !== "true") return null;

  return (
    <section id="testimonios" className={styles.section} aria-labelledby="home-testimonials-title">
      <div className={styles.container}>
        <h2 id="home-testimonials-title">Lo cuentan quienes ya lo vivieron</h2>
        <ul className={styles.testimonials}>
          {HOME_TESTIMONIALS.map((item) => (
            <li key={item.occasion}>
              <p className={styles.example}>Ejemplo</p>
              <h3>{item.occasion}</h3>
              <p>{item.text}</p>
              <p className={styles.author}>
                {item.name} · {item.date}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
