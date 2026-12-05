import { useEffect, useMemo, useState, type FormEvent } from "react";
import { apiRequest } from "../api/client";
import {
    ApiClientError,
    type AircraftType,
    type FlightCreateRequest,
    type FlightResponse,
    type FlightUpdateRequest,
    type TripType,
} from "../types/api";

interface FlightsManagerProps {
    flights: FlightResponse[];
    selectedFlightNumber: string | null;
    onSelectFlight: (flightNumber: string | null) => void;
    onFlightsChanged: () => Promise<void> | void;
}

const AIRCRAFT_OPTIONS: AircraftType[] = [
    "BOEING_737_800",
    "AIRBUS_A320",
    "EMBRAER_E195",
];

const TRIP_OPTIONS: TripType[] = ["ONE_WAY", "ROUND_TRIP"];

function toDatetimeLocalValue(isoString: string | null | undefined): string {
    if (!isoString) return "";
    const parsed = new Date(isoString);
    if (Number.isNaN(parsed.getTime())) {
        return isoString.slice(0, 16);
    }
    const offsetMs = parsed.getTimezoneOffset() * 60_000;
    return new Date(parsed.getTime() - offsetMs).toISOString().slice(0, 16);
}

function normalizeLocalDateTime(value: string): string | null {
    const trimmed = value.trim();
    if (!trimmed) return null;
    return trimmed.length === 16 ? `${trimmed}:00` : trimmed;
}

