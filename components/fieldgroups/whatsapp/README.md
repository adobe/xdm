# WhatsApp Business Messaging Webhook

This field group preserves the nested inbound webhook payload. Property names
retain Meta's snake_case spelling with the `xdm:` namespace prefix.

## Flow (form) completions

A completed Flow arrives as `messages[].type = "interactive"` with
`interactive.type = "nfm_reply"`. Its `nfm_reply` object contains `name`, `body`,
and `response_json`. The last field is a **JSON-encoded string**, not an object.
Preserve its embedded keys and values unchanged, without `xdm:` prefixes. Form
fields are defined by the Flow or its endpoint; they are not a fixed XDM object.
The `body` value (`"Sent"`) is a display acknowledgement, not the submitted data.

Meta does not include a Flow ID in this response. `context.id` references the
outbound Flow request message. A producer can also include a custom identifier
or `flow_token` inside `response_json`; neither is required by this field group.
Flow lifecycle and performance notifications (`field = "flows"`) are separate
from user message completions and are not introduced by this change.

## Carousel quick replies

A media card carousel template's quick-reply selection uses the existing
`messages[].type = "button"` and `button.{payload,text}`. This differs from an
interactive message's `interactive.button_reply`. `context.id` correlates the
reply to the outbound template message, not to an individual card.

The button payload is sender-defined. Encode a product/card identifier there
if downstream consumers need it. Meta does not provide a separate carousel card
index or outbound card content in this inbound reply. In particular, do not
invent a `type = "carousel"` inbound message or `carousel.cards` property.
This schema does not capture URL/phone-button activity; orders completed on an
external website do not generate WhatsApp order webhooks.

## Four-profile acceptance fixtures

All identities and message IDs below are synthetic. Each example has one sender
and timestamps within the same 30-minute window.

| Example                           | Sender        | Message sequence                                  |
| --------------------------------- | ------------- | ------------------------------------------------- |
| `whatsapp-webhook.example.2.json` | `15550100101` | Flow completion only                              |
| `whatsapp-webhook.example.3.json` | `15550100102` | Carousel quick reply only                         |
| `whatsapp-webhook.example.4.json` | `15550100103` | Text, Flow completion, text                       |
| `whatsapp-webhook.example.5.json` | `15550100104` | Text, Flow completion, carousel quick reply, text |

These are landing-schema fixtures, **not conversation lookup responses**.
Downstream ingestion must explicitly support `nfm_reply` and template `button`
messages; a text-only reader will discard them. Conversation-lookup acceptance
must verify each sender independently, preserve the submitted form data and
selected button payload/label, retain `context.id` for correlation, and order
messages by timestamp. No new serving-response format is specified here.

The invalid example verifies that `response_json` cannot be an object. The
valid Flow examples also demonstrate non-string submitted values and a response
without `flow_token`.

## Meta references

- [Flows webhooks](https://developers.facebook.com/documentation/business-messaging/whatsapp/flows/guides/flowswebhooks)
- [Media card carousel templates](https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/marketing-templates/media-card-carousel-templates)
