export type PageProps = {
  store: any;
  carId: string;
  setCarId: (value: string) => void;
  setPage: (value: string) => void;
  setModal: (value: any) => void;
  updateStore: (updater: (store: any) => any) => void;
  notify: (title: string, sub?: string, type?: "ok" | "err", undo?: boolean) => void;
  highlightPartId?: string | null;
  setHighlightPart?: (id: string | null) => void;
  restockPart?: { name: string; pn: string; sup: string } | null;
  setRestockPart?: (part: { name: string; pn: string; sup: string } | null) => void;
};
