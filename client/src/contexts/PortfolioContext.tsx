// ============================================================
// 投資組合全局狀態管理 Context
// ============================================================

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  Asset,
  ExchangeRates,
  initialAssets,
  defaultRates,
  calcHKDValue,
} from '@/lib/portfolioData';
import { fetchExchangeRates, fetchPrices } from '@/lib/priceService';
import { nanoid } from 'nanoid';

interface PortfolioContextType {
  assets: Asset[];
  rates: ExchangeRates;
  isLoading: boolean;
  isFetchingPrices: boolean;
  lastUpdated: Date | null;
  showValues: boolean;
  toggleShowValues: () => void;
  totalHKD: number;
  refreshPrices: () => Promise<void>;
  addAsset: (asset: Omit<Asset, 'id'>) => void;
  updateAsset: (id: string, updates: Partial<Asset>) => void;
  deleteAsset: (id: string) => void;
}

const PortfolioContext = createContext<PortfolioContextType | null>(null);

const STORAGE_KEY = 'portfolio_assets_v2';
const RATES_STORAGE_KEY = 'portfolio_rates_v2';

export function PortfolioProvider({ children }: { children: React.ReactNode }) {
  const [assets, setAssets] = useState<Asset[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : initialAssets;
    } catch {
      return initialAssets;
    }
  });

  const [rates, setRates] = useState<ExchangeRates>(() => {
    try {
      const stored = localStorage.getItem(RATES_STORAGE_KEY);
      return stored ? JSON.parse(stored) : defaultRates;
    } catch {
      return defaultRates;
    }
  });

  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingPrices, setIsFetchingPrices] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [showValues, setShowValues] = useState(false);

  // 計算總 HKD 資產
  const totalHKD = assets.reduce((sum, asset) => sum + calcHKDValue(asset, rates), 0);

  // 持久化資產到 localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(assets));
  }, [assets]);

  // 持久化匯率到 localStorage
  useEffect(() => {
    localStorage.setItem(RATES_STORAGE_KEY, JSON.stringify(rates));
  }, [rates]);

  const toggleShowValues = useCallback(() => {
    setShowValues(prev => !prev);
  }, []);

  // 刷新所有價格（匯率 + 股票現價）
  const refreshPrices = useCallback(async () => {
    setIsFetchingPrices(true);
    try {
      // 並行抓取匯率和股票現價
      const [newRates] = await Promise.all([
        fetchExchangeRates(),
      ]);
      setRates(newRates);

      // 抓取有 ticker 的資產現價
      const tickerAssets = assets.filter(a => a.autoFetch && a.ticker);
      if (tickerAssets.length > 0) {
        const tickers = tickerAssets.map(a => a.ticker!);
        const prices = await fetchPrices(tickers);

        setAssets(prev => prev.map(asset => {
          if (asset.autoFetch && asset.ticker && prices[asset.ticker] !== null && prices[asset.ticker] !== undefined) {
            return {
              ...asset,
              price: prices[asset.ticker]!,
              lastUpdated: new Date().toISOString(),
            };
          }
          return asset;
        }));
      }

      setLastUpdated(new Date());
    } catch (e) {
      console.error('Failed to refresh prices:', e);
    } finally {
      setIsFetchingPrices(false);
    }
  }, [assets]);

  // 初始載入時自動抓取一次
  useEffect(() => {
    const init = async () => {
      setIsLoading(true);
      await refreshPrices();
      setIsLoading(false);
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addAsset = useCallback((asset: Omit<Asset, 'id'>) => {
    setAssets(prev => [...prev, { ...asset, id: nanoid() }]);
  }, []);

  const updateAsset = useCallback((id: string, updates: Partial<Asset>) => {
    setAssets(prev => prev.map(a => a.id === id ? { ...a, ...updates } : a));
  }, []);

  const deleteAsset = useCallback((id: string) => {
    setAssets(prev => prev.filter(a => a.id !== id));
  }, []);

  return (
    <PortfolioContext.Provider value={{
      assets,
      rates,
      isLoading,
      isFetchingPrices,
      lastUpdated,
      showValues,
      toggleShowValues,
      totalHKD,
      refreshPrices,
      addAsset,
      updateAsset,
      deleteAsset,
    }}>
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  const ctx = useContext(PortfolioContext);
  if (!ctx) throw new Error('usePortfolio must be used within PortfolioProvider');
  return ctx;
}
