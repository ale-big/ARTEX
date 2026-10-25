// label is the wire token parsed by server/chat_mentions.go; display is UI-only.
export const mentionKinds = [
  { kind: "finding", label: "漏洞", alias: "finding", display: "Vulnerabilidade" },
  { kind: "asset", label: "资产", alias: "asset", display: "Asset" },
  { kind: "company", label: "企业", alias: "company", display: "Empresa" },
  { kind: "endpoint", label: "接口", alias: "api", display: "Endpoint" },
  { kind: "ip", label: "IP", alias: "ip", display: "IP" },
  { kind: "app", label: "应用", alias: "app", display: "Aplicação" },
  { kind: "root_domain", label: "域名", alias: "domain", display: "Domínio" },
  { kind: "subdomain", label: "子域名", alias: "subdomain", display: "Subdomínio" },
  { kind: "service", label: "服务", alias: "service", display: "Serviço" },
] as const;

export type MentionKind = (typeof mentionKinds)[number]["kind"];
export interface ChatMention {
  kind: MentionKind;
  id: number;
  label: string;
  description: string;
}

export function activeMention(value: string, caret: number) {
  const before = value.slice(0, caret);
  const start = before.lastIndexOf("@");
  if (start < 0 || (start > 0 && /[\w.+/-]/.test(before[start - 1]))) return null;
  const query = before.slice(start + 1);
  if (/[[\]\r\n@]/.test(query) || query.length > 220) return null;
  return { start, end: caret, query };
}

export function mentionSearch(query: string) {
  const text = query.trimStart().toLowerCase();
  for (const item of mentionKinds) {
    // display (PT shown in the menu) must match too, else typing the visible name finds nothing.
    for (const alias of [item.label.toLowerCase(), item.alias, item.display.toLowerCase()]) {
      if (text === alias || text.startsWith(`${alias} `) || (/[^a-z]/.test(alias) && text.startsWith(alias))) {
        return { kind: item.kind, query: query.trimStart().slice(alias.length).trim(), categories: [] };
      }
    }
  }
  const categories = mentionKinds.filter(
    (item) =>
      item.label.toLowerCase().startsWith(text) ||
      item.alias.startsWith(text) ||
      item.display.toLowerCase().startsWith(text),
  );
  return { kind: "" as const, query: query.trim(), categories };
}

export function mentionToken(item: ChatMention) {
  const kind = mentionKinds.find((entry) => entry.kind === item.kind)?.label ?? "资产";
  const label = item.label
    .replace(/[[\]]/g, (char) => (char === "[" ? "（" : "）"))
    .replace(/\s+/g, " ")
    .slice(0, 100);
  return `@[${kind}#${item.id} ${label}]`;
}

export function selectedMentions(value: string) {
  return [...value.matchAll(/@\[(漏洞|资产|企业|接口|IP|应用|域名|子域名|服务)#([0-9]+)(?: ([^\]\r\n]*))?\]/g)].map(
    (match) => ({
      token: match[0],
      label: `${match[1]} #${match[2]}${match[3] ? ` · ${match[3]}` : ""}`,
      start: match.index,
    }),
  );
}
