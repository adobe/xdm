# ExD Decision Profile Snapshot Metadata

This field group extends XDM Individual Profile with correlation metadata for historical decision-profile snapshots. Compose it by reference with the applicable standard and tenant profile field groups, following the profile compatibility pattern used by Consent and Preference Details.

The properties appear in Experience Platform's XED representation as:

```json
{
  "_experience": {
    "decisioning": {
      "exdRequestID": "exd-request-example-001",
      "timestamp": "2026-11-30T18:00:00.000Z"
    }
  }
}
```

`exdRequestID` joins the snapshot to its decision record. Its name and casing match the existing proposition-interaction field `exdRequestID`.

`timestamp` is an ISO 8601 date-time string containing the associated decision's timestamp, not the snapshot capture or ingestion time.

Both properties are optional in this reusable field group so existing profile records remain valid. A historical snapshot writer must validate and populate both properties, copying the request identifier and decision timestamp from the associated decision execution.

Adding this field group alone does not determine profile-union membership or enable Real-Time Customer Profile ingestion. When the composing schema is not enabled for Real-Time Customer Profile, its fields are not added to the profile union; ingestion also depends on the dataset's Profile enablement. For separate historical snapshots that should not update live profiles, leave both the schema and dataset disabled for Profile ingestion. Preserve snapshots as historical records rather than overwriting a live profile's last-decision attributes.
