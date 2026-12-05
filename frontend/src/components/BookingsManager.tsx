import { useState, type FormEvent } from "react";
import { apiRequest } from "../api/client";
import {
    ApiClientError,
    type BookingResponse,
    type BookingUpdateRequest,
} from "../types/api";

interface BookingsManagerProps {
    onBookingMutated?: () => void;
}

function normalizePhone(raw: string): string {
    return raw.replace(/[\s()-]/g, "").trim();
}

function validatePhone(normalizedPhone: string): string | null {
    if (!normalizedPhone) {
        return "Numer telefonu jest wymagany.";
    }
    if (!/^\+?[0-9]{9,15}$/.test(normalizedPhone)) {
        return "Podaj poprawny numer telefonu (9–15 cyfr, opcjonalnie z + na początku).";
    }
    return null;
}

function parseDate(isoValue?: string | null): Date | null {
    if (!isoValue) return null;
    const parsed = new Date(isoValue);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function addMinutes(date: Date, minutes: number): Date {
    return new Date(date.getTime() + minutes * 60_000);
}

function formatDateTime(date: Date | null): string {
    if (!date) return "—";
    return date.toLocaleString("pl-PL", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function formatDuration(minutes: number): string {
    if (minutes <= 0) return "0 min";
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours === 0) return `${mins} min`;
    if (mins === 0) return `${hours} h`;
    return `${hours} h ${mins} min`;
}

function hasFlightDeparted(departureTime: string): boolean {
    const departureDate = parseDate(departureTime);
    if (!departureDate) {
        return false;
    }
    return departureDate.getTime() <= Date.now();
}

export function BookingsManager({ onBookingMutated }: BookingsManagerProps) {
    const [searchNumber, setSearchNumber] = useState("");
    const [searching, setSearching] = useState(false);
    const [searchError, setSearchError] = useState<string | null>(null);

    const [booking, setBooking] = useState<BookingResponse | null>(null);
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [email, setEmail] = useState("");
    const [phoneNumber, setPhoneNumber] = useState("");

    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [actionSuccess, setActionSuccess] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

    const isFlightDeparted = booking ? hasFlightDeparted(booking.departureTime) : false;

    const departureDate = booking ? parseDate(booking.departureTime) : null;
    const durationMinutes =
        booking && typeof booking.durationMinutes === "number" ? booking.durationMinutes : null;
    const arrivalDate = booking
        ? parseDate(booking.arrivalTime) ??
        (departureDate && durationMinutes !== null
            ? addMinutes(departureDate, durationMinutes)
            : null)
        : null;

    function hydrateForm(data: BookingResponse) {
        setBooking(data);
        setFirstName(data.firstName);
        setLastName(data.lastName);
        setEmail(data.email);
        setPhoneNumber(data.phoneNumber);
        setFieldErrors({});
        setActionError(null);
    }

    async function handleSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const code = searchNumber.trim().toUpperCase();
        if (!code) {
            setSearchError("Podaj numer rezerwacji (np. BK-123456).");
            return;
        }

        setSearching(true);
        setSearchError(null);
        setActionSuccess(null);
        setActionError(null);
        setFieldErrors({});

        try {
            const found = await apiRequest<BookingResponse>(
                `/bookings/${encodeURIComponent(code)}`
            );
            hydrateForm(found);
        } catch (err: unknown) {
            setBooking(null);
            if (err instanceof ApiClientError) {
                setSearchError(`${err.status}: ${err.message}`);
            } else {
                setSearchError("Nie udało się pobrać rezerwacji.");
            }
        } finally {
            setSearching(false);
        }
    }

    async function handleUpdate(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!booking) return;

        setActionSuccess(null);
        setActionError(null);
        setFieldErrors({});

        const normalizedPhone = normalizePhone(phoneNumber);
        const phoneError = validatePhone(normalizedPhone);
        if (phoneError) {
            setFieldErrors({ phoneNumber: phoneError });
            return;
        }

        setSaving(true);

        const payload: BookingUpdateRequest = {
            seatNumber: booking.seatNumber,
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            email: email.trim(),
            phoneNumber: normalizedPhone,
        };

        try {
            const updated = await apiRequest<BookingResponse>(
                `/bookings/${encodeURIComponent(booking.bookingNumber)}`,
                {
                    method: "PUT",
                    body: JSON.stringify(payload),
                }
            );
            hydrateForm(updated);
            setActionSuccess(
                `Zaktualizowano dane w rezerwacji ${updated.bookingNumber} (miejsce pozostaje: ${updated.seatNumber}).`
            );
            onBookingMutated?.();
        } catch (err: unknown) {
            if (err instanceof ApiClientError) {
                setActionError(`${err.status}: ${err.message}`);
                if (err.fieldErrors) {
                    setFieldErrors(err.fieldErrors);
                }
            } else {
                setActionError("Nie udało się zaktualizować rezerwacji.");
            }
        } finally {
            setSaving(false);
        }
    }

    async function handleCancel() {
        if (!booking) return;

        if (isFlightDeparted) {
            setActionError("Nie można anulować rezerwacji po odlocie samolotu.");
            return;
        }

        setDeleting(true);
        setActionSuccess(null);
        setActionError(null);
        setFieldErrors({});

        const cancelledNumber = booking.bookingNumber;

        try {
            await apiRequest<void>(`/bookings/${encodeURIComponent(cancelledNumber)}`, {
                method: "DELETE",
            });
            setBooking(null);
            setActionSuccess(`Anulowano rezerwację ${cancelledNumber} i zwolniono miejsce.`);
            onBookingMutated?.();
        } catch (err: unknown) {
            if (err instanceof ApiClientError) {
                setActionError(`${err.status}: ${err.message}`);
            } else {
                setActionError("Nie udało się anulować rezerwacji.");
            }
        } finally {
            setDeleting(false);
        }
    }

    return (
        <section className="space-y-6">
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
                <h2 className="text-lg font-semibold text-white">Zarządzanie rezerwacjami</h2>
                <p className="mt-1 text-sm text-slate-400">
                    Wyszukaj rezerwację po numerze{" "}
                    <code className="font-mono text-slate-200">BK-...</code>, aby zaktualizować dane
                    kontaktowe lub anulować lot.
                </p>

                <form
                    onSubmit={handleSearch}
                    noValidate
                    className="mt-4 flex flex-col gap-3 sm:flex-row"
                >
                    <input
                        type="text"
                        value={searchNumber}
                        onChange={(e) => setSearchNumber(e.target.value)}
                        placeholder="np. BK-8F3A21"
                        className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono text-sm text-white uppercase focus:border-sky-500 focus:outline-none"
                    />
                    <button
                        type="submit"
                        disabled={searching}
                        className="rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {searching ? "Szukanie..." : "Szukaj"}
                    </button>
                </form>

                {searchError && (
                    <div className="mt-4 rounded-lg border border-rose-500/40 bg-rose-950/40 p-3.5 text-sm text-rose-200">
                        {searchError}
                    </div>
                )}
            </div>

            {actionSuccess && (
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 p-4 text-sm text-emerald-200">
                    {actionSuccess}
                </div>
            )}

            {actionError && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 p-4 text-sm text-rose-200">
                    {actionError}
                </div>
            )}

            {booking && (
                <div className="grid gap-6 lg:grid-cols-12">
                    <aside className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-6 lg:col-span-5">
                        <div className="border-b border-slate-800 pb-4">
              <span className="text-xs font-medium tracking-wider text-slate-400 uppercase">
                Szczegóły rezerwacji
              </span>
                            <h3 className="mt-1 font-mono text-xl font-bold text-sky-400">
                                {booking.bookingNumber}
                            </h3>
                        </div>

                        <dl className="space-y-3 text-sm">
                            <div className="flex justify-between gap-2">
                                <dt className="text-slate-400">Lot</dt>
                                <dd className="font-mono font-semibold text-white">
                                    {booking.flightNumber} ({booking.origin} → {booking.destination})
                                </dd>
                            </div>
                            <div className="flex justify-between gap-2">
                                <dt className="text-slate-400">Wylot</dt>
                                <dd className="text-slate-200">
                                    {formatDateTime(departureDate)}
                                </dd>
                            </div>
                            {durationMinutes !== null && (
                                <div className="flex justify-between gap-2">
                                    <dt className="text-slate-400">Czas lotu</dt>
                                    <dd className="text-slate-200">
                                        {formatDuration(durationMinutes)}
                                    </dd>
                                </div>
                            )}
                            <div className="flex justify-between gap-2">
                                <dt className="text-slate-400">Przylot</dt>
                                <dd className="font-medium text-emerald-300">
                                    {formatDateTime(arrivalDate)}
                                </dd>
                            </div>
                            <div className="flex justify-between gap-2">
                                <dt className="text-slate-400">Miejsce</dt>
                                <dd className="font-mono font-semibold text-emerald-400">
                                    {booking.seatNumber}
                                </dd>
                            </div>
                            <div className="flex justify-between gap-2">
                                <dt className="text-slate-400">Pasażer</dt>
                                <dd className="text-slate-200">
                                    {booking.firstName} {booking.lastName}
                                </dd>
                            </div>
                            <div className="flex justify-between gap-2">
                                <dt className="text-slate-400">E-mail</dt>
                                <dd className="text-slate-200">{booking.email}</dd>
                            </div>
                        </dl>

                        <div className="space-y-2 border-t border-slate-800 pt-4">
                            {isFlightDeparted && (
                                <p className="text-xs text-amber-400">
                                    Samolot już odleciał — anulowanie rezerwacji jest zablokowane.
                                </p>
                            )}
                            <button
                                type="button"
                                onClick={() => void handleCancel()}
                                disabled={deleting || saving || isFlightDeparted}
                                className="w-full rounded-lg border border-rose-500/40 bg-rose-950/60 px-4 py-2.5 text-sm font-semibold text-rose-200 transition hover:bg-rose-900/70 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {deleting ? "Anulowanie..." : "Anuluj rezerwację"}
                            </button>
                        </div>
                    </aside>

                    <form
                        onSubmit={handleUpdate}
                        noValidate
                        className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-6 lg:col-span-7"
                    >
                        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                            <h3 className="text-lg font-semibold text-white">
                                Edycja danych pasażera
                            </h3>
                            <span className="rounded bg-slate-800 px-2.5 py-1 font-mono text-xs text-emerald-400">
                Miejsce: {booking.seatNumber}
              </span>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-sm font-medium text-slate-200">
                                    Imię
                                </label>
                                <input
                                    type="text"
                                    value={firstName}
                                    onChange={(e) => setFirstName(e.target.value)}
                                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                                />
                                {fieldErrors.firstName && (
                                    <p className="mt-1 text-xs text-rose-400">{fieldErrors.firstName}</p>
                                )}
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium text-slate-200">
                                    Nazwisko
                                </label>
                                <input
                                    type="text"
                                    value={lastName}
                                    onChange={(e) => setLastName(e.target.value)}
                                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                                />
                                {fieldErrors.lastName && (
                                    <p className="mt-1 text-xs text-rose-400">{fieldErrors.lastName}</p>
                                )}
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-sm font-medium text-slate-200">
                                    E-mail
                                </label>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                                />
                                {fieldErrors.email && (
                                    <p className="mt-1 text-xs text-rose-400">{fieldErrors.email}</p>
                                )}
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium text-slate-200">
                                    Telefon
                                </label>
                                <input
                                    type="tel"
                                    value={phoneNumber}
                                    onChange={(e) => {
                                        setPhoneNumber(e.target.value);
                                        if (fieldErrors.phoneNumber) {
                                            setFieldErrors((prev) => {
                                                const { phoneNumber: _removed, ...rest } = prev;
                                                return rest;
                                            });
                                        }
                                    }}
                                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                                />
                                {fieldErrors.phoneNumber && (
                                    <p className="mt-1 text-xs text-rose-400">{fieldErrors.phoneNumber}</p>
                                )}
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={saving || deleting}
                            className="w-full rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {saving ? "Zapisywanie zmian..." : "Zapisz zmiany"}
                        </button>
                    </form>
                </div>
            )}
        </section>
    );
}