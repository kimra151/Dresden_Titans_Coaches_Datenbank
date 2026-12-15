import DrillDetailPage from "@/app/drills/[id]/page";

// Klick in der Bibliothek: derselbe Inhalt wie die Seite, aber die Liste bleibt dahinter stehen.
// Next 16.5.1 liefert hier "(.)(.)d1" statt "d1", deshalb den Routenmarker entfernen.
export default function InterceptedDrillPage(props: PageProps<"/drills/[id]">) {
  const params = props.params.then(({ id }) => ({ id: id.replace(/^(\(\.\))+/, "") }));
  return <DrillDetailPage {...props} params={params} />;
}
