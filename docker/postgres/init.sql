-- Runs once on first container start: a separate database for the integration suite,
-- so running tests never touches development data.
CREATE DATABASE event_booking_test OWNER app;
