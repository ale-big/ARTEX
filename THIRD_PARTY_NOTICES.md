# Avisos de terceiros (Third-Party Notices)

O ARTEX é distribuído sob a **GNU AGPL-3.0** (ver `LICENSE`). Ele incorpora, em
formato de dependência compilada, o seguinte software de terceiros:

## github.com/Autumn-27/norma v0.4.4

- **Licença:** Apache License 2.0
- **Cópia da licença:** https://github.com/Autumn-27/norma/blob/v0.4.4/LICENSE
- **Uso:** SDK do núcleo dos agentes (loop de tool-use, Bash/shell, provedores
  de LLM, pipeline de permissão, memória, MCP, subagentes).

> Observação: a versão **v0.4.3** desta dependência não trazia arquivo de
> licença; a partir da **v0.4.4** o projeto passou a licenciá-la explicitamente
> como Apache-2.0. Por isso o ARTEX fixa `v0.4.4` ou superior.

O texto completo da licença Apache-2.0 acompanha a dependência no módulo Go
(`$(go env GOMODCACHE)/github.com/!autumn-27/norma@v0.4.4/LICENSE`).

---

As demais dependências Go estão enumeradas em `go.mod` / `go.sum`; as do
frontend, em `web/package-lock.json`.
