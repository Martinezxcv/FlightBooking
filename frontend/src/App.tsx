import { useEffect, useState } from "react";
import { Plane, Ticket, Users } from "lucide-react";
import { apiRequest } from "./api/client";
import { BookingForm } from "./components/BookingForm";
import { BookingsManager } from "./components/BookingsManager";
import { FlightsManager } from "./components/FlightsManager";
import { PassengersManager } from "./components/PassengersManager";
import { ApiClientError, type FlightResponse } from "./types/api";

type NavSection = "flights" | "bookings" | "passengers";

const NAV_ITEMS: {
    id: NavSection;
    label: string;
    icon: typeof Plane;
}[] = [
    { id: "flights", label: "Loty i rezerwacja", icon: Plane },
    { id: "bookings", label: "Rezerwacje", icon: Ticket },
    { id: "passengers", label: "Pasażerowie", icon: Users },
];

export function App() {
    const [activeSection, setActiveSection] = useState<NavSection>("flights");
    const [upcomingFlights, setUpcomingFlights] = useState<FlightResponse[]>([]);
    const [allFlights, setAllFlights] = useState<FlightResponse[]>([]);
    const [selectedFlightNumber, setSelectedFlightNumber] = useState<string | null>(null);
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
        if (activeSection !== "flights") return;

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
    }, [activeSection]);

    const selectedFlight =
        upcomingFlights.find((flight) => flight.flightNumber === selectedFlightNumber) ??
        upcomingFlights[0] ??
        null;

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100">
            <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur">
                <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <p className="text-xs font-semibold tracking-wider text-sky-400 uppercase">
                            Flight Booking System
                        </p>
                        <h1 className="text-xl font-bold text-white">Panel rezerwacji lotów</h1>
                    </div>

                    <nav aria-label="Menu główne" className="flex flex-wrap gap-2">
                        {NAV_ITEMS.map((item) => {
                            const Icon = item.icon;
                            const isActive = activeSection === item.id;
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => setActiveSection(item.id)}
                                    className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                                        isActive
                                            ? "bg-sky-500 text-slate-950 shadow-sm"
                                            : "bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
                                    }`}
                                >
                                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                    <span>{item.label}</span>
                                </button>
                            );
                        })}
                    </nav>
                </div>
            </header>

            <main className="mx-auto max-w-6xl px-4 py-8">
                {activeSection === "flights" && (
                    <section className="space-y-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-lg font-semibold text-white">Dostępne loty</h2>
                                <p className="text-sm text-slate-400">
                                    Wybierz lot, aby zarezerwować miejsce lub zarządzać lotami.
                                </p>
                            </div>
                            <span className="rounded-full border border-slate-800 bg-slate-900 px-3 py-1 text-xs text-slate-300">
                                Do rezerwacji: {upcomingFlights.length} · Wszystkie: {allFlights.length}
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
                                <div className="space-y-6 lg:col-span-7">
                                    {upcomingFlights.length === 0 ? (
                                        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 text-sm text-slate-400">
                                            Brak nadchodzących lotów do rezerwacji. Dodaj lot w panelu zarządzania lotami.
                                        </div>
                                    ) : (
                                        <div className="grid gap-4 sm:grid-cols-2">
                                            {upcomingFlights.map((flight) => {
                                                const isSelected = selectedFlight?.flightNumber === flight.flightNumber;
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

                                                            <p className="text-xs text-slate-400">
                                                                Wylot: {new Date(flight.departureTime).toLocaleString("pl-PL")} ·{" "}
                                                                {flight.durationMinutes} min
                                                            </p>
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

                                    <FlightsManager
                                        flights={allFlights}
                                        selectedFlightNumber={selectedFlight?.flightNumber ?? null}
                                        onSelectFlight={(num) => setSelectedFlightNumber(num)}
                                        onFlightsChanged={reloadBothFlights}
                                    />
                                </div>

                                <div className="lg:col-span-5">
                                    <BookingForm
                                        flight={selectedFlight}
                                        onBookingCreated={() => {
                                            void reloadUpcomingFlights();
                                        }}
                                    />
                                </div>
                            </div>
                        )}
                    </section>
                )}

                {activeSection === "bookings" && (
                    <BookingsManager
                        onBookingMutated={() => {
                            void reloadUpcomingFlights();
                        }}
                    />
                )}

                {activeSection === "passengers" && <PassengersManager />}
            </main>
        </div>
    );
}

export default App;