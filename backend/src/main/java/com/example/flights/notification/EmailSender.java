package com.example.flights.notification;


import com.example.flights.model.Booking;

public interface EmailSender {
    void sendBookingConfirmation(Booking booking);

    void sendBookingCancellation(Booking booking);

    void sendBookingUpdate(Booking booking);
}