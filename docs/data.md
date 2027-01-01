# Data: tables and migrations

A design can declare tables. The generator writes them as a [`one/data`](https://onestack.dev/docs/data) schema, and One turns changes to it into SQL migrations that it applies to a SQLite file.

```json
{
  "data": {
    "tables": [
      {
        "name": "item",
        "columns": [
          { "name": "name", "type": "text", "unique": true },
          { "name": "quantity", "type": "whole", "default": 1 },
          { "name": "best_before", "type": "date", "optional": true }
        ]
      },
      { "name": "shop_list", "public": true, "columns": [{ "name": "label", "type": "text" }] }
    ]
  }
}
```

- A table name and a column name are lower-case letters, digits and `_`, starting with a letter (at most 40 characters). Up to 30 tables of up to 40 columns.
- Every table has a text `id` key of its own, so a design never names one (`id` is refused as a column name).
- `type` is `text`, `whole` (a whole number), `number`, `yesno` or `date`.
- `optional` lets a column be empty, `unique` makes its values differ, and `default` is the value a new row starts with (a text, a number or true/false to match the type; not on a date or an optional column).
- `public: true` lets anyone read the table. Without it the table is private, for signed-in reads. The schema records this; the server that reads it decides who may.

In the editor, click an empty part of the canvas so nothing is selected: **Data** is in the panel on the right. Each edit is checked by the same rules and refused with the reason.

## What is generated

`db/schema.ts` (the tables), `data: { schema, migrations }` in `one.config.ts`, and `/db/database.sqlite*` in `.gitignore`. A design with no tables gets none of it. The migrations are not written by the generator: One writes them from the schema, so they record each change.

With `--build` or `--verify`, the run first does `one data generate` (writes a migration when the schema changed), `one data migrate` (applies it) and `one data status`, and fails if any migration is still pending. Without those flags, run them in the app yourself.

## Changing the tables

Regenerate into a new folder and merge it in, as in [merge.md](merge.md), then run `one data generate <name>` and `one data migrate` in the app. The merge keeps `db/migrations` and the database.

**A removed column and a renamed column lose their data.** One writes a rename as a drop and an add, and a drop copies only the columns that remain. `merge` says so when the new design no longer has a table or column the old one had:

```
warning: db/schema.ts no longer has item.quantity: applying that migration loses the data in them ...
```

Read the migration that `one data generate` writes before you run `one data migrate`. To keep the data of a renamed column, add the new column, copy the values across in a migration of your own (`one data custom <name>`), and remove the old column in a later step. A column added to a table that already has rows needs `optional` or a `default`, or the migration fails.

## What it does not do

- Nothing on a screen reads or writes these tables yet: this is the schema and its migrations. Connecting a list or a form to a table is a later step.
- Only server tables: a `one/data` table marked `.local()` (client only) gets no migration from One, so a design cannot ask for one.
- Relationships between tables, composite keys, indexes and JSON columns are not in the design yet; the schema is written with no relationships.
- Checked with the One version this repo pins, on `bun:sqlite`. Durable Objects and `one/database` are not used.
