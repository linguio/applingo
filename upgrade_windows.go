package main

import "golang.org/x/sys/windows"

func init() {
	listenForUpgradeExit = func(quit func(), scanRunning func() bool) {
		name := windows.StringToUTF16Ptr(`Local\AppLingo.UpgradeExit`)
		event, err := windows.CreateEvent(nil, 0, 0, name)
		if err != nil {
			return
		}
		go func() {
			defer windows.CloseHandle(event)
			for {
				result, err := windows.WaitForSingleObject(event, windows.INFINITE)
				if err != nil || result != windows.WAIT_OBJECT_0 {
					return
				}
				if !scanRunning() {
					quit()
					return
				}
			}
		}()
	}
}
