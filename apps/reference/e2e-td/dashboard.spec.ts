// Das Dashboard (DEFINITION 14.12, docs/TESTPLAN.md F5): unter Erweiterungen
// dazunehmen, die Bausteine stehen als Karten, eine angenommene Quest steht
// in der Rangliste über Quests und öffnet sich mit einem Tipp.
import { test, expect, type Page } from "@playwright/test"

const NETZ = "30455be1-a5f9-465d-8d19-a72dd8da2d83"

async function dashboardDazunehmen(page: Page) {
  await page.locator('header button[aria-haspopup="menu"], nav button[aria-haspopup="menu"]').first().click()
  await page.getByRole("menu").first().getByRole("button", { name: "trustdonation bearbeiten" }).click()
  await page.getByRole("dialog").getByText("Erweiterungen", { exact: true }).first().click()
  await page.getByRole("button", { name: "Alle Erweiterungen ansehen" }).click()
  await page.getByRole("button", { name: "Module", exact: true }).click()
  await page.getByRole("tab", { name: /^Beta/ }).click()
  await page.getByRole("button", { name: "Dashboard in den Space nehmen" }).click()
  await expect(page.getByRole("button", { name: "Dashboard aus dem Space nehmen" })).toBeVisible({ timeout: 10_000 })
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "Schliessen", exact: true }).click()
}

test.describe("F5. Das Dashboard", () => {
  test("Bausteine als Karten, Quests im Space als Rangliste", async ({ page }) => {
    const titel = `Qigong im Park ${Date.now()}`
    await page.goto(`/${NETZ}/feed?connector=local`)
    await expect(page.getByRole("button", { expanded: false }).first()).toBeVisible({ timeout: 30_000 })
    const beispiele = page.getByRole("complementary", { name: "Beispielwelt" }).getByRole("button", { name: "Beispiele ansehen" })
    await beispiele.waitFor({ state: "visible", timeout: 5_000 }).then(() => beispiele.click(), () => undefined)

    await dashboardDazunehmen(page)

    await page.goto(`/${NETZ}/map?connector=local`)
    await page.getByRole("button", { name: "Erstellen" }).click()
    await page.getByRole("button", { name: /Typ wählen/ }).click()
    await page.getByRole("menu").getByText("Quest", { exact: true }).click()
    await page.getByPlaceholder("Titel").fill(titel)
    await page.getByLabel("Tätigkeit").selectOption({ label: "Qigong" })
    await page.getByLabel("Aktive Stunden (h)").fill("1")
    await page.getByRole("button", { name: "Quest anlegen" }).click()
    await expect(page.getByRole("button", { name: "Quest anlegen" })).toBeHidden({ timeout: 15_000 })

    await page.goto(`/${NETZ}/feed?connector=local`)
    await page.getByText(titel).first().click()
    await page.locator("article[aria-label^='Quest']").getByRole("button", { name: "Quest annehmen" }).click()
    await expect(page.locator("article[aria-label^='Quest']").getByText("Du hast die Quest angenommen", { exact: false })).toBeVisible({ timeout: 10_000 })

    await page.goto(`/${NETZ}/dashboard?connector=local`)
    await expect(page.getByRole("heading", { name: /Stufe 1 im Leben/ })).toBeVisible({ timeout: 15_000 })
    for (const karte of ["Als Nächstes für dich", "Quests im Space", "Quest-Log", "Erfolge", "Charakter", "Skilltree"]) {
      await expect(page.getByRole("region", { name: karte, exact: true })).toBeVisible()
    }
    const rangliste = page.getByRole("region", { name: "Quests im Space", exact: true })
    await expect(rangliste.getByRole("button", { name: new RegExp(titel) })).toContainText("1 Mensch")
    await expect(page.getByRole("region", { name: "Quest-Log", exact: true }).getByRole("button", { name: new RegExp(titel) })).toBeVisible()

    await rangliste.getByRole("button", { name: new RegExp(titel) }).click()
    await expect(page.locator("article[aria-label^='Quest']").getByText("Du hast die Quest angenommen", { exact: false })).toBeVisible({ timeout: 10_000 })
  })
})
