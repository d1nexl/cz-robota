export function getVisitorId() {
  const STORAGE_KEY = "visitor_id";

  let visitorId = localStorage.getItem(STORAGE_KEY);

  if (!visitorId) {
    visitorId =
      crypto?.randomUUID?.() ||
      `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(STORAGE_KEY, visitorId);
  }

  return visitorId;
}