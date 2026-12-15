#!/usr/bin/env bash
set -e

QTILE_CONFIG="$HOME/.config/qtile/config.py"
source "$HOME/.config/dmenu_theme.conf"
source "$HOME/.config/qtile/scripts/OpenFlexOS_Sounds.sh"

usage() {
    cat <<EOF
Usage: OpenFlexOS_Keys.sh [OPTION]

Options:
  -r    Show all keybindings in rofi
  -d    Show all keybindings in dmenu
  -z    Show all keybindings in zenity
  -c    Output ONLY [conky] tagged keybindings (for Conky)
  -h    Show this help message
EOF
    exit 0
}

[ $# -eq 0 ] && usage

MODE=""
menu_backend=""

while getopts "rdzch" opt; do
    case "$opt" in
        r)
            MODE="menu"
            menu_backend="rofi"
            menu_cmd=(
                rofi
                -config "$HOME/.config/qtile/rofi/config.rasi"
                -dmenu
                -i
                -p "Qtile Keybindings"
            )
            ;;
        d)
            MODE="menu"
            menu_backend="dmenu"
            menu_cmd=(
                dmenu
                -nb "$DMENU_NB"
                -nf "$DMENU_NF"
                -sb "$DMENU_SB"
                -sf "$DMENU_SF"
                -l 20
                -i
                -p "Qtile Keybindings"
            )
            ;;
        z)
            MODE="zenity"
            ;;
        c)
            MODE="conky"
            ;;
        h)
            usage
            ;;
        *)
            usage
            ;;
    esac
done

[ -z "$MODE" ] && usage

# ---------------------------
# Helpers
# ---------------------------

format_conky_columns() {
    awk -F'\t' '
    BEGIN { max = length("Description") }
    {
        labels[NR] = $1
        keys[NR] = $2
        if (length($1) > max) max = length($1)
    }
    END {
        printf "%-*s   %s\n", max, "Description", "Keybinding"
        for (i = 1; i <= NR; i++)
            printf "%-*s   %s\n", max, labels[i], keys[i]
    }' 
}

# ---------------------------
# Extract Qtile keybindings
# ---------------------------

extract_keys() {
    python3 - "$QTILE_CONFIG" "$1" <<'PY'
import ast
import sys

config = sys.argv[1]
conky_only = sys.argv[2] == "conky"

with open(config, encoding="utf-8") as f:
    tree = ast.parse(f.read())


def value(node):
    if isinstance(node, ast.Constant):
        return str(node.value)

    if isinstance(node, ast.Name):
        return node.id

    return ast.unparse(node)


def format_key(modifiers, key):
    mods = []

    if isinstance(modifiers, (ast.List, ast.Tuple)):
        mods = [value(m) for m in modifiers.elts]
    else:
        mods = [value(modifiers)]

    parts = mods + [value(key)]

    return " + ".join(parts).replace("control", "ctrl")


def walk(node, prefix=""):
    if isinstance(node, ast.Call):
        name = getattr(node.func, "id", "")

        if name in ("Key", "KeyChord") and len(node.args) >= 2:
            shortcut = format_key(node.args[0], node.args[1])

            if prefix:
                shortcut = prefix + " -> " + shortcut

            # Process nested keychords
            if name == "KeyChord":
                if len(node.args) >= 3:
                    walk(node.args[2], shortcut)
                return

            # Extract keybinding description
            for keyword in node.keywords:
                if keyword.arg == "desc":
                    desc = value(keyword.value)

                    # Only show Conky-tagged bindings
                    if conky_only and "[conky]" not in desc:
                        return

                    # Remove Conky tag from description
                    desc = desc.replace("[conky]", "").strip()

                    if desc:
                        print(f"{desc}\t{shortcut}")

            return

    for child in ast.iter_child_nodes(node):
        walk(child, prefix)


walk(tree)
PY
}

extract_all() {
    extract_keys all
}

extract_conky() {
    extract_keys conky
}

# ---------------------------
# Format columns
# ---------------------------

format_columns() {
    awk -F'\t' '
    {
        labels[NR]=$1
        keys[NR]=$2
        if (length($1) > max) max=length($1)
    }
    END {
        for (i=1; i<=NR; i++)
            printf "%-*s  %s\n", max, labels[i], keys[i]
    }'
}

# ---------------------------
# Dispatch
# ---------------------------

case "$MODE" in
    menu)
        # Sound + menu launch at the same time
        if [[ "$menu_backend" == "rofi" ]]; then
            [[ "$active_sounds" == yes && -f "${sounds_dir}${rofi_sound}" ]] \
                && mpv --no-video --no-terminal "${sounds_dir}${rofi_sound}" >/dev/null 2>&1 &
        elif [[ "$menu_backend" == "dmenu" ]]; then
            [[ "$active_sounds" == yes && -f "${sounds_dir}${dmenu_sound}" ]] \
                && mpv --no-video --no-terminal "${sounds_dir}${dmenu_sound}" >/dev/null 2>&1 &
        fi

        extract_all | format_columns | "${menu_cmd[@]}"
        ;;

    zenity)
        extract_all | format_columns | zenity --text-info \
            --title="Qtile Keybindings" \
            --width=800 --height=600 \
            --font="Monospace 10"
        ;;

    conky)
        extract_conky | format_conky_columns
        ;;
esac

