/**
 * Ein Bild fürs Profil verkleinern, mit seinem Seitenverhältnis.
 *
 * Antons `resizeImage` schneidet quadratisch zu, das passt für ein Logo und
 * nicht für eine Bildfläche. Hier bleibt das Verhältnis, die längere Seite
 * wird auf `maxBreite` gebracht, und das Ergebnis ist WebP als Daten-URL.
 * Ein Bild von drei Megabyte wird so zu rund hundert Kilobyte, und die App
 * lädt beim Start kein Foto in voller Größe (Startlast, siehe td-performance).
 *
 * SVG bleibt, wie es ist: verlustfrei und ohnehin klein.
 */
export function bildVerkleinern(datei: File, maxBreite = 1200, qualitaet = 0.82): Promise<string> {
  if (datei.type === "image/svg+xml") {
    return new Promise((ok, nein) => {
      const leser = new FileReader()
      leser.onload = () => ok(leser.result as string)
      leser.onerror = () => nein(new Error("SVG ließ sich nicht lesen"))
      leser.readAsDataURL(datei)
    })
  }
  return new Promise((ok, nein) => {
    const bild = new Image()
    const url = URL.createObjectURL(datei)
    bild.onload = () => {
      URL.revokeObjectURL(url)
      const faktor = Math.min(1, maxBreite / Math.max(bild.width, bild.height))
      const leinwand = document.createElement("canvas")
      leinwand.width = Math.round(bild.width * faktor)
      leinwand.height = Math.round(bild.height * faktor)
      const ctx = leinwand.getContext("2d")
      if (!ctx) {
        nein(new Error("Kein Zeichenkontext"))
        return
      }
      ctx.drawImage(bild, 0, 0, leinwand.width, leinwand.height)
      ok(leinwand.toDataURL("image/webp", qualitaet))
    }
    bild.onerror = () => {
      URL.revokeObjectURL(url)
      nein(new Error("Bild ließ sich nicht lesen"))
    }
    bild.src = url
  })
}
