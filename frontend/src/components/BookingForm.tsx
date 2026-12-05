import { useEffect, useState, type FormEvent } from "react";
import { UserPlus, Trash2 } from "lucide-react";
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
    initialPassengerCount?: number;
    onBookingCreated: (booking: BookingResponse) => void;
}

interface PassengerDraft {
    id: string;
    seatNumber: string;
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber: string;
}

interface CabinLayout {
    leftLetters: string[];
    rightLetters: string[];
    defaultRows: number;
}

function createEmptyPassenger(defaultSeat = ""): PassengerDraft {
    return {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        seatNumber: defaultSeat,
        firstName: "",
        lastName: "",
        email: "",
        phoneNumber: "",
    };
}

function buildInitialPassengers(
    flight: FlightResponse | null,
    count = 1
): PassengerDraft[] {
    if (!flight) return [createEmptyPassenger("")];
    const targetCount = Math.max(1, Math.min(count, Math.max(1, flight.availableSeats.length)));
    return Array.from({ length: targetCount }, (_, idx) =>
        createEmptyPassenger(flight.availableSeats[idx] ?? "")
    );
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

export function BookingForm({
                                flight,
                                initialPassengerCount = 1,
                                onBookingCreated,
                            }: BookingFormProps) {
    const [passengers, setPassengers] = useState<PassengerDraft[]>(() =>
        buildInitialPassengers(flight, initialPassengerCount)
    );
    const [activePassengerIndex, setActivePassengerIndex] = useState(0);

    const [submitting, setSubmitting] = useState(false);
    const [generalError, setGeneralError] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [createdBookings, setCreatedBookings] = useState<BookingResponse[]>([]);

    useEffect(() => {
        setPassengers(buildInitialPassengers(flight, initialPassengerCount));
        setActivePassengerIndex(0);
        setGeneralError(null);
        setFieldErrors({});
        setCreatedBookings([]);
    }, [flight?.flightNumber, initialPassengerCount]);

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

    const safeActiveIndex = Math.min(activePassengerIndex, passengers.length - 1);
    const activePassenger = passengers[safeActiveIndex];

    const selectedByOtherPassengers = new Set(
        passengers
            .filter((_, idx) => idx !== safeActiveIndex)
            .map((p) => p.seatNumber.trim().toUpperCase())
            .filter(Boolean)
    );

    const allSelectedSeats = new Set(
        passengers.map((p) => p.seatNumber.trim().toUpperCase()).filter(Boolean)
    );

    const departureDate = parseLocalDate(flight.departureTime);
    const arrivalDate =
        parseLocalDate(flight.arrivalTime) ??
        (departureDate ? addMinutes(departureDate, flight.durationMinutes) : null);

    const returnDepartureDate = parseLocalDate(flight.returnDepartureTime);
    const returnArrivalDate =
        parseLocalDate(flight.returnArrivalTime) ??
        (returnDepartureDate ? addMinutes(returnDepartureDate, flight.durationMinutes) : null);

    function updatePassengerField(
        index: number,
        field: keyof Omit<PassengerDraft, "id">,
        value: string
    ) {
        setPassengers((prev) =>
            prev.map((p, idx) => (idx === index ? { ...p, [field]: value } : p))
        );
        const errKey = `${index}.${field}`;
        if (fieldErrors[errKey]) {
            setFieldErrors((prev) => {
                const { [errKey]: _removed, ...rest } = prev;
                return rest;
            });
        }
    }

    function handleAddPassenger() {
        if (!flight) return;
        const usedSeats = new Set(
            passengers.map((p) => p.seatNumber.trim().toUpperCase()).filter(Boolean)
        );
        const nextFreeSeat =
            flight.availableSeats.find((s) => !usedSeats.has(s.toUpperCase())) ?? "";

        setPassengers((prev) => {
            const next = [...prev, createEmptyPassenger(nextFreeSeat)];
            setActivePassengerIndex(next.length - 1);
            return next;
        });
    }

    function handleRemovePassenger(index: number) {
        if (passengers.length <= 1) return;
        setPassengers((prev) => prev.filter((_, idx) => idx !== index));
        setActivePassengerIndex((prev) => Math.max(0, prev >= index ? prev - 1 : prev));
    }

    function handleSelectSeat(code: string) {
        if (selectedByOtherPassengers.has(code)) {
            setGeneralError(
                `Miejsce ${code} jest już wybrane dla innego pasażera w tej rezerwacji.`
            );
            return;
        }
        setGeneralError(null);

        setPassengers((prev) => {
            const updated = prev.map((p, idx) =>
                idx === safeActiveIndex ? { ...p, seatNumber: code } : p
            );
            const nextUnassigned = updated.findIndex(
                (p, idx) => idx > safeActiveIndex && !p.seatNumber.trim()
            );
            if (nextUnassigned !== -1) {
                setActivePassengerIndex(nextUnassigned);
            }
            return updated;
        });
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!flight) return;

        setGeneralError(null);
        setFieldErrors({});
        setCreatedBookings([]);

        // Sprawdzenie duplikatów miejsc w ramach jednego formularza przed wysyłką
        const seatOwner = new Map<string, number>();
        const duplicateErrors: Record<string, string> = {};
        passengers.forEach((p, idx) => {
            const normalizedSeat = p.seatNumber.trim().toUpperCase();
            if (!normalizedSeat) {
                duplicateErrors[`${idx}.seatNumber`] = "Wybierz numer miejsca.";
                return;
            }
            const previousOwner = seatOwner.get(normalizedSeat);
            if (previousOwner !== undefined) {
                duplicateErrors[`${idx}.seatNumber`] = `Miejsce ${normalizedSeat} wybrano już dla pasażera #${previousOwner + 1}.`;
            } else {
                seatOwner.set(normalizedSeat, idx);
            }
        });

        if (Object.keys(duplicateErrors).length > 0) {
            setFieldErrors(duplicateErrors);
            setGeneralError("Popraw zaznaczone miejsca przed wysłaniem rezerwacji.");
            return;
        }

        setSubmitting(true);
        const succeeded: BookingResponse[] = [];

        for (let i = 0; i < passengers.length; i++) {
            const p = passengers[i];
            const normalizedPhone = normalizePhone(p.phoneNumber);
            const phoneError = validatePhone(normalizedPhone);
            if (phoneError) {
                setFieldErrors({ [`${i}.phoneNumber`]: phoneError });
                if (succeeded.length > 0) {
                    setCreatedBookings(succeeded);
                    onBookingCreated(succeeded[succeeded.length - 1]);
                }
                setSubmitting(false);
                return;
            }

            const payload: BookingCreateRequest = {
                flightNumber: flight.flightNumber,
                seatNumber: p.seatNumber.trim().toUpperCase(),
                firstName: p.firstName.trim(),
                lastName: p.lastName.trim(),
                email: p.email.trim(),
                phoneNumber: normalizedPhone,
            };

            try {
                const created = await apiRequest<BookingResponse>("/bookings", {
                    method: "POST",
                    body: JSON.stringify(payload),
                });
                succeeded.push(created);
                onBookingCreated(created);
            } catch (err: unknown) {
                setCreatedBookings(succeeded);
                if (err instanceof ApiClientError) {
                    setGeneralError(
                        `Błąd dla pasażera #${i + 1} (${p.firstName || "bez imienia"}): ${err.status} — ${err.message}`
                    );
                    if (err.fieldErrors) {
                        const mapped: Record<string, string> = {};
                        for (const [key, msg] of Object.entries(err.fieldErrors)) {
                            mapped[`${i}.${key}`] = msg;
                        }
                        setFieldErrors(mapped);
                    }
                } else {
                    setGeneralError(`Nie udało się utworzyć rezerwacji dla pasażera #${i + 1}.`);
                }
                setSubmitting(false);
                return;
            }
        }

        setCreatedBookings(succeeded);
        setPassengers([createEmptyPassenger("")]);
        setActivePassengerIndex(0);
        setSubmitting(false);
    }

    function renderSeatButton(row: number, letter: string) {
        const code = `${row}${letter}`;
        const isAvailable = availableSet.has(code);
        const isActiveSelected = activePassenger?.seatNumber.trim().toUpperCase() === code;
        const isOtherSelected = selectedByOtherPassengers.has(code);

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

        if (isOtherSelected) {
            return (
                <button
                    key={code}
                    type="button"
                    disabled
                    title={`Miejsce ${code} wybrane dla innego pasażera`}
                    className="h-7 w-9 cursor-not-allowed rounded border border-amber-500/50 bg-amber-950/70 font-mono text-xs font-medium text-amber-200"
                >
                    {code}
                </button>
            );
        }

        return (
            <button
                key={code}
                type="button"
                onClick={() => handleSelectSeat(code)}
                className={`h-7 w-9 rounded font-mono text-xs font-medium transition ${
                    isActiveSelected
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
                    Samolot: {flight.aircraftType} · Wolnych miejsc: {flight.availableSeats.length} ·
                    Pasażerów: {passengers.length}
                </p>
            </div>

            {createdBookings.length > 0 && (
                <div className="space-y-1.5 rounded-lg border border-emerald-500/40 bg-emerald-950/40 p-4 text-sm text-emerald-200">
                    <p className="font-semibold text-emerald-300">
                        Utworzono rezerwacji: {createdBookings.length}
                    </p>
                    <ul className="space-y-1 text-xs">
                        {createdBookings.map((b) => (
                            <li key={b.bookingNumber}>
                                <strong className="font-mono">{b.bookingNumber}</strong> — miejsce{" "}
                                <strong className="font-mono">{b.seatNumber}</strong> ({b.firstName}{" "}
                                {b.lastName})
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {generalError && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-4 text-sm text-rose-200">
                    {generalError}
                </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div>
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <label className="block text-sm font-medium text-slate-200">
                            Wybierz miejsce dla:{" "}
                            <span className="font-semibold text-sky-400">
                                Pasażer #{safeActiveIndex + 1}
                                {activePassenger?.firstName ? ` (${activePassenger.firstName})` : ""}
                            </span>
                        </label>
                        <div className="flex items-center gap-3 text-[11px] text-slate-400">
                            <span className="flex items-center gap-1">
                                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-slate-800" />
                                Wolne
                            </span>
                            <span className="flex items-center gap-1">
                                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-sky-500" />
                                Aktywne
                            </span>
                            <span className="flex items-center gap-1">
                                <span className="inline-block h-2.5 w-2.5 rounded-sm border border-amber-500/50 bg-amber-950/70" />
                                Inny pasażer
                            </span>
                            <span className="flex items-center gap-1">
                                <span className="inline-block h-2.5 w-2.5 rounded-sm border border-rose-500/40 bg-rose-950/80" />
                                Zajęte
                            </span>
                        </div>
                    </div>

                    <div className="max-h-60 space-y-1.5 overflow-y-auto rounded-lg border border-slate-800 bg-slate-950 p-3">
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
                </div>

                <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-slate-200">
                            Dane pasażerów i miejsc ({passengers.length})
                        </span>
                        <button
                            type="button"
                            onClick={handleAddPassenger}
                            disabled={
                                passengers.length >= flight.availableSeats.length ||
                                allSelectedSeats.size >= flight.availableSeats.length
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Dodaj pasażera</span>
                        </button>
                    </div>

                    {passengers.map((passenger, index) => {
                        const isActive = index === safeActiveIndex;
                        return (
                            <div
                                key={passenger.id}
                                onClick={() => setActivePassengerIndex(index)}
                                className={`space-y-3 rounded-xl border p-4 transition ${
                                    isActive
                                        ? "border-sky-500/70 bg-slate-950/90"
                                        : "border-slate-800 bg-slate-950/50"
                                }`}
                            >
                                <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
                                    <div className="flex items-center gap-2">
                                        <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-xs font-semibold text-sky-400">
                                            Pasażer #{index + 1}
                                        </span>
                                        {isActive && (
                                            <span className="text-[11px] text-sky-300">
                                                Wybiera miejsce na mapie
                                            </span>
                                        )}
                                    </div>

                                    {passengers.length > 1 && (
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleRemovePassenger(index);
                                            }}
                                            className="inline-flex items-center gap-1 rounded border border-rose-500/30 bg-rose-950/50 px-2 py-1 text-xs text-rose-200 hover:bg-rose-900/60"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                            <span>Usuń</span>
                                        </button>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium text-slate-300">
                                        Miejsce
                                    </label>
                                    <input
                                        type="text"
                                        value={passenger.seatNumber}
                                        onChange={(e) =>
                                            updatePassengerField(
                                                index,
                                                "seatNumber",
                                                e.target.value.toUpperCase()
                                            )
                                        }
                                        placeholder="np. 12A"
                                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-sm text-white focus:border-sky-500 focus:outline-none"
                                    />
                                    {fieldErrors[`${index}.seatNumber`] && (
                                        <p className="mt-1 text-xs text-rose-400">
                                            {fieldErrors[`${index}.seatNumber`]}
                                        </p>
                                    )}
                                </div>

                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div>
                                        <label className="mb-1 block text-xs font-medium text-slate-300">
                                            Imię
                                        </label>
                                        <input
                                            type="text"
                                            value={passenger.firstName}
                                            onChange={(e) =>
                                                updatePassengerField(index, "firstName", e.target.value)
                                            }
                                            placeholder="Jan"
                                            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                                        />
                                        {fieldErrors[`${index}.firstName`] && (
                                            <p className="mt-1 text-xs text-rose-400">
                                                {fieldErrors[`${index}.firstName`]}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="mb-1 block text-xs font-medium text-slate-300">
                                            Nazwisko
                                        </label>
                                        <input
                                            type="text"
                                            value={passenger.lastName}
                                            onChange={(e) =>
                                                updatePassengerField(index, "lastName", e.target.value)
                                            }
                                            placeholder="Kowalski"
                                            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                                        />
                                        {fieldErrors[`${index}.lastName`] && (
                                            <p className="mt-1 text-xs text-rose-400">
                                                {fieldErrors[`${index}.lastName`]}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div>
                                        <label className="mb-1 block text-xs font-medium text-slate-300">
                                            E-mail
                                        </label>
                                        <input
                                            type="email"
                                            value={passenger.email}
                                            onChange={(e) =>
                                                updatePassengerField(index, "email", e.target.value)
                                            }
                                            placeholder="jan.kowalski@example.com"
                                            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                                        />
                                        {fieldErrors[`${index}.email`] && (
                                            <p className="mt-1 text-xs text-rose-400">
                                                {fieldErrors[`${index}.email`]}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="mb-1 block text-xs font-medium text-slate-300">
                                            Telefon
                                        </label>
                                        <input
                                            type="tel"
                                            value={passenger.phoneNumber}
                                            onChange={(e) =>
                                                updatePassengerField(index, "phoneNumber", e.target.value)
                                            }
                                            placeholder="+48500111222"
                                            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                                        />
                                        {fieldErrors[`${index}.phoneNumber`] && (
                                            <p className="mt-1 text-xs text-rose-400">
                                                {fieldErrors[`${index}.phoneNumber`]}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                <button
                    type="submit"
                    disabled={
                        submitting ||
                        flight.departed ||
                        flight.availableSeats.length < passengers.length
                    }
                    className="w-full rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {submitting
                        ? "Rezerwowanie..."
                        : passengers.length > 1
                            ? `Potwierdź rezerwację (${passengers.length} pasażerów)`
                            : "Potwierdź rezerwację"}
                </button>
            </form>
        </div>
    );
}