import type { PluginClientContext, PluginSidebarItemProps } from "@getpaseo/plugin/client";
import { SidebarRow } from "@getpaseo/plugin/client/ui";
import { ProviderCatalogScreen } from "./client/catalog";

function GreetingItem({ currentScreen, openScreen }: PluginSidebarItemProps) {
  return (
    <SidebarRow
      icon="Boxes"
      active={currentScreen?.screenId === "provider-catalog"}
      onPress={() => openScreen({ screenId: "provider-catalog" })}
    />
  );
}

export default function contribute(client: PluginClientContext) {
  client.addScreen({ id: "provider-catalog", title: "模型目录", Component: ProviderCatalogScreen });
  client.addSidebarHeaderItem({ id: "provider-catalog", title: "模型目录", Component: GreetingItem });
  return () => {};
}
