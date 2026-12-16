"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createSiteImageUploadAction, resetSiteImageAction, saveSiteTextsAction, setSiteImageAction,
} from "@/lib/actions/site-content";
import {
  SITE_IMAGE_SLOTS, WEEKDAY_LABELS, isValidIsoDate, normalizeTime,
  type SiteContent, type SiteImageSlot,
} from "@/lib/site-content";

const label = "mb-[7px] block text-[11px] tracking-[0.16em] uppercase text-muted";
const sectionTitle = "m-0 mb-4 text-[12px] font-normal tracking-[0.22em] uppercase";
const smallBtn =
  "border border-border-2 bg-surface px-3 py-[8px] text-[10px] tracking-[0.14em] uppercase text-muted-2 hover:border-paper hover:text-paper disabled:opacity-50";

function ImageSlot({
  slot, title, hint, url, isDefault, onChange,
}: {
  slot: SiteImageSlot; title: string; hint: string; url: string; isDefault: boolean;
  onChange: (url: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File) => {
    setBusy(true);
    setError(null);
    try {
      const ticket = await createSiteImageUploadAction(slot, { name: file.name, type: file.type, size: file.size });
      if (!ticket.ok) return setError(ticket.error);
      const res = await fetch(ticket.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type, "x-upsert": "false" },
        body: file,
      });
      if (!res.ok) return setError(`Échec de l'envoi (${res.status}).`);
      const saved = await setSiteImageAction(slot, ticket.key);
      if (!saved.ok || !saved.url) return setError(saved.error ?? "Erreur.");
      onChange(saved.url);
    } catch {
      setError("Erreur réseau.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const reset = async () => {
    if (!confirm("Remettre l'image d'exemple ?")) return;
    setBusy(true);
    const r = await resetSiteImageAction(slot);
    if (r.ok && r.url) onChange(r.url);
    setBusy(false);
  };

  return (
    <div className="border border-border bg-surface">
      <div
        className="aspect-[4/3] bg-cover bg-center"
        style={{ backgroundColor: "#201D18", backgroundImage: `url("${url}")`, opacity: busy ? 0.5 : 1 }}
      />
      <div className="p-[12px_14px_14px]">
        <div className="text-[14px]">{title}</div>
        <div className="mt-[3px] text-[11px] text-muted">{hint}</div>
        {isDefault && <div className="mt-[3px] text-[11px] text-rust">Image d&rsquo;exemple — à remplacer</div>}
        <div className="mt-3 flex flex-wrap gap-2">
          <label className={`${smallBtn} cursor-pointer`}>
            {busy ? "Envoi…" : "Changer"}
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
              className="hidden"
              disabled={busy}
              onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); }}
            />
          </label>
          {!isDefault && (
            <button type="button" onClick={reset} disabled={busy} className={smallBtn}>Image d&rsquo;exemple</button>
          )}
        </div>
        {error && <div className="mt-2 text-[12px] text-danger">{error}</div>}
      </div>
    </div>
  );
}

