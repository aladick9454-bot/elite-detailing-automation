
# ELITE DETAILING — Notification System

## Features

- Scheduled Telegram notifications
- 24-hour booking reminders
- 2-hour booking reminders
- Review requests
- Customer ratings
- Negative review alerts
- Customer reactivation
- Marketing consent management
- Notification deduplication
- Retry queue
- Cancellation of outdated reminders

## Database

- elite_notifications
- elite_reviews
- elite_review_stats

## Workflows

- Lesson 07 Notifications
- Notification Scheduler
- Review Manager
- Marketing Consent

## Schedule

Every 5 minutes.

Timezone: Asia/Novosibirsk.

## Retry policy

Maximum 3 attempts.
Retry delay increases after each failure.

## Commands

/review LEAD_ID RATING COMMENT
/subscribe
/stop

## Limitations

- Telegram delivery is not exactly-once
- Stuck jobs require manual reconciliation
- AI tool calls are not deterministic
- Production monitoring is required
- Local services must remain running
- Marketing consent must be respected
