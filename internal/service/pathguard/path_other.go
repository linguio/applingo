//go:build !windows

package pathguard

import "os"

func OpenedPath(_ *os.File, expected string) (string, error) { return expected, nil }

func isLink(_ string, info os.FileInfo) bool { return info.Mode()&os.ModeSymlink != 0 }
