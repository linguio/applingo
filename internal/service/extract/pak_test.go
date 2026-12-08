package extract

import (
	"encoding/binary"
	"testing"
)

func TestPack(t *testing.T) {
	data := make([]byte, 12+12+4)
	binary.LittleEndian.PutUint32(data, 5)
	data[4] = 1
	binary.LittleEndian.PutUint16(data[8:], 1)
	binary.LittleEndian.PutUint16(data[10:], 1)
	binary.LittleEndian.PutUint16(data[12:], 147)
	binary.LittleEndian.PutUint32(data[14:], uint32(len(data)))
	binary.LittleEndian.PutUint16(data[24:], 148)
	data = append(data, []byte("书签栏")...)
	binary.LittleEndian.PutUint32(data[20:], uint32(len(data)))
	rows, err := parsePack(data, "zh-CN", "zh-CN.pak")
	if err != nil || len(rows) != 2 || rows[0].Key != "147" || rows[1].Text != "书签栏" || rows[1].Language != "zh-CN" {
		t.Fatalf("%v %v", rows, err)
	}
	data[26] = 1
	if _, err = parsePack(data, "unknown", "bad.pak"); err == nil {
		t.Fatal("accepted out-of-range alias")
	}
	if languageOf("garbage_NEUTER.pak") != "unknown" {
		t.Fatal("unexpected locale")
	}
}
