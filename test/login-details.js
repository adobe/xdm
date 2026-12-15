const assert = require("assert");
const Ajv = require("ajv");
const fs = require("fs");
const $ = require("shelljs");

describe("LoginDetails", () => {
  let validator;
  let validateEvent;
  let validateDetails;
  const schemaID =
    "https://ns.adobe.com/xdm/context/experienceevent-login-details";
  const examplePath =
    "components/fieldgroups/experience-event/experienceevent-login-details";

  before(() => {
    validator = new Ajv({ allErrors: true, extendRefs: true });
    $.find("schemas", "components", "extensions")
      .filter(name => /\.schema\.json$/.test(name))
      .forEach(name => {
        validator.addSchema(JSON.parse(fs.readFileSync(name, "utf8")));
      });
    validateDetails = validator.getSchema(schemaID);
    validateEvent = validator.compile({
      allOf: [
        { $ref: "https://ns.adobe.com/xdm/context/experienceevent" },
        { $ref: schemaID }
      ]
    });
  });

  [
    { example: 1, eventType: "application.login" },
    { example: 2, eventType: "application.logout" }
  ].forEach(({ example, eventType }) => {
    it(`validates an ${eventType} ExperienceEvent`, () => {
      const details = JSON.parse(
        fs.readFileSync(`${examplePath}.example.${example}.json`, "utf8")
      );
      const event = Object.assign(
        {
          "@id": "2E9D39C9-F877-4479-B2A5-615D49EC8DF9",
          "xdm:timestamp": "2026-12-03T19:53:04.503Z",
          "xdm:eventType": eventType
        },
        details
      );
      assert.equal(
        validateEvent(event),
        true,
        validator.errorsText(validateEvent.errors)
      );
    });
  });

  it("does not require login details on unrelated ExperienceEvents", () => {
    assert.equal(
      validateEvent({
        "@id": "unrelated-event",
        "xdm:timestamp": "2026-12-03T19:53:04.503Z",
        "xdm:eventType": "application.launch"
      }),
      true,
      validator.errorsText(validateEvent.errors)
    );
  });

  it("keeps the existing Consumer ExperienceEvent example valid", () => {
    const example = JSON.parse(
      fs.readFileSync(
        "extensions/adobe/experience/consumer-experienceevent.example.1.json",
        "utf8"
      )
    );
    assert.equal(
      validator.validate(
        "https://ns.adobe.com/experience/consumer-experienceevent",
        example
      ),
      true,
      validator.errorsText()
    );
  });

  [
    { field: "xdm:loginID", value: 123 },
    { field: "xdm:loginType", value: false },
    { field: "xdm:loginStatus", value: { "xdm:isLoggedOut": true } },
    { field: "xdm:isLoggedOut", value: "true" }
  ].forEach(({ field, value }) => {
    it(`rejects an incompatible type for ${field}`, () => {
      const details = { "xdm:userLoginDetails": { [field]: value } };
      assert.equal(validateDetails(details), false);
      assert(
        validateDetails.errors.some(
          error => error.keyword === "type" && error.dataPath.includes(field)
        ),
        validator.errorsText(validateDetails.errors)
      );
    });
  });
});
