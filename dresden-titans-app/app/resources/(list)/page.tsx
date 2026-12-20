import { ResourcePage } from "@/features/resources/components/ResourcePage";

export const metadata = { title: "Resources | Coaches Vault" };

export default function Page({ searchParams }: PageProps<"/resources">) {
  return <ResourcePage scope="resources" searchParams={searchParams} />;
}
