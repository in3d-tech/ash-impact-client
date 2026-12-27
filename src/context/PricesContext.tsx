import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";
import type { CurrencyCode } from "@paddle/paddle-js";
import { apiFetch } from "../api/client";
import { getPaddle } from "../lib/paddle";
import { useLibraryContext } from "./LibraryContext";

/* Course prices in the visitor's own currency, worked out by Paddle from their location. */

type CoursePrice = { key: string; priceId: string; amount: number };
type Loaded = {
  courses: Map<string, CoursePrice>;
  labels: Map<string, string>; // price id -> e.g. "MX$899.00", exactly as Paddle wrote it
  currency?: CurrencyCode;
  ip?: string;
};

const EMPTY: Loaded = { courses: new Map(), labels: new Map() };
const PER_CALL = 50;

async function loadPrices(): Promise<Loaded> {
  const { prices } = await apiFetch<{ prices: CoursePrice[] }>(
    "/api/shop/prices",
  );
  const out: Loaded = {
    courses: new Map(prices.map((p) => [p.key, p])),
    labels: new Map(),
  };
  if (!prices.length) return out;

  const paddle = await getPaddle();
  for (let i = 0; i < prices.length; i += PER_CALL) {
    const { data } = await paddle.PricePreview({
      items: prices
        .slice(i, i + PER_CALL)
        .map((p) => ({ priceId: p.priceId, quantity: 1 })),
    });
    for (const line of data.details.lineItems) {
      out.labels.set(line.price.id, line.formattedTotals.total);
    }
    out.currency = data.currencyCode;
    out.ip = data.customerIpAddress ?? undefined;
  }
  return out;
}

type PricesValue = {
  loading: boolean;
  error: string | null;
  /** Ready to display, or null if the course isn't for sale. */
  priceLabel: (key: string) => string | null;
  /** Base price in USD cents. Only for sorting. */
  baseAmount: (key: string) => number | undefined;
  /** What these courses cost together. Asks Paddle, so it includes any tax. */
  fetchTotal: (keys: string[]) => Promise<string>;
};

const PricesContext = createContext<PricesValue | null>(null);

export function PricesProvider({ children }: { children: ReactNode }) {
  const { lib } = useLibraryContext();
  const [state, setState] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load again when the library has been refreshed: there may be new courses
  useEffect(() => {
    let cancelled = false;
    loadPrices()
      .then((next) => {
        if (cancelled) return;
        setState(next);
        setError(null);
      })
      .catch((e: Error) => {
        console.error("Could not load prices:", e);
        if (!cancelled) setError("Couldn't load prices. Please reload the page.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [lib.updatedAt]);

  const priceLabel = useCallback(
    (key: string) => {
      const course = state.courses.get(key);
      return (course && state.labels.get(course.priceId)) ?? null;
    },
    [state],
  );
  const baseAmount = useCallback(
    (key: string) => state.courses.get(key)?.amount,
    [state],
  );
  const fetchTotal = useCallback(
    async (keys: string[]) => {
      const items = keys.map((k) => {
        const course = state.courses.get(k);
        if (!course) throw new Error(`No price for ${k}`);
        return { priceId: course.priceId, quantity: 1 };
      });
      const paddle = await getPaddle();
      const { data } = await paddle.TransactionPreview({
        items,
        currencyCode: state.currency,
        customerIpAddress: state.ip,
      });
      const { grandTotal, currencyCode } = data.details.totals;
      // Paddle sends this one as a bare number in the smallest unit (cents)
      const fmt = new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: currencyCode,
      });
      const decimals = fmt.resolvedOptions().maximumFractionDigits ?? 2;
      return fmt.format(Number(grandTotal) / 10 ** decimals);
    },
    [state],
  );

  const value = useMemo(
    () => ({ loading, error, priceLabel, baseAmount, fetchTotal }),
    [loading, error, priceLabel, baseAmount, fetchTotal],
  );
  return (
    <PricesContext.Provider value={value}>{children}</PricesContext.Provider>
  );
}

export function usePrices() {
  const ctx = useContext(PricesContext);
  if (!ctx) throw new Error("usePrices must be used inside <PricesProvider>");
  return ctx;
}
