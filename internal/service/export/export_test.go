package export

import (
	"bytes"
	"encoding/csv"
	"encoding/json"
	"testing"

	"github.com/linguio/applingo/internal/service/extract"
)

func TestFormats(t *testing.T) {
	rows := []extract.Row{{Language: "zh-CN", Key: "147", Text: "=书签栏,\n\"测试\"", Source: "zh-CN.pak"}}
	var b bytes.Buffer
	if err := Write(&b, "csv", rows); err != nil {
		t.Fatal(err)
	}
	if !bytes.HasPrefix(b.Bytes(), []byte{0xef, 0xbb, 0xbf}) {
		t.Fatal("BOM missing")
	}
	data, err := csv.NewReader(bytes.NewReader(b.Bytes()[3:])).ReadAll()
	if err != nil || len(data) != 2 || data[1][2] != "'"+rows[0].Text {
		t.Fatalf("%v %v", data, err)
	}
	b.Reset()
	if err := Write(&b, "jsonl", rows); err != nil {
		t.Fatal(err)
	}
	var row extract.Row
	if err := json.NewDecoder(&b).Decode(&row); err != nil || row != rows[0] {
		t.Fatalf("%v %v", row, err)
	}
}
