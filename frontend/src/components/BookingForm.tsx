import { useEffect, useState, type FormEvent } from "react";
import { apiRequest } from "../api/client";
import {
    ApiClientError,
    type AircraftType,
    type BookingCreateRequest,
    type BookingResponse,
    type FlightResponse,
} from "../types/api";

interface BookingFormProps {
    flight: FlightResponse | null;
    onBookingCreated: (booking: BookingResponse) => void;
}

interface CabinLayout {
    leftLetters: string[];
    rightLetters: string[];
    defaultRows: number;
}

function getCabinLayout(aircraftType: AircraftType): CabinLayout {
    switch (aircraftType) {
        case "EMBRAER_E195":
            return {
                leftLetters: ["A", "B"],
                rightLetters: ["C", "D"],
                defaultRows: 28,
            };
        case "AIRBUS_A320":
            return {
                leftLetters: ["A", "B", "C"],
                rightLetters: ["D", "E", "F"],
                defaultRows: 30,
            };
        case "BOEING_737_800":
        default:
            return {
                leftLetters: ["A", "B", "C"],
                rightLetters: ["D", "E", "F"],
                defaultRows: 30,
            };
    }
}

function getSeatRows(
    availableSeats: string[],
    occupiedSeats: string[],
    layout: CabinLayout
): number[] {
    let maxRow = 0;
    const allLetters = new Set([...layout.leftLetters, ...layout.rightLetters]);

    for (const rawSeat of [...availableSeats, ...occupiedSeats]) {
        const match = rawSeat.trim().toUpperCase().match(/^(\d+)([A-Z]+)$/);
        if (!match) continue;
        const rowNum = Number(match[1]);
        const letter = match[2];
        if (allLetters.has(letter) && rowNum > maxRow) {
            maxRow = rowNum;
        }
    }

    const totalRows = Math.max(maxRow, layout.defaultRows);
    return Array.from({ length: totalRows }, (_, idx) => idx + 1);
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

function parseLocalDate(isoValue?: string | null): Date | null {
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

export function BookingForm({ flight, onBookingCreated }: BookingFormProps) {
    const [seatNumber, setSeatNumber] = useState("");
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [email, setEmail] = useState("");
    const [phoneNumber, setPhoneNumber] = useState("");

    const [submitting, setSubmitting] = useState(false);
    const [generalError, setGeneralError] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [createdBooking, setCreatedBooking] = useState<BookingResponse | null>(null);

    useEffect(() => {
        setSeatNumber(flight?.availableSeats[0] ?? "");
        setGeneralError(null);
        setFieldErrors({});
    }, [flight?.flightNumber, flight?.availableSeats]);

    if (!flight) {
        return (
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 text-sm text-slate-400">
                Wybierz lot z listy po lewej stronie, aby zarezerwować miejsce.
            </div>
        );
    }

    const availableSet = new Set(flight.availableSeats.map((s) => s.toUpperCase()));
    const layout = getCabinLayout(flight.aircraftType);
    const rows = getSeatRows(flight.availableSeats, flight.occupiedSeats ?? [], layout);

    const departureDate = parseLocalDate(flight.departureTime);
    const arrivalDate =
        parseLocalDate(flight.arrivalTime) ??
        (departureDate ? addMinutes(departureDate, flight.durationMinutes) : null);

    const returnDepartureDate = parseLocalDate(flight.returnDepartureTime);
    const returnArrivalDate =
        parseLocalDate(flight.returnArrivalTime) ??
        (returnDepartureDate ? addMinutes(returnDepartureDate, flight.durationMinutes) : null);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!flight) return;

        setGeneralError(null);
        setFieldErrors({});
        setCreatedBooking(null);

        const normalizedPhone = normalizePhone(phoneNumber);
        const phoneError = validatePhone(normalizedPhone);
        if (phoneError) {
            setFieldErrors({ phoneNumber: phoneError });
            return;
        }

        setSubmitting(true);

        const payload: BookingCreateRequest = {
            flightNumber: flight.flightNumber,
            seatNumber: seatNumber.trim().toUpperCase(),
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            email: email.trim(),
            phoneNumber: normalizedPhone,
        };

        try {
            const created = await apiRequest<BookingResponse>("/bookings", {
                method: "POST",
                body: JSON.stringify(payload),
            });

            setCreatedBooking(created);
            setFirstName("");
            setLastName("");
            setEmail("");
            setPhoneNumber("");
            onBookingCreated(created);
        } catch (err: unknown) {
            if (err instanceof ApiClientError) {
                setGeneralError(`${err.status}: ${err.message}`);
                if (err.fieldErrors) {
                    setFieldErrors(err.fieldErrors);
                }
            } else {
                setGeneralError("Nie udało się wysłać rezerwacji.");
            }
        } finally {
            setSubmitting(false);
        }
    }

    function renderSeatButton(row: number, letter: string) {
        const code = `${row}${letter}`;
        const isAvailable = availableSet.has(code);
        const isSelected = seatNumber.toUpperCase() === code;

        if (!isAvailable) {
            return (
                <button
                    key={code}
                    type="button"
                    disabled
                    title={`Miejsce ${code} zajęte`}
                    className="h-7 w-9 cursor-not-allowed rounded border border-rose-500/40 bg-rose-950/80 font-mono text-xs font-medium text-rose-300"
                >
                    {code}
                </button>
            );
        }

        return (
            <button
                key={code}
                type="button"
                onClick={() => setSeatNumber(code)}
                className={`h-7 w-9 rounded font-mono text-xs font-medium transition ${
                    isSelected
                        ? "bg-sky-500 text-slate-950"
                        : "bg-slate-800 text-slate-200 hover:bg-slate-700"
                }`}
            >
                {code}
            </button>
        );
    }

    return (
        <div className="space-y-5 rounded-xl border border-slate-800 bg-slate-900 p-6">
            <div className="space-y-3 border-b border-slate-800 pb-4">
                <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-semibold text-white">
                        Rezerwacja lotu{" "}
                        <span className="font-mono text-sky-400">{flight.flightNumber}</span>
                    </h3>
                    <span className="rounded bg-slate-800 px-2.5 py-1 font-mono text-xs text-slate-200">
                        {flight.origin} → {flight.destination}
                    </span>
                </div>

                <div className="grid gap-2 rounded-lg border border-slate-800/90 bg-slate-950/70 p-3 text-xs sm:grid-cols-3">
                    <div>
                        <span className="block text-slate-400">Wylot ({flight.origin})</span>
                        <span className="font-medium text-slate-100">
                            {formatDateTime(departureDate)}
                        </span>
                    </div>
                    <div>
                        <span className="block text-slate-400">Przylot ({flight.destination})</span>
                        <span className="font-medium text-emerald-300">
                            {formatDateTime(arrivalDate)}
                        </span>
                    </div>
                    <div>
                        <span className="block text-slate-400">Czas lotu</span>
                        <span className="font-medium text-slate-100">
                            {formatDuration(flight.durationMinutes)}
                        </span>
                    </div>
                </div>

                {flight.tripType === "ROUND_TRIP" && returnDepartureDate && (
                    <div className="grid gap-2 rounded-lg border border-slate-800/70 bg-slate-950/40 p-3 text-xs sm:grid-cols-2">
                        <div>
                            <span className="block text-slate-400">
                                Powrót — wylot ({flight.destination})
                            </span>
                            <span className="font-medium text-slate-200">
                                {formatDateTime(returnDepartureDate)}
                            </span>
                        </div>
                        <div>
                            <span className="block text-slate-400">
                                Powrót — przylot ({flight.origin})
                            </span>
                            <span className="font-medium text-emerald-300">
                                {formatDateTime(returnArrivalDate)}
                            </span>
                        </div>
                    </div>
                )}

                <p className="text-xs text-slate-400">
                    Samolot: {flight.aircraftType} · Wolnych miejsc: {flight.availableSeats.length}
                </p>
            </div>

            {createdBooking && (
                <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/40 p-4 text-sm text-emerald-200">
                    Utworzono rezerwację{" "}
                    <strong className="font-mono text-emerald-300">
                        {createdBooking.bookingNumber}
                    </strong>{" "}
                    na miejsce <strong className="font-mono">{createdBooking.seatNumber}</strong> dla{" "}
                    {createdBooking.firstName} {createdBooking.lastName}.
                </div>
            )}

            {generalError && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-4 text-sm text-rose-200">
                    {generalError}
                </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div>
                    <div className="mb-2 flex items-center justify-between">
                        <label className="block text-sm font-medium text-slate-200">
                            Wybierz miejsce
                        </label>
                        <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <span className="flex items-center gap-1">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-slate-800" />
                Wolne
              </span>
                            <span className="flex items-center gap-1">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-sky-500" />
                Wybrane
              </span>
                            <span className="flex items-center gap-1">
                <span className="inline-block h-2.5 w-2.5 rounded-sm border border-rose-500/40 bg-rose-950/80" />
                Zajęte
              </span>
                        </div>
                    </div>

                    <div className="mb-2 max-h-60 space-y-1.5 overflow-y-auto rounded-lg border border-slate-800 bg-slate-950 p-3">
                        {rows.map((row) => (
                            <div key={row} className="flex items-center justify-center gap-2">
                <span className="w-6 text-right font-mono text-[11px] text-slate-500">
                  {row}
                </span>

                                <div className="flex gap-1">
                                    {layout.leftLetters.map((letter) => renderSeatButton(row, letter))}
                                </div>

                                <span className="w-4" aria-hidden="true" />

                                <div className="flex gap-1">
                                    {layout.rightLetters.map((letter) => renderSeatButton(row, letter))}
                                </div>
                            </div>
                        ))}
                    </div>

                    <input
                        type="text"
                        value={seatNumber}
                        onChange={(e) => setSeatNumber(e.target.value)}
                        placeholder="np. 12A"
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white focus:border-sky-500 focus:outline-none"
                    />
                    {fieldErrors.seatNumber && (
                        <p className="mt-1 text-xs text-rose-400">{fieldErrors.seatNumber}</p>
                    )}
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
                            placeholder="Jan"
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
                            placeholder="Kowalski"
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
                            placeholder="jan.kowalski@example.com"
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
                            placeholder="+48500111222"
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                        />
                        {fieldErrors.phoneNumber && (
                            <p className="mt-1 text-xs text-rose-400">{fieldErrors.phoneNumber}</p>
                        )}
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={submitting || flight.departed || flight.availableSeats.length === 0}
                    className="w-full rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {submitting ? "Rezerwowanie..." : "Potwierdź rezerwację"}
                </button>
            </form>
        </div>
    );
}