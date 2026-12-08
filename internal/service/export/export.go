package export

import (
	"encoding/csv"
	"encoding/json"
	"fmt"
	"io"
	"strings"

	"github.com/linguio/applingo/internal/service/extract"
)

func Write(out io.Writer, format string, rows []extract.ComparisonRow) error {
	switch format {
	case "jsonl":
		encoder := json.NewEncoder(out)
		encoder.SetEscapeHTML(false)
		for _, row := range rows {
			if err := encoder.Encode(row.Translation); err != nil {
				return err
			}
		}
		return nil
	case "csv":
		if _, err := io.WriteString(out, "\xef\xbb\xbf"); err != nil {
			return err
		}
		w := csv.NewWriter(out)
		if err := w.Write([]string{"简体中文", "英语", "日语"}); err != nil {
			return err
		}
		for _, row := range rows {
			if err := w.Write([]string{safeCell(row.SimplifiedChinese), safeCell(row.English), safeCell(row.Japanese)}); err != nil {
				return err
			}
		}
		w.Flush()
		return w.Error()
	default:
		return fmt.Errorf("unsupported export format %q", format)
	}
}

func safeCell(value string) string {
	trimmed := strings.TrimLeft(value, " \r\n\t")
	if strings.HasPrefix(value, "\t") || strings.HasPrefix(value, "\r") || strings.HasPrefix(value, "\n") || (trimmed != "" && strings.ContainsRune("=+-@", rune(trimmed[0]))) {
		return "'" + value
	}
	return value
}
