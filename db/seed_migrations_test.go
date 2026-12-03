package db

import (
	"testing"
)

// TestAssetInterceptSeedShipsNoDefaults: o seed do fork não cria regras de
// bloqueio de rede — a blocklist antiga de gov/edu não deve voltar.
func TestAssetInterceptSeedShipsNoDefaults(t *testing.T) {
	d, err := Open(testDSN(t))
	if err != nil {
		t.Skipf("postgres unavailable (%v) — skipping", err)
	}
	defer d.Close()

	var n int
	if err := d.QueryRow(`SELECT count(*) FROM asset_intercept_rules WHERE builtin`).Scan(&n); err != nil {
		t.Fatal(err)
	}
	if n != 0 {
		t.Fatalf("seed criou %d regras embutidas; o fork não semeia nenhuma", n)
	}
	if v, _, _ := d.GetSetting("asset_intercept_default_rules_v1"); v != "done" {
		t.Fatalf("flag do seed v1 = %q, want done", v)
	}
}

// TestRemoveBuiltinAssetRulesPreservesEditedRows: a migração v2 remove só as
// linhas ainda idênticas ao seed antigo (updated_at = created_at). Regra
// editada pelo CRUD (o trigger marca updated_at) e regra do usuário sobrevivem;
// a migração roda uma única vez.
func TestRemoveBuiltinAssetRulesPreservesEditedRows(t *testing.T) {
	d, err := Open(testDSN(t))
	if err != nil {
		t.Skipf("postgres unavailable (%v) — skipping", err)
	}
	defer d.Close()

	const flag = "asset_intercept_default_rules_v2"
	priorFlag, hadFlag, _ := d.GetSetting(flag)
	var ids []int64
	t.Cleanup(func() {
		for _, id := range ids {
			_, _ = d.Exec(`DELETE FROM asset_intercept_rules WHERE id=$1`, id)
		}
		if hadFlag {
			_ = d.SetSetting(flag, priorFlag)
		} else {
			_ = d.SetSetting(flag, "done")
		}
	})

	// Simula o banco pré-upgrade: as quatro linhas exatas do seed antigo.
	insert := func(pattern, note string) int64 {
		var id int64
		if err := d.QueryRow(`
INSERT INTO asset_intercept_rules(enabled, kind, pattern, note, builtin)
VALUES (true, 'fuzzy_domain', $1, $2, true) RETURNING id`, pattern, note).Scan(&id); err != nil {
			t.Fatal(err)
		}
		ids = append(ids, id)
		return id
	}
	edited := insert(".gov", "[内置] 政府网站 (.gov)")
	insert(".gov.cn", "[内置] 政府网站 (.gov.cn)")
	insert(".edu", "[内置] 教育网站 (.edu)")
	insert(".edu.cn", "[内置] 教育网站 (.edu.cn)")
	// O operador editou uma delas pelo CRUD real — o trigger marca updated_at.
	if _, err := d.UpdateAssetInterceptRule(edited, "fuzzy_domain", ".gov", "[meu] manter esta", true); err != nil {
		t.Fatal(err)
	}
	user, err := d.CreateAssetInterceptRule("fuzzy_domain", ".gov", "minha regra", true)
	if err != nil {
		t.Fatal(err)
	}
	ids = append(ids, user.ID)

	if err := d.SetSetting(flag, "stale"); err != nil { // força a migração a rodar
		t.Fatal(err)
	}
	if err := d.removeBuiltinAssetInterceptRules(); err != nil {
		t.Fatal(err)
	}

	var kept int
	if err := d.QueryRow(`SELECT count(*) FROM asset_intercept_rules WHERE id=$1`, edited).Scan(&kept); err != nil || kept != 1 {
		t.Fatalf("regra editada sumiu (rows=%d err=%v)", kept, err)
	}
	if err := d.QueryRow(`SELECT count(*) FROM asset_intercept_rules WHERE id=$1`, user.ID).Scan(&kept); err != nil || kept != 1 {
		t.Fatalf("regra do usuário sumiu (rows=%d err=%v)", kept, err)
	}
	var untouched int
	if err := d.QueryRow(`SELECT count(*) FROM asset_intercept_rules WHERE builtin AND updated_at = created_at AND pattern IN ('.gov','.gov.cn','.edu','.edu.cn')`).Scan(&untouched); err != nil || untouched != 0 {
		t.Fatalf("sobraram %d linhas intocadas do seed (err=%v)", untouched, err)
	}
	if v, _, _ := d.GetSetting(flag); v != "done" {
		t.Fatalf("flag da migração = %q, want done", v)
	}
	// Idempotência: rodar de novo não muda nada (a flag barra).
	if err := d.SetSetting(flag, "stale"); err != nil {
		t.Fatal(err)
	}
	if err := d.removeBuiltinAssetInterceptRules(); err != nil {
		t.Fatal(err)
	}
	if err := d.QueryRow(`SELECT count(*) FROM asset_intercept_rules WHERE id=$1`, edited).Scan(&kept); err != nil || kept != 1 {
		t.Fatalf("segunda execução da migração mexeu na regra editada (rows=%d err=%v)", kept, err)
	}
}

// TestBuiltinAgentsWebSearchSeedAndOptOut: os agentes embutidos nascem com
// busca na web ligada, e o seed (ON CONFLICT) não sobrescreve a escolha do
// operador — um opt-out explícito sobrevive a um novo Open (sem migração).
func TestBuiltinAgentsWebSearchSeedAndOptOut(t *testing.T) {
	d, err := Open(testDSN(t))
	if err != nil {
		t.Skipf("postgres unavailable (%v) — skipping", err)
	}
	defer d.Close()

	var prior bool
	if err := d.QueryRow(`SELECT web_search FROM agents WHERE key='worker'`).Scan(&prior); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _, _ = d.Exec(`UPDATE agents SET web_search=$1 WHERE key='worker'`, prior) })

	if !prior {
		t.Skip("a base de dev já tem opt-out no worker; nada a provar sobre o default do seed")
	}
	if _, err := d.Exec(`UPDATE agents SET web_search=false WHERE key='worker'`); err != nil {
		t.Fatal(err)
	}
	d2, err := Open(testDSN(t))
	if err != nil {
		t.Fatal(err)
	}
	defer d2.Close()
	var ws bool
	if err := d2.QueryRow(`SELECT web_search FROM agents WHERE key='worker'`).Scan(&ws); err != nil {
		t.Fatal(err)
	}
	if ws {
		t.Fatal("o seed religou a busca de um agente com opt-out explícito")
	}
	var onCount int
	if err := d2.QueryRow(`SELECT count(*) FROM agents WHERE builtin AND web_search`).Scan(&onCount); err != nil {
		t.Fatal(err)
	}
	if onCount == 0 {
		t.Fatal("nenhum agente embutido ficou com busca ligada (seed quebrado)")
	}
}
