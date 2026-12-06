import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Language } from '../types/calendar';
import { TRANSLATIONS } from '../i18n/translations';
import {
  CheckIcon,
  CloseIcon,
  CopyIcon,
  SupportHeartIcon,
  TetherIcon,
  TronIcon,
} from './Icons';

interface SupportModalProps {
  language: Language;
  onClose: () => void;
}

const USDT_TRC20_ADDRESS = 'TFzZgrvBajPgMbeCVmvCygce7tyLRt4GhT';
const TRX_TRON_ADDRESS = 'TFzZgrvBajPgMbeCVmvCygce7tyLRt4GhT';

interface WalletOption {
  id: 'usdt' | 'trx';
  title: string;
  network: string;
  address: string;
  accentRingClass: string;
  accentBgClass: string;
  icon: React.ReactNode;
}

export const SupportModal: React.FC<SupportModalProps> = ({ language, onClose }) => {
  const t = TRANSLATIONS[language];
  const [qrMap, setQrMap] = useState<{ usdt: string; trx: string }>({ usdt: '', trx: '' });
  const [copiedId, setCopiedId] = useState<'usdt' | 'trx' | null>(null);

  useEffect(() => {
    let active = true;
    const generateQrs = async () => {
      try {
        const [usdtDataUrl, trxDataUrl] = await Promise.all([
          QRCode.toDataURL(USDT_TRC20_ADDRESS, {
            width: 240,
            margin: 2,
            errorCorrectionLevel: 'M',
            color: { dark: '#0F172A', light: '#FFFFFF' },
          }),
          QRCode.toDataURL(TRX_TRON_ADDRESS, {
            width: 240,
            margin: 2,
            errorCorrectionLevel: 'M',
            color: { dark: '#0F172A', light: '#FFFFFF' },
          }),
        ]);
        if (active) {
          setQrMap({ usdt: usdtDataUrl, trx: trxDataUrl });
        }
      } catch {
        // fallback handled in UI
      }
    };
    generateQrs();
    return () => {
      active = false;
    };
  }, []);

  const copyAddress = async (id: 'usdt' | 'trx', address: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(address);
      } else {
        const input = document.createElement('textarea');
        input.value = address;
        input.setAttribute('readonly', '');
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === id ? null : cur));
      }, 2200);
    } catch {
      // ignore clipboard errors silently
    }
  };

  const wallets: WalletOption[] = [
    {
      id: 'usdt',
      title: t.supportUsdtTitle,
      network: t.supportUsdtNetwork,
      address: USDT_TRC20_ADDRESS,
      accentRingClass: 'border-emerald-600/25 dark:border-emerald-400/25',
      accentBgClass: 'bg-emerald-500/[0.06]',
      icon: <TetherIcon className="h-9 w-9 shrink-0 drop-shadow-sm" />,
    },
    {
      id: 'trx',
      title: t.supportTrxTitle,
      network: t.supportTrxNetwork,
      address: TRX_TRON_ADDRESS,
      accentRingClass: 'border-rose-600/25 dark:border-rose-400/25',
      accentBgClass: 'bg-rose-500/[0.06]',
      icon: <TronIcon className="h-9 w-9 shrink-0 drop-shadow-sm" />,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[3px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.supportModalTitle}
        onClick={(e) => e.stopPropagation()}
        className="hengam-themed-panel relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] shadow-2xl"
      >
        <div className="hengam-paper-grain pointer-events-none absolute inset-0 z-0 opacity-50" />

        {/* Modal Header */}
        <div className="relative z-10 flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/65 px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-500/20 bg-rose-500/10">
              <SupportHeartIcon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[var(--text-primary)] truncate">
                {t.supportModalTitle}
              </h2>
              <p className="mt-0.5 text-[11px] text-[var(--text-muted)] truncate">
                {t.supportModalSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="relative z-10 flex-1 overflow-y-auto px-5 py-4 space-y-4">
          <p className="text-xs sm:text-[13px] leading-relaxed text-[var(--text-secondary)]">
            {t.supportModalBody}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {wallets.map((w) => {
              const isCopied = copiedId === w.id;
              const qrSrc = qrMap[w.id];
              return (
                <section
                  key={w.id}
                  className={`flex flex-col justify-between rounded-2xl border ${w.accentRingClass} ${w.accentBgClass} p-4 transition-colors`}
                >
                  {/* Coin Emblem & Network Title */}
                  <div className="flex items-center gap-3">
                    {w.icon}
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[var(--text-primary)] truncate">
                        {w.title}
                      </h3>
                      <div className="text-[11px] font-medium text-[var(--text-secondary)] truncate">
                        {w.network}
                      </div>
                    </div>
                  </div>

                  {/* Crisp High-Contrast Offline QR Code */}
                  <div className="my-4 flex flex-col items-center justify-center">
                    <div className="rounded-2xl border border-black/10 bg-white p-2.5 shadow-sm">
                      {qrSrc ? (
                        <img
                          src={qrSrc}
                          alt={`${w.title} ${w.network} QR`}
                          referrerPolicy="no-referrer"
                          className="h-36 w-36 rounded-lg object-contain"
                        />
                      ) : (
                        <div className="flex h-36 w-36 items-center justify-center rounded-lg bg-slate-100 text-[11px] font-medium text-slate-500">
                          QR
                        </div>
                      )}
                    </div>
                    <span className="mt-1.5 text-[10.5px] font-medium text-[var(--text-muted)]">
                      {t.supportScanQr}
                    </span>
                  </div>

                  {/* Wallet Address & Instant Copy */}
                  <div className="space-y-2">
                    <div
                      dir="ltr"
                      className="select-all break-all rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-center font-mono-tabular text-[11px] font-semibold text-[var(--text-primary)]"
                    >
                      {w.address}
                    </div>

                    <button
                      type="button"
                      onClick={() => copyAddress(w.id, w.address)}
                      className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                        isCopied
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)] hover:bg-[var(--bg-hover)]'
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <CheckIcon className="h-3.5 w-3.5" />
                          <span>{t.supportCopied}</span>
                        </>
                      ) : (
                        <>
                          <CopyIcon className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                          <span>{t.supportCopyAddress}</span>
                        </>
                      )}
                    </button>
                  </div>
                </section>
              );
            })}
          </div>

          <p className="border-t border-[var(--border-hairline)] pt-3 text-center text-[11px] text-[var(--text-muted)]">
            {t.supportNetworkNotice}
          </p>
        </div>
      </div>
    </div>
  );
};
