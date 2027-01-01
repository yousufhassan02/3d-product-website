#!/bin/bash
# The template's component folders are the source. This copies them into the skill.
# skill-demo is left alone: it is the unedited result of a real session.
set -euo pipefail
cd "$(dirname "$0")/.."
from=3d-product-configurator
skill=claude-skill/3d-product-configurator
mkdir -p "$skill/references/site"
cp "$from"/src/components/configurator/* "$skill/references/"
cp "$from"/src/components/site/* "$skill/references/site/"
cp "$from"/public/hdri/studio.hdr "$skill/assets/"
