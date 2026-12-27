package sqlfiles

import "embed"

// Migrations holds all ordered goose SQL migrations embedded in the server binary.
//
//go:embed migrations/*.sql
var Migrations embed.FS
