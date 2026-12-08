package main

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"os/signal"

	"github.com/linguio/applingo/internal/service/discovery"
	"github.com/linguio/applingo/internal/service/export"
	"github.com/linguio/applingo/internal/service/extract"
	"github.com/spf13/cobra"
)

func main() {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt)
	defer stop()
	if err := command(os.Stdout, os.Stderr).ExecuteContext(ctx); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}

func command(out, diagnostics io.Writer) *cobra.Command {
	root := &cobra.Command{Use: "applingo", SilenceErrors: true, SilenceUsage: true}
	root.SetOut(out)
	root.SetErr(diagnostics)
	var all bool
	apps := &cobra.Command{Use: "apps", Args: cobra.NoArgs, RunE: func(cmd *cobra.Command, _ []string) error {
		result, err := discovery.List(cmd.Context(), all)
		if err != nil {
			return err
		}
		return json.NewEncoder(out).Encode(result)
	}}
	apps.Flags().BoolVar(&all, "all", false, "Include system components")
	var rootsApp string
	roots := &cobra.Command{Use: "roots", Args: cobra.NoArgs, RunE: func(cmd *cobra.Command, _ []string) error {
		app, err := findApp(cmd.Context(), rootsApp)
		if err != nil {
			return err
		}
		result, err := discovery.Roots(app)
		if err != nil {
			return err
		}
		return json.NewEncoder(out).Encode(result)
	}}
	roots.Flags().StringVar(&rootsApp, "app", "", "Application ID from apps")
	_ = roots.MarkFlagRequired("app")
	var extractApp, format string
	var selection extract.Selection
	scan := &cobra.Command{Use: "extract", Args: cobra.NoArgs, RunE: func(cmd *cobra.Command, _ []string) error {
		if format != "csv" && format != "jsonl" {
			return fmt.Errorf("unsupported export format %q", format)
		}
		if len(selection.Roots)+len(selection.Files) == 0 {
			return fmt.Errorf("confirm at least one --root or --file")
		}
		if extractApp != "" {
			app, err := findApp(cmd.Context(), extractApp)
			if err != nil {
				return err
			}
			selection.InstallLocation = app.InstallLocation
		}
		result, err := extract.Scan(cmd.Context(), selection, nil)
		for _, diagnostic := range result.Diagnostics {
			fmt.Fprintf(diagnostics, "%s: %s\n", diagnostic.Source, diagnostic.Message)
		}
		if err != nil {
			return err
		}
		return export.Write(out, format, result.Rows)
	}}
	scan.Flags().StringVar(&extractApp, "app", "", "Application ID from apps")
	scan.Flags().StringArrayVar(&selection.Roots, "root", nil, "Confirmed locales directory (repeatable)")
	scan.Flags().StringArrayVar(&selection.Files, "file", nil, "Confirmed .pak file (repeatable)")
	scan.Flags().StringVar(&format, "format", "jsonl", "csv or jsonl")
	root.AddCommand(apps, roots, scan)
	return root
}

func findApp(ctx context.Context, id string) (discovery.App, error) {
	apps, err := discovery.List(ctx, true)
	if err != nil {
		return discovery.App{}, err
	}
	for _, app := range apps {
		if app.ID == id {
			return app, nil
		}
	}
	return discovery.App{}, fmt.Errorf("unknown application ID %q", id)
}
