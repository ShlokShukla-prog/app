// src/sync/queue.js

const OUTBOX_KEY = 'sync_outbox_v1';

export function getOutbox() {
  try {
    const raw = localStorage.getItem(OUTBOX_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('getOutbox error', e);
    return [];
  }
}

export function saveOutbox(outbox) {
  localStorage.setItem(OUTBOX_KEY, JSON.stringify(outbox));
}

export function pushToOutbox(action) {
  const outbox = getOutbox();
  outbox.push(action);
  saveOutbox(outbox);
}

export function shiftOutbox() {
  const outbox = getOutbox();
  const [first, ...rest] = outbox;
  saveOutbox(rest);
  return first;
}

export function clearOutbox() {
  saveOutbox([]);
}
