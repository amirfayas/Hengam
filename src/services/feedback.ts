import { ActiveThemeId, Language } from '../types/calendar';
import { detectRuntimePlatform } from '../adapters/platform';
import { getEffectiveAppVersion } from './updater';

export type FeedbackCategory = 'bug' | 'feature' | 'general';

export interface FeedbackSubmissionPayload {
  category: FeedbackCategory;
  rating: number | null;
  message: string;
  contact?: string;
  includeTechInfo: boolean;
  language: Language;
  activeTheme: ActiveThemeId;
  botcheck?: string;
}

export interface FeedbackSubmitResult {
  ok: boolean;
  reason?: 'sent' | 'cooldown' | 'not-configured' | 'network-error';
}

const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';
const COOLDOWN_MS = 30_000;
let lastSentTimestamp = 0;

function getFeedbackAccessKey(): string {
  return String(import.meta.env.VITE_FEEDBACK_ACCESS_KEY || '').trim();
}

export function buildFeedbackTechSummary(
  language: Language,
  activeTheme: ActiveThemeId
): string {
  const version = getEffectiveAppVersion();
  const platform = detectRuntimePlatform();
  const tz =
    typeof Intl !== 'undefined'
      ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'unknown'
      : 'unknown';
  return `v${version} · ${platform} · lang=${language} · theme=${activeTheme} · tz=${tz}`;
}

export function formatFeedbackBodyText(payload: FeedbackSubmissionPayload): string {
  const lines = [
    `Category: ${payload.category.toUpperCase()}`,
    payload.rating ? `Rating: ${payload.rating}/5` : 'Rating: Not provided',
    payload.contact?.trim() ? `Reply Contact: ${payload.contact.trim()}` : 'Reply Contact: Anonymous',
  ];

  if (payload.includeTechInfo) {
    lines.push(`Diagnostics: ${buildFeedbackTechSummary(payload.language, payload.activeTheme)}`);
  }

  lines.push('', '--- Message ---', payload.message.trim());
  return lines.join('\n');
}

export async function submitUserFeedback(
  payload: FeedbackSubmissionPayload
): Promise<FeedbackSubmitResult> {
  if (payload.botcheck && payload.botcheck.trim().length > 0) {
    return { ok: true, reason: 'sent' };
  }

  const now = Date.now();
  if (now - lastSentTimestamp < COOLDOWN_MS) {
    return { ok: false, reason: 'cooldown' };
  }

  const accessKey = getFeedbackAccessKey();
  if (!accessKey) {
    return { ok: false, reason: 'not-configured' };
  }

  const version = getEffectiveAppVersion();
  const categoryTag =
    payload.category === 'bug'
      ? 'Bug'
      : payload.category === 'feature'
      ? 'Feature'
      : 'Feedback';
  const ratingTag = payload.rating ? ` ★${payload.rating}` : '';
  const subject = `[Hengam v${version}] [${categoryTag}]${ratingTag}`;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 10000);

  try {
    const res = await fetch(WEB3FORMS_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        access_key: accessKey,
        from_name: 'Hengam App Feedback',
        subject,
        replyto:
          payload.contact && /^\S+@\S+\.\S+$/.test(payload.contact.trim())
            ? payload.contact.trim()
            : undefined,
        botcheck: '',
        category: payload.category,
        rating: payload.rating ?? '',
        app_version: `v${version}`,
        message: formatFeedbackBodyText(payload),
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      return { ok: false, reason: 'network-error' };
    }

    const json = (await res.json()) as { success?: boolean };
    if (!json?.success) {
      return { ok: false, reason: 'network-error' };
    }

    lastSentTimestamp = Date.now();
    return { ok: true, reason: 'sent' };
  } catch {
    return { ok: false, reason: 'network-error' };
  } finally {
    window.clearTimeout(timer);
  }
}
