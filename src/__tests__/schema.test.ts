import { describe, it, expect } from "vitest";
import { ZodError } from "zod";
import { LinkedInProfileSchema, ExperienceSchema } from "../schema.js";
import type { LinkedInProfile } from "../schema.js";

const validExperience = {
  title: "Senior Engineer",
  company: "Acme Corp",
  startDate: "2020-03",
  endDate: "2023-11",
  description: "Built distributed systems.",
};

const validProfile: LinkedInProfile = {
  fullName: "Jane Doe",
  currentTitle: "Staff Engineer",
  company: "Tech Co",
  profileImage: "https://media.licdn.com/dms/image/jane.jpg",
  location: "San Francisco, CA",
  experiences: [validExperience],
};

// ─── ExperienceSchema ─────────────────────────────────────────────────────────

describe("ExperienceSchema", () => {
  it("accepts a fully populated experience", () => {
    expect(() => ExperienceSchema.parse(validExperience)).not.toThrow();
  });

  it("accepts an experience with only required fields", () => {
    expect(() =>
      ExperienceSchema.parse({ title: "Engineer", company: "Startup" })
    ).not.toThrow();
  });

  it("rejects an experience missing title", () => {
    expect(() =>
      ExperienceSchema.parse({ company: "Acme" })
    ).toThrow(ZodError);
  });

  it("rejects an experience missing company", () => {
    expect(() =>
      ExperienceSchema.parse({ title: "Engineer" })
    ).toThrow(ZodError);
  });

  it("rejects an experience with an empty title", () => {
    expect(() =>
      ExperienceSchema.parse({ title: "", company: "Acme" })
    ).toThrow(ZodError);
  });

  it("rejects an experience with an empty company", () => {
    expect(() =>
      ExperienceSchema.parse({ title: "Engineer", company: "" })
    ).toThrow(ZodError);
  });
});

// ─── LinkedInProfileSchema ────────────────────────────────────────────────────

describe("LinkedInProfileSchema", () => {
  it("accepts a fully populated valid profile", () => {
    const result = LinkedInProfileSchema.parse(validProfile);
    expect(result.fullName).toBe("Jane Doe");
    expect(result.experiences).toHaveLength(1);
  });

  it("accepts a profile without optional profileImage", () => {
    const { profileImage: _, ...noImage } = validProfile;
    expect(() => LinkedInProfileSchema.parse(noImage)).not.toThrow();
  });

  it("accepts a profile with an empty experiences array", () => {
    expect(() =>
      LinkedInProfileSchema.parse({ ...validProfile, experiences: [] })
    ).not.toThrow();
  });

  it("accepts a profile with multiple experiences", () => {
    const profile = {
      ...validProfile,
      experiences: [
        validExperience,
        { title: "Junior Dev", company: "Old Startup", startDate: "2018-01", endDate: "2020-02" },
      ],
    };
    const result = LinkedInProfileSchema.parse(profile);
    expect(result.experiences).toHaveLength(2);
  });

  it("rejects a profile with a non-URL profileImage", () => {
    expect(() =>
      LinkedInProfileSchema.parse({ ...validProfile, profileImage: "not-a-url" })
    ).toThrow(ZodError);
  });

  it("rejects a profile missing fullName", () => {
    const { fullName: _, ...noName } = validProfile;
    expect(() => LinkedInProfileSchema.parse(noName)).toThrow(ZodError);
  });

  it("rejects a profile with an empty fullName", () => {
    expect(() =>
      LinkedInProfileSchema.parse({ ...validProfile, fullName: "" })
    ).toThrow(ZodError);
  });

  it("rejects a profile missing currentTitle", () => {
    const { currentTitle: _, ...noTitle } = validProfile;
    expect(() => LinkedInProfileSchema.parse(noTitle)).toThrow(ZodError);
  });

  it("rejects a profile missing company", () => {
    const { company: _, ...noCompany } = validProfile;
    expect(() => LinkedInProfileSchema.parse(noCompany)).toThrow(ZodError);
  });

  it("rejects a profile missing location", () => {
    const { location: _, ...noLocation } = validProfile;
    expect(() => LinkedInProfileSchema.parse(noLocation)).toThrow(ZodError);
  });

  it("rejects a profile where experiences is not an array", () => {
    expect(() =>
      LinkedInProfileSchema.parse({ ...validProfile, experiences: "many" })
    ).toThrow(ZodError);
  });

  it("rejects a profile with an invalid experience entry inside the array", () => {
    expect(() =>
      LinkedInProfileSchema.parse({
        ...validProfile,
        experiences: [{ title: "Dev" }], // missing company
      })
    ).toThrow(ZodError);
  });

  it("strips unknown top-level keys (strict passthrough)", () => {
    const result = LinkedInProfileSchema.parse({
      ...validProfile,
      unknownField: "should be stripped",
    });
    expect((result as Record<string, unknown>).unknownField).toBeUndefined();
  });
});
