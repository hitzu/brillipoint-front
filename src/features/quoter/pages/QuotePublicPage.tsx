import { useEffect, useState } from "react";
import { Alert, Button } from "react-bootstrap";
import styles from "@assets/css/contract-public.module.css";

import { getPublicQuote } from "../../../api/services/quoterService";
import { PublicPageShell } from "../../booking/components/PublicPageShell";
import { PublicPageSkeleton } from "../../booking/components/PublicPageSkeleton";
import { ReservationClientSection } from "../../booking/components/ReservationClientSection";
import { ReservationDatesSection } from "../../booking/components/ReservationDatesSection";
import { ReservationPreviewNotice } from "../../booking/components/ReservationPreviewNotice";
import { ReservationSaleSection } from "../../booking/components/ReservationSaleSection";
import { ReservationSaleTerms } from "../../booking/components/ReservationSaleTerms";
import { SocialMediaPlugin } from "../../booking/components/SocialMediaPlugin";
import { DownloadSheetButton } from "../../booking/components/DownloadSheetButton";
import { buildQuoteSheet } from "../../booking/pdf/reservationSheet";
import { toQuoteDates } from "../../booking/utils/reservationDates";
import { QuoteTotalsSection } from "../components/QuoteTotalsSection";
import { QuoteTransportSection } from "../components/QuoteTransportSection";
import type { PublicQuote, PublicQuoteOffer } from "../types";

const getStatus = (failure: unknown) =>
  (failure as { response?: { status?: number } }).response?.status;

type TabId = "summary" | "terms";

const TABS: { id: TabId; label: string }[] = [
  { id: "summary", label: "Resumen" },
  { id: "terms", label: "Términos" },
];

const Offer = ({
  quote,
  token,
  onRefresh,
  onGone,
}: {
  quote: PublicQuoteOffer;
  token: string | undefined;
  onRefresh: (quote: PublicQuote) => void;
  onGone?: () => void;
}) => {
  const dates = toQuoteDates(quote);

  // Read again: the quote may have changed since the page was opened.
  const getSheet = async () => {
    const link = token ?? "";
    let current: PublicQuote;
    try {
      current = await getPublicQuote(link);
    } catch (failure) {
      if (getStatus(failure) !== 404 || !onGone) throw failure;
      onGone();
      return null;
    }
    onRefresh(current);
    if (current.status === "cancelled") return null;
    return buildQuoteSheet(current, {
      token: link,
      link: `${window.location.origin}/reserva/${link}`,
    });
  };

  return (
    <>
      <ReservationPreviewNotice
        validUntil={quote.validUntil}
        expired={quote.expired}
      />
      <ReservationClientSection name={quote.customerName} token={token} />
      {dates.length > 0 && <ReservationDatesSection dates={dates} />}
      <ReservationSaleSection sale={quote} />
      <QuoteTotalsSection quote={quote} />
      <QuoteTransportSection quote={quote} />
      <DownloadSheetButton getSheet={getSheet} />
    </>
  );
};

export const QuotePublicPage = ({
  token,
  onGone,
}: {
  token: string | undefined;
  /** The open quote no longer exists, e.g. it became a contract. */
  onGone?: () => void;
}) => {
  const [quote, setQuote] = useState<PublicQuote | null>(null);
  const [tab, setTab] = useState<TabId>("summary");
  const [error, setError] = useState<"missing" | "failed" | null>(null);

  const load = async () => {
    if (!token) return;
    setError(null);
    try {
      setQuote(await getPublicQuote(token));
    } catch (failure) {
      const status = getStatus(failure);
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

  const offer = quote && quote.status !== "cancelled" ? quote : null;

  if (!quote && !error) {
    return (
      <PublicPageShell>
        <PublicPageSkeleton />
      </PublicPageShell>
    );
  }

  return (
    <PublicPageShell
      title={quote ? "Tu cotización" : undefined}
      brand={quote?.brand}
      tabs={offer ? TABS : []}
      activeTab={tab}
      onSelectTab={selectTab}
    >
      {!offer && (
        <div className={styles.contentMax}>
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
          {quote && (
            <Alert variant="secondary">
              Esta cotización ya no está disponible
            </Alert>
          )}
        </div>
      )}
      {offer &&
        (tab === "summary" ? (
          <Offer
            quote={offer}
            token={token}
            onRefresh={setQuote}
            onGone={onGone}
          />
        ) : (
          <ReservationSaleTerms rules={offer.rules} />
        ))}
      {quote && (
        <SocialMediaPlugin
          copy={{
            title: "¿Tienes dudas sobre tu cotización?",
            whatsappMessage: `Hola, tengo una duda sobre mi cotización${
              offer ? ` a nombre de ${offer.customerName}` : ""
            }.`,
            thanksText: `Gracias por cotizar con ${quote.brand.name}`,
          }}
        />
      )}
    </PublicPageShell>
  );
};
