export type AircraftType = "BOEING_737_800" | "AIRBUS_A320" | "EMBRAER_E195";
export type TripType = "ONE_WAY" | "ROUND_TRIP";

export interface FlightResponse {
    flightNumber: string;
    origin: string;
    destination: string;
    departureTime: string;
    arrivalTime?: string;
    durationMinutes: number;
    tripType: TripType;
    returnDepartureTime: string | null;
    returnArrivalTime?: string | null;
    aircraftType: AircraftType;
    departed: boolean;
    availableSeats: string[];
    occupiedSeats?: string[];
}

export interface FlightCreateRequest {
    flightNumber: string;
    origin: string;
    destination: string;
    departureTime: string;
    durationMinutes: number;
    tripType: TripType;
    returnDepartureTime: string | null;
    aircraftType: AircraftType;
}

export interface FlightUpdateRequest {
    flightNumber: string;
    origin: string;
    destination: string;
    departureTime: string;
    durationMinutes: number;
    tripType: TripType;
    returnDepartureTime: string | null;
    aircraftType: AircraftType;
}

export interface PassengerResponse {
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber: string;
}

export interface PassengerRequest {
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber: string;
}

export interface BookingResponse {
    bookingNumber: string;
    flightNumber: string;
    origin: string;
    destination: string;
    departureTime: string;
    arrivalTime?: string | null;
    durationMinutes?: number | null;
    seatNumber: string;
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber: string;
}

export interface BookingCreateRequest {
    flightNumber: string;
    seatNumber: string;
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber: string;
}

export interface BookingUpdateRequest {
    seatNumber: string;
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber: string;
}

export interface ApiErrorPayload {
    timestamp?: string;
    status: number;
    error: string;
    message: string;
    path?: string;
    fieldErrors?: Record<string, string> | null;
}

export class ApiClientError extends Error {
    status: number;
    fieldErrors?: Record<string, string> | null;

    constructor(payload: ApiErrorPayload) {
        super(payload.message || "Request failed");
        this.name = "ApiClientError";
        this.status = payload.status;
        this.fieldErrors = payload.fieldErrors;
    }
}