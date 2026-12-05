import { useEffect, useMemo, useState } from "react";
import { Plane, RotateCcw, ShieldCheck, Ticket, User, Users } from "lucide-react";
import { apiRequest } from "./api/client";
import { BookingForm } from "./components/BookingForm";
import { BookingsManager } from "./components/BookingsManager";
import { FlightsManager } from "./components/FlightsManager";
import { PassengersManager } from "./components/PassengersManager";
import { ApiClientError, type FlightResponse } from "./types/api";

type UserRole = "client" | "admin";
type ClientTab = "flights" | "bookings";
type AdminTab = "flights" | "passengers" | "bookings";

function formatDateTime(isoValue?: string | null): string {
    if (!isoValue) return "—";
    const parsed = new Date(isoValue);
    if (Number.isNaN(parsed.getTime())) return "—";
    return parsed.toLocaleString("pl-PL", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function resolveArrivalIso(flight: FlightResponse): string | null {
    if (flight.arrivalTime) {
        return flight.arrivalTime;
    }
    const departure = new Date(flight.departureTime);
    if (Number.isNaN(departure.getTime())) {
        return null;
    }
    return new Date(departure.getTime() + flight.durationMinutes * 60_000).toISOString();
}

export function App() {
    const [role, setRole] = useState<UserRole>("client");
    const [clientTab, setClientTab] = useState<ClientTab>("flights");
    const [adminTab, setAdminTab] = useState<AdminTab>("flights");

    const [upcomingFlights, setUpcomingFlights] = useState<FlightResponse[]>([]);
    const [allFlights, setAllFlights] = useState<FlightResponse[]>([]);
    const [selectedFlightNumber, setSelectedFlightNumber] = useState<string | null>(null);

    const [originFilter, setOriginFilter] = useState("");
    const [destinationFilter, setDestinationFilter] = useState("");
    const [departureDateFilter, setDepartureDateFilter] = useState("");
    const [minSeatsFilter, setMinSeatsFilter] = useState("");

    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    async function reloadUpcomingFlights() {
        const data = await apiRequest<FlightResponse[]>("/flights/upcoming");
        setUpcomingFlights(data);
        setSelectedFlightNumber((prev) => {
            if (prev && data.some((f) => f.flightNumber === prev)) {
                return prev;
            }
            return data[0]?.flightNumber ?? null;
        });
    }

    async function reloadAllFlights() {
        const data = await apiRequest<FlightResponse[]>("/flights");
        setAllFlights(data);
    }

    async function reloadBothFlights() {
        await Promise.all([reloadUpcomingFlights(), reloadAllFlights()]);
    }

    useEffect(() => {
        const needsFlights =
            (role === "client" && clientTab === "flights") ||
            (role === "admin" && adminTab === "flights");

        if (!needsFlights) return;

        let cancelled = false;
        setLoading(true);
        setErrorMessage(null);

        Promise.all([
            apiRequest<FlightResponse[]>("/flights/upcoming"),
            apiRequest<FlightResponse[]>("/flights"),
        ])
            .then(([upcomingData, allData]) => {
                if (!cancelled) {
                    setUpcomingFlights(upcomingData);
                    setAllFlights(allData);
                    setSelectedFlightNumber((prev) => {
                        if (prev && upcomingData.some((f) => f.flightNumber === prev)) {
                            return prev;
                        }
                        return upcomingData[0]?.flightNumber ?? null;
                    });
                }
            })
            .catch((err: unknown) => {
                if (cancelled) return;
                if (err instanceof ApiClientError) {
                    setErrorMessage(`${err.status}: ${err.message}`);
                } else {
                    setErrorMessage("Nie udało się połączyć z backendem (http://localhost:8080).");
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [role, clientTab, adminTab]);

    const availableOrigins = useMemo(
        () => Array.from(new Set(upcomingFlights.map((f) => f.origin.toUpperCase()))).sort(),
        [upcomingFlights]
    );

    const availableDestinations = useMemo(
        () => Array.from(new Set(upcomingFlights.map((f) => f.destination.toUpperCase()))).sort(),
        [upcomingFlights]
    );

    const filteredUpcomingFlights = useMemo(() => {
        const normalizedOrigin = originFilter.trim().toUpperCase();
        const normalizedDestination = destinationFilter.trim().toUpperCase();
        const requiredSeats = minSeatsFilter ? Number(minSeatsFilter) : 0;

        return upcomingFlights.filter((flight) => {
            const matchesOrigin =
                !normalizedOrigin || flight.origin.toUpperCase().includes(normalizedOrigin);
            const matchesDestination =
                !normalizedDestination ||
                flight.destination.toUpperCase().includes(normalizedDestination);
            const flightDate = flight.departureTime ? flight.departureTime.slice(0, 10) : "";
            const matchesDate = !departureDateFilter || flightDate === departureDateFilter;
            const matchesSeats =
                !requiredSeats || flight.availableSeats.length >= requiredSeats;

            return matchesOrigin && matchesDestination && matchesDate && matchesSeats;
        });
    }, [
        upcomingFlights,
        originFilter,
        destinationFilter,
        departureDateFilter,
        minSeatsFilter,
    ]);

    const selectedFlight =
        filteredUpcomingFlights.find((flight) => flight.flightNumber === selectedFlightNumber) ??
        filteredUpcomingFlights[0] ??
        null;

    const hasActiveFilters = Boolean(
        originFilter || destinationFilter || departureDateFilter || minSeatsFilter
    );

    function resetClientFilters() {
        setOriginFilter("");
        setDestinationFilter("");
        setDepartureDateFilter("");
        setMinSeatsFilter("");
    }

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100">
            <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur">
                <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex flex-wrap items-center gap-3">
                        <div>
                            <p className="text-xs font-semibold tracking-wider text-sky-400 uppercase">
                                Flight Booking System
                            </p>
                            <h1 className="text-xl font-bold text-white">
                                {role === "client" ? "Widok klienta" : "Panel administratora"}
                            </h1>
                        </div>

                        <div
                            role="group"
                            aria-label="Przełącznik widoku Klient / Admin"
                            className="inline-flex rounded-lg border border-slate-700 bg-slate-950 p-1"
                        >
                            <button
                                type="button"
                                onClick={() => setRole("client")}
                                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                                    role === "client"
                                        ? "bg-sky-500 text-slate-950"
                                        : "text-slate-300 hover:text-white"
                                }`}
                            >
                                <User className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Klient</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setRole("admin")}
                                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                                    role === "admin"
                                        ? "bg-amber-400 text-slate-950"
                                        : "text-slate-300 hover:text-white"
                                }`}
                            >
                                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Admin</span>
                            </button>
                        </div>
                    </div>

                    {role === "client" ? (
                        <nav aria-label="Nawigacja klienta" className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={() => setClientTab("flights")}
                                className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                                    clientTab === "flights"
                                        ? "bg-sky-500 text-slate-950 shadow-sm"
                                        : "bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
                                }`}
                            >
                                <Plane className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span>Wyszukaj i zarezerwuj</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setClientTab("bookings")}
                                className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                                    clientTab === "bookings"
                                        ? "bg-sky-500 text-slate-950 shadow-sm"
                                        : "bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
                                }`}
                            >
                                <Ticket className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span>Moje rezerwacje</span>
                            </button>
                        </nav>
                    ) : (
                        <nav aria-label="Nawigacja administratora" className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={() => setAdminTab("flights")}
                                className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                                    adminTab === "flights"
                                        ? "bg-amber-400 text-slate-950 shadow-sm"
                                        : "bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
                                }`}
                            >
                                <Plane className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span>Loty</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setAdminTab("passengers")}
                                className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                                    adminTab === "passengers"
                                        ? "bg-amber-400 text-slate-950 shadow-sm"
                                        : "bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
                                }`}
                            >
                                <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span>Pasażerowie</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setAdminTab("bookings")}
                                className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                                    adminTab === "bookings"
                                        ? "bg-amber-400 text-slate-950 shadow-sm"
                                        : "bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
                                }`}
                            >
                                <Ticket className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span>Rezerwacje</span>
                            </button>
                        </nav>
                    )}
                </div>
            </header>

            <main className="mx-auto max-w-6xl px-4 py-8">
                {role === "client" && clientTab === "flights" && (
                    <section className="space-y-6">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <h2 className="text-lg font-semibold text-white">Dostępne loty</h2>
                                <p className="text-sm text-slate-400">
                                    Filtruj po trasie, dacie odlotu oraz liczbie wolnych miejsc i zarezerwuj
                                    bilety dla jednego lub wielu pasażerów.
                                </p>
                            </div>
                            <span className="rounded-full border border-slate-800 bg-slate-900 px-3 py-1 text-xs text-slate-300">
                                Dopasowane loty: {filteredUpcomingFlights.length} / {upcomingFlights.length}
                            </span>
                        </div>

                        {loading && (
                            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 text-sm text-slate-300">
                                Ładowanie listy lotów...
                            </div>
                        )}

                        {errorMessage && (
                            <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 p-4 text-sm text-rose-200">
                                {errorMessage}
                            </div>
                        )}

                        {!loading && !errorMessage && (
                            <div className="grid gap-6 lg:grid-cols-12">
                                <div className="space-y-4 lg:col-span-7">
                                    <div className="grid gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4 sm:grid-cols-2 lg:grid-cols-5">
                                        <div>
                                            <label
                                                htmlFor="upcoming-origin-filter"
                                                className="mb-1 block text-xs font-medium text-slate-300"
                                            >
                                                Skąd
                                            </label>
                                            <input
                                                id="upcoming-origin-filter"
                                                list="upcoming-origins-list"
                                                type="text"
                                                value={originFilter}
                                                onChange={(e) => setOriginFilter(e.target.value)}
                                                placeholder="np. WAW"
                                                maxLength={3}
                                                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white uppercase focus:border-sky-500 focus:outline-none"
                                            />
                                            <datalist id="upcoming-origins-list">
                                                {availableOrigins.map((code) => (
                                                    <option key={code} value={code} />
                                                ))}
                                            </datalist>
                                        </div>

                                        <div>
                                            <label
                                                htmlFor="upcoming-destination-filter"
                                                className="mb-1 block text-xs font-medium text-slate-300"
                                            >
                                                Dokąd
                                            </label>
                                            <input
                                                id="upcoming-destination-filter"
                                                list="upcoming-destinations-list"
                                                type="text"
                                                value={destinationFilter}
                                                onChange={(e) => setDestinationFilter(e.target.value)}
                                                placeholder="np. LHR"
                                                maxLength={3}
                                                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white uppercase focus:border-sky-500 focus:outline-none"
                                            />
                                            <datalist id="upcoming-destinations-list">
                                                {availableDestinations.map((code) => (
                                                    <option key={code} value={code} />
                                                ))}
                                            </datalist>
                                        </div>

                                        <div>
                                            <label
                                                htmlFor="upcoming-date-filter"
                                                className="mb-1 block text-xs font-medium text-slate-300"
                                            >
                                                Data odlotu
                                            </label>
                                            <input
                                                id="upcoming-date-filter"
                                                type="date"
                                                value={departureDateFilter}
                                                onChange={(e) => setDepartureDateFilter(e.target.value)}
                                                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
                                            />
                                        </div>

                                        <div>
                                            <label
                                                htmlFor="upcoming-seats-filter"
                                                className="mb-1 block text-xs font-medium text-slate-300"
                                            >
                                                Liczba miejsc
                                            </label>
                                            <input
                                                id="upcoming-seats-filter"
                                                type="number"
                                                min={1}
                                                max={300}
                                                value={minSeatsFilter}
                                                onChange={(e) => setMinSeatsFilter(e.target.value)}
                                                placeholder="np. 2"
                                                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
                                            />
                                        </div>

                                        <div className="flex items-end">
                                            <button
                                                type="button"
                                                onClick={resetClientFilters}
                                                disabled={!hasActiveFilters}
                                                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                                            >
                                                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                                                <span>Wyczyść</span>
                                            </button>
                                        </div>
                                    </div>

                                    {filteredUpcomingFlights.length === 0 ? (
                                        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 text-sm text-slate-400">
                                            {upcomingFlights.length === 0
                                                ? "Brak nadchodzących lotów do rezerwacji."
                                                : "Brak lotów spełniających wybrane kryteria trasy, daty lub liczby miejsc."}
                                        </div>
                                    ) : (
                                        <div className="grid gap-4 sm:grid-cols-2">
                                            {filteredUpcomingFlights.map((flight) => {
                                                const isSelected =
                                                    selectedFlight?.flightNumber === flight.flightNumber;
                                                const arrivalIso = resolveArrivalIso(flight);
                                                return (
                                                    <article
                                                        key={flight.flightNumber}
                                                        onClick={() => setSelectedFlightNumber(flight.flightNumber)}
                                                        className={`flex cursor-pointer flex-col justify-between rounded-xl border p-5 transition ${
                                                            isSelected
                                                                ? "border-sky-500 bg-slate-900 ring-1 ring-sky-500"
                                                                : "border-slate-800 bg-slate-900 hover:border-slate-700"
                                                        }`}
                                                    >
                                                        <div className="space-y-3">
                                                            <div className="flex items-center justify-between">
                                                                <span className="font-mono text-sm font-bold text-sky-400">
                                                                    {flight.flightNumber}
                                                                </span>
                                                                <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
                                                                    {flight.aircraftType}
                                                                </span>
                                                            </div>

                                                            <div className="text-lg font-semibold text-white">
                                                                {flight.origin} → {flight.destination}
                                                            </div>

                                                            <div className="space-y-1 text-xs text-slate-400">
                                                                <p>
                                                                    Wylot:{" "}
                                                                    <span className="text-slate-200">
                                                                        {formatDateTime(flight.departureTime)}
                                                                    </span>
                                                                </p>
                                                                <p>
                                                                    Przylot:{" "}
                                                                    <span className="text-emerald-300">
                                                                        {formatDateTime(arrivalIso)}
                                                                    </span>{" "}
                                                                    · {flight.durationMinutes} min
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3 text-xs">
                                                            <span className="text-slate-400">
                                                                Wolne miejsca:{" "}
                                                                <strong className="text-emerald-400">
                                                                    {flight.availableSeats.length}
                                                                </strong>
                                                            </span>
                                                            <span className="text-slate-400">{flight.tripType}</span>
                                                        </div>
                                                    </article>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>

                                <div className="lg:col-span-5">
                                    <BookingForm
                                        flight={selectedFlight}
                                        initialPassengerCount={
                                            minSeatsFilter && Number(minSeatsFilter) > 1
                                                ? Number(minSeatsFilter)
                                                : 1
                                        }
                                        onBookingCreated={() => {
                                            void reloadUpcomingFlights();
                                        }}
                                    />
                                </div>
                            </div>
                        )}
                    </section>
                )}

                {role === "client" && clientTab === "bookings" && (
                    <BookingsManager
                        onBookingMutated={() => {
                            void reloadUpcomingFlights();
                        }}
                    />
                )}

                {role === "admin" && adminTab === "flights" && (
                    <section className="space-y-6">
                        {loading && (
                            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 text-sm text-slate-300">
                                Ładowanie listy lotów...
                            </div>
                        )}
                        {errorMessage && (
                            <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 p-4 text-sm text-rose-200">
                                {errorMessage}
                            </div>
                        )}
                        {!loading && !errorMessage && (
                            <FlightsManager
                                flights={allFlights}
                                selectedFlightNumber={selectedFlightNumber}
                                onSelectFlight={(num) => setSelectedFlightNumber(num)}
                                onFlightsChanged={reloadBothFlights}
                            />
                        )}
                    </section>
                )}

                {role === "admin" && adminTab === "passengers" && <PassengersManager />}

                {role === "admin" && adminTab === "bookings" && (
                    <BookingsManager
                        onBookingMutated={() => {
                            void reloadBothFlights();
                        }}
                    />
                )}
            </main>
        </div>
    );
}

export default App;