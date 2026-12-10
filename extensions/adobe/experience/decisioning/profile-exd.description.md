# ExD Decision Profile Snapshot Metadata

This field group extends XDM Individual Profile with correlation metadata for historical decision-profile snapshots. Compose it by reference with the applicable standard and tenant profile field groups, following the profile compatibility pattern used by Consent and Preference Details.

The properties appear in Experience Platform's XED representation as:

```json
{
  "_experience": {
    "decisioning": {
      "exdRequestId": "exd-request-example-001",
      "timestamp": "2026-11-30T18:00:00.000Z"
    }
  }
}
```

`exdRequestId` joins the snapshot to its decision record. Preserve this spelling; it does not rename the existing proposition-interaction field `exdRequestID`.

`timestamp` is an ISO 8601 date-time string containing the associated decision's timestamp, not the snapshot capture or ingestion time.

Both properties are optional in this reusable field group so existing profile records remain valid. A historical snapshot writer must validate and populate both properties, copying the request identifier and decision timestamp from the associated decision execution.

Adding this field group does not register fields in the generated profile union. Compose it into the separate historical snapshot schema without enabling that schema or dataset for Real-Time Customer Profile ingestion. Preserve snapshots as historical records rather than overwriting a live profile's last-decision attributes.
