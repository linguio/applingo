package discovery

import (
	"context"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"

	"golang.org/x/sys/windows/registry"
)

const uninstall = `SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall`

func List(ctx context.Context, all bool) ([]App, error) {
	apps := []App{}
	seen := map[[4]string]bool{}
	opened := false
	var lastErr error
	for _, hive := range []struct {
		name string
		key  registry.Key
	}{{"HKLM", registry.LOCAL_MACHINE}, {"HKCU", registry.CURRENT_USER}} {
		for _, view := range []uint32{registry.WOW64_64KEY, registry.WOW64_32KEY} {
			key, err := registry.OpenKey(hive.key, uninstall, registry.READ|view)
			if err != nil {
				lastErr = err
				continue
			}
			names, err := key.ReadSubKeyNames(-1)
			if err != nil {
				lastErr = err
				key.Close()
				continue
			}
			opened = true
			sort.Strings(names)
			for _, name := range names {
				if err := ctx.Err(); err != nil {
					key.Close()
					return nil, err
				}
				sub, err := registry.OpenKey(key, name, registry.QUERY_VALUE|view)
				if err != nil {
					continue
				}
				app := readApp(sub, fmt.Sprintf("%s/%x/%s", hive.name, view, name), name)
				sub.Close()
				if app.Name == "" || (!all && app.Classification == "system") {
					continue
				}
				identity := [4]string{strings.ToLower(app.Name), app.Version, strings.ToLower(app.Publisher), strings.ToLower(app.InstallLocation)}
				if seen[identity] {
					continue
				}
				seen[identity] = true
				apps = append(apps, app)
			}
			key.Close()
		}
	}
	if !opened {
		return nil, lastErr
	}
	sort.SliceStable(apps, func(i, j int) bool { return strings.ToLower(apps[i].Name) < strings.ToLower(apps[j].Name) })
	return apps, nil
}

func readApp(key registry.Key, id, recordName string) App {
	read := func(name string) string {
		value, kind, _ := key.GetStringValue(name)
		if kind == registry.EXPAND_SZ {
			if expanded, err := registry.ExpandString(value); err == nil {
				value = expanded
			}
		}
		return strings.TrimSpace(value)
	}
	system, _, _ := key.GetIntegerValue("SystemComponent")
	location := strings.Trim(read("InstallLocation"), "\"")
	if !filepath.IsAbs(location) {
		location = ""
	}
	registeredLocation := location
	if location == "" {
		icon := read("DisplayIcon")
		if index := strings.LastIndexByte(icon, ','); index >= 0 {
			icon = icon[:index]
		}
		icon = strings.Trim(strings.TrimSpace(icon), "\"")
		if filepath.IsAbs(icon) {
			if info, err := os.Stat(icon); err == nil && info.Mode().IsRegular() {
				location = filepath.Dir(icon)
			}
		}
	}
	name, publisher := read("DisplayName"), read("Publisher")
	classification := classify(system, read("ReleaseType"))
	if classification != "system" && isWindowsComponent(name, recordName, publisher, registeredLocation, read("UninstallString"), os.Getenv("SystemRoot"), []string{os.Getenv("ProgramFiles"), os.Getenv("ProgramFiles(x86)")}) {
		classification = "system"
	}
	return App{id, name, read("DisplayVersion"), publisher, location, classification}
}
