# LoginDetails

The experimental [LoginDetails field group](../components/fieldgroups/experience-event/experienceevent-login-details.schema.json) captures mobile application login and logout details. It is compatible with [XDM ExperienceEvent](../components/classes/experienceevent.schema.json) and can be composed with that class independently of Consumer ExperienceEvent.

## Property mapping

Repository schemas and examples use the `xdm:` namespace and camelCase property names. The ID suffix follows the repository's acronym convention.

| Requester sample   | Standard XDM property                  |
| ------------------ | -------------------------------------- |
| `UserloginDetails` | `xdm:userLoginDetails`                 |
| `LoginId`          | `xdm:userLoginDetails.xdm:loginID`     |
| `LoginType`        | `xdm:userLoginDetails.xdm:loginType`   |
| `LoginStatus`      | `xdm:userLoginDetails.xdm:loginStatus` |
| `isLoggedOut`      | `xdm:userLoginDetails.xdm:isLoggedOut` |

The first three child fields are strings; `xdm:isLoggedOut` is a boolean. All fields and the containing object are optional, so unrelated events do not need login details. Login status and logout state are separate sibling properties, not a nested status object. Login type and status are open strings; no closed vocabulary is imposed.

The login ID is not automatically an identity descriptor or a primary identity. Producers must apply their organization's identity and personal-data handling policies before collecting usernames or email addresses.

## Examples and validation

The [login example](../components/fieldgroups/experience-event/experienceevent-login-details.example.1.json) includes all four fields. The [logout example](../components/fieldgroups/experience-event/experienceevent-login-details.example.2.json) deliberately omits the optional login status, matching the structure of the supplied logout details. Example identifiers are sanitized.

The supplied event type was `application.logOut`. The implementation requester selected `application.logout` for these examples; this is an explicit casing change, not a new enforced event-type enum. [Focused tests](../test/login-details.js) combine the examples with ExperienceEvent, retaining the supplied logout timestamp and event ID. In repository JSON-LD notation, event `_id`, `timestamp`, and `eventType` are represented as `@id`, `xdm:timestamp`, and `xdm:eventType`. Field-group example files contain only the group's properties, not the SDK's `events`/`xdm` transport envelope.

```sh
npm test -- --reporter dot
npm run lint
npm run validate
npm run incompatibility-check
```

The tests cover login and logout events, unrelated events without login details, incompatible types for each child field, and the existing Consumer ExperienceEvent example. A companion invalid example ensures a string logout flag is rejected by the standard example-validation suite.

## Integration status

[User Login Process](../components/fieldgroups/experience-event/experienceevent-user-login-details.schema.json) already provides login type and status under `xdm:userAccount`, alongside login/logout counters. LoginDetails implements the requester's distinct four-field object without changing that stable field group or interpreting its integer logout counter as a boolean.

[Consumer ExperienceEvent](../extensions/adobe/experience/consumer-experienceevent.schema.json) is deprecated. Its `meta:extends` and `allOf` are intentionally unchanged pending XDM-maintainer approval, as requested during implementation. After approval, add the LoginDetails schema ID to both lists together and verify the composed examples and generated reference. Do not silently substitute another Consumer schema or remove the deprecation.

## Publication and cross-organization verification

Source contribution is only the first stage; local validation or a repository merge does not prove availability in Experience Platform.

1. Follow [CONTRIBUTING.md](../CONTRIBUTING.md): associate an open public GitHub issue, submit a fork-based pull request, and obtain XDM editor approval. Do not publish internal ticket contents to public issues.
2. Generate reference documentation using `npm run markdown`. The repository's [CircleCI workflow](../.circleci/config.yml) generates and commits `docs/reference/` on `master`; do not include generated reference files in the schema contribution. Consumer reference integration remains pending the approval above.
3. Coordinate with XDM/Schema Registry maintainers to include the approved schema ID in the standard publication/seeding process, rather than creating a tenant-specific field group. [RELEASING.md](../RELEASING.md) describes repository snapshots; it does not document a complete production registry-seeding procedure. The [registry INT release script](../bin/xed-validation/xdm4release.sh) explicitly belongs to the registry API publish flow and is not a standalone production deployment command. The responsible maintainer, release version, environments, and exact seeding procedure must be confirmed before rollout.
4. After publication, verify in at least two distinct IMS organizations that the standard LoginDetails schema ID is discoverable, retains ExperienceEvent compatibility, and exposes the four approved property paths and types. Record the release, environment, organization-specific lookup results, and validation evidence. Organization-specific resources alone are not proof of standard cross-organization availability.
5. In each organization, compose an ExperienceEvent schema with the published field group and validate representative login/logout events and unrelated events without login details. If Consumer integration is subsequently approved, separately verify its published composition and reference documentation.

No registry publication, tenant mutation, or cross-organization availability verification is performed by this source change.
