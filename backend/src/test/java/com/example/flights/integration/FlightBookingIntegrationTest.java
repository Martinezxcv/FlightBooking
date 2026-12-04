package com.example.flights.integration;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.example.flights.dto.booking.BookingCreateRequest;
import com.example.flights.dto.booking.BookingUpdateRequest;
import com.example.flights.dto.flight.FlightRequest;
import com.example.flights.dto.passenger.PassengerRequest;
import com.example.flights.enums.AircraftType;
import com.example.flights.enums.TripType;
import com.example.flights.repository.BookingRepository;
import com.example.flights.repository.FlightRepository;
import com.example.flights.repository.PassengerRepository;
import com.jayway.jsonpath.JsonPath;
import java.time.LocalDateTime;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
class FlightBookingIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private FlightRepository flightRepository;

    @Autowired
    private PassengerRepository passengerRepository;

    @BeforeEach
    void cleanDatabase() {
        bookingRepository.deleteAll();
        flightRepository.deleteAll();
        passengerRepository.deleteAll();
    }

    @Test
    void shouldCompleteFullFlightPassengerAndBookingLifecycle() throws Exception {
        LocalDateTime departure = LocalDateTime.of(2027, 6, 15, 9, 0);
        LocalDateTime returnTime = LocalDateTime.of(2027, 6, 22, 17, 30);

        FlightRequest flightRequest = new FlightRequest(
                "LO777",
                "WAW",
                "LHR",
                departure,
                165,
                TripType.ROUND_TRIP,
                returnTime,
                AircraftType.BOEING_737_800
        );

        mockMvc.perform(post("/api/flights")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(flightRequest)))
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.flightNumber").value("LO777"))
                .andExpect(jsonPath("$.availableSeats", hasItem("12A")));

        PassengerRequest passengerRequest = new PassengerRequest(
                "Anna",
                "Nowak",
                "anna.nowak@example.com",
                "+48601202303"
        );

        mockMvc.perform(post("/api/passengers")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(passengerRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("anna.nowak@example.com"));

        BookingCreateRequest bookingRequest = new BookingCreateRequest(
                "LO777",
                "12a",
                "Anna",
                "Nowak",
                "anna.nowak@example.com",
                "+48601202303"
        );

        MvcResult createResult = mockMvc.perform(post("/api/bookings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(bookingRequest)))
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.bookingNumber").value(containsString("BK-")))
                .andExpect(jsonPath("$.seatNumber").value("12A"))
                .andExpect(jsonPath("$.flightNumber").value("LO777"))
                .andReturn();

        String bookingNumber = JsonPath.read(
                createResult.getResponse().getContentAsString(),
                "$.bookingNumber"
        );

        mockMvc.perform(get("/api/flights/LO777"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.availableSeats", not(hasItem("12A"))));

        BookingUpdateRequest updateRequest = new BookingUpdateRequest(
                "14C",
                "Anna",
                "Nowak",
                "anna.nowak@example.com",
                "+48601999888"
        );

        mockMvc.perform(put("/api/bookings/{bookingNumber}", bookingNumber)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.seatNumber").value("14C"))
                .andExpect(jsonPath("$.phoneNumber").value("+48601999888"));

        mockMvc.perform(get("/api/flights/LO777"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.availableSeats", hasItem("12A")))
                .andExpect(jsonPath("$.availableSeats", not(hasItem("14C"))));

        mockMvc.perform(delete("/api/bookings/{bookingNumber}", bookingNumber))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/bookings/{bookingNumber}", bookingNumber))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.path").value("/api/bookings/" + bookingNumber));
    }

    @Test
    void shouldReturnConflictWhenBookingAlreadyTakenSeat() throws Exception {
        FlightRequest flightRequest = new FlightRequest(
                "LO808",
                "WAW",
                "AMS",
                LocalDateTime.of(2027, 7, 10, 11, 0),
                130,
                TripType.ONE_WAY,
                null,
                AircraftType.AIRBUS_A320
        );

        mockMvc.perform(post("/api/flights")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(flightRequest)))
                .andExpect(status().isCreated());

        BookingCreateRequest firstBooking = new BookingCreateRequest(
                "LO808",
                "3B",
                "Jan",
                "Kowalski",
                "jan.kowalski@example.com",
                "+48500111222"
        );

        mockMvc.perform(post("/api/bookings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(firstBooking)))
                .andExpect(status().isCreated());

        BookingCreateRequest duplicateSeatBooking = new BookingCreateRequest(
                "LO808",
                "3B",
                "Piotr",
                "Zielinski",
                "piotr.zielinski@example.com",
                "+48500333444"
        );

        mockMvc.perform(post("/api/bookings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(duplicateSeatBooking)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.error").value("Conflict"))
                .andExpect(jsonPath("$.path").value("/api/bookings"));
    }

    @Test
    void shouldReturnBadRequestForInvalidSeatOnAircraftType() throws Exception {
        FlightRequest flightRequest = new FlightRequest(
                "LO909",
                "KRK",
                "FRA",
                LocalDateTime.of(2027, 8, 5, 14, 15),
                115,
                TripType.ONE_WAY,
                null,
                AircraftType.EMBRAER_E195
        );

        mockMvc.perform(post("/api/flights")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(flightRequest)))
                .andExpect(status().isCreated());

        BookingCreateRequest invalidSeatRequest = new BookingCreateRequest(
                "LO909",
                "10F",
                "Marek",
                "Kowalczyk",
                "marek.kowalczyk@example.com",
                "+48500777888"
        );

        mockMvc.perform(post("/api/bookings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidSeatRequest)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.path").value("/api/bookings"));
    }

    @Test
    void shouldReturnFieldErrorsOnBeanValidationFailure() throws Exception {
        PassengerRequest invalidPassenger = new PassengerRequest(
                "",
                "",
                "niepoprawny-email",
                ""
        );

        mockMvc.perform(post("/api/passengers")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidPassenger)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors.firstName").exists())
                .andExpect(jsonPath("$.fieldErrors.lastName").exists())
                .andExpect(jsonPath("$.fieldErrors.email").exists())
                .andExpect(jsonPath("$.fieldErrors.phoneNumber").exists());
    }

    @Test
    void shouldPreventDeletingFlightWhenBookingsExist() throws Exception {
        FlightRequest flightRequest = new FlightRequest(
                "LO303",
                "GDN",
                "OSL",
                LocalDateTime.of(2027, 9, 1, 7, 45),
                105,
                TripType.ONE_WAY,
                null,
                AircraftType.EMBRAER_E195
        );

        mockMvc.perform(post("/api/flights")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(flightRequest)))
                .andExpect(status().isCreated());

        BookingCreateRequest bookingRequest = new BookingCreateRequest(
                "LO303",
                "1A",
                "Ewa",
                "Wisniewska",
                "ewa.wisniewska@example.com",
                "+48500222111"
        );

        mockMvc.perform(post("/api/bookings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(bookingRequest)))
                .andExpect(status().isCreated());

        mockMvc.perform(delete("/api/flights/LO303"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.path").value("/api/flights/LO303"));
    }
}