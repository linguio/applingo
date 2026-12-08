package extract

import (
	"fmt"
	"path/filepath"
	"sort"
	"strings"
)

type Translation struct {
	SimplifiedChinese string `json:"zh-CN"`
	English           string `json:"en"`
	Japanese          string `json:"ja"`
}

type ComparisonRow struct {
	Translation
	Key     string   `json:"key"`
	Sources []string `json:"sources"`
}

func Compare(raw []Row) ([]ComparisonRow, []Diagnostic) {
	type identity struct{ scope, key string }
	type entry struct {
		row            ComparisonRow
		seen, conflict [3]bool
	}
	groups := make(map[identity]*entry)
	var order []identity
	diagnostics := []Diagnostic{}
	for _, item := range raw {
		language := strings.ToLower(item.Language)
		column := 0
		switch {
		case language == "zh-cn" || language == "zh-hans" || language == "zh-hans-cn" || language == "zh-sg" || language == "zh-hans-sg":
		case language == "en" || strings.HasPrefix(language, "en-"):
			column = 1
		case language == "ja" || strings.HasPrefix(language, "ja-"):
			column = 2
		default:
			continue
		}
		scope := filepath.Dir(item.Source)
		// A loose file without a known locale directory has no shared pack identity.
		if !strings.EqualFold(filepath.Base(scope), "locales") {
			scope = item.Source
		}
		id := identity{strings.ToLower(filepath.Clean(scope)), item.Key}
		group := groups[id]
		if group == nil {
			group = &entry{row: ComparisonRow{Key: item.Key}}
			groups[id] = group
			order = append(order, id)
		}
		group.row.Sources = append(group.row.Sources, item.Source)
		cells := [3]*string{&group.row.SimplifiedChinese, &group.row.English, &group.row.Japanese}
		if group.conflict[column] {
			continue
		}
		if group.seen[column] && *cells[column] != item.Text {
			*cells[column] = ""
			group.conflict[column] = true
			diagnostics = append(diagnostics, Diagnostic{item.Source, fmt.Sprintf("conflicting translations for resource %s (%s); cell left blank", item.Key, item.Language)})
			continue
		}
		group.seen[column] = true
		*cells[column] = item.Text
	}
	sort.Slice(order, func(i, j int) bool {
		a, b := order[i], order[j]
		if a.scope != b.scope {
			return a.scope < b.scope
		}
		if len(a.key) != len(b.key) {
			return len(a.key) < len(b.key)
		}
		return a.key < b.key
	})
	rows := make([]ComparisonRow, 0, len(order))
	for _, id := range order {
		rows = append(rows, groups[id].row)
	}
	return rows, diagnostics
}
