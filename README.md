# usepal

A right-aligned usage bar for Claude Code. It shows how much of your context and plan limits you've used, at a glance.

![usepal in the Claude Code footer](assets/preview.svg)

| Meter | What it shows |
|---|---|
| `ctx` | How full the current conversation is |
| `5h` | Your 5-hour session limit (↻ = when it resets) |
| `week` | Your weekly limit |

Each meter changes color as it fills:

![Color scale: green under 40%, blue to 50%, yellow to 65%, orange to 85%, red above](assets/colors.svg)

## Install

In Claude Code:

```
/plugin install usepal --marketplace dp-martins/usepal
```

Or from a terminal:

```
claude plugin install usepal --marketplace dp-martins/usepal
```

## Notes

- `5h` and `week` need a Claude Pro, Max or Ultra plan. They appear after the first reply in a session.
- In terminals narrower than 80 columns, the bars are hidden and only the percentages show.
- If you already use a custom status line, it stays, and usepal appears beneath it.

## License

MIT
