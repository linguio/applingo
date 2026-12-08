package extract

import (
	"encoding/binary"
	"errors"
	"fmt"
	"sort"
	"strconv"
	"unicode/utf8"
)

func parsePack(data []byte, language, source string) ([]Row, error) {
	invalid := errors.New("invalid UTF-8 DataPack v5")
	if len(data) < 12 || binary.LittleEndian.Uint32(data) != 5 || data[4] != 1 {
		return nil, invalid
	}
	count := int(binary.LittleEndian.Uint16(data[8:]))
	aliases := int(binary.LittleEndian.Uint16(data[10:]))
	aliasStart := 12 + (count+1)*6
	contentStart := aliasStart + aliases*4
	if contentStart > len(data) {
		return nil, invalid
	}
	offsets := make([]int, count+1)
	for i := range offsets {
		offsets[i] = int(binary.LittleEndian.Uint32(data[14+i*6:]))
		if offsets[i] < contentStart || offsets[i] > len(data) || (i > 0 && offsets[i] < offsets[i-1]) {
			return nil, invalid
		}
	}
	if offsets[count] != len(data) || binary.LittleEndian.Uint16(data[12+count*6:]) != 0 {
		return nil, invalid
	}
	rows := make([]Row, 0, count+aliases)
	ids := make(map[uint16]bool, count+aliases)
	skipped := 0
	appendRow := func(id uint16, text string) bool {
		if id == 0 || ids[id] {
			return false
		}
		ids[id] = true
		if !utf8.ValidString(text) {
			skipped++
			return true
		}
		rows = append(rows, Row{Language: language, Key: strconv.Itoa(int(id)), Text: text, Source: source})
		return true
	}
	for i := 0; i < count; i++ {
		payload := data[offsets[i]:offsets[i+1]]
		if !appendRow(binary.LittleEndian.Uint16(data[12+i*6:]), string(payload)) {
			return nil, invalid
		}
	}
	for i := 0; i < aliases; i++ {
		p := aliasStart + i*4
		target := int(binary.LittleEndian.Uint16(data[p+2:]))
		if target >= count || !appendRow(binary.LittleEndian.Uint16(data[p:]), string(data[offsets[target]:offsets[target+1]])) {
			return nil, invalid
		}
	}
	sort.Slice(rows, func(i, j int) bool {
		a, b := rows[i].Key, rows[j].Key
		if len(a) != len(b) {
			return len(a) < len(b)
		}
		return a < b
	})
	if skipped > 0 {
		return rows, fmt.Errorf("skipped %d entries with non-UTF-8 payloads", skipped)
	}
	return rows, nil
}
