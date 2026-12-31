import React from "react";
import perFamilyAppEffect from "~/generated/appEffect";

export default function FamilyAppEffects() {
  return (
    <>
      {Object.entries(perFamilyAppEffect).map(([family, Effect]) => (
        <Effect key={family} />
      ))}
    </>
  );
}
