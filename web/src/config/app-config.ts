import packageJson from "../../package.json";

const currentYear = new Date().getFullYear();

export const APP_CONFIG = {
  name: "ARTEX",
  version: packageJson.version,
  copyright: `© ${currentYear}, ARTEX.`,
  meta: {
    title: "ARTEX — Console de teste de segurança autônomo",
    description: "LLM Console do sistema de teste de segurança autônomo movido a",
  },
};
