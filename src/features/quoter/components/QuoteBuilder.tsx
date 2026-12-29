import { ReactNode, useEffect, useRef, useState } from "react";
import { Alert, Button, Col, Row } from "react-bootstrap";

import {
  getQuotePromotions,
  getQuoteTemplate,
} from "../../../api/services/quoterService";
import type { CatalogProduct, CatalogService } from "../../catalog/types";
import { formatPrice } from "../../catalog/utils";
import {
  appliedPromotions,
  DraftAdjustment,
  courtesyLine,
  draftDiscount,
  DraftLine,
  giftTarget,
  isCourtesy,
  nextKey,
  offerLine,
  packagePromotion,
  promotionAdjustment,
  quoteLine,
  templateLine,
  toPayload,
  toQuoteDiscount,
  toQuoteItems,
} from "../quoteModel";
import type {
  QuoteInput,
  QuoterPromotion,
  QuoteTemplate,
  SavedQuote,
} from "../types";
import { useQuoteCalculation } from "../useQuoteCalculation";
import { useQuotePromotions } from "../useQuotePromotions";
import { useQuoteTemplates } from "../useQuoteTemplates";
import { CatalogPicker } from "./CatalogPicker";
import { ConfirmModal } from "./ConfirmModal";
import { ConfirmSale } from "./ConfirmSale";
import { PromotionsPanel } from "./PromotionsPanel";
import { QuoteFollowUps } from "./QuoteFollowUps";
import { QuoteLineCard } from "./QuoteLineCard";
import { QuoteSave } from "./QuoteSave";
import { QuoteStatusCard } from "./QuoteStatusCard";
import { QuoteSummary } from "./QuoteSummary";
import { TemplateList } from "./TemplateList";
import { TemplateLoader } from "./TemplateLoader";
import { ExpoPromotion, TemplateSave } from "./TemplateSave";
import styles from "./QuoteBuilder.module.css";

type Step = "package" | "negotiate" | "close";

/** The sale on screen, for a caller that closes it without saving a quote. */
export interface BuiltSale {
  offer: Pick<QuoteInput, "items" | "discounts">;
  ready: boolean;
  total: number;
}

/** «2 servicios», or «conceptos» when products and services are mixed. */
const countText = (lines: DraftLine[]) => {
  const services = lines.filter((line) => line.serviceId !== null).length;
  const noun =
    services === lines.length
      ? "servicio"
      : services === 0
        ? "producto"
        : "concepto";
  return `${lines.length} ${noun}${lines.length === 1 ? "" : "s"}`;
};

interface Props {
  products: CatalogProduct[];
  services: CatalogService[];
  /** Saved quote being edited. */
  quote?: SavedQuote;
  /** An uncertain Expo confirmation already contains the complete negotiation. */
  initialOffer?: BuiltSale["offer"];
  /** Builds and manages templates; the quoting screen only loads them. */
  authoring?: boolean;
  /** A loaded package brings its Expo promotion. */
  atExpo?: boolean;
  onCreated?: (id: number) => void;
  /** Replaces saving as a quote or a template. */
  renderSale?: (sale: BuiltSale) => ReactNode;
}

