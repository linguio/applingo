package extract

import (
	"path/filepath"
	"testing"
)

func TestCompare(t *testing.T) {
	raw := func(scope, lang, key, text string) Row {
		return Row{Language: lang, Key: key, Text: text, Source: filepath.Join(scope, lang+".pak")}
	}
	rows, diagnostics := Compare([]Row{
		raw("app/v1/locales", "ja", "147", "ブックマーク バー"),
		raw("app/v1/locales", "zh-CN", "147", "书签栏"),
		raw("app/v1/locales", "en-US", "147", "Bookmarks bar"),
		raw("app/v2/locales", "en-US", "147", "other version"),
		raw("app/v1/other/locales", "en-US", "147", "other namespace"),
		raw("another/v1/locales", "ja", "147", "other app"),
		raw("app/v1/locales", "zh-TW", "148", "繁體"),
		raw("app/v1/locales", "fr", "148", "français"),
		raw("app/v1/locales", "en-US", "150", "conflict one"),
		raw("app/v1/locales", "en-GB", "150", "conflict two"),
		raw("app/v1/locales", "ja", "150", "日本語"),
	})
	if len(rows) != 5 || len(diagnostics) != 1 {
		t.Fatalf("rows=%+v diagnostics=%+v", rows, diagnostics)
	}
	for _, r := range rows {
		switch r.Japanese {
		case "ブックマーク バー":
			if r.SimplifiedChinese != "书签栏" || r.English != "Bookmarks bar" || len(r.Sources) != 3 {
				t.Fatalf("%+v", r)
			}
		case "other app", "日本語":
			if r.English != "" || r.SimplifiedChinese != "" {
				t.Fatalf("%+v", r)
			}
		default:
			if r.SimplifiedChinese != "" || r.English == "" {
				t.Fatalf("%+v", r)
			}
		}
	}
}
