const assert = require("assert");
const Ajv = require("ajv");
const fs = require("fs");
const path = require("path");

const readJson = filename =>
  JSON.parse(fs.readFileSync(path.join(__dirname, "..", filename), "utf8"));
const dir = "extensions/adobe/experience/decisioning/";
const schema = readJson(dir + "decision-record.schema.json");
const examples = [1, 2].map(n =>
  readJson(dir + "decision-record.example." + n + ".json")
);
const decisionRecord =
  "https://ns.adobe.com/experience/decisioning/decisionRecord";

const assertDefinedKeys = (value, definition) => {
  if (Array.isArray(value)) {
    value.forEach(item => assertDefinedKeys(item, definition.items));
  } else if (value !== null && typeof value === "object") {
    Object.keys(value).forEach(key => {
      assert(
        Object.prototype.hasOwnProperty.call(definition.properties || {}, key),
        "Undefined example property: " + key
      );
      assertDefinedKeys(value[key], definition.properties[key]);
    });
  }
};

const toEvent = example => ({
  "@id": "ae8bf67b-a514-4884-9a7c-f6993dd9a63f",
  "xdm:timestamp": "2026-11-14T00:40:00.000Z",
  ...JSON.parse(JSON.stringify(example))
});

// JSON Schema cannot express that snapshot IDs are unique and that references resolve.
const assertElsReferencesResolve = example => {
  const record = example[decisionRecord];
  const snapshotIDs = ((record["xdm:elsData"] || {})["xdm:records"] || []).map(
    els => els["xdm:snapshotID"]
  );
  assert.strictEqual(
    new Set(snapshotIDs).size,
    snapshotIDs.length,
    "Duplicate ELS snapshot ID"
  );
  (
    (record["xdm:decisionDetails"] || {})["xdm:policyResults"] || []
  ).forEach(policy =>
    (policy["xdm:selectionStrategyResults"] || []).forEach(strategy =>
      (strategy["xdm:offerItemResults"] || []).forEach(item =>
        (item["xdm:elsReferences"] || []).forEach(reference =>
          assert(
            snapshotIDs.includes(reference["xdm:snapshotID"]),
            "Unresolved ELS snapshot ID: " + reference["xdm:snapshotID"]
          )
        )
      )
    )
  );
};

