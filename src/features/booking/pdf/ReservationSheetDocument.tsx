import type { ReactNode } from "react";
import {
  Document,
  Image,
  Link,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import { toPdfText } from "./pdfText";
import type { ReservationSheet } from "./reservationSheet";

// Same palette as contract-public.module.css, on white so it prints well.
const INK = "#2c201c";
const MUTED = "#5a4540";
const LINE = "#d8ccc5";

const styles = StyleSheet.create({
  page: {
    padding: 40,
    paddingBottom: 64,
    fontFamily: "Helvetica",
    fontSize: 10,
    lineHeight: 1.4,
    color: INK,
  },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 16 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 12,
    borderBottom: `1 solid ${LINE}`,
  },
  logo: { height: 40, maxWidth: 160, objectFit: "contain" },
  brand: { fontFamily: "Helvetica-Bold", fontSize: 14 },
  title: { fontFamily: "Times-Italic", fontSize: 24, lineHeight: 1.2 },
  right: { textAlign: "right" },
  identity: { alignItems: "flex-end" },
  discounts: { marginTop: 5 },
  notice: { marginTop: 14, padding: 10, border: `1 solid ${LINE}` },
  section: { marginTop: 16 },
  heading: { fontFamily: "Times-Bold", fontSize: 14, marginBottom: 4 },
  bold: { fontFamily: "Helvetica-Bold" },
  muted: { color: MUTED, fontSize: 9 },
  was: { color: MUTED, textDecoration: "line-through" },
  item: { paddingVertical: 5, borderBottom: `0.5 solid ${LINE}` },
  grow: { flex: 1 },
  footer: {
    position: "absolute",
    bottom: 28,
    left: 40,
    right: 40,
    fontSize: 8,
    color: MUTED,
  },
});

type TextStyle = (typeof styles)[keyof typeof styles];

const T = ({
  children,
  style,
}: {
  children: string;
  style?: TextStyle | TextStyle[];
}) => <Text style={style}>{toPdfText(children)}</Text>;

const Row = ({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) => (
  <View style={styles.row} wrap={false}>
    <View style={styles.grow}>
      <T>{label}</T>
    </View>
    <T style={strong ? [styles.right, styles.bold] : styles.right}>{value}</T>
  </View>
);

const Section = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <View style={styles.section}>
    <View minPresenceAhead={40}>
      <T style={styles.heading}>{title}</T>
    </View>
    {children}
  </View>
);

const Lines = ({ lines }: { lines: ReservationSheet["services"] }) => (
  <>
    {lines.map((line, index) => (
      <View key={index} style={styles.item}>
        <View style={styles.row} wrap={false}>
          <View style={styles.grow}>
            <T style={styles.bold}>{line.name}</T>
          </View>
          {line.wasPrice && <T style={styles.was}>{line.wasPrice}</T>}
          <T style={styles.bold}>{line.price}</T>
        </View>
        {line.details.map((detail, position) => (
          <T key={position} style={styles.muted}>
            {detail}
          </T>
        ))}
      </View>
    ))}
  </>
);

export const ReservationSheetDocument = ({
  sheet,
  logo,
}: {
  sheet: ReservationSheet;
  /** PNG data URI; without it the brand goes by its name. */
  logo: string | null;
}) => (
  <Document
    title={`${sheet.title} ${sheet.folio}`}
    author={sheet.brand.name}
    language="es-MX"
  >
    <Page size="LETTER" style={styles.page}>
      <View style={styles.header}>
        {logo ? (
          <Image src={logo} style={styles.logo} />
        ) : (
          <T style={styles.brand}>{sheet.brand.name}</T>
        )}
        <View style={styles.identity}>
          <T style={styles.title}>{sheet.title}</T>
          <T>{`Folio ${sheet.folio}`}</T>
          <T style={styles.muted}>
            {`Descargado el ${sheet.downloadedOn}`}
          </T>
        </View>
      </View>

      {sheet.notice && (
        <View style={styles.notice}>
          {sheet.notice.title && (
            <T style={styles.bold}>{sheet.notice.title}</T>
          )}
          <T>{sheet.notice.text}</T>
        </View>
      )}

      <Section title="Datos del cliente">
        {sheet.client.map((row) => (
          <Row key={row.label} {...row} />
        ))}
      </Section>

      {sheet.dates.length > 0 && (
        <Section title="Fechas de los eventos">
          {sheet.dates.map((row, index) => (
            <Row key={index} {...row} />
          ))}
        </Section>
      )}

      {sheet.services.length > 0 && (
        <Section title="Servicios">
          <Lines lines={sheet.services} />
          {sheet.discounts.length > 0 && (
            <View style={styles.discounts}>
              {sheet.discounts.map((row, index) => (
                <Row key={index} {...row} />
              ))}
            </View>
          )}
        </Section>
      )}

      {sheet.extras.length > 0 && (
        <Section title="Extras">
          <Lines lines={sheet.extras} />
        </Section>
      )}

      <Section title="Total y pagos">
        {sheet.money.map((row) => (
          <Row key={row.label} {...row} strong />
        ))}
        {sheet.moneyNotes.map((note) => (
          <T key={note} style={styles.muted}>
            {note}
          </T>
        ))}
      </Section>

      {sheet.transport && (
        <Section title="Traslado">
          <T>{sheet.transport}</T>
        </Section>
      )}

      {sheet.payments.length > 0 && (
        <Section title="Histórico de pagos">
          {sheet.payments.map((payment) => (
            <View key={payment.label} wrap={false}>
              <Row label={payment.label} value={payment.value} />
              <T style={styles.muted}>{payment.detail}</T>
            </View>
          ))}
        </Section>
      )}

      {sheet.notes.length > 0 && (
        <Section title="Notas de la reserva">
          {sheet.notes.map((note, index) => (
            <T key={index}>{note}</T>
          ))}
        </Section>
      )}

      <Text style={styles.footer} fixed>
        Consulta los términos vigentes en{" "}
        <Link src={sheet.link}>{sheet.link}</Link>
      </Text>
    </Page>
  </Document>
);
