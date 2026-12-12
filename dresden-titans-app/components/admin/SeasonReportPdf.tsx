import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";

//Styles für das PDF
const styles = StyleSheet.create({
  page: { padding: 40, backgroundColor: "#FFFFFF", fontFamily: "Helvetica", fontSize: 12, color: "#1F2937" },
  header: { marginBottom: 20, borderBottomWidth: 2, borderBottomColor: "#122657", paddingBottom: 10 },
  title: { fontSize: 24, color: "#122657", fontFamily: "Helvetica-Bold" },
  subtitle: { fontSize: 12, color: "#3075a5", marginTop: 5 },
  section: { marginTop: 20 },
  sectionTitle: { fontSize: 14, color: "#122657", fontFamily: "Helvetica-Bold", marginBottom: 8, backgroundColor: "#e6f4fa", padding: 5 },
  row: { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
  tableHeader: { flexDirection: "row", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: "#D1D5DB", paddingBottom: 4, marginBottom: 4, fontFamily: "Helvetica-Bold" },
  badge: { color: "#4ec6f4", fontFamily: "Helvetica-Bold" }
});

interface PdfProps {
  data: any;
  timeframe: string;
}

export function SeasonReportPdf({ data, timeframe }: PdfProps) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Coaches Vault Report</Text>
          <Text style={styles.subtitle}>Dresden Titans | Zeitraum: {timeframe}</Text>
        </View>

        {/* Top Drills */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Top 10 Meistgesehene Drills</Text>
          <View style={styles.tableHeader}>
            <Text>Titel</Text>
            <Text>Kategorie</Text>
            <Text>Views</Text>
          </View>
          {data.topDrills.map((drill: any, i: number) => (
            <View key={i} style={styles.row}>
              <Text>{i + 1}. {drill.title}</Text>
              <Text>{drill.category}</Text>
              <Text style={styles.badge}>{drill.views}</Text>
            </View>
          ))}
        </View>

        {/* Author Ranking */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Author Ranking</Text>
          {data.authors.slice(0, 5).map((author: any, i: number) => (
            <View key={i} style={styles.row}>
              <Text>{i + 1}. {author.name}</Text>
              <Text>Drills: {author.drillCount}</Text>
              <Text style={styles.badge}>Views: {author.totalViews}</Text>
            </View>
          ))}
        </View>

        {/* Engagement */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>User Engagement</Text>
          <View style={styles.row}>
            <Text>Aktive Coaches in diesem Zeitraum:</Text>
            <Text style={styles.badge}>{data.engagement.active} / {data.engagement.total}</Text>
          </View>
        </View>

      </Page>
    </Document>
  );
}