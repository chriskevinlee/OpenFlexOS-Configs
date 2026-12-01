#!/bin/bash

# ================================================================
# Description: Uses brightnessctl and dunst to control screen brightness
# ================================================================

# Exit silently if no brightness control exists
if [ ! -d /sys/class/backlight ] || [ -z "$(ls -A /sys/class/backlight 2>/dev/null)" ]; then
    exit 0
fi

package_list=(
    brightnessctl
    dunst
    ttf-nerd-fonts-symbols
)

missing_packages=()
for pkg in "${package_list[@]}"; do
    if ! pacman -Q "$pkg" >/dev/null 2>&1; then
        missing_packages+=("$pkg")
    fi
done

if (( ${#missing_packages[@]} )); then
    # Keep the lock held until the installation terminal closes.
    lock_dir="${XDG_RUNTIME_DIR:-$HOME/.cache}"
    mkdir -p -- "$lock_dir"
    (
        flock -n 9 || exit 0

        # Recheck after acquiring the lock to avoid stale installation requests.
        missing_packages=()
        for pkg in "${package_list[@]}"; do
            if ! pacman -Q "$pkg" >/dev/null 2>&1; then
                missing_packages+=("$pkg")
            fi
        done
        (( ${#missing_packages[@]} )) || exit 0

        script_name=$(basename "$0")
        if command -v dunstify >/dev/null 2>&1; then
            dunstify -u normal "Message from $script_name" "Missing packages: ${missing_packages[*]}" 9>&- &
        fi
        if command -v alacritty >/dev/null 2>&1; then
            alacritty -e bash -c 'sudo pacman -S --needed --noconfirm "$@"; read -r -p "Press Enter to close..."' bash "${missing_packages[@]}" 9>&-
        fi
    ) 9>"$lock_dir/OpenFlexOS_Brightness-install.lock" </dev/null >/dev/null 2>&1 &
fi

# Do not query brightness until brightnessctl is available.
if ! command -v brightnessctl >/dev/null 2>&1; then
    exit 0
fi

brightness_icon="󰃝"

STEP=10%

while getopts "udh" main 2>/dev/null; do
    case "${main}" in
        u)
            brightnessctl -c backlight set "$STEP"+ || exit 1
            ;;
        d)
            brightnessctl -c backlight set "$STEP"- || exit 1
            ;;
        h)
            echo "Usage: $(basename "$0") [-u | -d]"
            exit 0
            ;;
        *)
            exit 1
            ;;
    esac

    current_brightness=$(brightnessctl -c backlight get) || exit 0
    max_brightness=$(brightnessctl -c backlight max) || exit 0
    [[ "$current_brightness" =~ ^[0-9]+$ && "$max_brightness" =~ ^[0-9]+$ ]] && (( max_brightness > 0 )) || exit 0
    percentage=$((100 * current_brightness / max_brightness))

    if command -v dunstify >/dev/null 2>&1; then
        dunstify -r 48457 "Brightness Control" "$percentage%" </dev/null >/dev/null 2>&1 &
    fi
    exit 0
done

if [ "$OPTIND" -eq 1 ]; then
    current_brightness=$(brightnessctl -c backlight get) || exit 0
    max_brightness=$(brightnessctl -c backlight max) || exit 0
    [[ "$current_brightness" =~ ^[0-9]+$ && "$max_brightness" =~ ^[0-9]+$ ]] && (( max_brightness > 0 )) || exit 0
    percentage=$((100 * current_brightness / max_brightness))

    echo "$brightness_icon $percentage%"
fi
