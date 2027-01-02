import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/router";
import { Alert, Row, Col } from "react-bootstrap";
import styles from "@assets/css/contract-public.module.css";
import { getContractByToken } from "../../../api/services/contractService";
import {
  getPublicBrandTerms,
  getPublicTerms,
  getTerms,
} from "../../../api/services/termsService";
import {
  GetContractByIdResponse,
  GetTermsResponse,
  Note,
} from "../../../interfaces";
import { QuotePublicPage } from "../../quoter/pages/QuotePublicPage";
import { ReservationSaleSection } from "../components/ReservationSaleSection";
import { ReservationSaleTerms } from "../components/ReservationSaleTerms";
import { getPublicNotes } from "../../../api/services/notesService";
import { PublicPageShell } from "../components/PublicPageShell";
import { PublicPageSkeleton } from "../components/PublicPageSkeleton";
import { SocialMediaPlugin } from "../components/SocialMediaPlugin";
import TermsAndConditions from "../components/TermsAndConditions";
import { ReservationClientSection } from "../components/ReservationClientSection";
import { ReservationDatesSection } from "../components/ReservationDatesSection";
import { ReservationServicesSection } from "../components/ReservationServicesSection";
import { ReservationExtrasSection } from "../components/ReservationExtrasSection";
import { ReservationFinanceSection } from "../components/ReservationFinanceSection";
import { ReservationNotesSection } from "../components/ReservationNotesSection";
import { ReservationPreviewNotice } from "../components/ReservationPreviewNotice";
import { PreparationSection } from "../components/PreparationSection";
import { TattooDesignsSection } from "../components/TattooDesignsSection";
import { TrackedBlock } from "../components/TrackedBlock";
import {
  ReservationTracker,
  daysUntil,
  getVisitorId,
  readEntryType,
  setActiveReservationTracker,
} from "../tracking/reservationTracker";
import {
  getTattooEventDate,
  hasTattooDesignsInContract,
} from "../utils/tattooDesigns";
import { parseLocalDate } from "@common/dates";
import {
  getEventDate,
  toReservationDates,
} from "../utils/reservationDates";
import { getLegacyQuoteValidity, isLegacyQuote } from "../utils/legacyQuote";
import { CANCELLED_CONTRACT_NOTICE } from "../utils/publicNotices";
import { DownloadSheetButton } from "../components/DownloadSheetButton";
import { buildContractSheet } from "../pdf/reservationSheet";

type Props = {
  token?: string;
};

const MOCK_CONTRACT_FOR_PREP = {
  id: 77,
  packages: [
    { id: 1, name: "Paquete Brillipoint (mock)", brandId: 2 },
    { id: 2, name: "Otro paquete (mock)", brandId: 1 },
  ],
} as const;

