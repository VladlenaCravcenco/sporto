import { useEffect, useRef, useState, useCallback } from 'react';
import { supabase } from '../../lib/supabase';

export interface NewRequestNotification {
  id: string;
  client_name: string;
  total_price?: number;
  created_at: string;
}

// AudioContext must be created / resumed AFTER a user gesture (Chrome policy).
// We create it lazily on first click, then reuse it forever.
let _audioCtx: AudioContext | null = null;

function getAudioCtx(): AudioContext | null {
  try {
    if (!_audioCtx) _audioCtx = new AudioContext();
    return _audioCtx;
  } catch {
    return null;
  }
}

// Call this once on any user gesture so Chrome unlocks the audio
export function unlockAudio() {
  const ctx = getAudioCtx();
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

export async function playNotificationSound() {
  const ctx = getAudioCtx();
  if (!ctx) return;

  // Make sure context is running (Chrome requires resume after user gesture)
  if (ctx.state === 'suspended') {
    try { await ctx.resume(); } catch { return; }
  }

  // Two-tone ding-dong
  const tones = [
    { freq: 880,  delay: 0,    dur: 0.22 },
    { freq: 1100, delay: 0.28, dur: 0.28 },
  ];

  tones.forEach(({ freq, delay, dur }) => {
    const osc  = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
    gain.gain.setValueAtTime(0,    ctx.currentTime + delay);
    gain.gain.linearRampToValueAtTime(0.35, ctx.currentTime + delay + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + dur);
    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + dur + 0.05);
  });
}

export function dispatchClearAdminRequestUnread() {
  window.dispatchEvent(new Event('admin:clear-request-unread'));
}

function showBrowserNotification(req: NewRequestNotification) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const amount = req.total_price
    ? ` · ${req.total_price.toLocaleString('ru-RU')} MDL`
    : '';
  try {
    new Notification('📦 Новая заявка — SPORTOSFERA', {
      body: `${req.client_name}${amount}`,
      icon: '/favicon.ico',
      tag: `order-${req.id}`,
    });
  } catch { /* safari may throw */ }
}

export function useAdminNotifications() {
  const [unreadCount, setUnreadCount]   = useState(0);
  const [latestRequest, setLatestRequest] = useState<NewRequestNotification | null>(null);

  // Watermark: the created_at of the newest request already in DB when admin logged in.
  // We fetch it from Supabase on init — no client-clock skew issues.
  const lastSeenAt    = useRef<string | null>(null); // null = not yet initialised
  const notifiedIds   = useRef<Set<string>>(new Set());

  const handleNewRequest = useCallback((row: any) => {
    if (!row?.id) return;
    if (notifiedIds.current.has(row.id)) return;
    notifiedIds.current.add(row.id);

    if (!lastSeenAt.current || row.created_at > lastSeenAt.current) {
      lastSeenAt.current = row.created_at;
    }

    const notif: NewRequestNotification = {
      id:          row.id,
      client_name: row.client_name || 'Новый клиент',
      total_price: row.total_price,
      created_at:  row.created_at,
    };

    setLatestRequest(notif);
    setUnreadCount(c => c + 1);
    playNotificationSound();
    showBrowserNotification(notif);
  }, []);

  useEffect(() => {
    let disposed = false;
    let polling = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    let channel: ReturnType<typeof supabase.channel> | undefined;

    const poll = async () => {
      if (disposed || polling || !lastSeenAt.current) return;
      polling = true;
      try {
        const { data } = await supabase
          .from('order_requests')
          .select('id, client_name, total_price, created_at')
          .gt('created_at', lastSeenAt.current)
          .order('created_at', { ascending: true });
        if (!disposed) data?.forEach(handleNewRequest);
      } catch { /* Polling retries on the next interval. */ }
      finally { polling = false; }
    };

    const init = async () => {
      try {
        const { data } = await supabase
          .from('order_requests')
          .select('created_at')
          .order('created_at', { ascending: false })
          .limit(1);
        if (disposed) return;
        lastSeenAt.current = data?.[0]?.created_at ?? new Date().toISOString();
      } catch {
        if (disposed) return;
        lastSeenAt.current = new Date().toISOString();
      }

      if ('Notification' in window && Notification.permission === 'default') {
        void Notification.requestPermission().catch(() => {});
      }
      timer = setInterval(poll, 10_000);

      // Removal is asynchronous. A remount must not reuse a channel still closing.
      channel = supabase.channel(`admin-order-inserts-${crypto.randomUUID()}`);
      try {
        channel.on('postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'order_requests' },
          payload => { if (!disposed) handleNewRequest(payload.new); },
        ).subscribe();
      } catch {
        // Polling still delivers notifications if Realtime cannot start.
        void supabase.removeChannel(channel).catch(() => {});
        channel = undefined;
      }
    };
    void init();

    document.addEventListener('click', unlockAudio, { once: true });
    const clearHandler = () => setUnreadCount(0);
    window.addEventListener('admin:clear-request-unread', clearHandler);

    return () => {
      disposed = true;
      if (timer !== undefined) clearInterval(timer);
      if (channel) void supabase.removeChannel(channel).catch(() => {});
      document.removeEventListener('click', unlockAudio);
      window.removeEventListener('admin:clear-request-unread', clearHandler);
    };
  }, [handleNewRequest]);

  const clearUnread = useCallback(() => {
    setUnreadCount(0);
    dispatchClearAdminRequestUnread();
  }, []);

  return { unreadCount, latestRequest, clearUnread };
}
