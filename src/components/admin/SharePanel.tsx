"use client";

import { DownloadSimpleIcon, EyeIcon, EyeSlashIcon, ShareNetworkIcon, WarningIcon } from "@phosphor-icons/react";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { CopyButton } from "@/components/ui/CopyButton";
import { organizerUrl, recallAdminKey, roomUrl } from "@/lib/api";

export function SharePanel({ code, roomName }: { code: string; roomName: string }) {
  const [link, setLink] = useState("");
  const [qr, setQr] = useState<string | null>(null);
  const [adminLink, setAdminLink] = useState<string | null>(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    const url = roomUrl(code);
    const key = recallAdminKey(code);
    let cancelled = false;
    QRCode.toDataURL(url, { margin: 1, width: 480, errorCorrectionLevel: "M", color: { dark: "#1c2240", light: "#f6f0e5" } })
      .then((data) => {
        if (cancelled) return;
        setLink(url);
        setQr(data);
        setAdminLink(key ? organizerUrl(code, key) : null);
        setCanShare(typeof navigator.share === "function");
      })
      .catch(() => {
        if (!cancelled) setLink(url);
      });
    return () => {
      cancelled = true;
    };
  }, [code]);

  return (
    <section className="panel p-6" aria-labelledby="share-title">
      <h2 id="share-title" className="display text-[1.9rem] text-frost">
        Invite everyone
      </h2>
      <p className="mt-1 text-sm text-frost-dim">Send the link, show the QR code, or read out the room code.</p>

      <div className="paper mt-5 grid grid-cols-[112px_1fr] items-center gap-4 p-4">
        <div className="aspect-square w-[112px] overflow-hidden rounded-[4px] bg-paper-dim">
          {qr ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qr} alt={`QR code that opens room ${code}`} className="size-full" />
          ) : null}
        </div>
        <div className="min-w-0">
          <p className="label text-[10px] text-ink-dim">Room code</p>
          <p className="mt-1 font-mono text-[26px] font-bold tracking-[0.12em] text-ink">{code}</p>
          {qr ? (
            <a href={qr} download={`sealed-santa-${code}.png`} className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-ink underline-offset-4 hover:underline">
              <DownloadSimpleIcon size={15} />
              Save QR
            </a>
          ) : null}
        </div>
      </div>

      <label className="mt-5 block text-sm font-semibold text-frost" htmlFor="invite-link">
        Invite link
      </label>
      <input id="invite-link" readOnly value={link} className="field mt-2 font-mono text-sm" onFocus={(e) => e.currentTarget.select()} />
      <div className="mt-3 flex flex-wrap gap-2">
        <CopyButton value={link} label="Copy link" />
        {canShare ? (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() =>
              navigator.share({ title: roomName, text: `Join our Secret Santa "${roomName}". Room code ${code}`, url: link }).catch(() => {})
            }
          >
            <ShareNetworkIcon size={16} />
            Share
          </button>
        ) : null}
      </div>

      <div className="mt-6 border-t border-frost/10 pt-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-frost">Your organizer link</h3>
          {adminLink ? (
            <button type="button" className="flex items-center gap-1.5 text-sm text-frost-dim hover:text-frost" onClick={() => setShowAdmin((s) => !s)}>
              {showAdmin ? <EyeSlashIcon size={15} /> : <EyeIcon size={15} />}
              {showAdmin ? "Hide" : "Show"}
            </button>
          ) : null}
        </div>
        {adminLink ? (
          <>
            <p className="mt-2 flex gap-2 text-sm text-frost-dim">
              <WarningIcon size={18} className="mt-0.5 shrink-0 text-gold" />
              Save it somewhere private. Anyone with it can manage this room, so don&apos;t share it with guests.
            </p>
            {showAdmin ? <input readOnly value={adminLink} className="field mt-3 font-mono text-xs" onFocus={(e) => e.currentTarget.select()} /> : null}
            <div className="mt-3">
              <CopyButton value={adminLink} label="Copy organizer link" />
            </div>
          </>
        ) : (
          <p className="mt-2 text-sm text-frost-dim">This device doesn&apos;t have the organizer link saved. Open the link you saved when you created the room to see it here.</p>
        )}
      </div>
    </section>
  );
}
