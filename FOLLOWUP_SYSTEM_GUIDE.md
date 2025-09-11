# Follow-up System Guide

This guide explains the automated follow-up system implemented in the outreach platform.

## Overview

The follow-up system automatically sends follow-up emails to contacts based on configurable timing rules. It includes:

- **Transaction Safety**: All operations are wrapped in database transactions
- **Idempotency**: Follow-ups are never sent twice
- **Batching**: Processes contacts in configurable batches
- **Error Handling**: Comprehensive error logging and recovery
- **Business Hours**: Respects configured business hours and timezones
- **Real-time Notifications**: Toast notifications for follow-up events

## Database Schema

### Contact Table Fields
- `followUpStage` (Int, default 0): Current follow-up stage (0=initial, 1=follow-up 1 sent, 2=follow-up 2 sent)
- `lastEmailSentAt` (DateTime): Timestamp of most recent email sent
- `followUp1SentAt` (DateTime): When follow-up 1 was sent
- `followUp2SentAt` (DateTime): When follow-up 2 was sent
- `nextFollowUpAt` (DateTime): When next follow-up should be sent
- `followUpsCompleted` (Boolean): Whether all follow-ups are complete
- `stopFollowUpsManually` (Boolean): Whether follow-ups were manually stopped
- `replyDetectedAt` (DateTime): When a reply was detected

### EmailLog Table
- `id` (String): Unique identifier
- `contactId` (String): Reference to contact
- `type` (EmailType): Initial, FollowUp1, or FollowUp2
- `sentAt` (DateTime): When the email was sent

## Follow-up Rules

### Timing Rules
- **Follow-up 1**: Sent 24 hours after initial email (if status = "Sent")
- **Follow-up 2**: Sent 72 hours after follow-up 1 (if follow-up 1 was sent)

### Eligibility Rules
- Contact status must be "Sent" (not "Replied" or "Bounced")
- Follow-ups must not be manually stopped
- Follow-ups must not be completed
- No reply detected
- Sufficient time must have passed since last email

## API Endpoints

### Manual Processing
```
POST /api/followups
Content-Type: application/json

{
  "batchSize": 25
}
```

### Cron Job
```
POST /api/cron/followups
Authorization: Bearer <CRON_SECRET>
```

### Status Check
```
GET /api/followups
```

## Configuration

### Environment Variables
- `CRON_SECRET`: Secret key for cron job authentication
- `FOLLOWUP_BATCH_SIZE`: Number of contacts to process per batch (default: 25)
- `FOLLOWUP_DEBUG`: Enable debug logging (set to '1')

### Settings Table
- `followUpsEnabled`: Enable/disable follow-ups globally
- `followUp1Minutes`: Minutes to wait before follow-up 1 (default: 1440 = 24 hours)
- `followUp2Minutes`: Minutes to wait before follow-up 2 (default: 4320 = 72 hours)
- `businessStartHour`: Business hours start (default: 9)
- `businessEndHour`: Business hours end (default: 17)
- `businessTimezone`: Business timezone (default: "America/Los_Angeles")

## Cron Job Setup

### Option 1: Server Cron
Add to your crontab:
```bash
*/15 * * * * /path/to/your/project/scripts/run-followups.sh
```

### Option 2: Vercel Cron
Add to `vercel.json`:
```json
{
  "crons": [
    {
      "path": "/api/cron/followups",
      "schedule": "*/15 * * * *"
    }
  ]
}
```

### Option 3: GitHub Actions
Create `.github/workflows/followups.yml`:
```yaml
name: Follow-up Cron
on:
  schedule:
    - cron: '*/15 * * * *'
jobs:
  followups:
    runs-on: ubuntu-latest
    steps:
      - name: Trigger follow-ups
        run: |
          curl -X POST \
            -H "Authorization: Bearer ${{ secrets.CRON_SECRET }}" \
            ${{ secrets.BASE_URL }}/api/cron/followups
```

## Testing

### Manual Testing
```bash
# Test follow-up service
node scripts/test-followups.js

# Test cron endpoint
curl -X POST -H "Authorization: Bearer your-secret" http://localhost:3000/api/cron/followups

# Test manual processing
curl -X POST http://localhost:3000/api/followups
```

### Debug Mode
Set `FOLLOWUP_DEBUG=1` to enable detailed logging.

## Monitoring

### Dashboard Features
- Real-time follow-up status display
- Timeline view showing follow-up progression
- Toast notifications for follow-up events
- Manual follow-up processing button

### Logs
- All follow-up attempts are logged
- Errors are stored in `lastFollowUpError` field
- Email logs are created for each sent email

## Error Handling

### Transaction Safety
- All database operations are wrapped in transactions
- If email sending fails, database changes are rolled back
- Contact eligibility is re-checked inside transactions

### Error Recovery
- Failed contacts are retried in the next cron run
- Errors are logged to the contact record
- System continues processing other contacts if one fails

## Security

### Cron Authentication
- Cron endpoint requires `Authorization: Bearer <CRON_SECRET>` header
- Set `CRON_SECRET` environment variable for security

### Rate Limiting
- Batch processing limits concurrent operations
- Configurable batch size prevents system overload

## Troubleshooting

### Common Issues

1. **Follow-ups not sending**
   - Check if `followUpsEnabled` is true in settings
   - Verify cron job is running
   - Check contact eligibility criteria

2. **Duplicate follow-ups**
   - System is designed to prevent duplicates
   - Check for race conditions in cron job timing

3. **Email sending failures**
   - Verify email credentials
   - Check SMTP settings
   - Review error logs in contact records

### Debug Commands
```bash
# Check follow-up status
curl http://localhost:3000/api/followups

# Test manual processing
curl -X POST http://localhost:3000/api/followups

# Check specific contact
# (Use dashboard or database query)
```

## Performance

### Optimization
- Batch processing reduces database load
- Transaction safety prevents data corruption
- Idempotency prevents duplicate processing

### Scaling
- Increase `FOLLOWUP_BATCH_SIZE` for higher throughput
- Consider multiple cron jobs for very large contact lists
- Monitor database performance with large datasets

## Future Enhancements

- Custom follow-up templates
- A/B testing for follow-up content
- Advanced scheduling rules
- Integration with external CRM systems
- Analytics and reporting dashboard