const ReservationPublicPage = ({ token }: Props) => {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<GetContractByIdResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  // The same link shows the quote until its contract exists.
  const [noContract, setNoContract] = useState(false);
  const [globalTerms, setGlobalTerms] = useState<GetTermsResponse[]>([]);
  const [brandTerms, setBrandTerms] = useState<GetTermsResponse[]>([]);
  const [fetchedPackageTerms, setFetchedPackageTerms] = useState<
    GetTermsResponse[]
  >([]);
  const [notes, setNotes] = useState<Note[]>([]);

  type SectionId =
    | "resume"
    | "prep_bride"
    | "prep_social"
    | "tattoos"
    | "terms";

  const [activeSectionId, setActiveSectionId] = useState<SectionId>("resume");

  // Brand of this reservation: the URL hint wins, otherwise it is derived from
  // the contracted packages. Single definition, used for terms and pricing copy.
  const reservationBrandId = useMemo(() => {
    const rawBrandId = router.query.brandId ?? router.query.brand;
    const queryBrandId = Number(
      Array.isArray(rawBrandId) ? rawBrandId[0] : rawBrandId,
    );
    return queryBrandId > 0
      ? queryBrandId
      : (data?.packages?.[0]?.package?.brandId ?? 0);
  }, [router.query.brand, router.query.brandId, data?.packages]);

  const loadContract = async () => {
    if (!token) return;
    try {
      setLoading(true);
      setError(null);
      setNoContract(false);
      const res = await getContractByToken(token);
      setData(res);
    } catch (e: unknown) {
      const status = (e as { response?: { status?: number } })?.response
        ?.status;
      if (status === 404) setNoContract(true);
      else
        setError("No se pudo cargar tu reserva. Intenta de nuevo más tarde.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadContract();
  }, [token]);

  useEffect(() => {
    try {
      if (!data?.contract?.id) return;
      const loadTermsAndNotes = async () => {
        try {
          const notes = await getPublicNotes(data?.contract?.id, "contract");
          setNotes([...notes]);
          // Quoter contracts bring their own rules instead of stored terms.
          if (data.sale) return;
          const packagePromises = data.packages.map((currentPackage) =>
            getPublicTerms({
              targetId: currentPackage.package.id,
              scope: "package",
            }),
          );
          const [globalResult, brandResult, packageResults] = await Promise.all([
            getTerms({ termScope: "global" }).catch(() => []),
            reservationBrandId
              ? getPublicBrandTerms(reservationBrandId)
              : Promise.resolve([]),
            Promise.all(packagePromises),
          ]);

          setGlobalTerms(globalResult);
          setBrandTerms(brandResult);
          setFetchedPackageTerms(packageResults.flat());
        } catch (error) {
          console.error("Error loading terms and notes:", error);
        }
      };
      loadTermsAndNotes();
    } catch (error) {
      console.error("Error loading notes:", error);
    }
  }, [data?.contract, data?.packages, data?.sale, reservationBrandId]);

  // YMD (booking.eventDate) or ISO (contract.createdAt) fallback; kept as the
  // original string — parseLocalDate (used by the consuming components) already
  // discriminates the two formats, so re-parsing to a Date here would only risk
  // a UTC round-trip shifting the day.
  const eventDate = data
    ? (getEventDate(data.bookings) ?? data.contract.createdAt ?? null)
    : null;
  const reservationDates = useMemo(
    () =>
      data
        ? toReservationDates(
            data.contract.createdAt,
            data.bookings,
            // Earlier contracts hold placeholder times, never an agreed schedule.
            Boolean(data.sale),
          )
        : [],
    [data],
  );

  const sale = data?.sale;
  const cancelled = Boolean(sale) && data?.contract.status === "cancelled";
  const isQuote = data ? isLegacyQuote(data) : false;
  const items = data?.packages ?? [];
  const extraItems = data?.extras ?? [];
  const packagesForPrep = useMemo(() => {
    const normalized = (data?.packages ?? []).map((p) => ({
      id: p.package?.id ?? p.packageId ?? p.id,
      name: p.package?.name ?? "Paquete",
      brandId: p.package?.brandId ?? 0,
    }));
    return data ? normalized : MOCK_CONTRACT_FOR_PREP.packages;
  }, [data]);

  const hasBrillipoint = useMemo(() => {
    return packagesForPrep.some((p) => p.brandId === 2);
  }, [packagesForPrep]);

  const hasTattooDesigns = useMemo(() => {
    return hasTattooDesignsInContract(data ?? undefined);
  }, [data]);

  const packageTerms = useMemo((): GetTermsResponse[] => {
    const dedup = new Map<number, GetTermsResponse>();
    for (const term of fetchedPackageTerms) {
      if (term?.id == null) continue;
      dedup.set(term.id, term);
    }
    for (const it of items) {
      const terms = it?.package?.terms ?? [];
      for (const t of terms) {
        if (t?.id == null) continue;
        if (!dedup.has(t.id)) dedup.set(t.id, t);
      }
    }
    return Array.from(dedup.values());
  }, [fetchedPackageTerms, items]);

  // Read again: the page may have been open since before the last payment.
  const getSheet = async () => {
    const link = token ?? "";
    const [current, currentNotes] = await Promise.all([
      getContractByToken(link),
      data ? getPublicNotes(data.contract.id, "contract") : [],
    ]);
    setData(current);
    return buildContractSheet(current, currentNotes, {
      token: link,
      link: `${window.location.origin}/reserva/${link}`,
    });
  };

  const showNav = Boolean(!loading && !error && data);

  type Section = {
    id: SectionId;
    label: string;
    enabled: boolean;
    render: () => React.ReactNode;
  };

  const allSections: Section[] = data
    ? ([
        {
          id: "resume",
          label: "Resumen",
          enabled: true,
          render: () => {
            return (
              <>
                <TrackedBlock id="client">
                  <ReservationClientSection
                    name={data.contract.clientName}
                    token={data.contract.token}
                    email={data.contract.clientEmail}
                    phone={data.contract.clientPhone}
                  />
                </TrackedBlock>
                <TrackedBlock id="dates">
                  <ReservationDatesSection dates={reservationDates} />
                </TrackedBlock>
                <TrackedBlock id="services">
                  {sale ? (
                    <ReservationSaleSection sale={sale} />
                  ) : (
                    <ReservationServicesSection items={items} />
                  )}
                </TrackedBlock>
                <TrackedBlock id="extras">
                  <ReservationExtrasSection items={extraItems} />
                </TrackedBlock>
                <TrackedBlock id="finance">
                  <ReservationFinanceSection
                    contract={data.contract}
                    payments={data.payments ?? []}
                    paidAmount={data.paidAmount ?? 0}
                    balanceDue={data.balanceDue}
                    cancelled={cancelled}
                  />
                </TrackedBlock>
                <TrackedBlock id="notes">
                  <ReservationNotesSection notes={notes} />
                </TrackedBlock>
                <DownloadSheetButton getSheet={getSheet} />
              </>
            );
          },
        },
        {
          id: "prep_bride",
          label: "Preparación novia",
          enabled: hasBrillipoint,
          render: () => (
            <Row className={`mb-4 ${styles["center-information-content"]}`}>
              <Col xs={12} md={10}>
                <PreparationSection
                  contractToken={data?.contract?.token ?? token}
                  phone={data?.contract?.clientPhone ?? ""}
                  email={data?.contract?.clientEmail ?? ""}
                  mode="public"
                  view="bride"
                />
              </Col>
            </Row>
          ),
        },
        {
          id: "prep_social",
          label: "Preparación social",
          enabled: hasBrillipoint,
          render: () => (
            <Row className={`mb-4 ${styles["center-information-content"]}`}>
              <Col xs={12} md={10}>
                <PreparationSection
                  contractToken={data?.contract?.token ?? token}
                  phone={data?.contract?.clientPhone ?? ""}
                  email={data?.contract?.clientEmail ?? ""}
                  mode="public"
                  view="social"
                />
              </Col>
            </Row>
          ),
        },
        {
          id: "tattoos",
          label: "Tatuajes",
          enabled: hasTattooDesigns,
          render: () => (
            <Row className={`mb-4 ${styles["center-information-content"]}`}>
              <Col xs={12} md={10}>
                <TattooDesignsSection
                  contractToken={data?.contract?.token ?? token}
                  phone={data?.contract?.clientPhone ?? ""}
                  email={data?.contract?.clientEmail ?? ""}
                  eventDate={getTattooEventDate(data?.bookings)}
                />
              </Col>
            </Row>
          ),
        },
        {
          id: "terms",
          label: "Términos",
          enabled: true,
          render: () =>
            sale ? (
              <ReservationSaleTerms rules={sale.rules} />
            ) : (
              <TermsAndConditions
                globalTerms={globalTerms}
                brandTerms={brandTerms}
                packageTerms={packageTerms}
              />
            ),
        },
      ] satisfies Section[])
    : [];

  const sections = allSections.filter((s) => s.enabled);

  const safeActiveSectionId =
    sections.find((s) => s.id === activeSectionId)?.id ??
    sections[0]?.id ??
    activeSectionId;

  useEffect(() => {
    if (sections.length === 0) return;
    if (safeActiveSectionId !== activeSectionId) {
      setActiveSectionId(safeActiveSectionId);
    }
  }, [activeSectionId, safeActiveSectionId, sections.length]);

  // One tracker per page load. It starts once the contract and tabs are known,
  // with the tab the page really landed on.
  const trackerRef = useRef<ReservationTracker | null>(null);
  useEffect(() => {
    if (!data || !token || sections.length === 0 || trackerRef.current) return;
    const tracker = new ReservationTracker({
      token,
      visitorId: getVisitorId(),
      entry: readEntryType(),
      hasPayments: (data.paidAmount ?? 0) > 0,
      daysToEvent: daysUntil(getEventDate(data.bookings)),
    });
    trackerRef.current = tracker;
    setActiveReservationTracker(tracker);
    tracker.start(safeActiveSectionId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, token, sections.length]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") trackerRef.current?.pageHidden();
      else trackerRef.current?.pageVisible();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      trackerRef.current?.stop();
      setActiveReservationTracker(null);
      trackerRef.current = null;
    };
  }, []);

  const selectSection = (id: SectionId) => {
    // Only a user click counts as a tab choice, never the safeActiveSectionId fix-up.
    trackerRef.current?.selectSection(id);
    setActiveSectionId(id);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const activeSection = sections.find((s) => s.id === safeActiveSectionId);

  const contentNode = loading ? (
    <PublicPageSkeleton />
  ) : error || !data ? (
    <div className={styles.contentMax}>
      <section className={`${styles.card} ${styles.errorCard}`}>
        <div className={styles.errorTitle}>No pudimos cargar tu reserva</div>
        <p className={styles.errorText}>
          {error ??
            "Ocurrió un problema al cargar la información del contrato."}
        </p>
        <button
          type="button"
          onClick={() => router.reload()}
          className={styles.btnRetry}
        >
          Reintentar
        </button>
      </section>
    </div>
  ) : (
    <>
      {isQuote && (
        <ReservationPreviewNotice
          {...getLegacyQuoteValidity(data.contract.createdAt)}
        />
      )}
      {cancelled && (
        <div className={styles.contentMax}>
          <Alert variant="warning">
            {CANCELLED_CONTRACT_NOTICE}
          </Alert>
        </div>
      )}
      {activeSection?.render()}
    </>
  );

  if (noContract)
    return <QuotePublicPage token={token} onGone={loadContract} />;

  return (
    <PublicPageShell
      title={loading ? undefined : isQuote ? "Tu cotización" : "Tu reserva"}
      brand={sale?.brand}
      tabs={showNav ? sections : []}
      activeTab={safeActiveSectionId}
      onSelectTab={selectSection}
    >
      {contentNode}

      {/* SOCIAL MEDIA PLUGIN */}
      {showNav ? (
        <SocialMediaPlugin
          data={data as GetContractByIdResponse}
          eventDate={eventDate}
        />
      ) : null}
    </PublicPageShell>
  );
};

export default ReservationPublicPage;
