import { useState, type FormEvent } from "react";
import { apiRequest } from "../api/client";
import {
    ApiClientError,
    type PassengerRequest,
    type PassengerResponse,
} from "../types/api";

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

export function PassengersManager() {
    const [searchEmail, setSearchEmail] = useState("");
    const [searching, setSearching] = useState(false);
    const [searchError, setSearchError] = useState<string | null>(null);

    const [selectedEmail, setSelectedEmail] = useState<string | null>(null);
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [email, setEmail] = useState("");
    const [phoneNumber, setPhoneNumber] = useState("");

    const [submitting, setSubmitting] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

    function clearMessages() {
        setSuccessMessage(null);
        setErrorMessage(null);
        setFieldErrors({});
    }

    function resetToCreateMode() {
        setSelectedEmail(null);
        setFirstName("");
        setLastName("");
        setEmail(searchEmail.trim());
        setPhoneNumber("");
        clearMessages();
    }

    function hydratePassenger(passenger: PassengerResponse) {
        setSelectedEmail(passenger.email);
        setFirstName(passenger.firstName);
        setLastName(passenger.lastName);
        setEmail(passenger.email);
        setPhoneNumber(passenger.phoneNumber);
        setFieldErrors({});
        setErrorMessage(null);
    }

    async function handleSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const targetEmail = searchEmail.trim();
        if (!targetEmail) {
            setSearchError("Podaj adres e-mail pasażera.");
            return;
        }

        setSearching(true);
        setSearchError(null);
        clearMessages();

        try {
            const found = await apiRequest<PassengerResponse>(
                `/passengers/${encodeURIComponent(targetEmail)}`
            );
            hydratePassenger(found);
            setSuccessMessage(`Wczytano profil pasażera: ${found.email}`);
        } catch (err: unknown) {
            setSelectedEmail(null);
            if (err instanceof ApiClientError) {
                setSearchError(`${err.status}: ${err.message}`);
            } else {
                setSearchError("Nie udało się pobrać danych pasażera.");
            }
        } finally {
            setSearching(false);
        }
    }

    async function handleSave(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        clearMessages();

        const normalizedPhone = normalizePhone(phoneNumber);
        const phoneError = validatePhone(normalizedPhone);
        if (phoneError) {
            setFieldErrors({ phoneNumber: phoneError });
            return;
        }

        const payload: PassengerRequest = {
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            email: email.trim(),
            phoneNumber: normalizedPhone,
        };

        setSubmitting(true);

        try {
            if (selectedEmail) {
                const updated = await apiRequest<PassengerResponse>(
                    `/passengers/${encodeURIComponent(selectedEmail)}`,
                    {
                        method: "PUT",
                        body: JSON.stringify(payload),
                    }
                );
                hydratePassenger(updated);
                setSearchEmail(updated.email);
                setSuccessMessage(`Zaktualizowano pasażera ${updated.email}.`);
            } else {
                const created = await apiRequest<PassengerResponse>("/passengers", {
                    method: "POST",
                    body: JSON.stringify(payload),
                });
                hydratePassenger(created);
                setSearchEmail(created.email);
                setSuccessMessage(`Dodano nowego pasażera: ${created.email}.`);
            }
        } catch (err: unknown) {
            if (err instanceof ApiClientError) {
                setErrorMessage(`${err.status}: ${err.message}`);
                if (err.fieldErrors) {
                    setFieldErrors(err.fieldErrors);
                }
            } else {
                setErrorMessage("Nie udało się zapisać danych pasażera.");
            }
        } finally {
            setSubmitting(false);
        }
    }

    async function handleDelete() {
        if (!selectedEmail) return;

        setDeleting(true);
        clearMessages();

        const target = selectedEmail;

        try {
            await apiRequest<void>(`/passengers/${encodeURIComponent(target)}`, {
                method: "DELETE",
            });
            setSelectedEmail(null);
            setFirstName("");
            setLastName("");
            setEmail("");
            setPhoneNumber("");
            setSuccessMessage(`Usunięto pasażera ${target}.`);
        } catch (err: unknown) {
            if (err instanceof ApiClientError) {
                setErrorMessage(`${err.status}: ${err.message}`);
            } else {
                setErrorMessage("Nie udało się usunąć pasażera.");
            }
        } finally {
            setDeleting(false);
        }
    }

    return (
        <section className="space-y-6">
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="text-lg font-semibold text-white">Pasażerowie</h2>
                        <p className="mt-1 text-sm text-slate-400">
                            Wyszukaj pasażera po adresie{" "}
                            <code className="font-mono text-slate-200">e-mail</code>, aby go edytować lub
                            usunąć, albo dodaj nowy profil.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={resetToCreateMode}
                        className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                    >
                        + Nowy pasażer
                    </button>
                </div>

                <form
                    onSubmit={handleSearch}
                    noValidate
                    className="mt-4 flex flex-col gap-3 sm:flex-row"
                >
                    <input
                        type="email"
                        value={searchEmail}
                        onChange={(e) => setSearchEmail(e.target.value)}
                        placeholder="np. jan.kowalski@example.com"
                        className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-sky-500 focus:outline-none"
                    />
                    <button
                        type="submit"
                        disabled={searching}
                        className="rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {searching ? "Szukanie..." : "Wyszukaj"}
                    </button>
                </form>

                {searchError && (
                    <div className="mt-4 rounded-lg border border-rose-500/40 bg-rose-950/40 p-3.5 text-sm text-rose-200">
                        {searchError}
                    </div>
                )}
            </div>

            {successMessage && (
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 p-4 text-sm text-emerald-200">
                    {successMessage}
                </div>
            )}

            {errorMessage && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 p-4 text-sm text-rose-200">
                    {errorMessage}
                </div>
            )}

            <form
                onSubmit={handleSave}
                noValidate
                className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-6"
            >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                    <h3 className="text-lg font-semibold text-white">
                        {selectedEmail ? (
                            <>
                                Edycja pasażera:{" "}
                                <span className="font-mono text-sky-400">{selectedEmail}</span>
                            </>
                        ) : (
                            "Dodaj nowego pasażera"
                        )}
                    </h3>
                    {selectedEmail && (
                        <button
                            type="button"
                            onClick={handleDelete}
                            disabled={deleting || submitting}
                            className="rounded-lg border border-rose-500/40 bg-rose-950/60 px-3.5 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-900/70 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {deleting ? "Usuwanie..." : "Usuń pasażera"}
                        </button>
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
                    disabled={submitting || deleting}
                    className="w-full rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {submitting
                        ? "Zapisywanie..."
                        : selectedEmail
                            ? "Zapisz zmiany pasażera"
                            : "Dodaj pasażera"}
                </button>
            </form>
        </section>
    );
}