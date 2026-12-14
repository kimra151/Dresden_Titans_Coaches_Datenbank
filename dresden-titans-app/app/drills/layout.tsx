/** modal: Drill über der Liste (siehe @modal). Direkt geöffnete Links landen in [id]/page.tsx. */
export default function DrillsLayout({ children, modal }: LayoutProps<"/drills">) {
  return (
    <>
      {children}
      {modal}
    </>
  );
}
