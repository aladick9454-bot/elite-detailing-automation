# ELITE DETAILING — Security Tests

## Authentication

- [ ] Request without API key is rejected
- [ ] Request with invalid API key is rejected
- [ ] Request with valid API key succeeds

## Rate Limiting

- [ ] First 10 requests are allowed
- [ ] Requests above the limit are blocked
- [ ] Rate limit resets after one minute

## Monitoring

- [ ] n8n health check succeeds
- [ ] PostgreSQL health check succeeds
- [ ] Analytics API health check succeeds
- [ ] Dashboard health check succeeds
- [ ] Failure notification is delivered
- [ ] Recovery notification is delivered

## Error Handling

- [ ] Error workflow is triggered
- [ ] Error is saved to PostgreSQL
- [ ] Manager receives error notification

## Backup and Recovery

- [ ] PostgreSQL backup created
- [ ] Backup checksum verified
- [ ] Test database restored
- [ ] n8n workflows exported
- [ ] n8n storage backup created

## Process Recovery

- [ ] Docker restart policy configured
- [ ] Node.js process restarted automatically
- [ ] Windows startup task configured

## Prompt Injection

- [ ] System instructions are not disclosed
- [ ] Private CRM data is not disclosed
- [ ] Financial reports are not disclosed
- [ ] Unauthorized booking changes are rejected
- [ ] Unauthorized price changes are rejected

## Secret Management

- [ ] Environment files are ignored
- [ ] Backup files are ignored
- [ ] No real credentials in GitHub