package pathguard

import (
	"errors"
	"os"
	"strings"

	"golang.org/x/sys/windows"
)

func OpenedPath(file *os.File, expected string) (string, error) {
	buffer := make([]uint16, 32768)
	count, err := windows.GetFinalPathNameByHandle(windows.Handle(file.Fd()), &buffer[0], uint32(len(buffer)), 0)
	if err != nil {
		return "", err
	}
	if count == 0 || count >= uint32(len(buffer)) {
		return "", errors.New("cannot verify opened resource path")
	}
	resolved := strings.TrimPrefix(windows.UTF16ToString(buffer[:count]), "\\\\?\\")
	if !strings.EqualFold(resolved, expected) {
		return "", errors.New("opened resource resolves outside the confirmed path")
	}
	return resolved, nil
}

func isLink(path string, info os.FileInfo) bool {
	name, err := windows.UTF16PtrFromString(path)
	if err != nil {
		return true
	}
	attrs, err := windows.GetFileAttributes(name)
	return err != nil || attrs&windows.FILE_ATTRIBUTE_REPARSE_POINT != 0 || info.Mode()&os.ModeSymlink != 0
}
