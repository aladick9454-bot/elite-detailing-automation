# ELITE DETAILING — Security

## Authentication

- Header Auth for protected webhooks
- Manager Telegram ID verification
- Separate client and manager bots
- Server-side API credentials

## Rate Limiting

- PostgreSQL-based request limiting
- 10 requests per minute per Telegram user
- Shared limit for the educational web channel

## Monitoring

- n8n readiness endpoint
- PostgreSQL connection checks
- Analytics API checks
- Dashboard availability checks
- Telegram failure notifications

## Error Handling

- Centralized n8n Error Workflow
- PostgreSQL error logging
- Sanitized error notifications

## Secret Management

- Environment variables
- Git ignore rules
- No credentials in frontend JavaScript
- No backup archives in GitHub

## Backup

- Daily PostgreSQL backup
- SHA256 checksum verification
- Test database restoration
- n8n workflow exports
- n8n persistent storage backup

## Service Recovery

- Docker restart policies
- Node.js process supervisor
- Windows Task Scheduler

## Limitations

- Local deployment
- No external monitoring service
- No centralized secret vault
- No independent security audit
- No complete protection against prompt injection
- Local monitoring state is not persistent
- Local backup storage