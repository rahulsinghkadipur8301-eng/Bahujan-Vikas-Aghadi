import React, { useState } from 'react';
import { ArrowLeft, Calendar, Clock, MapPin, Save, ScanLine } from 'lucide-react';
import {
  EventPortalApiError,
  EventSummaryItem,
  createPortalEvent,
  updatePortalEvent
} from './eventPortalApi';

interface EventPortalFormProps {
  mode: 'create' | 'edit';
  initialEvent?: EventSummaryItem | null;
  onCreatedAndScan: (eventId: string) => void;
  onUpdated: (eventId: string) => void;
  onBack: () => void;
}

function getTodayIstIsoDate(): string {
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Kolkata'
  }).format(new Date());
}

export const EventPortalForm: React.FC<EventPortalFormProps> = ({
  mode,
  initialEvent,
  onCreatedAndScan,
  onUpdated,
  onBack
}) => {
  const [title, setTitle] = useState(initialEvent?.title || '');
  const [purpose, setPurpose] = useState(initialEvent?.purpose || '');
  const [eventDate, setEventDate] = useState(initialEvent?.eventDate || getTodayIstIsoDate());
  const [startTime, setStartTime] = useState(initialEvent?.startTime || '09:00');
  const [endTime, setEndTime] = useState(initialEvent?.endTime || '18:00');
  const [venue, setVenue] = useState(initialEvent?.venue || '');
  const [status, setStatus] = useState(initialEvent?.status || 'open');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (title.trim().length < 3) {
      setErrorMsg('Enter an event name (at least 3 characters).');
      return;
    }
    if (purpose.trim().length < 3) {
      setErrorMsg('Enter the event purpose (at least 3 characters).');
      return;
    }
    if (!eventDate || !startTime || !endTime) {
      setErrorMsg('Select the event date, start time, and end time.');
      return;
    }
    if (endTime <= startTime) {
      setErrorMsg('End time must be after start time.');
      return;
    }
    if (venue.trim().length < 2) {
      setErrorMsg('Enter the event venue.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'create') {
        const res = await createPortalEvent({
          title: title.trim(),
          purpose: purpose.trim(),
          eventDate,
          startTime,
          endTime,
          venue: venue.trim()
        });
        onCreatedAndScan(res.eventId);
      } else if (initialEvent) {
        await updatePortalEvent(initialEvent.eventId, {
          title: title.trim(),
          purpose: purpose.trim(),
          eventDate,
          startTime,
          endTime,
          venue: venue.trim(),
          status
        });
        onUpdated(initialEvent.eventId);
      }
    } catch (err) {
      if (err instanceof EventPortalApiError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Unable to save the event right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3 py-2 rounded-xl bg-white border border-slate-200 text-[#0A1B42] text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-slate-50 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Dashboard</span>
        </button>
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#073997]">
          {mode === 'create' ? 'New Event' : 'Edit Event'}
        </span>
      </div>

      <div className="bg-white rounded-2xl border border-[#0A1B42]/12 shadow-xs p-5 space-y-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#0A1B42] font-display">
            {mode === 'create' ? 'Create BVA Event' : 'Update Event Details'}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {mode === 'create'
              ? 'Fill in the event details below to open QR attendance check-in immediately.'
              : 'Modify the event schedule, venue, or check-in status.'}
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl bg-red-50 border border-red-300 px-3.5 py-2.5 text-xs font-semibold text-red-800"
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="evt-name"
              className="block text-xs font-bold uppercase tracking-wider text-[#0A1B42] mb-1"
            >
              Event Name
            </label>
            <input
              id="evt-name"
              type="text"
              required
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Virar West Karyakarta Melava"
              className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 text-base text-[#0A1B42] focus:outline-none focus:ring-2 focus:ring-[#073997]"
            />
          </div>

          <div>
            <label
              htmlFor="evt-purpose"
              className="block text-xs font-bold uppercase tracking-wider text-[#0A1B42] mb-1"
            >
              Event Purpose
            </label>
            <textarea
              id="evt-purpose"
              required
              rows={2}
              maxLength={500}
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="e.g. Ward coordination meeting & membership review"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-base text-[#0A1B42] focus:outline-none focus:ring-2 focus:ring-[#073997]"
            />
          </div>

          <div>
            <label
              htmlFor="evt-date"
              className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0A1B42] mb-1"
            >
              <Calendar className="w-3.5 h-3.5 text-[#073997]" aria-hidden="true" />
              <span>Event Date</span>
            </label>
            <input
              id="evt-date"
              type="date"
              required
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 text-base text-[#0A1B42] bg-white focus:outline-none focus:ring-2 focus:ring-[#073997]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="evt-start"
                className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0A1B42] mb-1"
              >
                <Clock className="w-3.5 h-3.5 text-[#073997]" aria-hidden="true" />
                <span>Start Time</span>
              </label>
              <input
                id="evt-start"
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full min-h-[48px] px-3 rounded-xl border border-slate-300 text-base text-[#0A1B42] bg-white focus:outline-none focus:ring-2 focus:ring-[#073997]"
              />
            </div>

            <div>
              <label
                htmlFor="evt-end"
                className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0A1B42] mb-1"
              >
                <Clock className="w-3.5 h-3.5 text-[#073997]" aria-hidden="true" />
                <span>End Time</span>
              </label>
              <input
                id="evt-end"
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full min-h-[48px] px-3 rounded-xl border border-slate-300 text-base text-[#0A1B42] bg-white focus:outline-none focus:ring-2 focus:ring-[#073997]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="evt-venue"
              className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0A1B42] mb-1"
            >
              <MapPin className="w-3.5 h-3.5 text-[#073997]" aria-hidden="true" />
              <span>Venue</span>
            </label>
            <input
              id="evt-venue"
              type="text"
              required
              maxLength={180}
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="e.g. Viva College Auditorium, Virar West"
              className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 text-base text-[#0A1B42] focus:outline-none focus:ring-2 focus:ring-[#073997]"
            />
          </div>

          {mode === 'edit' && (
            <div>
              <label
                htmlFor="evt-status"
                className="block text-xs font-bold uppercase tracking-wider text-[#0A1B42] mb-1"
              >
                Check-In Status
              </label>
              <select
                id="evt-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 text-base text-[#0A1B42] bg-white focus:outline-none focus:ring-2 focus:ring-[#073997]"
              >
                <option value="open">Open (Accepting QR Scans)</option>
                <option value="closed">Closed (Check-In Ended)</option>
                <option value="scheduled">Scheduled (Not Yet Open)</option>
              </select>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            data-testid="event-form-submit"
            className="w-full min-h-[54px] px-5 rounded-xl bg-[#073997] hover:bg-[#0A1B42] active:bg-[#081533] disabled:opacity-60 text-white font-extrabold text-base border border-[#F2CA52]/75 shadow-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
          >
            {mode === 'create' ? (
              <>
                <ScanLine className="w-5 h-5 text-[#FFF033]" aria-hidden="true" />
                <span>{submitting ? 'Creating Event…' : 'Create Event & Start Scanning'}</span>
              </>
            ) : (
              <>
                <Save className="w-5 h-5 text-[#FFF033]" aria-hidden="true" />
                <span>{submitting ? 'Saving…' : 'Save Event Changes'}</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
