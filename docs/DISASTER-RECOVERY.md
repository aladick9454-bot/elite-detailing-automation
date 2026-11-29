# ELITE DETAILING — Disaster Recovery

## PostgreSQL Backup

Run:

powershell -NoProfile -File scripts/backup.ps1

## Restore Verification

Run:

powershell -NoProfile -File scripts/restore-test.ps1

## Backup Schedule

Daily at 23:00.

## Backup Storage

Local backups directory.

External encrypted storage is required
before production deployment.

## n8n Recovery

- Restore persistent n8n storage
- Restore internal database if external
- Restore original encryption key
- Import workflow exports if required
- Verify credentials
- Publish required workflows

## Service Recovery

- Docker restart policies
- Node.js process supervisor
- Windows Task Scheduler

## Verification

- Check database integrity
- Check webhook authentication
- Test Telegram messages
- Test CRM and bookings
- Test analytics
- Verify monitoring notifications

## Recovery Limitations

- Local computer dependency
- No external backup storage
- No high availability cluster
- No external uptime monitoring