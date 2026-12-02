#!/bin/sh
cd "$(dirname "$0")" || exit 1
launcher="./Patreon Cards.app/Contents/MacOS/PatreonCards"
if [ -x "$launcher" ]; then
  "$launcher" --terminal && exit 0
else
  echo "Extract the whole package, then open this command again."
fi
printf 'Press Return to close. '
read -r answer
exit 1
