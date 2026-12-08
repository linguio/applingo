//go:build !windows

package discovery

import (
	"context"
	"errors"
)

func List(context.Context, bool) ([]App, error) {
	return nil, errors.New("installed application discovery is available on Windows")
}
