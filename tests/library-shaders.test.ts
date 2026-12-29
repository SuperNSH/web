import { expect, test } from "bun:test";
import { libraryIdentities } from "#src/lib/library-identity";
import { libraryShader, shaderLibraries } from "#src/lib/library-shaders";

test("every library has its own shader and no shader is left over", () => {
  expect([...shaderLibraries].sort()).toEqual(libraryIdentities.map((library) => library.slug).sort());
  expect(new Set(shaderLibraries.map(libraryShader)).size).toBe(shaderLibraries.length);
});

test("an unknown library fails the build", () => {
  expect(() => libraryShader("missing")).toThrow("No shader for: missing");
});
