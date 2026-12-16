"use client";

import { useEffect, useMemo, useRef, useState, useActionState } from "react";
import { useUi } from "./UiProvider";
import { buildMonth, MONTH_NAMES, DOW_LABELS } from "@/lib/calendar";
import { prettyDate } from "@/lib/format";
import {
  createBookingAction,
  getMonthAvailabilityAction,
  getSlotsForDateAction,
  type BookingState,
} from "@/lib/actions/booking";
import type { SessionUser } from "@/lib/auth/session";
import type { SiteContent } from "@/lib/site-content";

export default function BookingModal({
  user,
  services,
  booking,
}: {
  user: SessionUser | null;
  services: string[];
  booking: SiteContent["booking"];
}) {
  const { bookingOpen, closeBooking, showToast } = useUi();
  const today = new Date();
  const [calY, setCalY] = useState(today.getFullYear());
  const [calM, setCalM] = useState(today.getMonth());
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [slots, setSlots] = useState<{ slot: string; taken: boolean }[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [step, setStep] = useState<1 | 2>(1);
  const [service, setService] = useState<string>(services[0] ?? "");
  const [note, setNote] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  const [state, formAction, pending] = useActionState<BookingState, FormData>(
    createBookingAction,
    null
  );

  const navigateMonth = (delta: number) => {
    setCalM((m) => {
      let next = m + delta;
      let year = calY;
      if (next < 0) { next = 11; year -= 1; }
      if (next > 11) { next = 0; year += 1; }
      if (year !== calY) setCalY(year);
      return next;
    });
  };

  useEffect(() => {
    if (!bookingOpen) return;
    getMonthAvailabilityAction().then(setCounts);
  }, [bookingOpen, calY, calM]);

  useEffect(() => {
    if (!selectedDate) {
      setSlots([]); // eslint-disable-line react-hooks/set-state-in-effect
      return;
    }
    getSlotsForDateAction(selectedDate).then(setSlots);
  }, [selectedDate]);

  useEffect(() => {
    if (state?.success) {
      showToast(state.success);
      closeBooking();
      setStep(1); // eslint-disable-line react-hooks/set-state-in-effect
      setSelectedDate(null);
      setSelectedSlot(null);
      setNote("");
    }
  }, [state, showToast, closeBooking]);

  const cells = useMemo(() => buildMonth(calY, calM, counts, booking), [calY, calM, counts, booking]);

  if (!bookingOpen) return null;

  const canContinue = !!selectedDate && !!selectedSlot;

  return (
    <div
      onClick={closeBooking}
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/45 p-4 box-border"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-[600px] flex-col overflow-y-auto bg-ink"
      >
        <div className="flex flex-none items-start justify-between gap-3.5 px-[clamp(18px,4vw,26px)] pt-[clamp(14px,3vw,20px)] pb-2.5">
          <div>
            <p className="mb-1.5 text-[10px] tracking-[0.28em] uppercase text-muted">Réservation</p>
            <h2 className="m-0 text-[clamp(1.3rem,4vw,1.7rem)] font-light tracking-[-0.02em]">Réserver une séance</h2>
          </div>
          <button onClick={closeBooking} aria-label="Fermer" className="flex-none border-none bg-transparent text-[22px] leading-none text-muted">✕</button>
        </div>

        <div className="flex flex-none items-center gap-2.5 px-[clamp(18px,4vw,26px)] pb-2.5">
          <span
            className="flex h-5 w-5 flex-none items-center justify-center rounded-full text-[11px] text-ink"
            style={{ background: canContinue ? "#B05E3B" : "#F2EEE6" }}
          >
            1
          </span>
          <span className="text-[11px] tracking-[0.14em] uppercase" style={{ color: canContinue ? "#A8A49B" : "#F2EEE6" }}>
            Date &amp; horaire
          </span>
          <span className="h-px flex-1 bg-border" />
          <span
            className="flex h-5 w-5 flex-none items-center justify-center rounded-full text-[11px]"
            style={{ background: canContinue ? "#F2EEE6" : "#2A2722", color: canContinue ? "#0F0E0C" : "#6E6A60" }}
          >
            2
          </span>
          <span className="text-[11px] tracking-[0.14em] uppercase" style={{ color: canContinue ? "#F2EEE6" : "#6E6A60" }}>
            Détails
          </span>
        </div>

        {step === 1 && (
          <section className="flex-none px-[clamp(18px,4vw,26px)]">
            <div className="border border-border bg-surface p-[clamp(10px,2.5vw,16px)]">
              <div className="mb-2 flex items-center justify-between">
                <button
                  onClick={() => navigateMonth(-1)}
                  className="h-[30px] w-[30px] border border-border-2 bg-transparent text-[15px] leading-none hover:border-paper"
                >‹</button>
                <span className="text-[13px] tracking-[0.06em]">{MONTH_NAMES[calM]} {calY}</span>
                <button
                  onClick={() => navigateMonth(1)}
                  className="h-[30px] w-[30px] border border-border-2 bg-transparent text-[15px] leading-none hover:border-paper"
                >›</button>
              </div>
              <div className="mb-[3px] grid grid-cols-7 gap-[3px]">
                {DOW_LABELS.map((d) => (
                  <div key={d} className="py-[1px] text-center text-[9px] tracking-[0.1em] uppercase text-faint">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-[3px]">
                {cells.map((c, i) =>
                  c.blank ? (
                    <div key={i} />
                  ) : (
                    <div
                      key={c.iso}
                      onClick={() => !c.disabled && (setSelectedDate(c.iso), setSelectedSlot(null))}
                      className="relative flex h-[30px] items-center justify-center rounded-full text-[12px]"
                      style={{
                        cursor: c.disabled ? "default" : "pointer",
                        background: c.iso === selectedDate ? "#F2EEE6" : "transparent",
                        color: c.iso === selectedDate ? "#0F0E0C" : c.disabled ? "#6E6A60" : "#F2EEE6",
                        border: c.isToday && c.iso !== selectedDate ? "1px solid #C9B8AE" : "1px solid transparent",
                      }}
                    >
                      {c.day}
                      {c.hasAppointments && c.iso !== selectedDate && (
                        <span className="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-rust" />
                      )}
                    </div>
                  )
                )}
              </div>

              {selectedDate ? (
                <div className="mt-2.5 border-t border-[#242120] pt-2.5">
                  <p className="mb-2 text-[10px] tracking-[0.14em] uppercase text-muted">
                    Horaires · {prettyDate(selectedDate)}
                  </p>
                  <div className="grid max-h-[88px] grid-cols-4 gap-1.5 overflow-y-auto">
                    {slots.map((t) => (
                      <div
                        key={t.slot}
                        onClick={() => !t.taken && setSelectedSlot(t.slot)}
                        className="p-[11px_6px] text-center text-[13px] tracking-[0.04em]"
                        style={{
                          border: `1px solid ${selectedSlot === t.slot ? "#F2EEE6" : t.taken ? "#201E1A" : "#38342D"}`,
                          background: selectedSlot === t.slot ? "#F2EEE6" : t.taken ? "#201E1A" : "#1A1815",
                          color: selectedSlot === t.slot ? "#0F0E0C" : t.taken ? "#6E6A60" : "#F2EEE6",
                          cursor: t.taken ? "not-allowed" : "pointer",
                          textDecoration: t.taken ? "line-through" : "none",
                        }}
                      >
                        {t.slot}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="mt-2.5 border-t border-[#242120] pt-2.5 text-[11px] text-faint">
                  Choisissez une date pour afficher les horaires.
                </p>
              )}
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="flex flex-none flex-col gap-3.5 px-[clamp(18px,4vw,26px)]">
            <div className="bg-surface border border-border p-[12px_14px] text-[12px] text-muted-2">
              {selectedDate && prettyDate(selectedDate)} · {selectedSlot}{" "}
              <span onClick={() => setStep(1)} className="ml-2 cursor-pointer text-rust underline">Modifier</span>
            </div>
            <div>
              <label className="mb-[9px] block text-[11px] tracking-[0.16em] uppercase text-muted">Type de séance</label>
              <div className="flex flex-wrap gap-2">
                {services.map((s) => (
                  <span
                    key={s}
                    onClick={() => setService(s)}
                    className="cursor-pointer p-[9px_14px] text-[12px] tracking-[0.04em]"
                    style={{
                      border: `1px solid ${service === s ? "#F2EEE6" : "#38342D"}`,
                      background: service === s ? "#F2EEE6" : "transparent",
                      color: service === s ? "#0F0E0C" : "#ADA79B",
                    }}
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <label className="mb-[7px] block text-[11px] tracking-[0.16em] uppercase text-muted">Note (facultatif)</label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Lieu, idées, tout ce que je devrais savoir…"
                rows={2}
                className="fgs-input resize-none"
                style={{ background: "#141310" }}
              />
            </div>
            {state?.error && <div className="text-[13px] text-danger">{state.error}</div>}
          </section>
        )}

        <form
          ref={formRef}
          action={formAction}
          className="mt-2.5 flex flex-none flex-wrap items-center justify-between gap-3.5 border-t border-border px-[clamp(18px,4vw,26px)] pt-3"
          style={{ paddingBottom: "calc(12px + env(safe-area-inset-bottom,0px))" }}
        >
          <input type="hidden" name="date" value={selectedDate ?? ""} />
          <input type="hidden" name="slot" value={selectedSlot ?? ""} />
          <input type="hidden" name="service" value={service} />
          <input type="hidden" name="note" value={note} />

          {step === 1 && (
            <>
              <span className="text-[12px] text-muted">
                {canContinue ? `${prettyDate(selectedDate!)} · ${selectedSlot}` : "Choisissez une date et une heure"}
              </span>
              <button
                type="button"
                disabled={!canContinue}
                onClick={() => setStep(2)}
                className="fgs-btn-primary w-auto px-6 py-3.5"
              >
                Continuer
              </button>
            </>
          )}
          {step === 2 && (
            <>
              {!user ? (
                <span className="text-[11px] text-muted">Vous devrez vous connecter pour confirmer.</span>
              ) : (
                <span />
              )}
              <button type="submit" disabled={pending} className="fgs-btn-primary w-auto px-6 py-3.5">
                Demander la réservation
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
