package export

import (
	"bytes"
	"encoding/csv"
	"encoding/json"
	"testing"

	"github.com/linguio/applingo/internal/service/extract"
)

func TestFormats(t *testing.T) {
	rows := []extract.ComparisonRow{{Translation: extract.Translation{SimplifiedChinese: "=书签栏,\n\"测试\""}, Key: "147", Sources: []string{"zh-CN.pak"}}}
	var b bytes.Buffer
	if err := Write(&b, "csv", rows); err != nil {
		t.Fatal(err)
	}
	if !bytes.HasPrefix(b.Bytes(), []byte{0xef, 0xbb, 0xbf}) {
		t.Fatal("BOM missing")
	}
	data, err := csv.NewReader(bytes.NewReader(b.Bytes()[3:])).ReadAll()
	if err != nil || len(data) != 2 || len(data[0]) != 3 || data[0][0] != "简体中文" || data[0][1] != "英语" || data[0][2] != "日语" || data[1][0] != "'"+rows[0].SimplifiedChinese {
		t.Fatalf("%v %v", data, err)
	}
	b.Reset()
	if err := Write(&b, "jsonl", rows); err != nil {
		t.Fatal(err)
	}
	var row extract.Translation
	if err := json.Unmarshal(b.Bytes(), &row); err != nil || row != rows[0].Translation {
		t.Fatalf("%v %v", row, err)
	}
	var fields map[string]string
	if err := json.Unmarshal(b.Bytes(), &fields); err != nil || len(fields) != 3 || fields["zh-CN"] != rows[0].SimplifiedChinese {
		t.Fatalf("JSONL fields = %v, error = %v", fields, err)
	}
}
