import { useEffect, useState } from "react";
import Head from "next/head";
import { Alert, Button, Card, Spinner } from "react-bootstrap";
import styles from "@assets/css/contract-public.module.css";

import { getPublicQuote } from "../../../api/services/quoterService";
import { SocialMediaPlugin } from "../../booking/components/SocialMediaPlugin";
import { formatPrice } from "../../catalog/utils";
import { PublicTerms } from "../../operational-rules/components/PublicTerms";
import { Discounts, Line } from "../components/OfferLines";
import { formatDay } from "../quoteStatus";
import type { PublicQuote, PublicQuoteOffer } from "../types";

type TabId = "summary" | "terms";

const TABS: { id: TabId; label: string }[] = [
  { id: "summary", label: "Resumen" },
  { id: "terms", label: "Términos" },
];

const Offer = ({ quote }: { quote: PublicQuoteOffer }) => {
  const schedule =
    quote.startTime && quote.endTime
      ? `${quote.startTime} a ${quote.endTime}`
      : null;

  return (
    <>
      <p className="mb-1">
        Cotización para <strong>{quote.customerName}</strong>
      </p>
      {quote.eventDate && (
        <p className="mb-1">
          {formatDay(quote.eventDate)}
          {schedule && `, ${schedule}`}
        </p>
      )}
      {quote.expired ? (
        <Alert variant="warning" className="mt-3">
          Esta cotización ha vencido. Contáctanos para consultar la
          disponibilidad de tu fecha.
        </Alert>
      ) : (
        <Alert variant="info" className="mt-3">
          <div>Precios válidos hasta el {formatDay(quote.validUntil)}.</div>
          <div>Esta cotización no aparta tu fecha.</div>
        </Alert>
      )}
      <Card className="mb-3">
        <Card.Body>
          <ul className="list-group list-group-flush mb-3">
            {quote.items.map((line, index) => (
              <Line key={index} line={line} />
            ))}
          </ul>
          <div className="d-flex justify-content-between">
            <span>Importe inicial</span>
            <span>{formatPrice(quote.initial)}</span>
          </div>
          <Discounts
            discounts={quote.discounts}
            amounts={quote.discountAmounts}
          />
          <div className="d-flex justify-content-between text-success">
            <span>Ahorro</span>
            <span>{formatPrice(quote.savings)}</span>
          </div>
          <div className="d-flex justify-content-between fs-4 fw-bold">
            <span>Total</span>
            <span>{formatPrice(quote.total)}</span>
          </div>
        </Card.Body>
      </Card>
    </>
  );
};

export const QuotePublicPage = ({ token }: { token: string | undefined }) => {
  const [quote, setQuote] = useState<PublicQuote | null>(null);
  const [tab, setTab] = useState<TabId>("summary");
  const [error, setError] = useState<"missing" | "failed" | null>(null);

  const load = async () => {
    if (!token) return;
    setError(null);
    try {
      setQuote(await getPublicQuote(token));
    } catch (failure) {
      const status = (failure as { response?: { status?: number } }).response
        ?.status;
      // The API answers 400 when the token is not a uuid, e.g. a truncated link.
      setError(status === 404 || status === 400 ? "missing" : "failed");
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  const selectTab = (id: TabId) => {
    setTab(id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const tabButtons = (base: string, active: string) =>
    TABS.map(({ id, label }) => (
      <button
        key={id}
        type="button"
        aria-current={tab === id ? "true" : undefined}
        className={[base, tab === id ? active : ""].join(" ")}
        onClick={() => selectTab(id)}
      >
        {label}
      </button>
    ));

  const offer = quote && quote.status !== "cancelled" ? quote : null;

  return (
    <div className={styles.contractPublicContainer}>
      <Head>
        <title>{`Tu cotización | ${quote?.brand.name ?? "Brillipoint"}`}</title>
      </Head>
      {quote && (
        <div className={styles.stickyHeader}>
          <div className={styles.contentMax}>
            <header className={[styles.header, styles.headerSticky].join(" ")}>
              <div className={styles.headerTitleRow}>
                {quote.brand.logoUrl ? (
                  <img
                    src={quote.brand.logoUrl}
                    alt={quote.brand.name}
                    style={{ height: 36 }}
                  />
                ) : (
                  <strong>{quote.brand.name}</strong>
                )}
                <h1 className={styles.title}>Tu cotización</h1>
              </div>
              {offer && (
                <div className={styles.tabsWrap}>
                  <div className={styles.tabPillsRow}>
                    {tabButtons(styles.tabPill, styles.tabPillActive)}
                  </div>
                </div>
              )}
            </header>
          </div>
        </div>
      )}
      <div className={styles.contentMax} style={{ maxWidth: 640 }}>
        {error === "missing" && (
          <Alert variant="secondary">No encontramos esta cotización.</Alert>
        )}
        {error === "failed" && (
          <Alert variant="danger">
            <span className="me-2">No pudimos cargar la cotización.</span>
            <Button size="sm" variant="outline-danger" onClick={load}>
              Reintentar
            </Button>
          </Alert>
        )}
        {!quote && !error && <Spinner animation="border" role="status" />}
        {quote && (
          <>
            {!offer ? (
              <Alert variant="secondary">
                Esta cotización ya no está disponible
              </Alert>
            ) : tab === "summary" ? (
              <Offer quote={offer} />
            ) : (
              <div className="mb-3">
                <PublicTerms rules={offer.rules} />
              </div>
            )}
            <SocialMediaPlugin
              copy={{
                title: "¿Tienes dudas sobre tu cotización?",
                whatsappMessage: `Hola, tengo una duda sobre mi cotización${
                  offer ? ` a nombre de ${offer.customerName}` : ""
                }.`,
                thanksText: `Gracias por cotizar con ${quote.brand.name}`,
              }}
            />
          </>
        )}
      </div>
      {offer && (
        <nav className={styles.bottomNav} aria-label="Secciones">
          {tabButtons(styles.bottomNavPill, styles.bottomNavPillActive)}
        </nav>
      )}
    </div>
  );
};