describe("ExD decision record", () => {
  const ajv = new Ajv({ allErrors: true });
  [
    "components/classes/experienceevent.schema.json",
    "components/behaviors/time-series.schema.json",
    "components/datatypes/extensible.schema.json",
    "components/fieldgroups/shared/identitymap.schema.json",
    "components/datatypes/identityitem.schema.json"
  ].forEach(filename => ajv.addSchema(readJson(filename)));
  ajv.addSchema(schema);
  const validate = ajv.compile({
    allOf: [
      { $ref: "https://ns.adobe.com/xdm/context/experienceevent" },
      { $ref: schema.$id }
    ]
  });

  examples.forEach((example, index) => {
    it("uses only schema-defined keys in example " + (index + 1), () => {
      assertDefinedKeys(example, schema.definitions["decision-record"]);
    });

    it("validates example " + (index + 1) + " in a composed event", () => {
      assert.strictEqual(
        validate(toEvent(example)),
        true,
        ajv.errorsText(validate.errors)
      );
    });

    it(
      "resolves ELS references to unique records in example " + (index + 1),
      () => {
        assertElsReferencesResolve(example);
      }
    );
  });

  it("detects unresolved ELS references and duplicate snapshot IDs", () => {
    const unresolved = JSON.parse(JSON.stringify(examples[1]));
    unresolved[decisionRecord]["xdm:decisionDetails"]["xdm:policyResults"][0][
      "xdm:selectionStrategyResults"
    ][0]["xdm:offerItemResults"][1]["xdm:elsReferences"][0]["xdm:snapshotID"] =
      "els-snapshot-999";
    assert.throws(
      () => assertElsReferencesResolve(unresolved),
      /Unresolved ELS snapshot ID/
    );

    const duplicate = JSON.parse(JSON.stringify(examples[1]));
    duplicate[decisionRecord]["xdm:elsData"]["xdm:records"][1][
      "xdm:snapshotID"
    ] = "els-snapshot-001";
    assert.throws(
      () => assertElsReferencesResolve(duplicate),
      /Duplicate ELS snapshot ID/
    );
  });

  it("rejects captured attribute paths that are not an array of strings", () => {
    const notArray = toEvent(examples[1]);
    notArray[decisionRecord]["xdm:elsData"]["xdm:records"][0][
      "xdm:capturedAttributePaths"
    ] = "/_cjmstage/ride_wait_time";
    assert.strictEqual(validate(notArray), false);

    const notString = toEvent(examples[1]);
    notString[decisionRecord]["xdm:elsData"]["xdm:records"][0][
      "xdm:capturedAttributePaths"
    ] = [{ path: "/_cjmstage/ride_wait_time" }];
    assert.strictEqual(validate(notString), false);
  });

  it("detects unknown and miscased keys even when AJV accepts them", () => {
    const miscased = JSON.parse(JSON.stringify(examples[0]));
    miscased[decisionRecord]["xdm:exdRequestId"] =
      miscased[decisionRecord]["xdm:exdRequestID"];
    const nested = JSON.parse(JSON.stringify(examples[0]));
    nested[decisionRecord]["xdm:decisionDetails"]["xdm:policyResults"][0][
      "xdm:unknownProperty"
    ] = "unexpected";
    const unknown = JSON.parse(JSON.stringify(examples[0]));
    unknown["xdm:unknownProperty"] = "unexpected";

    [miscased, nested, unknown].forEach(example => {
      assert.strictEqual(
        validate(toEvent(example)),
        true,
        ajv.errorsText(validate.errors)
      );
      assert.throws(
        () => assertDefinedKeys(example, schema.definitions["decision-record"]),
        /Undefined example property/
      );
    });
  });

  it("allows a record with only the request identifier", () => {
    const event = toEvent({
      [decisionRecord]: { "xdm:exdRequestID": "exd-request-example-001" }
    });
    assert.strictEqual(validate(event), true, ajv.errorsText(validate.errors));
  });

  it("accepts values outside the documented enumerations", () => {
    const event = toEvent(examples[1]);
    event[decisionRecord]["xdm:elsData"]["xdm:fetchStatus"] = "partial";
    assert.strictEqual(validate(event), true, ajv.errorsText(validate.errors));
  });

  it("rejects a record without the request identifier", () => {
    const event = toEvent(examples[0]);
    delete event[decisionRecord]["xdm:exdRequestID"];
    assert.strictEqual(validate(event), false);
  });

  it("rejects a malformed fetchedAt", () => {
    const event = toEvent(examples[1]);
    event[decisionRecord]["xdm:elsData"]["xdm:records"][0]["xdm:fetchedAt"] =
      "not-a-timestamp";
    assert.strictEqual(validate(event), false);
  });

  it("rejects a rank below 1", () => {
    const event = toEvent(examples[0]);
    event[decisionRecord]["xdm:decisionDetails"]["xdm:policyResults"][0][
      "xdm:selectionStrategyResults"
    ][0]["xdm:offerItemResults"][0]["xdm:rank"] = 0;
    assert.strictEqual(validate(event), false);
  });

  it("rejects objects in place of serialized JSON strings", () => {
    const context = toEvent(examples[0]);
    context[decisionRecord]["xdm:contextData"]["xdm:json"] = {
      action: { channel: "email" }
    };
    assert.strictEqual(validate(context), false);

    const els = toEvent(examples[1]);
    els[decisionRecord]["xdm:elsData"]["xdm:records"][0][
      "xdm:attributesJSON"
    ] = { _cjmstage: { ride_wait_time: 25 } };
    assert.strictEqual(validate(els), false);
  });
});
