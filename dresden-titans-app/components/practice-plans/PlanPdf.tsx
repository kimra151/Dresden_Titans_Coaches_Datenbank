import { Document, Font, Page, pdf, StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatDay, formatMinutes } from "@/lib/training-plan";

// Helvetica steckt in jedem PDF-Programm, kennt aber nur westeuropäische Zeichen.
// Was ihr fehlt (→, ř, ł), kommt aus Geist (SIL Open Font License, Hinweis in der Datei).
Font.register({ family: "Geist", src: "/fonts/Geist-Regular.ttf" });
// Die eingebaute Silbentrennung ist englisch. Getrennt wird nur, was sonst aus der Spalte liefe.
Font.registerHyphenationCallback((word) => word.match(/.{1,24}/gu) ?? [word]);

const NAVY = "#122657";
const PRIMARY = "#3075a5";
const SLATE = "#3d5179";
const BOLD = ["Helvetica-Bold", "Geist"];

const styles = StyleSheet.create({
  page: { padding: 36, paddingBottom: 52, fontFamily: ["Helvetica", "Geist"], fontSize: 9, lineHeight: 1.4, color: NAVY },
  title: { fontFamily: BOLD, fontSize: 18, lineHeight: 1.2 },
  theme: { marginTop: 3, fontSize: 11, color: PRIMARY },
  meta: { flexDirection: "row", flexWrap: "wrap", marginTop: 10, paddingBottom: 8, borderBottomWidth: 2, borderBottomColor: NAVY },
  metaEntry: { marginRight: 22, marginBottom: 4, maxWidth: 240 },
  label: { fontFamily: BOLD, fontSize: 7, color: SLATE },
  notes: { marginTop: 10, padding: 8, backgroundColor: "#e6f4fa" },
  row: { flexDirection: "row", paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: "#d2d1d2" },
  time: { width: 72, paddingRight: 8 },
  what: { width: 130, paddingRight: 10 },
  text: { flex: 1, paddingRight: 10 },
  bold: { fontFamily: BOLD },
  muted: { color: SLATE, fontSize: 8 },
  // top statt bottom (A4 ist 842 hoch): Mit bottom und der lineHeight der Seite fehlt der render-Text im PDF
  footer: { position: "absolute", top: 808, left: 36, right: 36, textAlign: "center", fontSize: 7, color: SLATE },
});

export interface PlanPdfData {
  title: string;
  theme: string;
  team: string;
  date: string;
  startTime: string;
  duration: string;
  playerCount: string;
  courtCount: string;
  notes: string;
  totalMinutes: number;
  items: { id: string; from: string; to: string; duration: number; title: string; setup: string; cues: string }[];
}

export function PlanPdf({ plan }: { plan: PlanPdfData }) {
  const meta = [
    ["Datum", plan.date && formatDay(plan.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })],
    ["Beginn", plan.startTime],
    ["Dauer der Übungen", formatMinutes(plan.totalMinutes)],
    ["Hallenzeit", plan.duration],
    ["Team", plan.team],
    ["Spieler", plan.playerCount],
    ["Felder", plan.courtCount],
  ].filter(([, value]) => value);

  return (
    <Document title={plan.title} language="de">
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>{plan.title || "Trainingsplan"}</Text>
        {plan.theme ? <Text style={styles.theme}>{plan.theme}</Text> : null}
        <View style={styles.meta}>
          {meta.map(([label, value]) => (
            <View key={label} style={styles.metaEntry}>
              <Text style={styles.label}>{label}</Text>
              <Text>{value}</Text>
            </View>
          ))}
        </View>

        {plan.notes.trim() ? (
          <View style={styles.notes}>
            <Text style={styles.label}>Notizen</Text>
            <Text>{plan.notes}</Text>
          </View>
        ) : null}

        {/* fixed: Die Kopfzeile der Tabelle steht auf jeder Seite */}
        <View style={styles.row} fixed>
          <Text style={[styles.label, styles.time]}>Zeit</Text>
          <Text style={[styles.label, styles.what]}>Übung</Text>
          <Text style={[styles.label, styles.text]}>Aufbau und Ablauf</Text>
          <Text style={[styles.label, styles.text]}>Coaching Points</Text>
        </View>
        {plan.items.map((item) => (
          // Übungen nicht über zwei Seiten teilen, außer sie sind so lang, dass sie auf keine passen
          <View key={item.id} style={styles.row} wrap={isLong(item.setup) || isLong(item.cues)}>
            <View style={styles.time}>
              <Text style={styles.bold}>
                {item.from} – {item.to}
              </Text>
              <Text style={styles.muted}>{item.duration} Min</Text>
            </View>
            <Text style={[styles.bold, styles.what]}>{item.title || "Übung ohne Titel"}</Text>
            <Text style={styles.text}>{item.setup}</Text>
            <Text style={styles.text}>{item.cues}</Text>
          </View>
        ))}

        <Text
          fixed
          style={styles.footer}
          render={({ pageNumber, totalPages }) => `Coaches Vault | Dresden Titans · Seite ${pageNumber} von ${totalPages}`}
        />
      </Page>
    </Document>
  );
}

/** Grob geschätzt: eine Spalte fasst rund 35 Zeichen je Zeile und 50 Zeilen je Seite */
const isLong = (text: string) => text.split("\n").reduce((lines, line) => lines + 1 + Math.floor(line.length / 35), 0) > 40;

export async function downloadPlanPdf(plan: PlanPdfData) {
  const url = URL.createObjectURL(await pdf(<PlanPdf plan={plan} />).toBlob());
  const link = document.createElement("a");
  link.href = url;
  link.download = `${[plan.date, plan.title || "Trainingsplan"].filter(Boolean).join(" ").replace(/[\\/:*?"<>|]/g, "-")}.pdf`;
  link.click();
  // Safari liest die Datei erst nach dem Klick, sofortiges Freigeben bricht den Download ab
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
