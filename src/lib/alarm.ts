// Âm thanh cảnh báo phát bằng Web Audio (không cần tệp âm thanh). Trình duyệt chỉ cho phép phát
// sau khi người dùng đã tương tác, vì vậy initAudio() được gọi khi học sinh bấm nút bắt đầu/xác nhận.
let ctx: AudioContext | null = null;
let timer: number | null = null;

export function initAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  } catch { /* trình duyệt không hỗ trợ */ }
}

function beep(freq: number, at: number, dur: number) {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'square'; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(0.25, at + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(ctx.destination);
  o.start(at); o.stop(at + dur + 0.05);
}

export function startAlarm() {
  initAudio();
  if (timer !== null || !ctx) return;
  const play = () => { if (!ctx) return; const t = ctx.currentTime; beep(880, t, 0.18); beep(660, t + 0.22, 0.18); beep(880, t + 0.44, 0.18); };
  play();
  timer = window.setInterval(play, 1500);
}
export function stopAlarm() { if (timer !== null) { clearInterval(timer); timer = null; } }

export async function askNotificationPermission() {
  try { if ('Notification' in window && Notification.permission === 'default') await Notification.requestPermission(); } catch { /* bỏ qua */ }
}
export function notify(title: string, body: string) {
  try { if ('Notification' in window && Notification.permission === 'granted') new Notification(title, { body, tag: 'isql-proctor', requireInteraction: true } as NotificationOptions); } catch { /* bỏ qua */ }
}
export function uid() {
  return (crypto as any).randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
}
