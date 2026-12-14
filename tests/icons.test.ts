import { describe, it, expect } from "vitest";
import { getIcon, iconNameForLabel } from "../src/lib/icons";

describe("getIcon", () => {
  it("returns a filled brand icon from simple-icons", () => {
    const i = getIcon("python");
    expect(i?.mode).toBe("fill");
    expect(i?.body).toContain("<path");
    expect(i?.viewBox).toBe("0 0 24 24");
  });
  it("returns a stroked UI icon from lucide with the lucide: prefix", () => {
    const i = getIcon("lucide:sun");
    expect(i?.mode).toBe("stroke");
    expect(i?.body.length).toBeGreaterThan(10);
  });
  it("has hand-supplied icons for brands simple-icons no longer ships", () => {
    expect(getIcon("linkedin")).not.toBeNull();
    expect(getIcon("aws")).not.toBeNull();
  });
  it("returns null for an unknown name", () => {
    expect(getIcon("does-not-exist")).toBeNull();
    expect(getIcon("lucide:does-not-exist")).toBeNull();
  });
});

describe("iconNameForLabel", () => {
  const tiles = ["Python", "TypeScript", "Go", "Rust", "AWS", "Kubernetes", "Kafka", "PostgreSQL", "Docker", "Terraform", "Airflow", "Redis"];
  it("maps every stack tile label to a resolvable icon", () => {
    for (const label of tiles) {
      const name = iconNameForLabel(label);
      expect(name, label).not.toBeNull();
      expect(getIcon(name!), label).not.toBeNull();
    }
  });
  it("maps variants to the same icon", () => {
    expect(iconNameForLabel("AWS EKS")).toBe(iconNameForLabel("AWS"));
    expect(iconNameForLabel("Apache Kafka")).toBe(iconNameForLabel("Kafka"));
    expect(iconNameForLabel("Django REST")).toBe(iconNameForLabel("Django"));
  });
  it("returns null for labels without an icon", () => {
    expect(iconNameForLabel("Camoufox")).toBeNull();
  });
});
