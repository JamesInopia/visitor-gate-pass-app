import { get } from "@/lib/api";

// One finished (expired) gatepass, same shape for visitors and tenants.
export type HistoryItem = {
  id: string;
  visitorName: string;
  hostName: string;
  unitNo: string | null;
  purpose: string | null;
  visitDate: string | null;
  requestedAt: string | null;
  respondedAt: string | null;
  startsAt: string | null;
  expiresAt: string | null;
  firstEntry: string | null;
  lastExit: string | null;
  visitorContact: string | null;
};

export const fetchHistory = (): Promise<HistoryItem[]> =>
  get<HistoryItem[]>("/api/history");
