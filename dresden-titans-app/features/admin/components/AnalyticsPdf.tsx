import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { BOLD, downloadPdf, NAVY, PRIMARY, SLATE } from "@/shared/lib/pdf";
import type { Summary } from "@/features/admin/analytics";
import { formatDay, today } from "@/features/practice-plans/training-plan";
import { CATEGORY_LABELS } from "@/features/drills/labels";

export type AnalyticsReport = {
  summary: Summary;
  firstDay: string;
  lastDay: string;
  activeCoaches: number;
  totalCoaches: number;
};

const styles = StyleSheet.create({
  page: { padding: 36, paddingBottom: 52, fontFamily: ["Helvetica", "Geist"], fontSize: 9, lineHeight: 1.4, color: NAVY },
  title: { fontFamily: BOLD, fontSize: 18, lineHeight: 1.2 },
  sub: { marginTop: 3, fontSize: 10, color: PRIMARY },
  kpis: { flexDirection: "row", marginTop: 12, paddingBottom: 8, borderBottomWidth: 2, borderBottomColor: NAVY },
  kpi: { width: 125, paddingRight: 8 },
  kpiValue: { fontFamily: BOLD, fontSize: 16, lineHeight: 1.2 },
  h2: { fontFamily: BOLD, fontSize: 11, marginTop: 16, marginBottom: 2 },
  row: { flexDirection: "row", paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: "#d2d1d2" },
  rank: { width: 28 },
  name: { flex: 1, paddingRight: 8 },
  num: { width: 70, textAlign: "right" },
  muted: { color: SLATE, fontSize: 8 },
  bold: { fontFamily: BOLD },
  // top statt bottom (A4 ist 842 hoch): Mit bottom und der lineHeight der Seite fehlt der render-Text im PDF
  footer: { position: "absolute", top: 808, left: 36, right: 36, textAlign: "center", fontSize: 7, color: SLATE },
});

const number = (value: number) => value.toLocaleString("de-DE");

export function AnalyticsPdf({ report }: { report: AnalyticsReport }) {
  const { summary, firstDay, lastDay, activeCoaches, totalCoaches } = report;
  const kpis = [
    [number(summary.totalViews), "Aufrufe im Zeitraum"],
    [`${activeCoaches} von ${totalCoaches}`, "Coaches haben Drills angesehen"],
    [number(summary.newDrills), "neu eingereichte Drills (freigegeben)"],
    [number(summary.unseenDrills), "Drills ohne Aufruf"],
  ];

  return (
    <Document title="Auswertung Coaches Vault" language="de">
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>Auswertung Coaches Vault</Text>
        <Text style={styles.sub}>
          {formatDay(firstDay)} bis {formatDay(lastDay)} · erstellt am {formatDay(today())}
        </Text>
        <View style={styles.kpis}>
          {kpis.map(([value, label]) => (
            <View key={label} style={styles.kpi}>
              <Text style={styles.kpiValue}>{value}</Text>
              <Text style={styles.muted}>{label}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.h2}>Meistgesehene Drills (Zeitraum)</Text>
        {summary.topDrills.length === 0 && <Text style={styles.muted}>Keine Aufrufe im Zeitraum.</Text>}
        {summary.topDrills.map((drill, index) => (
          <View key={drill.id} style={styles.row} wrap={false}>
            <Text style={styles.rank}>{index + 1}</Text>
            <View style={styles.name}>
              <Text style={styles.bold}>{drill.title}</Text>
              <Text style={styles.muted}>{drill.authorName} · {CATEGORY_LABELS[drill.category]}</Text>
            </View>
            <Text style={styles.num}>Aufrufe: {number(drill.views)}</Text>
          </View>
        ))}

        <Text style={styles.h2}>Coach-Ranking (Aufrufe im Zeitraum, ohne eigene Aufrufe)</Text>
        {summary.authors.slice(0, 10).map((author, index) => (
          <View key={author.id} style={styles.row} wrap={false}>
            <Text style={styles.rank}>{index + 1}</Text>
            <Text style={[styles.name, styles.bold]}>{author.name}</Text>
            <Text style={styles.num}>Drills: {author.drills}</Text>
            <Text style={styles.num}>Aufrufe: {number(author.views)}</Text>
          </View>
        ))}

        <Text style={styles.h2}>Drills nach Kategorie (Gesamtbestand, Aufrufe im Zeitraum)</Text>
        {summary.categories.map((category) => (
          <View key={category.key} style={styles.row} wrap={false}>
            <Text style={[styles.name, { marginLeft: 28 }]}>{category.label}</Text>
            <Text style={styles.num}>Drills: {category.drills}</Text>
            <Text style={styles.num}>Aufrufe: {number(category.views)}</Text>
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

export const downloadAnalyticsPdf = (report: AnalyticsReport) =>
  downloadPdf(<AnalyticsPdf report={report} />, `auswertung-${report.firstDay}-bis-${report.lastDay}`);
