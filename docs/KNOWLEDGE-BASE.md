# Dynamic Knowledge Base

## Data source

Google Sheets.

## Categories

- service
- promo
- faq

## Data validation

- Active records only.
- Valid non-negative prices.
- Unsupported categories excluded.

## Workflow

Chat Trigger
-> Read Knowledge
-> Build Context
-> AI Agent

## Error handling

If knowledge is unavailable, the agent
must not invent prices or promotions.