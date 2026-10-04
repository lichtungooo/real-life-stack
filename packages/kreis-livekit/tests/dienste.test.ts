/** Die Kreis-Dienste unter der Domain der App (Timo, 04.10.2026: kreis.wir.ooo ist weg). */
import { describe, expect, it } from "vitest"
import { KREIS_DOMAINS, kreisDienste } from "../src/index"

describe("Kreis-Dienste", () => {
  it("unter trustdonation.org und wir.ooo die eigene Domain", () => {
    expect(kreisDienste("trustdonation.org")).toEqual({
      serverUrl: "wss://trustdonation.org",
      tokenUrl: "https://trustdonation.org/kreis/token",
      mitschriftUrl: "wss://trustdonation.org/kreis/mitschrift",
    })
    expect(kreisDienste("wir.ooo").tokenUrl).toBe("https://wir.ooo/kreis/token")
  })

  it("auf dem eigenen Rechner und anderswo die von trustdonation.org", () => {
    expect(kreisDienste("localhost:5173").serverUrl).toBe("wss://trustdonation.org")
    expect(kreisDienste(null).mitschriftUrl).toBe("wss://trustdonation.org/kreis/mitschrift")
  })

  it("kreis.wir.ooo steht nirgends mehr", () => {
    expect(KREIS_DOMAINS).not.toContain("kreis.wir.ooo")
    expect(JSON.stringify(kreisDienste("kreis.wir.ooo"))).not.toContain("kreis.wir.ooo")
  })
})