export default function SiteContentEditor({
  initial,
  defaults,
}: {
  initial: SiteContent;
  defaults: SiteContent["images"];
}) {
  const router = useRouter();
  const [images, setImages] = useState(initial.images);
  const [aboutText, setAboutText] = useState(initial.aboutText);
  const [services, setServices] = useState(initial.services);
  const [bookingServices, setBookingServices] = useState(initial.bookingServices);
  const [contact, setContact] = useState(initial.contact);
  const [booking, setBooking] = useState(initial.booking);
  const [newSlot, setNewSlot] = useState("");
  const [newClosedDate, setNewClosedDate] = useState("");
  const [bookingError, setBookingError] = useState<string | null>(null);

  const addSlot = () => {
    const t = normalizeTime(newSlot);
    if (!t) return setBookingError("Heure invalide (ex. 14:30).");
    if (booking.slots.includes(t)) return setBookingError("Cet horaire existe déjà.");
    setBooking((b) => ({ ...b, slots: [...b.slots, t].sort() }));
    setNewSlot("");
    setBookingError(null);
  };
  const toggleWeekday = (day: number) => {
    const closed = booking.closedWeekdays.includes(day);
    if (!closed && booking.closedWeekdays.length >= 6) return setBookingError("Gardez au moins un jour ouvert.");
    setBooking((b) => ({
      ...b,
      closedWeekdays: closed ? b.closedWeekdays.filter((d) => d !== day) : [...b.closedWeekdays, day].sort(),
    }));
    setBookingError(null);
  };
  const addClosedDate = () => {
    if (!isValidIsoDate(newClosedDate)) return setBookingError("Choisissez une date.");
    if (!booking.closedDates.includes(newClosedDate)) {
      setBooking((b) => ({ ...b, closedDates: [...b.closedDates, newClosedDate].sort() }));
    }
    setNewClosedDate("");
    setBookingError(null);
  };
  const todayIso = new Date().toISOString().slice(0, 10);
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [saving, startSaving] = useTransition();

  const setContactField = (k: keyof SiteContent["contact"], v: string) => setContact((c) => ({ ...c, [k]: v }));
  const updateService = (i: number, k: "title" | "detail", v: string) =>
    setServices((list) => list.map((s, j) => (j === i ? { ...s, [k]: v } : s)));
  const moveItem = <T,>(list: T[], i: number, delta: number): T[] => {
    const j = i + delta;
    if (j < 0 || j >= list.length) return list;
    const copy = [...list];
    [copy[i], copy[j]] = [copy[j], copy[i]];
    return copy;
  };

  const save = () =>
    startSaving(async () => {
      setStatus(null);
      const res = await saveSiteTextsAction({ aboutText, services, bookingServices, booking, contact });
      if (!res.ok || !res.content) {
        setStatus({ ok: false, msg: res.error ?? "Erreur lors de l'enregistrement." });
        return;
      }
      // Reprend la version nettoyée par le serveur (lignes vides retirées, etc.).
      setAboutText(res.content.aboutText);
      setServices(res.content.services);
      setBookingServices(res.content.bookingServices);
      setContact(res.content.contact);
      setBooking(res.content.booking);
      setStatus({ ok: true, msg: "Modifications enregistrées et publiées sur le site." });
      router.refresh();
    });

  return (
    <div className="flex flex-col gap-[clamp(32px,6vh,48px)] pb-[120px]">
      {/* --- Images --- */}
      <section>
        <h2 className={sectionTitle}>Images de l&rsquo;accueil</h2>
        <p className="mb-4 text-[13px] text-muted">
          Enregistrées dès l&rsquo;envoi. Les cases Portraits, Mode, Mariage et Documentaire utilisent
          automatiquement les photos des albums publics de chaque catégorie.
        </p>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-3">
          {SITE_IMAGE_SLOTS.map(({ slot, label: title, hint }) => (
            <ImageSlot
              key={slot}
              slot={slot}
              title={title}
              hint={hint}
              url={images[slot]}
              isDefault={images[slot] === defaults[slot]}
              onChange={(url) => { setImages((im) => ({ ...im, [slot]: url })); router.refresh(); }}
            />
          ))}
        </div>
      </section>

      {/* --- À propos --- */}
      <section>
        <h2 className={sectionTitle}>Texte « À propos »</h2>
        <label className={label} htmlFor="about">Texte (laissez une ligne vide entre deux paragraphes)</label>
        <textarea
          id="about"
          value={aboutText}
          onChange={(e) => setAboutText(e.target.value)}
          rows={9}
          maxLength={4000}
          className="fgs-input resize-y leading-[1.6]"
        />
      </section>

      {/* --- Services / tarifs --- */}
      <section>
        <h2 className={sectionTitle}>Services et tarifs</h2>
        <p className="mb-4 text-[13px] text-muted">Affichés dans la fenêtre « Services ».</p>
        <div className="flex flex-col gap-2.5">
          {services.map((s, i) => (
            <div key={i} className="flex flex-wrap items-start gap-2 border border-border bg-surface p-3">
              <div className="min-w-[180px] flex-1">
                <label className={label}>Prestation</label>
                <input value={s.title} maxLength={120} onChange={(e) => updateService(i, "title", e.target.value)} className="fgs-input" placeholder="Séance portrait" />
              </div>
              <div className="min-w-[220px] flex-[2]">
                <label className={label}>Détail / prix</label>
                <input value={s.detail} maxLength={240} onChange={(e) => updateService(i, "detail", e.target.value)} className="fgs-input" placeholder="2 heures · à partir de 420 €" />
              </div>
              <div className="flex gap-1 self-end pb-[2px]">
                <button type="button" aria-label="Monter" onClick={() => setServices((l) => moveItem(l, i, -1))} className={smallBtn}>↑</button>
                <button type="button" aria-label="Descendre" onClick={() => setServices((l) => moveItem(l, i, 1))} className={smallBtn}>↓</button>
                <button type="button" onClick={() => setServices((l) => l.filter((_, j) => j !== i))} className={`${smallBtn} hover:text-danger`}>Retirer</button>
              </div>
            </div>
          ))}
        </div>
        {services.length < 12 && (
          <button type="button" onClick={() => setServices((l) => [...l, { title: "", detail: "" }])} className={`${smallBtn} mt-3`}>
            + Ajouter une prestation
          </button>
        )}
      </section>

      {/* --- Types de séance (réservation) --- */}
      <section>
        <h2 className={sectionTitle}>Types de séance (réservation)</h2>
        <p className="mb-4 text-[13px] text-muted">Choix proposés au client dans le formulaire « Réserver une séance ».</p>
        <div className="flex flex-col gap-2">
          {bookingServices.map((s, i) => (
            <div key={i} className="flex gap-2">
              <input
                value={s}
                maxLength={80}
                onChange={(e) => setBookingServices((l) => l.map((x, j) => (j === i ? e.target.value : x)))}
                className="fgs-input flex-1"
                placeholder="Séance portrait"
              />
              <button type="button" aria-label="Monter" onClick={() => setBookingServices((l) => moveItem(l, i, -1))} className={smallBtn}>↑</button>
              <button type="button" aria-label="Descendre" onClick={() => setBookingServices((l) => moveItem(l, i, 1))} className={smallBtn}>↓</button>
              <button
                type="button"
                disabled={bookingServices.length <= 1}
                onClick={() => setBookingServices((l) => l.filter((_, j) => j !== i))}
                className={`${smallBtn} hover:text-danger`}
              >
                Retirer
              </button>
            </div>
          ))}
        </div>
        {bookingServices.length < 12 && (
          <button type="button" onClick={() => setBookingServices((l) => [...l, ""])} className={`${smallBtn} mt-3`}>
            + Ajouter un type de séance
          </button>
        )}
      </section>

      {/* --- Horaires et jours d'ouverture --- */}
      <section>
        <h2 className={sectionTitle}>Rendez-vous : horaires et jours d&rsquo;ouverture</h2>

        <label className={label}>Horaires proposés aux clients</label>
        <div className="mb-3 flex flex-wrap gap-2">
          {booking.slots.map((t) => (
            <span key={t} className="inline-flex items-center gap-2 border border-border-2 bg-surface px-3 py-[7px] text-[14px]">
              {t}
              <button
                type="button"
                aria-label={`Retirer ${t}`}
                disabled={booking.slots.length <= 1}
                onClick={() => setBooking((b) => ({ ...b, slots: b.slots.filter((x) => x !== t) }))}
                className="text-muted hover:text-danger disabled:opacity-30"
              >
                ✕
              </button>
            </span>
          ))}
        </div>
        <div className="mb-6 flex flex-wrap gap-2">
          <input
            type="time"
            step={300}
            value={newSlot}
            onChange={(e) => setNewSlot(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSlot(); } }}
            aria-label="Nouvel horaire"
            className="fgs-input"
            style={{ width: 150 }}
          />
          <button type="button" onClick={addSlot} className={smallBtn}>+ Ajouter l&rsquo;horaire</button>
        </div>

        <label className={label}>Jours d&rsquo;ouverture (cliquez sur un jour pour l&rsquo;ouvrir ou le fermer)</label>
        <div className="mb-6 flex flex-wrap gap-2">
          {[1, 2, 3, 4, 5, 6, 0].map((day) => {
            const open = !booking.closedWeekdays.includes(day);
            return (
              <button
                key={day}
                type="button"
                aria-pressed={open}
                onClick={() => toggleWeekday(day)}
                className="px-3 py-[8px] text-[12px] tracking-[0.04em]"
                style={{
                  border: `1px solid ${open ? "#F2EEE6" : "#38342D"}`,
                  background: open ? "#F2EEE6" : "transparent",
                  color: open ? "#0F0E0C" : "#6E6A60",
                  textDecoration: open ? "none" : "line-through",
                }}
              >
                {WEEKDAY_LABELS[day]}
              </button>
            );
          })}
        </div>

        <label className={label}>Dates fermées (vacances, jours fériés…)</label>
        {booking.closedDates.length > 0 ? (
          <div className="mb-3 flex flex-wrap gap-2">
            {booking.closedDates.map((d) => (
              <span
                key={d}
                className="inline-flex items-center gap-2 border border-border-2 bg-surface px-3 py-[7px] text-[13px]"
                style={{ opacity: d < todayIso ? 0.5 : 1 }}
              >
                {new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
                <button
                  type="button"
                  aria-label="Retirer cette date"
                  onClick={() => setBooking((b) => ({ ...b, closedDates: b.closedDates.filter((x) => x !== d) }))}
                  className="text-muted hover:text-danger"
                >
                  ✕
                </button>
              </span>
            ))}
          </div>
        ) : (
          <p className="mb-3 text-[13px] text-muted">Aucune date fermée.</p>
        )}
        <div className="flex flex-wrap gap-2">
          <input
            type="date"
            min={todayIso}
            value={newClosedDate}
            onChange={(e) => setNewClosedDate(e.target.value)}
            aria-label="Date à fermer"
            className="fgs-input"
            style={{ width: 190 }}
          />
          <button type="button" onClick={addClosedDate} className={smallBtn}>+ Fermer cette date</button>
        </div>
        {bookingError && <p className="mt-2 text-[13px] text-danger">{bookingError}</p>}
        <p className="mt-3 text-[12px] text-muted">
          Les rendez-vous déjà pris ne sont pas annulés si vous retirez un horaire ou fermez une date.
        </p>
      </section>

      {/* --- Contact --- */}
      <section>
        <h2 className={sectionTitle}>Coordonnées</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-x-4 gap-y-4">
          <div className="col-span-full">
            <label className={label}>Phrase d&rsquo;introduction</label>
            <input value={contact.intro} maxLength={300} onChange={(e) => setContactField("intro", e.target.value)} className="fgs-input" />
          </div>
          <div>
            <label className={label}>E-mail</label>
            <input type="email" value={contact.email} maxLength={200} onChange={(e) => setContactField("email", e.target.value)} className="fgs-input" />
          </div>
          <div>
            <label className={label}>Téléphone</label>
            <input value={contact.phone} maxLength={40} onChange={(e) => setContactField("phone", e.target.value)} className="fgs-input" placeholder="06 12 34 56 78" />
          </div>
          <div>
            <label className={label}>Instagram — texte affiché</label>
            <input value={contact.instagramLabel} maxLength={80} onChange={(e) => setContactField("instagramLabel", e.target.value)} className="fgs-input" />
          </div>
          <div>
            <label className={label}>Instagram — lien</label>
            <input type="url" value={contact.instagramUrl} maxLength={500} onChange={(e) => setContactField("instagramUrl", e.target.value)} className="fgs-input" placeholder="https://instagram.com/…" />
          </div>
          <div>
            <label className={label}>Facebook — texte affiché</label>
            <input value={contact.facebookLabel} maxLength={80} onChange={(e) => setContactField("facebookLabel", e.target.value)} className="fgs-input" />
          </div>
          <div>
            <label className={label}>Facebook — lien</label>
            <input type="url" value={contact.facebookUrl} maxLength={500} onChange={(e) => setContactField("facebookUrl", e.target.value)} className="fgs-input" placeholder="https://facebook.com/…" />
          </div>
        </div>
        <p className="mt-2 text-[12px] text-muted">Laissez un texte vide pour masquer le lien correspondant.</p>
      </section>

      {/* --- Barre d'enregistrement --- */}
      <div
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-ink/95 px-4 py-3 backdrop-blur-sm"
        style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom,0px))" }}
      >
        <div className="mx-auto flex max-w-[880px] flex-wrap items-center justify-between gap-3">
          <span className={`text-[13px] ${status ? (status.ok ? "text-success" : "text-danger") : "text-muted"}`}>
            {status?.msg ?? "Textes, tarifs et rendez-vous : publiés après « Enregistrer »."}
          </span>
          <button type="button" onClick={save} disabled={saving} className="bg-paper px-6 py-[12px] text-[11px] tracking-[0.18em] uppercase text-ink hover:bg-rust disabled:opacity-60">
            {saving ? "Enregistrement…" : "Enregistrer"}
          </button>
        </div>
      </div>
    </div>
  );
}
