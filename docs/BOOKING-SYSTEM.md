
# ELITE DETAILING Booking System

## Features

- AI-powered customer booking
- Availability checking
- Google Calendar integration
- PostgreSQL booking registry
- Database-level overlap protection
- Booking rescheduling
- Booking cancellation
- Session-based ownership validation

## Business Rules

- Working hours: 09:00–21:00
- Timezone: Asia/Novosibirsk
- Booking interval: 30 minutes
- Single service resource
- Explicit customer confirmation

## Architecture

AI Agent
-> Booking Manager
-> PostgreSQL
-> Google Calendar

## Limitations

- PostgreSQL is the source of truth
- Calendar is managed by the workflow
- Production synchronization recovery required
- Server-side confirmation required
- Multi-service booking not supported
