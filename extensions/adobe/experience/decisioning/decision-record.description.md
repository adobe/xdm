# ExD Decision Record

This field group extends XDM ExperienceEvent with a retrospective record of one ExD decision request. Each event records the correlation identifiers supplied by the caller, the bounded request context, the per-offer-item selection and disqualification results for every evaluated decision policy and selection strategy, and the pruned Edge Lookup Service (ELS) values supplied to evaluation.

The properties appear in Experience Platform's XED representation as:

```json
{
  "_experience": {
    "decisioning": {
      "decisionRecord": {
        "exdRequestID": "exd-request-example-001",
        "decisionPolicyIDs": ["policy-example-001"],
        "correlationIDs": { "campaignID": "campaign-example-001" },
        "contextData": { "json": "{\"action\":{\"channel\":\"email\"}}" },
        "decisionDetails": {
          "policyResults": [
            {
              "decisionPolicyID": "policy-example-001",
              "selectionStrategyResults": [
                {
                  "selectionStrategyID": "strategy-example-001",
                  "offerItemResults": [
                    {
                      "offerItemID": "offer-silver-reward",
                      "result": "selected",
                      "elsReferences": [{ "snapshotID": "els-snapshot-001" }]
                    }
                  ]
                }
              ]
            }
          ]
        },
        "elsData": {
          "fetchStatus": "success",
          "records": [
            {
              "snapshotID": "els-snapshot-001",
              "datasetID": "675b68de81b1c92ab9534d86",
              "lookupStatus": "found"
            }
          ]
        }
      }
    }
  }
}
```

The event's `timestamp` is the decision time, not the write or ingestion time.

`exdRequestID` is the only required property. It joins the decision record to the separate decision profile snapshot (`_experience.decisioning.exdRequestID` on the profile snapshot) and to proposition interaction events. All other properties are optional so that a record is not rejected when a detail is unavailable.

Decision record writers must exclude profile identities and profile attributes, including from `contextData.json`, `elsData.records[].lookupKey`, and `elsData.records[].attributesJSON`. This is a producer obligation, not a guarantee enforced by the schema: opaque strings, including serialized JSON, can carry identities and profile attributes. Profile identity and the pruned profile attributes used by the decision belong in the separate decision profile snapshot. The ExperienceEvent class includes `identityMap`; a decision record writer must leave it empty.

`contextData.json` and `elsData.records[].attributesJSON` are JSON values serialized as strings, so tenant-defined paths and value types are preserved without adding them to the schema. Decision record writers prune and size-bound `contextData.json` and `attributesJSON` and set `isComplete` to `false` when ELS capture is incomplete; the schema does not enforce a size limit.

`elsData.records[].attributesJSON` carries the pruned ELS data captured for the decision, not every attribute in the source record. Captured values preserve explicit `null` values as distinct from absent keys. An absent serialized field does not establish whether it was required by an expression or was not captured, especially when the lookup failed or capture was incomplete. `isComplete` describes completeness of capture for the decision's referenced attributes, not coverage of all source attributes, and must be interpreted together with `lookupStatus`; it does not identify which absent fields were required by an expression.

Each ELS record is stored once per decision and is referenced from the offer item results that used it through `elsReferences[].snapshotID`. `fetchedAt` is the time the decisioning service captured the record, not an ELS source version.

`disqualificationReason.type` identifies which of the other reason properties apply:

- `eligibilityRule`: `eligibilityRuleID`, `eligibilityRuleEtag`
- `frequencyCap`: `configIndex`, `counterID`, `counterValue`, `limit`, `event`, `placement`
- `decisionPolicyItemCountLimit`: `itemCount`

`result`, `component`, `stage`, `ranking.type`, `disqualificationReason.type`, `fetchStatus`, and `lookupStatus` are open enumerations: the documented values are known, and further values may be added.
