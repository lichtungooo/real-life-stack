// Was steckt in einem Stück des Baus? Ordnet jedes Byte über die Source-Map
// seiner Quelle zu und zählt je Paket oder je Datei.
//
//   cd apps/reference && npx vite build --sourcemap --outDir ../../td-tools/.stuecke --emptyOutDir
//   node td-tools/stueck-inhalt.cjs                    # größtes Stück, je Paket
//   node td-tools/stueck-inhalt.cjs --dateien          # je Datei
//   node td-tools/stueck-inhalt.cjs --dateien td-core  # nur Zeilen mit „td-core“
//
// Messen statt raten (Skill td-performance): Am 04.10.2026 zeigte es, dass
// das Spiel 15 KB im Hauptteil belegte; nachgeladen stand der Hauptteil
// wieder bei 1985 statt 1999 KB.

const fs = require("fs")
const path = require("path")

const REPO = path.resolve(__dirname, "..")
const ORDNER = path.join(__dirname, ".stuecke", "assets")
const pnpm = path.join(REPO, "node_modules", ".pnpm")
const sm = fs.readdirSync(pnpm).find((d) => d.startsWith("source-map-js@"))
if (!sm) throw new Error("source-map-js fehlt in node_modules/.pnpm")
const { SourceMapConsumer } = require(path.join(pnpm, sm, "node_modules", "source-map-js"))

const args = process.argv.slice(2)
const jeDatei = args.includes("--dateien")
const filter = args.find((a) => !a.startsWith("--"))
if (!fs.existsSync(ORDNER)) throw new Error(`Kein Bau mit Source-Maps in ${ORDNER}; Aufruf oben im Kopf`)
const stuecke = fs.readdirSync(ORDNER).filter((f) => f.endsWith(".js") && fs.existsSync(path.join(ORDNER, f + ".map")))
const datei = path.join(ORDNER, stuecke.sort((a, b) => fs.statSync(path.join(ORDNER, b)).size - fs.statSync(path.join(ORDNER, a)).size)[0])

const zeilen = fs.readFileSync(datei, "utf8").split("\n")
const c = new SourceMapConsumer(JSON.parse(fs.readFileSync(datei + ".map", "utf8")))
const je = new Map()
let letzte = null
c.eachMapping((m) => {
  if (letzte) {
    const z = zeilen[letzte.generatedLine - 1] ?? ""
    const ende = m.generatedLine === letzte.generatedLine ? m.generatedColumn : z.length
    const s = letzte.source ?? "(ohne Quelle)"
    je.set(s, (je.get(s) ?? 0) + Buffer.byteLength(z.slice(letzte.generatedColumn, ende)))
  }
  letzte = m
})

const name = (s) => {
  const npm = s.match(/node_modules\/\.pnpm\/([^/]+)\//)
  if (npm) return "npm:" + npm[1].replace(/@[\d.]+.*$/, "")
  const eigen = s.match(/(packages|apps)\/([^/]+)\/(?:dist\/)?(?:src\/)?(.*)/)
  if (eigen) return `${eigen[1]}/${eigen[2]}` + (jeDatei ? `/${eigen[3]}` : "")
  return s
}
const summe = new Map()
for (const [s, n] of je) summe.set(name(s), (summe.get(name(s)) ?? 0) + n)
const gesamt = [...summe.values()].reduce((a, b) => a + b, 0)
console.log(`${path.basename(datei)}: ${Math.round(fs.statSync(datei).size / 1024)} KB, zugeordnet ${Math.round(gesamt / 1024)} KB`)
for (const [k, n] of [...summe].sort((a, b) => b[1] - a[1]).filter(([k]) => !filter || k.includes(filter)).slice(0, 40)) {
  console.log(String(Math.round(n / 1024)).padStart(6), "KB", k)
}
