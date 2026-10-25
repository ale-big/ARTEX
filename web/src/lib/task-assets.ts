import type { NewAssetType } from "@/lib/types";

const ASSET_TYPE_LABELS: Record<NewAssetType, string> = {
  app: "Aplicação",
  endpoint: "Endpoint",
  ip: "IP",
  root_domain: "Domínio raiz",
  service: "Serviço",
  subdomain: "Subdomínio",
};

const TASK_ASSET_SOURCE_LABELS: Record<string, string> = {
  agent: "Descoberto pelo Agent",
  anchor: "Âncora do blackboard",
  api: "API de assets",
  company: "Vínculo de empresa",
  legacy: "Vínculo histórico",
  manual: "Adicionado manualmente",
  system: "Vínculo do sistema",
  task: "Inicialização da tarefa",
};

export function taskAssetTypeLabel(type: NewAssetType): string {
  return ASSET_TYPE_LABELS[type];
}

export function taskAssetSourceLabel(source: string): string {
  return TASK_ASSET_SOURCE_LABELS[source] ?? source;
}
