const assert = require("assert");
const Ajv = require("ajv");
const fs = require("fs");
const path = require("path");

const readJson = filename =>
  JSON.parse(fs.readFileSync(path.join(__dirname, "..", filename), "utf8"));
const schema = readJson(
  "extensions/adobe/experience/decisioning/profile-exd.schema.json"
);
const example = readJson(
  "extensions/adobe/experience/decisioning/profile-exd.example.1.json"
);
const requestId = "https://ns.adobe.com/experience/decisioning/exdRequestID";
const timestamp = "https://ns.adobe.com/experience/decisioning/timestamp";
const assertDefinedKeys = profile => {
  Object.keys(profile).forEach(key => {
    assert(
      Object.prototype.hasOwnProperty.call(
        schema.definitions["profile-exd"].properties,
        key
      ),
      "Undefined example property: " + key
    );
  });
};

describe("ExD profile snapshot metadata", () => {
  const ajv = new Ajv({ allErrors: true });
  [
    "components/classes/profile.schema.json",
    "components/behaviors/record.schema.json",
    "components/datatypes/extensible.schema.json",
    "components/datatypes/auditing/auditable.schema.json",
    "components/datatypes/external/repo/common.schema.json",
    "components/fieldgroups/profile/profile-consents.schema.json",
    "components/datatypes/consent/consent-preferences.schema.json"
  ].forEach(filename => ajv.addSchema(readJson(filename)));
  ajv.addSchema(schema);
  const validate = ajv.compile({
    allOf: [
      { $ref: "https://ns.adobe.com/xdm/context/profile" },
      { $ref: "https://ns.adobe.com/xdm/mixins/profile-consents" },
      { $ref: schema.$id }
    ]
  });

  it("uses only schema-defined example keys with the event-side request casing", () => {
    const eventSchema = readJson(
      "extensions/adobe/experience/decisioning/experienceevent-proposition-interaction.schema.json"
    );
    assert(
      Object.prototype.hasOwnProperty.call(
        eventSchema.definitions["decisioning-experienceevent-all"].properties,
        requestId
      )
    );
    assert.deepStrictEqual(
      Object.keys(schema.definitions["profile-exd"].properties).sort(),
      [requestId, timestamp].sort()
    );
    assertDefinedKeys(example);
  });

  it("detects unknown and miscased keys even when AJV accepts them", () => {
    const miscased = { ...example };
    miscased["https://ns.adobe.com/experience/decisioning/exdRequestId"] =
      miscased[requestId];
    delete miscased[requestId];
    const unknown = { ...example, "xdm:unknownProperty": "unexpected" };
    [miscased, unknown].forEach(profile => {
      assert.strictEqual(
        validate(profile),
        true,
        ajv.errorsText(validate.errors)
      );
      assert.throws(
        () => assertDefinedKeys(profile),
        /Undefined example property/
      );
    });
  });

  it("validates the example in a composed profile schema", () => {
    assert.strictEqual(
      validate(example),
      true,
      ajv.errorsText(validate.errors)
    );
  });

  it("allows profiles without either or both metadata properties", () => {
    [
      {},
      { [requestId]: example[requestId] },
      { [timestamp]: example[timestamp] }
    ].forEach(profile => {
      assert.strictEqual(
        validate(profile),
        true,
        ajv.errorsText(validate.errors)
      );
    });
  });

  it("rejects non-string request identifiers", () => {
    [123, null].forEach(value => {
      assert.strictEqual(validate({ ...example, [requestId]: value }), false);
    });
  });

  it("rejects non-string and malformed decision timestamps", () => {
    [123, null, "not-a-timestamp"].forEach(value => {
      assert.strictEqual(validate({ ...example, [timestamp]: value }), false);
    });
  });

  it("preserves profile and consent validation when composed", () => {
    const profile = {
      "@id": "profile-snapshot-example-001",
      "xdm:personID": "profile-example-001",
      "xdm:consents": { "xdm:collect": { "xdm:val": "y" } },
      ...example
    };
    assert.strictEqual(
      validate(profile),
      true,
      ajv.errorsText(validate.errors)
    );
    profile["xdm:consents"]["xdm:collect"]["xdm:val"] = "invalid";
    assert.strictEqual(validate(profile), false);
  });
});