function parseDate(isoString: string | null | undefined): Date | null {
    if (!isoString) return null;
    const parsed = new Date(isoString);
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

function resolveArrivalDate(
    departureIso: string | null | undefined,
    arrivalIso: string | null | undefined,
    durationMinutes: number
): Date | null {
    const explicitArrival = parseDate(arrivalIso);
    if (explicitArrival) return explicitArrival;
    const departure = parseDate(departureIso);
    return departure ? addMinutes(departure, durationMinutes) : null;
}

export function FlightsManager({
                                   flights,
                                   selectedFlightNumber,
                                   onSelectFlight,
                                   onFlightsChanged,
                               }: FlightsManagerProps) {
    const [mode, setMode] = useState<"create" | "edit">("create");
    const [editingFlightNumber, setEditingFlightNumber] = useState<string | null>(null);
    const [flightDetail, setFlightDetail] = useState<FlightResponse | null>(null);

    const [originFilter, setOriginFilter] = useState("");
    const [destinationFilter, setDestinationFilter] = useState("");

    const [flightNumber, setFlightNumber] = useState("");
    const [origin, setOrigin] = useState("WAW");
    const [destination, setDestination] = useState("LHR");
    const [departureTime, setDepartureTime] = useState("2027-06-15T09:00");
    const [durationMinutes, setDurationMinutes] = useState("165");
    const [tripType, setTripType] = useState<TripType>("ONE_WAY");
    const [returnDepartureTime, setReturnDepartureTime] = useState("");
    const [aircraftType, setAircraftType] = useState<AircraftType>("BOEING_737_800");

    const [submitting, setSubmitting] = useState(false);
    const [deletingFlight, setDeletingFlight] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

    const filteredFlights = useMemo(() => {
        const normalizedOrigin = originFilter.trim().toUpperCase();
        const normalizedDestination = destinationFilter.trim().toUpperCase();

        return flights.filter((f) => {
            const matchesOrigin =
                !normalizedOrigin || f.origin.toUpperCase().includes(normalizedOrigin);
            const matchesDestination =
                !normalizedDestination || f.destination.toUpperCase().includes(normalizedDestination);
            return matchesOrigin && matchesDestination;
        });
    }, [flights, originFilter, destinationFilter]);

    function clearMessages() {
        setSuccessMessage(null);
        setErrorMessage(null);
        setFieldErrors({});
    }

    function startCreateMode() {
        setMode("create");
        setEditingFlightNumber(null);
        setFlightNumber("");
        setOrigin("WAW");
        setDestination("LHR");
        setDepartureTime("2027-06-15T09:00");
        setDurationMinutes("165");
        setTripType("ONE_WAY");
        setReturnDepartureTime("");
        setAircraftType("BOEING_737_800");
        clearMessages();
    }

    function startEditMode(flight: FlightResponse) {
        setMode("edit");
        setEditingFlightNumber(flight.flightNumber);
        onSelectFlight(flight.flightNumber);
        setFlightNumber(flight.flightNumber);
        setOrigin(flight.origin);
        setDestination(flight.destination);
        setDepartureTime(toDatetimeLocalValue(flight.departureTime));
        setDurationMinutes(String(flight.durationMinutes));
        setTripType(flight.tripType);
        setReturnDepartureTime(toDatetimeLocalValue(flight.returnDepartureTime));
        setAircraftType(flight.aircraftType);
        clearMessages();
    }

    useEffect(() => {
        const targetNumber = editingFlightNumber ?? selectedFlightNumber;
        if (!targetNumber) {
            setFlightDetail(null);
            return;
        }

        let cancelled = false;
        apiRequest<FlightResponse>(`/flights/${encodeURIComponent(targetNumber)}`)
            .then((detail) => {
                if (!cancelled) {
                    setFlightDetail(detail);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setFlightDetail(null);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [editingFlightNumber, selectedFlightNumber, flights]);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        clearMessages();
        setSubmitting(true);

        const normalizedDeparture = normalizeLocalDateTime(departureTime) ?? "";
        const normalizedReturn =
            tripType === "ROUND_TRIP" ? normalizeLocalDateTime(returnDepartureTime) : null;
        const parsedDuration = Number(durationMinutes);

        try {
            if (mode === "edit" && editingFlightNumber) {
                const payload: FlightUpdateRequest = {
                    origin: origin.trim().toUpperCase(),
                    destination: destination.trim().toUpperCase(),
                    departureTime: normalizedDeparture,
                    durationMinutes: Number.isFinite(parsedDuration) ? parsedDuration : 0,
                    tripType,
                    returnDepartureTime: normalizedReturn,
                    aircraftType,
                };

                const updated = await apiRequest<FlightResponse>(
                    `/flights/${encodeURIComponent(editingFlightNumber)}`,
                    {
                        method: "PUT",
                        body: JSON.stringify(payload),
                    }
                );

                await onFlightsChanged();
                setFlightDetail(updated);
                setSuccessMessage(`Zaktualizowano lot ${updated.flightNumber}.`);
            } else {
                const payload: FlightCreateRequest = {
                    flightNumber: flightNumber.trim().toUpperCase(),
                    origin: origin.trim().toUpperCase(),
                    destination: destination.trim().toUpperCase(),
                    departureTime: normalizedDeparture,
                    durationMinutes: Number.isFinite(parsedDuration) ? parsedDuration : 0,
                    tripType,
                    returnDepartureTime: normalizedReturn,
                    aircraftType,
                };

                const created = await apiRequest<FlightResponse>("/flights", {
                    method: "POST",
                    body: JSON.stringify(payload),
                });

                await onFlightsChanged();
                onSelectFlight(created.flightNumber);
                setFlightDetail(created);
                setSuccessMessage(`Dodano lot ${created.flightNumber}.`);
            }
        } catch (err: unknown) {
            if (err instanceof ApiClientError) {
                setErrorMessage(`${err.status}: ${err.message}`);
                if (err.fieldErrors) {
                    setFieldErrors(err.fieldErrors);
                }
            } else {
                setErrorMessage("Nie udało się zapisać danych lotu.");
            }
        } finally {
            setSubmitting(false);
        }
    }

    async function handleDelete(targetFlightNumber: string) {
        clearMessages();
        setDeletingFlight(targetFlightNumber);

        try {
            await apiRequest<void>(`/flights/${encodeURIComponent(targetFlightNumber)}`, {
                method: "DELETE",
            });

            if (editingFlightNumber === targetFlightNumber) {
                startCreateMode();
            }
            if (selectedFlightNumber === targetFlightNumber) {
                onSelectFlight(null);
            }

            await onFlightsChanged();
            setSuccessMessage(`Usunięto lot ${targetFlightNumber}.`);
        } catch (err: unknown) {
            if (err instanceof ApiClientError) {
                setErrorMessage(`${err.status}: ${err.message}`);
            } else {
                setErrorMessage(`Nie udało się usunąć lotu ${targetFlightNumber}.`);
            }
        } finally {
            setDeletingFlight(null);
        }
    }

    const detailDeparture = flightDetail ? parseDate(flightDetail.departureTime) : null;
    const detailArrival = flightDetail
        ? resolveArrivalDate(
            flightDetail.departureTime,
            flightDetail.arrivalTime,
            flightDetail.durationMinutes
        )
        : null;
    const detailReturnDeparture = flightDetail
        ? parseDate(flightDetail.returnDepartureTime)
        : null;
    const detailReturnArrival = flightDetail
        ? resolveArrivalDate(
            flightDetail.returnDepartureTime,
            flightDetail.returnArrivalTime,
            flightDetail.durationMinutes
        )
        : null;

    return (
        <div className="space-y-6 rounded-xl border border-slate-800 bg-slate-900 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
                <div>
                    <h3 className="text-lg font-semibold text-white">Zarządzanie lotami</h3>
                    <p className="text-xs text-slate-400">
                        Tworzenie, modyfikacja i usuwanie lotów po numerze{" "}
                        <code className="font-mono text-slate-300">flightNumber</code>.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={startCreateMode}
                    className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                >
                    + Nowy lot
                </button>
            </div>

            {successMessage && (
                <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/40 p-3.5 text-sm text-emerald-200">
                    {successMessage}
                </div>
            )}

            {errorMessage && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-3.5 text-sm text-rose-200">
                    {errorMessage}
                </div>
            )}

            {flightDetail && (
                <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950 p-4 text-xs text-slate-300">
                    <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-200">
                            Szczegóły lotu:{" "}
                            <span className="font-mono text-sky-400">{flightDetail.flightNumber}</span>
                        </span>
                        <span className="text-emerald-400">
                            Wolne miejsca: {flightDetail.availableSeats.length}
                        </span>
                    </div>
                    <p className="text-slate-400">
                        Trasa: <strong className="text-slate-200">{flightDetail.origin}</strong> →{" "}
                        <strong className="text-slate-200">{flightDetail.destination}</strong> · Typ:{" "}
                        {flightDetail.tripType} · Maszyna: {flightDetail.aircraftType}
                    </p>
                    <p className="text-slate-400">
                        Wylot: <span className="text-slate-200">{formatDateTime(detailDeparture)}</span>{" "}
                        · Czas lotu:{" "}
                        <span className="text-slate-200">
                            {formatDuration(flightDetail.durationMinutes)}
                        </span>{" "}
                        · Przylot:{" "}
                        <span className="text-emerald-300">{formatDateTime(detailArrival)}</span>
                    </p>
                    {flightDetail.returnDepartureTime && (
                        <p className="text-slate-400">
                            Powrót — wylot:{" "}
                            <span className="text-slate-200">
                                {formatDateTime(detailReturnDeparture)}
                            </span>{" "}
                            · Przylot:{" "}
                            <span className="text-emerald-300">
                                {formatDateTime(detailReturnArrival)}
                            </span>
                        </p>
                    )}
                </div>
            )}

            {flights.length > 0 && (
                <div className="space-y-3">
                    <div className="grid gap-2 sm:grid-cols-3">
                        <div>
                            <label
                                htmlFor="flights-filter-origin"
                                className="mb-1 block text-[11px] font-medium text-slate-400"
                            >
                                Skąd (origin)
                            </label>
                            <input
                                id="flights-filter-origin"
                                type="text"
                                value={originFilter}
                                onChange={(e) => setOriginFilter(e.target.value)}
                                placeholder="np. WAW"
                                maxLength={3}
                                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white uppercase focus:border-sky-500 focus:outline-none"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="flights-filter-destination"
                                className="mb-1 block text-[11px] font-medium text-slate-400"
                            >
                                Dokąd (destination)
                            </label>
                            <input
                                id="flights-filter-destination"
                                type="text"
                                value={destinationFilter}
                                onChange={(e) => setDestinationFilter(e.target.value)}
                                placeholder="np. LHR"
                                maxLength={3}
                                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white uppercase focus:border-sky-500 focus:outline-none"
                            />
                        </div>

                        <div className="flex items-end">
                            <button
                                type="button"
                                onClick={() => {
                                    setOriginFilter("");
                                    setDestinationFilter("");
                                }}
                                disabled={!originFilter && !destinationFilter}
                                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                Wyczyść trasę
                            </button>
                        </div>
                    </div>

                    <span className="block text-xs font-medium text-slate-400">
                        Lista lotów ({filteredFlights.length} / {flights.length})
                    </span>

                    <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                        {filteredFlights.length === 0 ? (
                            <div className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-4 text-center text-xs text-slate-400">
                                Brak lotów spełniających podane kryteria trasy.
                            </div>
                        ) : (
                            filteredFlights.map((f) => {
                                const dep = parseDate(f.departureTime);
                                const arr = resolveArrivalDate(
                                    f.departureTime,
                                    f.arrivalTime,
                                    f.durationMinutes
                                );

                                return (
                                    <div
                                        key={f.flightNumber}
                                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => onSelectFlight(f.flightNumber)}
                                            className="space-y-0.5 text-left text-slate-200 hover:text-sky-400"
                                        >
                                            <div className="font-mono">
                                                <strong className="text-sky-400">{f.flightNumber}</strong> ·{" "}
                                                {f.origin} → {f.destination}
                                            </div>
                                            <div className="text-[11px] text-slate-400">
                                                Wylot: {formatDateTime(dep)} · Przylot:{" "}
                                                <span className="text-emerald-300">
                                                    {formatDateTime(arr)}
                                                </span>{" "}
                                                ({formatDuration(f.durationMinutes)})
                                            </div>
                                        </button>

                                        <div className="flex items-center gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() => startEditMode(f)}
                                                className="rounded border border-slate-700 bg-slate-800 px-2.5 py-1 font-medium text-slate-200 hover:bg-slate-700"
                                            >
                                                Edytuj
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => void handleDelete(f.flightNumber)}
                                                disabled={deletingFlight === f.flightNumber}
                                                className="rounded border border-rose-500/40 bg-rose-950/60 px-2.5 py-1 font-medium text-rose-200 hover:bg-rose-900/70 disabled:opacity-50"
                                            >
                                                {deletingFlight === f.flightNumber ? "..." : "Usuń"}
                                            </button>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4 border-t border-slate-800 pt-4">
                <h4 className="text-sm font-semibold text-white">
                    {mode === "edit" && editingFlightNumber
                        ? `Edytuj lot ${editingFlightNumber}`
                        : "Dodaj nowy lot"}
                </h4>

                <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                        <label className="mb-1 block text-xs font-medium text-slate-300">
                            Numer lotu
                        </label>
                        <input
                            type="text"
                            value={flightNumber}
                            disabled={mode === "edit"}
                            onChange={(e) => setFlightNumber(e.target.value)}
                            placeholder="LO777"
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white uppercase disabled:opacity-60 focus:border-sky-500 focus:outline-none"
                        />
                        {fieldErrors.flightNumber && (
                            <p className="mt-1 text-xs text-rose-400">{fieldErrors.flightNumber}</p>
                        )}
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-medium text-slate-300">
                            Wylot z (IATA)
                        </label>
                        <input
                            type="text"
                            value={origin}
                            onChange={(e) => setOrigin(e.target.value)}
                            placeholder="WAW"
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white uppercase focus:border-sky-500 focus:outline-none"
                        />
                        {fieldErrors.origin && (
                            <p className="mt-1 text-xs text-rose-400">{fieldErrors.origin}</p>
                        )}
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-medium text-slate-300">
                            Przylot do (IATA)
                        </label>
                        <input
                            type="text"
                            value={destination}
                            onChange={(e) => setDestination(e.target.value)}
                            placeholder="LHR"
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white uppercase focus:border-sky-500 focus:outline-none"
                        />
                        {fieldErrors.destination && (
                            <p className="mt-1 text-xs text-rose-400">{fieldErrors.destination}</p>
                        )}
                    </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                        <label className="mb-1 block text-xs font-medium text-slate-300">
                            Data i godzina wylotu
                        </label>
                        <input
                            type="datetime-local"
                            value={departureTime}
                            onChange={(e) => setDepartureTime(e.target.value)}
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                        />
                        {fieldErrors.departureTime && (
                            <p className="mt-1 text-xs text-rose-400">{fieldErrors.departureTime}</p>
                        )}
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-medium text-slate-300">
                            Czas lotu (minuty)
                        </label>
                        <input
                            type="number"
                            min={1}
                            value={durationMinutes}
                            onChange={(e) => setDurationMinutes(e.target.value)}
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                        />
                        {fieldErrors.durationMinutes && (
                            <p className="mt-1 text-xs text-rose-400">{fieldErrors.durationMinutes}</p>
                        )}
                    </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                        <label className="mb-1 block text-xs font-medium text-slate-300">
                            Typ podróży
                        </label>
                        <select
                            value={tripType}
                            onChange={(e) => {
                                const nextTrip = e.target.value as TripType;
                                setTripType(nextTrip);
                                if (nextTrip === "ONE_WAY") {
                                    setReturnDepartureTime("");
                                }
                            }}
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                        >
                            {TRIP_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                    {opt}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-medium text-slate-300">
                            Samolot
                        </label>
                        <select
                            value={aircraftType}
                            onChange={(e) => setAircraftType(e.target.value as AircraftType)}
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                        >
                            {AIRCRAFT_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                    {opt}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {tripType === "ROUND_TRIP" && (
                    <div>
                        <label className="mb-1 block text-xs font-medium text-slate-300">
                            Data i godzina powrotu
                        </label>
                        <input
                            type="datetime-local"
                            value={returnDepartureTime}
                            onChange={(e) => setReturnDepartureTime(e.target.value)}
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                        />
                        {fieldErrors.returnDepartureTime && (
                            <p className="mt-1 text-xs text-rose-400">
                                {fieldErrors.returnDepartureTime}
                            </p>
                        )}
                    </div>
                )}

                <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {submitting
                        ? "Zapisywanie..."
                        : mode === "edit"
                            ? "Zapisz zmiany lotu"
                            : "Dodaj lot"}
                </button>
            </form>
        </div>
    );
}