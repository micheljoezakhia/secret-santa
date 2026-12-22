"use client";

import { useState, type ReactNode } from "react";
import { Modal } from "./Modal";

export type ConfirmRequest = {
  title: string;
  body: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => Promise<unknown> | void;
};

export function ConfirmModal({ request, onClose }: { request: ConfirmRequest | null; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <Modal
      open={!!request}
      onClose={() => {
        if (busy) return;
        setError(null);
        onClose();
      }}
      title={request?.title ?? ""}
    >
      {request ? (
        <div>
          <div className="leading-relaxed text-ink-dim">{request.body}</div>
          {error ? (
            <p role="alert" className="mt-4 text-sm font-medium text-wax">
              {error}
            </p>
          ) : null}
          <div className="mt-6 flex justify-end gap-2">
            <button
              type="button"
              className="btn rounded-[12px] px-4 py-3 text-ink-dim hover:bg-ink/5 hover:text-ink"
              onClick={() => {
                setError(null);
                onClose();
              }}
              disabled={busy}
            >
              Cancel
            </button>
            <button
              type="button"
              className={`btn ${request.danger ? "btn-wax" : "btn-ink"}`}
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setError(null);
                try {
                  await request.onConfirm();
                  onClose();
                } catch (e) {
                  setError((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy ? "Working…" : request.confirmLabel}
            </button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
