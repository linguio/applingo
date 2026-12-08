package discovery

import (
	"path/filepath"
	"regexp"
	"strings"
)

var windowsUpdate = regexp.MustCompile(`(?i)^(?:security )?update for (?:x64-based |x86-based |arm64-based )?windows(?: systems)?(?: [0-9]+)? [(]KB[0-9]+[)]$`)
var driverInstaller = regexp.MustCompile(`(?i)dpinst(?:32|64)?[.]exe"? +/u(?: |$)`)

func isWindowsComponent(name, key, publisher, location, command, windowsDir string, programFiles []string) bool {
	normalizedCommand := strings.ToLower(command)
	if windowsDir != "" {
		for _, folder := range []string{"SystemApps", "System32", "SysWOW64", "WinSxS"} {
			systemPath := strings.ToLower(filepath.Join(windowsDir, folder))
			path := strings.ToLower(filepath.Clean(location))
			if path == systemPath || strings.HasPrefix(path, systemPath+string(filepath.Separator)) {
				return true
			}
		}
		repository := strings.ToLower(filepath.Join(windowsDir, "System32", "DriverStore", "FileRepository")) + string(filepath.Separator)
		if driverInstaller.MatchString(command) && strings.Contains(normalizedCommand, repository) {
			return true
		}
	}
	if !strings.EqualFold(publisher, "Microsoft Corporation") {
		return false
	}
	if windowsUpdate.MatchString(name) {
		return true
	}
	if !strings.EqualFold(key, "Microsoft Edge") || !strings.Contains(normalizedCommand, " --msedge ") || !strings.Contains(normalizedCommand, " --system-level") {
		return false
	}
	for _, root := range programFiles {
		if root != "" && strings.EqualFold(filepath.Clean(location), filepath.Join(root, "Microsoft", "Edge", "Application")) {
			return true
		}
	}
	return false
}