/** Local draft, optionally preloaded from a quote or an attempted Expo sale. */
export const QuoteBuilder = ({
  products,
  services,
  quote,
  initialOffer,
  atExpo,
  authoring = false,
  onCreated,
  renderSale,
}: Props) => {
  const forTemplate = authoring;
  const [lines, setLines] = useState<DraftLine[]>(
    () =>
      quote?.items.map(quoteLine) ??
      initialOffer?.items.map((item) => offerLine(item, products, services)) ??
      []
  );
  const [discounts, setDiscounts] = useState<DraftAdjustment[]>(
    () =>
      (quote?.discounts ?? initialOffer?.discounts)?.map(draftDiscount) ?? []
  );
  const [current, setCurrent] = useState(quote);
  const [confirmedId, setConfirmedId] = useState<number | null>(null);
  const noticeRef = useRef<HTMLDivElement>(null);
  const [loadedId, setLoadedId] = useState<number | null>(null);
  const [templateName, setTemplateName] = useState("");
  const [expo, setExpo] = useState<ExpoPromotion>({
    promotionId: "",
    units: "",
  });
  const [pending, setPending] = useState<QuoteTemplate | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [skipped, setSkipped] = useState("");
  const [second, setSecond] = useState<{
    template: QuoteTemplate;
    promotion: QuoterPromotion;
    applied: string[];
  } | null>(null);
  const loading = useRef(false);
  // A phone shows one step at a time.
  const [step, setStep] = useState<Step>(
    initialOffer ? "close" : quote ? "negotiate" : "package"
  );
  const topRef = useRef<HTMLFieldSetElement>(null);
  // A package arrives after a request, when the sale may have changed.
  const sale = useRef({ lines, discounts });
  sale.current = { lines, discounts };
  const { templates, failed: templatesFailed, reload } = useQuoteTemplates();

  const [gift, setGift] = useState<{
    promotion: QuoterPromotion;
    units: string;
    target: DraftLine;
  } | null>(null);
  const {
    promotions,
    failed: promotionsFailed,
    reload: reloadPromotions,
  } = useQuotePromotions();

  // The form that confirms is at the bottom of the page and goes away.
  useEffect(() => {
    if (confirmedId) noticeRef.current?.scrollIntoView?.({ block: "center" });
  }, [confirmedId]);

  const sellable = lines.filter((line) => !line.blocked);
  const blocked = lines.filter((line) => line.blocked);
  const payload = toPayload(sellable, discounts);
  const { result, lastResult, failed, retry } = useQuoteCalculation(payload);

  // The answer brings the ids of the added concepts, so the next save keeps them.
  const applySaved = (saved: SavedQuote) => {
    if (!quote) return onCreated?.(saved.id);
    setCurrent(saved);
    setLines(saved.items.map(quoteLine));
    setDiscounts(saved.discounts.map(draftDiscount));
  };

  /** Ties «Actualizar plantilla» and its form to what was loaded, if anything. */
  const remember = (template?: QuoteTemplate) => {
    setLoadedId(template?.id ?? null);
    setTemplateName(template?.name ?? "");
    setExpo({
      promotionId: String(template?.expoPromotionId ?? ""),
      units: String(template?.expoGiftUnits ?? ""),
    });
  };

  const replace = (template: QuoteTemplate) => {
    setLines(template.items.map(templateLine));
    setDiscounts([]);
    remember(template);
    setPending(null);
  };

  const addPackage = (template: QuoteTemplate, promotion?: QuoterPromotion) => {
    let added = template.items.map(templateLine);
    if (promotion?.type === "percent") {
      const group = nextKey();
      added = added.map((line) => ({
        ...line,
        discounts: [{ ...promotionAdjustment(promotion), group }],
      }));
    }
    if (promotion?.type === "amount") {
      const adjustment = promotionAdjustment(promotion);
      setDiscounts((current) => [...current, adjustment]);
    }
    if (promotion?.type === "gift")
      added.push(courtesyLine(promotion, String(template.expoGiftUnits)));
    // The sum of two packages is not either template.
    remember(sale.current.lines.length ? undefined : template);
    setLines((current) => [...current, ...added]);
    setSecond(null);
  };

  /** The promotion the package applies today, or why it cannot. */
  const expoPromotion = async (
    template: QuoteTemplate
  ): Promise<{ promotion?: QuoterPromotion; problem?: string }> => {
    if (!atExpo || !template.expoPromotionId) return {};
    try {
      // Asked now: it may have been deactivated since the screen was opened.
      return packagePromotion(template, await getQuotePromotions());
    } catch {
      return { problem: "No pudimos verificarla." };
    }
  };

  const load = async (id: number) => {
    if (loading.current) return;
    loading.current = true;
    setLoadFailed(false);
    setSkipped("");
    try {
      const template = await getQuoteTemplate(id);
      if (forTemplate) {
        if (sale.current.lines.length) setPending(template);
        else replace(template);
        return;
      }
      const { promotion, problem } = await expoPromotion(template);
      if (problem)
        setSkipped(
          `No se aplicó la promoción de «${template.name}»: ${problem}`
        );
      const applied = appliedPromotions(
        sale.current.lines,
        sale.current.discounts
      );
      if (promotion && applied.length)
        setSecond({ template, promotion, applied });
      else addPackage(template, promotion);
    } catch {
      setLoadFailed(true);
    } finally {
      loading.current = false;
    }
  };

  /** A package percentage leaves all its lines together. */
  const changeLine = (line: DraftLine, changed: DraftLine) => {
    const kept = changed.discounts.map(({ group }) => group);
    const removed = line.discounts
      .map(({ group }) => group)
      .filter((group) => group !== undefined && !kept.includes(group));
    setLines(
      lines.map((item) => {
        if (item.key === line.key) return changed;
        if (!removed.length) return item;
        return {
          ...item,
          discounts: item.discounts.filter(
            ({ group }) => !removed.includes(group)
          ),
        };
      })
    );
  };

  const shownLines = forTemplate
    ? lines.filter((line) => !isCourtesy(line))
    : lines;

  const applyDiscount = (
    promotion: QuoterPromotion,
    lineKey: number | null
  ) => {
    const adjustment = promotionAdjustment(promotion);
    if (lineKey === null) setDiscounts([...discounts, adjustment]);
    else
      setLines(
        lines.map((line) =>
          line.key === lineKey
            ? { ...line, discounts: [...line.discounts, adjustment] }
            : line
        )
      );
  };

  const addCourtesy = (promotion: QuoterPromotion, units: string) => {
    setLines((current) => [...current, courtesyLine(promotion, units)]);
    setGift(null);
  };

  const applyGift = (promotion: QuoterPromotion, units: string) => {
    const target = giftTarget(lines, promotion);
    if (target) setGift({ promotion, units, target });
    else addCourtesy(promotion, units);
  };

  const bonify = ({ target, units, promotion }: NonNullable<typeof gift>) => {
    const giftUnits = String(Number(target.giftUnits) + Number(units));
    setLines(
      lines.map((line) =>
        line.key === target.key
          ? { ...line, giftUnits, promotionName: promotion.name }
          : line
      )
    );
    setGift(null);
  };

  const stepping = !forTemplate && !current?.contractId;
  const onStep = (shown: Step) =>
    stepping && step !== shown ? "d-none d-md-block" : "";
  const steps: [Step, string][] = [
    ["package", "Paquete"],
    ["negotiate", "Revisar y ajustar"],
    ["close", renderSale ? "Cerrar" : "Guardar"],
  ];
  const goTo = (next: Step) => {
    setStep(next);
    topRef.current?.scrollIntoView?.();
  };
  const catalog = (
    <CatalogPicker
      products={products}
      services={services}
      searchOnly={!atExpo}
      onAdd={(line) => setLines((current) => [...current, line])}
    />
  );
  const shownTotal = sellable.length ? (result ?? lastResult) : null;
  const nextStep = steps[steps.findIndex(([value]) => value === step) + 1];

  /** Why the sale cannot be saved yet; empty when it can. */
  const saleProblem = () => {
    if (!sellable.length) return "Agrega al menos un producto o servicio.";
    if (!payload) return "Corrige los campos marcados en la cotización.";
    if (failed) return "No pudimos calcular el total. Reintenta en el resumen.";
    if (!result) return "Estamos calculando el total. Espera un momento.";
    return result.complete ? "" : "Captura los precios que faltan.";
  };

  return (
    <>
      {confirmedId && (
        <Alert ref={noticeRef} variant="success" role="status">
          Contrato #{confirmedId} confirmado. La fecha quedó apartada.
        </Alert>
      )}
      {current && <QuoteStatusCard quote={current} onChange={setCurrent} />}
      {current && <QuoteFollowUps quote={current} onChange={setCurrent} />}
      {/* A converted quote is a record of what was sold. */}
      <fieldset
        ref={topRef}
        className={`${styles.builder} ${atExpo ? "" : styles.wide}`}
        disabled={!!current?.contractId}
      >
        {!atExpo && !current?.contractId && (
          <div className={`${styles.search} ${onStep("package")}`}>
            {catalog}
          </div>
        )}
        <Row className="g-3">
          <Col lg={atExpo ? 5 : 12} className={onStep("package")}>
            {templatesFailed && (
              <Alert variant="danger">
                <span className="me-2">No pudimos cargar los paquetes.</span>
                <Button size="sm" variant="outline-danger" onClick={reload}>
                  Reintentar
                </Button>
              </Alert>
            )}
            <TemplateLoader
              templates={templates}
              promotions={atExpo ? promotions : undefined}
              collapsible={!atExpo && !authoring}
              onLoad={load}
            />
            {loadFailed && (
              <Alert variant="danger">No pudimos cargar el paquete.</Alert>
            )}
            {skipped && <Alert variant="warning">{skipped}</Alert>}
            {atExpo && catalog}
          </Col>
          <Col lg={atExpo ? 7 : 12}>
            {(atExpo || stepping) && (
              <div className={`${styles.bar} ${atExpo ? "" : "d-md-none"}`}>
                {!atExpo && sellable.length > 0 && (
                  <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
                    <div>
                      <strong data-testid="bar-summary">
                        {countText(sellable)} ·{" "}
                        {shownTotal ? formatPrice(shownTotal.total) : "—"}
                      </strong>
                      {shownTotal && !shownTotal.complete && (
                        <small className="d-block text-danger">
                          Faltan precios.
                        </small>
                      )}
                    </div>
                    {nextStep && (
                      <Button
                        variant="success"
                        onClick={() => goTo(nextStep[0])}
                      >
                        Continuar
                      </Button>
                    )}
                  </div>
                )}
                {stepping && (
                  <nav
                    aria-label="Pasos"
                    className={`d-flex d-md-none gap-2 ${atExpo ? "mb-2" : ""}`}
                  >
                    {steps.map(([value, label]) => (
                      <Button
                        key={value}
                        className="flex-fill"
                        variant={step === value ? "primary" : "outline-primary"}
                        aria-current={step === value ? "step" : undefined}
                        onClick={() => goTo(value)}
                      >
                        {label}
                      </Button>
                    ))}
                  </nav>
                )}
                {atExpo && (
                  <>
                    <div className="d-flex justify-content-between align-items-baseline fs-4">
                      <span>Total</span>
                      <strong data-testid="bar-total">
                        {shownTotal ? formatPrice(shownTotal.total) : "—"}
                      </strong>
                    </div>
                    {shownTotal && !shownTotal.complete && (
                      <small className="text-danger">Faltan precios.</small>
                    )}
                  </>
                )}
              </div>
            )}
            <div className={onStep("negotiate")}>
              {blocked.length > 0 && (
                <Alert variant="warning">
                  No se pueden vender:{" "}
                  {blocked.map((line) => line.name).join(", ")}.
                </Alert>
              )}
              {shownLines.map((line) => {
                const index = sellable.indexOf(line);
                return (
                  <QuoteLineCard
                    key={line.key}
                    line={line}
                    products={products}
                    forTemplate={forTemplate}
                    compactIncluded={!atExpo}
                    negotiatedElsewhere={!atExpo}
                    result={result?.lines[index]}
                    warnings={
                      result?.warnings.filter(
                        (warning) => warning.line === index
                      ) ?? []
                    }
                    onChange={(changed) => changeLine(line, changed)}
                    onRemove={() =>
                      setLines(lines.filter((item) => item.key !== line.key))
                    }
                  />
                );
              })}
              {forTemplate ? (
                <>
                  <TemplateSave
                    lines={shownLines}
                    name={templateName}
                    loaded={templates.find(
                      (template) => template.id === loadedId
                    )}
                    promotions={promotions}
                    expo={expo}
                    onNameChange={setTemplateName}
                    onExpoChange={setExpo}
                    onSaved={(template) => {
                      setLoadedId(template.id);
                      reload();
                    }}
                  />
                  <TemplateList
                    templates={templates}
                    onEdit={load}
                    onChanged={reload}
                    onRenamed={(id, name) => {
                      if (id === loadedId) setTemplateName(name);
                    }}
                    onDeleted={(id) => {
                      if (id === loadedId) remember();
                    }}
                  />
                </>
              ) : (
                <>
                  {promotionsFailed && (
                    <Alert variant="danger">
                      <span className="me-2">
                        No pudimos cargar las promociones.
                      </span>
                      <Button
                        size="sm"
                        variant="outline-danger"
                        onClick={reloadPromotions}
                      >
                        Reintentar
                      </Button>
                    </Alert>
                  )}
                  <PromotionsPanel
                    promotions={promotions}
                    atExpo={atExpo}
                    lines={sellable}
                    onDiscount={applyDiscount}
                    onGift={applyGift}
                  />
                  <QuoteSummary
                    atExpo={atExpo}
                    empty={!sellable.length}
                    invalid={!!sellable.length && !payload}
                    result={result}
                    lastResult={lastResult}
                    failed={failed}
                    onRetry={retry}
                    discounts={discounts}
                    onChange={setDiscounts}
                  />
                </>
              )}
            </div>
            {/* Hidden, not unmounted, so the customer data survives the mode. */}
            <div className={onStep("close")} hidden={forTemplate}>
              {renderSale ? (
                renderSale({
                  offer: {
                    items: toQuoteItems(sellable),
                    discounts: discounts.map(toQuoteDiscount),
                  },
                  ready: !!payload && !!result?.complete,
                  total: result?.total ?? 0,
                })
              ) : (
                <>
                  {!current?.contractId && (
                    <QuoteSave
                      quote={quote}
                      lines={sellable}
                      discounts={discounts}
                      problem={saleProblem()}
                      onSaved={applySaved}
                    />
                  )}
                  {current && !current.contractId && (
                    <ConfirmSale
                      storageKey={`quote-confirmation:${current.id}`}
                      sale={{ quoteId: current.id }}
                      known={{
                        clientName: current.customerName,
                        clientPhone: current.customerPhone,
                        clientEmail: current.customerEmail,
                        eventDate: current.eventDate,
                        startTime: current.startTime,
                        endTime: current.endTime,
                      }}
                      total={current.total}
                      blockedReason={
                        current.status === "cancelled"
                          ? "La cotización está cancelada. Reactívala antes de confirmar."
                          : current.expired
                            ? "Extiende la cotización antes de confirmar."
                            : undefined
                      }
                      onConfirmed={(contract) => {
                        setCurrent({ ...current, contractId: contract.id });
                        setConfirmedId(contract.id);
                      }}
                    />
                  )}
                </>
              )}
            </div>
          </Col>
        </Row>
      </fieldset>
      {gift && (
        <ConfirmModal
          title={gift.promotion.name}
          message={`«${gift.target.name}» ya está en la venta. ¿Bonificas el existente o agregas otra unidad gratis?`}
          confirmLabel="Bonificar el existente"
          alternative={{
            label: "Agregar otra gratis",
            onClick: () => addCourtesy(gift.promotion, gift.units),
          }}
          onConfirm={() => bonify(gift)}
          onCancel={() => setGift(null)}
        />
      )}
      {pending && (
        <ConfirmModal
          title="Cargar plantilla"
          message={`Se reemplazará lo que llevas armado por la plantilla «${pending.name}».`}
          confirmLabel="Reemplazar"
          onConfirm={() => replace(pending)}
          onCancel={() => setPending(null)}
        />
      )}
      {second && (
        <ConfirmModal
          title="Este paquete también tiene promoción"
          message={`La venta ya incluye ${second.applied
            .map((name) => `«${name}»`)
            .join(
              ", "
            )}. ${second.template.name} trae «${second.promotion.name}».`}
          noCancel
          confirmLabel="Agregar con promoción"
          alternative={{
            label: "Agregar sin promoción",
            onClick: () => addPackage(second.template),
          }}
          onConfirm={() => addPackage(second.template, second.promotion)}
          onCancel={() => setSecond(null)}
        />
      )}
    </>
  );
};
