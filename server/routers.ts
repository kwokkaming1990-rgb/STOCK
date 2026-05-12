import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import {
  getAllAssets,
  createAsset,
  updateAsset,
  deleteAsset,
  updateAssetPrice,
} from "./db";

// ── 後端抓價（無 CORS 限制）─────────────────────────────────

// 使用 Yahoo Finance v8 chart API（穩定，支援股票/ETF/加密貨幣/台股）
async function fetchYahooPrice(ticker: string): Promise<number | null> {
  // 嘗試 query1
  for (const host of ["query1", "query2"]) {
    try {
      const url = `https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}?interval=1d&range=1d`;
      const res = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          "Accept": "application/json",
        },
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) continue;
      const d = await res.json() as { chart?: { result?: Array<{ meta?: { regularMarketPrice?: number } }> } };
      const p = d?.chart?.result?.[0]?.meta?.regularMarketPrice;
      if (typeof p === "number" && p > 0) return p;
    } catch { /* try next host */ }
  }
  return null;
}

// 股票/ETF 抓價（使用 Yahoo v8）
async function fetchStockPrice(ticker: string): Promise<number | null> {
  return fetchYahooPrice(ticker);
}

// 加密貨幣抓價（優先 Yahoo Finance，備用 CoinGecko）
async function fetchCryptoPrice(ticker: string): Promise<number | null> {
  // 先嘗試 Yahoo Finance（BTC-USD, ETH-USD 等格式直接支援）
  const yahooPrice = await fetchYahooPrice(ticker);
  if (yahooPrice !== null) return yahooPrice;

  // 備用：CoinGecko
  const GECKO_MAP: Record<string, string> = {
    "BTC-USD": "bitcoin", "ETH-USD": "ethereum", "SOL-USD": "solana",
    "BNB-USD": "binancecoin", "XRP-USD": "ripple", "DOGE-USD": "dogecoin",
    "ADA-USD": "cardano",
  };
  const id = GECKO_MAP[ticker.toUpperCase()];
  if (!id) return null;
  try {
    const res = await fetch(
      `https://api.coingecko.com/api/v3/simple/price?ids=${id}&vs_currencies=usd`,
      { signal: AbortSignal.timeout(10000) }
    );
    if (!res.ok) throw new Error("coingecko");
    const d = await res.json() as Record<string, { usd?: number }>;
    const p = d?.[id]?.usd;
    return typeof p === "number" && p > 0 ? p : null;
  } catch {
    return null;
  }
}

async function fetchExchangeRates(): Promise<{ USD: number; TWD: number; CNY: number }> {
  // 先用 open.er-api.com（穩定、免費）
  try {
    const res = await fetch(
      "https://open.er-api.com/v6/latest/HKD",
      { signal: AbortSignal.timeout(10000) }
    );
    if (!res.ok) throw new Error("open.er-api http " + res.status);
    const d = await res.json() as { result: string; rates: Record<string, number> };
    if (d.result !== "success") throw new Error("no data");
    const usd = d.rates["USD"];
    const cny = d.rates["CNY"];
    const twd = d.rates["TWD"];
    if (!usd || !cny || !twd) throw new Error("missing rates");
    // open.er-api 回傳的是「1 HKD = X 外幣」，所以需要取倒數得「1 外幣 = Y HKD」
    return {
      USD: 1 / usd,
      CNY: 1 / cny,
      TWD: 1 / twd,
    };
  } catch (e) {
    console.warn("[rates] open.er-api failed:", e);
  }

  // 備用：Frankfurter
  try {
    const res = await fetch(
      "https://api.frankfurter.app/latest?from=HKD&to=USD,CNY,TWD",
      { signal: AbortSignal.timeout(8000) }
    );
    if (!res.ok) throw new Error("frankfurter http " + res.status);
    const d = await res.json() as { rates: Record<string, number> };
    const usd = d.rates["USD"];
    const cny = d.rates["CNY"];
    const twd = d.rates["TWD"];
    if (!usd || !cny || !twd) throw new Error("missing rates");
    return {
      USD: 1 / usd,
      CNY: 1 / cny,
      TWD: 1 / twd,
    };
  } catch (e) {
    console.warn("[rates] frankfurter failed:", e);
  }

  // 最終備用固定値
  return { USD: 7.828, CNY: 1.152, TWD: 0.2496 };
}

// ── tRPC Router ──────────────────────────────────────────────

const assetInput = z.object({
  name: z.string().min(1),
  category: z.string().min(1),
  quantity: z.string(),
  price: z.string(),
  currency: z.enum(["HKD", "USD", "TWD", "CNY"]),
  ticker: z.string().optional().nullable(),
  autoFetch: z.boolean().default(false),
  sortOrder: z.number().default(0),
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  assets: router({
    list: publicProcedure.query(async () => {
      return getAllAssets();
    }),

    create: publicProcedure
      .input(assetInput)
      .mutation(async ({ input }) => {
        return createAsset({
          name: input.name,
          category: input.category,
          quantity: input.quantity,
          price: input.price,
          currency: input.currency,
          ticker: input.ticker ?? null,
          autoFetch: input.autoFetch,
          sortOrder: input.sortOrder,
        });
      }),

    update: publicProcedure
      .input(z.object({ id: z.number(), data: assetInput.partial() }))
      .mutation(async ({ input }) => {
        return updateAsset(input.id, {
          ...(input.data.name !== undefined && { name: input.data.name }),
          ...(input.data.category !== undefined && { category: input.data.category }),
          ...(input.data.quantity !== undefined && { quantity: input.data.quantity }),
          ...(input.data.price !== undefined && { price: input.data.price }),
          ...(input.data.currency !== undefined && { currency: input.data.currency }),
          ...(input.data.ticker !== undefined && { ticker: input.data.ticker }),
          ...(input.data.autoFetch !== undefined && { autoFetch: input.data.autoFetch }),
          ...(input.data.sortOrder !== undefined && { sortOrder: input.data.sortOrder }),
        });
      }),

    delete: publicProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await deleteAsset(input.id);
        return { success: true };
      }),

    refreshPrices: publicProcedure.mutation(async () => {
      const allAssets = await getAllAssets();
      const toFetch = allAssets.filter(a => a.autoFetch && a.ticker);
      const CRYPTO_TICKERS = ["BTC-USD", "ETH-USD", "SOL-USD", "BNB-USD", "XRP-USD", "DOGE-USD", "ADA-USD"];

      await Promise.allSettled(
        toFetch.map(async (asset) => {
          const ticker = asset.ticker!;
          const isCrypto = CRYPTO_TICKERS.includes(ticker.toUpperCase());
          const price = isCrypto
            ? await fetchCryptoPrice(ticker)
            : await fetchStockPrice(ticker);
          if (price !== null) {
            await updateAssetPrice(asset.id, price.toString());
          }
        })
      );

      return getAllAssets();
    }),

    exchangeRates: publicProcedure.query(async () => {
      return fetchExchangeRates();
    }),
  }),
});

export type AppRouter = typeof appRouter;
